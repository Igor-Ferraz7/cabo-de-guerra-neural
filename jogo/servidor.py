"""
Cabo de Guerra Neural - servidor (YOLO-Pose + regras do jogo)

A interface roda no navegador. Este processo faz duas coisas:
    1. serve os arquivos de web/ em http://localhost:8000
    2. recebe quadros da webcam pelo WebSocket, roda o YOLO-Pose e devolve
       APENAS os 17 pontos de cada jogador + o estado da partida (JSON).

O vídeo nunca volta pela rede: ele já está no navegador. Por isso a imagem
continua fluida mesmo quando o YOLO roda a 8-10 quadros por segundo.

Como usar:
    pip install ultralytics fastapi "uvicorn[standard]"
    python servidor.py
    # abra http://localhost:8000

Opções:
    --model yolov8n-pose.pt   se a aula usou YOLOv8 em vez de YOLO11
    --imgsz 480               mais rápido em notebook fraco (padrão 480)
    --porta 8000

A lógica de semelhança e a máquina de estados são as mesmas do
jogo_prototipo.py, sem alteração: é o que já estava testado.
"""
import argparse
import asyncio
import json
import math
import os
import struct
import time
from pathlib import Path

import cv2
import numpy as np
from fastapi import FastAPI, WebSocket
from fastapi.staticfiles import StaticFiles
from ultralytics import YOLO

import random

from registro import Registrador
from poses import classificador_padrao

AQUI = Path(__file__).parent
WEB = AQUI.parent / "web"

# ---------------------------------------------------------------- pontos do corpo (COCO)
# O YOLO-Pose do COCO entrega 17 pontos e ponto final: nao da para pedir mais
# articulacoes ao modelo. O que da para fazer, e o que esta feito aqui, e
# comparar MAIS SEGMENTOS formados por esses mesmos 17 pontos. Passou de 8
# para 14 segmentos: alem dos bracos e pernas, agora entram tronco, linha dos
# ombros, linha do quadril e direcao da cabeca. Isso conta muito quando as
# pernas ficam fora do quadro: antes sobravam 4 segmentos, agora sobram 10.
#
# Os pesos existem porque nem todo segmento discrimina igual. Com as duas
# pessoas de frente para a camera, a linha dos ombros e a do quadril ficam
# quase horizontais em todo mundo: sem peso menor elas so inflariam a nota.
# Os pesos foram recalibrados em 26/11 contra poses geradas (jogo/bot.py).
# A primeira versão dava peso alto a tronco, ombros, quadril e cabeça — que são
# quase IDÊNTICOS em qualquer pessoa em pé. Eles inflavam a base e diluíam os
# braços, que são o que realmente distingue uma pose da outra. Medido:
#
#                        poses diferentes   mesma pose, 10° de erro   separação
#   pesos antigos, /90         71 (máx 88)            95                  7
#   braço pesado,  /45         45 (máx 70)            87                 16
#
# Com a versão antiga, "Y" contra "braços abertos" dava 88 — acima do limiar
# de 2 pontos. Ou seja: os limiares 80/60 não significavam nada.
MEMBROS = {
    "braço esquerdo": ([(5, 7), (7, 9)],     1.00),
    "braço direito":  ([(6, 8), (8, 10)],    1.00),
    "perna esquerda": ([(11, 13), (13, 15)], 0.60),
    "perna direita":  ([(12, 14), (14, 16)], 0.60),
    "tronco":         ([(5, 11), (6, 12)],   0.25),
    "ombros":         ([(5, 6)],             0.10),
    "quadril":        ([(11, 12)],           0.10),
    "cabeça":         ([(0, 5), (0, 6)],     0.15),
}
# Quanto de diferença angular zera a nota do segmento. Era 90°, o que fazia
# 45° de erro ainda valer meio ponto.
DIVISOR_ANGULO = 45.0
JANELA_POSE = 5    # quadros seguidos que entram na média da nota
CONF_MIN = 0.4
SEGS_MIN = 6      # abaixo disso a pessoa nao esta inteira no quadro


def semelhanca(kp_a, cf_a, kp_b, cf_b):
    """Compara duas poses pelos ângulos dos segmentos.
    Retorna (0-100, pior membro, quantos segmentos entraram na conta)."""
    soma, peso_total, por_membro = 0.0, 0.0, {}
    usados = 0
    for nome, (segs, peso) in MEMBROS.items():
        for a, b in segs:
            if min(cf_a[a], cf_a[b], cf_b[a], cf_b[b]) < CONF_MIN:
                continue
            va, vb = kp_a[b] - kp_a[a], kp_b[b] - kp_b[a]
            ang = abs(math.degrees(math.atan2(va[1], va[0]) - math.atan2(vb[1], vb[0])))
            ang = min(ang, 360 - ang)
            n = max(0.0, 1 - ang / DIVISOR_ANGULO)
            soma += n * peso
            peso_total += peso
            usados += 1
            por_membro.setdefault(nome, []).append(n)
    if usados < SEGS_MIN or peso_total == 0:
        return None, None, usados
    pior = min(por_membro, key=lambda k: np.mean(por_membro[k]))
    return 100 * float(soma / peso_total), pior, usados


# ---------------------------------------------------------------- jogo
class Jogo:
    """A partida é feita de RODADAS, e a corda anda uma vez por rodada.

    A versão anterior puxava a corda a cada turno do Espelho e tratava essa
    rodada como a partida inteira — herança do protótipo. Isso não terminava:
    como os papéis se alternam e quem copia quase sempre ganha, a corda ficava
    indo e voltando. Medido com bots: 21 de 30 partidas não acabavam, e as que
    acabavam passavam de 2 minutos só nesta rodada, com o orçamento do
    visitante inteiro sendo 2 minutos.

    Agora o Espelho tem 2 turnos fixos (uma pose para cada), o vencedor é quem
    somou mais pontos, e aí sim a corda anda.
    """

    LIMITE = 4          # passos até a ponta da corda
    TURNOS_ESPELHO = 2  # uma pose para cada jogador

    ORDEM = ["faroeste", "espelho", "polichinelo"]

    T_TUTORIAL = 8.0           # instruções antes de cada rodada

    # Polichinelo
    T_POLI_PREPARA = 3.0
    T_POLI = 10.0
    CONF_POLI = 0.75

    # Faroeste
    T_FAR_PREPARA = 3.0        # "fiquem de braços baixos"
    FAR_ESPERA = (2.0, 5.0)    # espera aleatória antes do sinal
    T_FAR_LIMITE = 4.0         # tempo máximo para sacar depois do sinal
    CONF_SAQUE = 0.85          # confiança mínima do classificador
    SAQUE_QUADROS = 2          # quadros seguidos, contra falso positivo
    # Saque ANTES do sinal entrega a rodada, entao precisa durar mais: com 2
    # quadros, uma mao passando pela cintura enquanto o jogador se ajeitava ja
    # dava a vitoria ao outro (visto em jogo, 29/11). A reacao depois do sinal
    # continua com 2, porque ali cada quadro e tempo de reacao.
    QUEIMA_QUADROS = 5

    # Prontidao: Faroeste e Polichinelo so saem da preparacao quando os DOIS
    # estao em neutra (bracos para baixo) por T_PRONTO seguidos. Passado
    # T_PRONTO_MAX a etapa segue assim mesmo - na feira o jogo nao pode ficar
    # parado porque a rede nao reconheceu a neutra de alguem.
    T_PRONTO = 0.8
    T_PRONTO_MAX = 10.0

    # quanto cada rodada puxa a corda. Somam 4, que é o limite: quem ganhar as
    # três leva a corda até a ponta.
    PASSOS = {"faroeste": 1, "espelho": 1, "polichinelo": 2}

    # tempos em segundos. Subiram bastante depois do primeiro teste com gente
    # de verdade: 3 s para montar a pose e 4 s para copiar era corrido demais.
    # Dá para ajustar na linha de comando sem mexer no código.
    T_PREPARA, T_POSE, T_COPIA, T_RESULT, T_RODADA = 4.0, 6.0, 8.0, 4.0, 4.5

    def __init__(self):
        self.reset()

    def reset(self):
        self.estado = "espera"
        self.corda = 0          # negativo = lado Amarelo, positivo = lado Rosa
        self.lider = 0          # 0 = J1 (Amarelo), 1 = J2 (Rosa)
        self.t0 = time.time()
        self.ultimo_tique = time.time()   # relógio da pausa
        self.alvo = None        # (kp, conf) da pose a copiar
        self.melhor = 0.0
        self.sim_atual = None
        self.pior = None
        self.segs = 0           # quantos segmentos entraram na ultima conta
        self.janela = []        # notas dos ultimos quadros, para suavizar
        self.msg_result = ""
        self.ultimo_ponto = None   # {"vencedor": 0|1, "pts": n} da ultima pontuacao
        # A PRIMEIRA da ORDEM, nao "espelho". Entre o navegador mandar
        # "comecar" e esta linha rodar, ele ja recebeu um quadro com o
        # estado anterior - e era esse quadro que fazia o cartaz de
        # entrada anunciar "RODADA 2 - ESPELHO" no inicio de toda partida.
        self.rodada = self.ORDEM[0]   # faroeste / espelho / polichinelo
        self.turno = 1             # turno dentro da rodada
        self.pontos_rodada = [0, 0]
        self.melhor_rodada = [0.0, 0.0]   # desempate da rodada
        self.ultima_rodada = None  # {"vencedor", "passos", ...}
        # Uma entrada por rodada FECHADA, na ordem em que foram jogadas. É o
        # que a tela de fim mostra aos jogadores: até aqui o placar de cada
        # rodada morria quando a seguinte começava, e no fim só sobrava quem
        # ganhou a partida. Cada entrada já carrega o detalhe da sua rodada
        # (reação, pontos ou polichinelos), porque é o mesmo dicionário que
        # alimenta a tela de fim de rodada.
        self.historico = []
        self.vencedor = None       # quem ganhou a partida (None = empate)
        self.classificador = classificador_padrao()
        # o tutorial volta ligado a cada partida nova, mesmo que tenha sido
        # desligado na anterior: quem chega na feira nunca viu o jogo
        self.tutorial = True
        self._zerar_faroeste()
        self._zerar_polichinelo()
        self._zerar_prontidao()

    def _zerar_prontidao(self):
        self.pronto_desde = [None, None]
        self.prontos = [False, False]

    def _zerar_polichinelo(self):
        self.polichinelos = [0, 0]
        self.fase_poli = ["baixo", "baixo"]

    def _zerar_faroeste(self):
        self.espera_sinal = random.uniform(*self.FAR_ESPERA)
        self.ts_sinal = None       # instante do sinal, NO RELÓGIO DO NAVEGADOR
        self.reacao = [None, None] # ms de cada jogador
        self.queimou = [False, False]
        self.saque_seguidos = [0, 0]
        self.ts_primeiro_saque = [None, None]
        self.intervalo_ms = 100.0  # entre quadros; define a janela de empate
        self._ts_ant = None

    def ir(self, estado):
        self.estado, self.t0 = estado, time.time()
        self.ultimo_tique = time.time()
        if estado in ("far_prepara", "poli_prepara"):
            self._zerar_prontidao()

    def _ambos_prontos(self, jogadores, t_min):
        """Os dois em neutra por T_PRONTO seguidos, com pelo menos t_min de
        etapa (para a instrucao aparecer). Depois de T_PRONTO_MAX, segue."""
        agora = time.time()
        for i in (0, 1):
            classe, _ = self.classificador.prever(jogadores[i]["kp"], jogadores[i]["cf"])
            if classe == "neutra":
                if self.pronto_desde[i] is None:
                    self.pronto_desde[i] = agora
            else:
                self.pronto_desde[i] = None
            self.prontos[i] = (self.pronto_desde[i] is not None
                               and agora - self.pronto_desde[i] >= self.T_PRONTO)
        passou = agora - self.t0
        if passou < t_min:
            return False
        return all(self.prontos) or passou >= self.T_PRONTO_MAX

    def restante(self, dur):
        return max(0.0, dur - (time.time() - self.t0))

    def duracao_atual(self):
        return {"prepara": self.T_PREPARA, "pose": self.T_POSE,
                "copia": self.T_COPIA, "resultado": self.T_RESULT,
                "fim_rodada": self.T_RODADA,
                "tutorial": self.T_TUTORIAL,
                "far_prepara": self.T_FAR_PREPARA,
                "far_espera": self.espera_sinal,
                "far_sinal": self.T_FAR_LIMITE,
                "poli_prepara": self.T_POLI_PREPARA,
                "poli": self.T_POLI}.get(self.estado)

    @property
    def janela_empate(self):
        """Dois saques separados por menos de um quadro são indistinguíveis.
        Dizer quem foi mais rápido aí seria inventar precisão que não existe."""
        return max(40.0, self.intervalo_ms)

    def atualizar(self, jogadores, pausado=False, ts=None):
        agora = time.time()
        dt = agora - self.ultimo_tique
        self.ultimo_tique = agora
        if pausado:
            # empurra o relógio da etapa junto com o tempo: a contagem congela
            # onde está e dá para olhar a tela com calma
            self.t0 += dt
            return
        e = self.estado
        if e in ("espera", "fim"):
            return
        if e == "fim_rodada":
            # só mostra o resultado: não pode travar se alguém sair do quadro
            if self.restante(self.T_RODADA) == 0:
                self.proxima_rodada()
            return
        if len(jogadores) < 2:
            self._zerar_prontidao()   # quem voltar tem de ficar pronto de novo
            return  # pausa enquanto alguém sai do quadro

        if ts is not None:
            if self._ts_ant is not None and ts > self._ts_ant:
                self.intervalo_ms = 0.8 * self.intervalo_ms + 0.2 * (ts - self._ts_ant)
            self._ts_ant = ts

        if e == "tutorial":
            if self.restante(self.T_TUTORIAL) == 0:
                self._abrir_rodada()
            return
        if e.startswith("far_"):
            self._faroeste(jogadores, ts)
            return
        if e.startswith("poli"):
            self._polichinelo(jogadores)
            return
        lider, copia = jogadores[self.lider], jogadores[1 - self.lider]
        if e == "prepara" and self.restante(self.T_PREPARA) == 0:
            self.ir("pose")
        elif e == "pose" and self.restante(self.T_POSE) == 0:
            self.alvo = (lider["kp"].copy(), lider["cf"].copy())
            self.melhor, self.sim_atual, self.pior, self.segs = 0.0, None, None, 0
            self.janela = []
            self.ir("copia")
        elif e == "copia":
            s, pior, segs = semelhanca(self.alvo[0], self.alvo[1], copia["kp"], copia["cf"])
            self.sim_atual, self.segs = s, segs
            if s is not None:
                self.pior = pior
                # A nota é o melhor de uma MÉDIA de quadros seguidos, não o
                # melhor quadro solto. Com o máximo cru, quem se mexia muito
                # acertava um quadro por sorte e levava nota alta — medido com
                # bots: 96% mesmo copiando mal. A etapa se chama "segure a
                # pose"; então o que vale é ter segurado.
                self.janela.append(s)
                if len(self.janela) > JANELA_POSE:
                    self.janela.pop(0)
                if len(self.janela) == JANELA_POSE:
                    self.melhor = max(self.melhor, sum(self.janela) / JANELA_POSE)
            if self.restante(self.T_COPIA) == 0:
                self.pontuar()
                self.ir("resultado")
        elif e == "resultado" and self.restante(self.T_RESULT) == 0:
            if self.turno >= self.TURNOS_ESPELHO:
                self.fechar_rodada()
            else:
                self.turno += 1
                self.lider = 1 - self.lider
                self.ir("prepara")

    # ------------------------------------------------------------ Faroeste
    def _detectar_saque(self, jogadores, ts):
        """Saque de cada jogador, exigindo quadros seguidos.

        O classificador erra para o lado frouxo (38% de falso positivo em poses
        aleatórias distantes, medido em jogo/bot.py). Exigir confiança alta E
        persistência derruba muito isso, ao custo de um quadro de atraso — que
        é descontado usando o ts do PRIMEIRO quadro da sequência, não do
        último, senão a reação sairia ~100 ms maior do que foi.
        """
        sacou = [False, False]
        for i in (0, 1):
            classe, conf = self.classificador.prever(jogadores[i]["kp"], jogadores[i]["cf"])
            if classe == "saque" and conf >= self.CONF_SAQUE:
                if self.saque_seguidos[i] == 0:
                    self.ts_primeiro_saque[i] = ts
                self.saque_seguidos[i] += 1
            else:
                self.saque_seguidos[i] = 0
                self.ts_primeiro_saque[i] = None
            sacou[i] = self.saque_seguidos[i] >= self.SAQUE_QUADROS
        return sacou

    def _faroeste(self, jogadores, ts):
        e = self.estado
        if e == "far_prepara":
            if self._ambos_prontos(jogadores, self.T_FAR_PREPARA):
                self.saque_seguidos = [0, 0]
                self.ts_primeiro_saque = [None, None]
                self.ir("far_espera")
            return

        sacou = self._detectar_saque(jogadores, ts)

        if e == "far_espera":
            for i in (0, 1):
                if self.saque_seguidos[i] >= self.QUEIMA_QUADROS:
                    self.queimou[i] = True
            if any(self.queimou):
                self.fechar_faroeste()
            elif self.restante(self.espera_sinal) == 0:
                self.ts_sinal = None
                self.saque_seguidos = [0, 0]
                self.ts_primeiro_saque = [None, None]
                self.ir("far_sinal")
            return

        if e == "far_sinal":
            if self.ts_sinal is None:
                # o navegador ainda não confirmou que desenhou o sinal. Sem
                # isso não há de onde medir, então o relógio da etapa espera.
                self.t0 = time.time()
                return
            for i in (0, 1):
                if sacou[i] and self.reacao[i] is None:
                    t = self.ts_primeiro_saque[i]
                    if t is not None:
                        self.reacao[i] = round(max(0.0, t - self.ts_sinal), 1)
            if all(r is not None for r in self.reacao) or self.restante(self.T_FAR_LIMITE) == 0:
                self.fechar_faroeste()

    def fechar_faroeste(self):
        q0, q1 = self.queimou
        r0, r1 = self.reacao
        if q0 and q1:
            venc = None                      # os dois queimaram: ninguém leva
        elif q0 or q1:
            venc = 1 if q0 else 0            # quem queimou entrega a rodada
        elif r0 is None and r1 is None:
            venc = None                      # ninguém sacou a tempo
        elif r0 is None or r1 is None:
            venc = 1 if r0 is None else 0
        elif abs(r0 - r1) < self.janela_empate:
            venc = None                      # diferença menor que um quadro
        else:
            venc = 0 if r0 < r1 else 1
        self._aplicar_rodada(venc, {
            "reacao": list(self.reacao),
            "queimou": list(self.queimou),
            "janela": round(self.janela_empate),
        })

    # ------------------------------------------------------------ Polichinelo
    def _polichinelo(self, jogadores):
        if self.estado == "poli_prepara":
            if self._ambos_prontos(jogadores, self.T_POLI_PREPARA):
                self.ir("poli")
            return

        for i in (0, 1):
            classe, conf = self.classificador.prever(jogadores[i]["kp"], jogadores[i]["cf"])
            if conf < self.CONF_POLI:
                continue
            # "Y" entra junto com "braços abertos" porque no meio do salto as
            # pernas aparecem de qualquer jeito, e o que separa as duas classes
            # é exatamente a perna. O braço no alto é o sinal confiável aqui.
            if classe in ("bracos_abertos", "Y") and self.fase_poli[i] == "baixo":
                self.fase_poli[i] = "alto"
            elif classe == "neutra" and self.fase_poli[i] == "alto":
                self.fase_poli[i] = "baixo"
                self.polichinelos[i] += 1   # só conta o ciclo fechado

        if self.restante(self.T_POLI) == 0:
            a, b = self.polichinelos
            venc = None if a == b else (0 if a > b else 1)
            self._aplicar_rodada(venc, {"polichinelos": list(self.polichinelos)})

    # ------------------------------------------------------------ Espelho
    def pontuar(self):
        """Pontos do TURNO. A corda não anda aqui — anda no fim da rodada."""
        s = self.melhor
        copiador = 1 - self.lider
        if s >= 80:
            vencedor, pts = copiador, 2
        elif s >= 60:
            vencedor, pts = copiador, 1
        else:
            vencedor, pts = self.lider, 1
        self.pontos_rodada[vencedor] += pts
        self.melhor_rodada[copiador] = max(self.melhor_rodada[copiador], s)
        nome = "Amarelo" if vencedor == 0 else "Rosa"
        self.msg_result = f"+{pts} ponto{'s' if pts > 1 else ''} para o {nome}"
        # a interface usa isto para montar o cartaz, em vez de ler a frase acima
        self.ultimo_ponto = {"vencedor": vencedor, "pts": pts}

    def fechar_rodada(self):
        """Soma os turnos do Espelho e decide a rodada."""
        a, b = self.pontos_rodada
        if a != b:
            venc = 0 if a > b else 1
        else:
            # empate em pontos: desempata pela melhor cópia da rodada
            ma, mb = self.melhor_rodada
            venc = None if ma == mb else (0 if ma > mb else 1)
        self._aplicar_rodada(venc, {"pontos": list(self.pontos_rodada)})

    # ------------------------------------------------------------ rodadas
    def _aplicar_rodada(self, venc, extra=None):
        """Puxa a corda e vai para a tela de fim de rodada."""
        passos = self.PASSOS[self.rodada] if venc is not None else 0
        if venc is not None:
            self.corda += passos if venc == 1 else -passos
            self.corda = max(-self.LIMITE, min(self.LIMITE, self.corda))
        self.ultima_rodada = {"rodada": self.rodada, "vencedor": venc,
                              "passos": passos, **(extra or {})}
        # `corda` entra DEPOIS do puxão, para o relatório poder mostrar como a
        # corda andou rodada a rodada e não só onde ela parou.
        self.ultima_rodada["corda"] = self.corda
        self.historico.append(self.ultima_rodada)
        self.ir("fim_rodada")

    def iniciar_rodada(self, nome):
        self.rodada = nome
        self.turno = 1
        self.pontos_rodada = [0, 0]
        self.melhor_rodada = [0.0, 0.0]
        if nome == "faroeste":
            self._zerar_faroeste()
        elif nome == "polichinelo":
            self._zerar_polichinelo()
        else:
            self.lider = 0
        self.ir("tutorial" if self.tutorial else self._primeiro_estado())

    def _primeiro_estado(self):
        return {"faroeste": "far_prepara", "espelho": "prepara",
                "polichinelo": "poli_prepara"}[self.rodada]

    def _abrir_rodada(self):
        """Sai do tutorial e começa a rodada de fato."""
        self.ir(self._primeiro_estado())

    def proxima_rodada(self):
        i = self.ORDEM.index(self.rodada)
        # chegou na ponta da corda: acabou, não precisa jogar o resto
        if abs(self.corda) >= self.LIMITE or i + 1 >= len(self.ORDEM):
            self.encerrar()
        else:
            self.iniciar_rodada(self.ORDEM[i + 1])

    def encerrar(self):
        """Fim de partida. Empate na corda é decidido pela última rodada, que é
        a de maior peso — convenção de jogo de luta: quem leva a última, leva."""
        if self.corda != 0:
            self.vencedor = 0 if self.corda < 0 else 1
        elif self.ultima_rodada:
            self.vencedor = self.ultima_rodada["vencedor"]
        else:
            self.vencedor = None
        self.ir("fim")


# ---------------------------------------------------------------- YOLO
def detectar(modelo, img, imgsz, conf):
    """Devolve até 2 jogadores em coordenadas de pixel, esquerda = J1."""
    r = modelo(img, imgsz=imgsz, conf=conf, verbose=False)[0]
    jogadores = []
    if r.keypoints is None or len(r.boxes) == 0:
        return jogadores
    boxes = r.boxes.xyxy.cpu().numpy()
    scores = r.boxes.conf.cpu().numpy()
    kps = r.keypoints.xy.cpu().numpy()
    cfs = r.keypoints.conf.cpu().numpy() if r.keypoints.conf is not None else np.ones(kps.shape[:2])
    area = (boxes[:, 2] - boxes[:, 0]) * (boxes[:, 3] - boxes[:, 1])
    for i in np.argsort(-area)[:2]:          # as duas pessoas mais próximas
        jogadores.append(dict(box=boxes[i], score=float(scores[i]), kp=kps[i], cf=cfs[i]))
    jogadores.sort(key=lambda j: (j["box"][0] + j["box"][2]) / 2)  # esquerda = J1
    return jogadores


def duplicar(j, W):
    """Modo ensaio: copia a única pessoa detectada para o outro lado do quadro.

    A cópia NÃO é espelhada, só deslocada. Como a semelhança compara ângulos, e
    ângulo não muda com deslocamento, o resultado vira um teste honesto: a pose
    é fotografada no fim da etapa 'pose' e, na etapa 'copia', você tem de
    reproduzir a sua própria pose de alguns segundos atrás. Segurou, dá alto;
    mexeu, cai. Dá para ensaiar a rodada inteira sem segunda pessoa.
    """
    desloc = W * 0.33
    if (j["box"][0] + j["box"][2]) / 2 >= W / 2:
        desloc = -desloc
    kp = j["kp"].copy()
    kp[:, 0] += desloc
    box = j["box"].copy()
    box[0] += desloc
    box[2] += desloc
    return dict(box=box, score=j["score"], kp=kp, cf=j["cf"].copy())


def pose_para_json(kp, cf, W, H):
    """Normaliza em 0-1 só para trafegar. As contas do jogo usam pixel."""
    return dict(kp=[[round(float(x) / W, 4), round(float(y) / H, 4)] for x, y in kp],
                cf=[round(float(c), 3) for c in cf])


# ---------------------------------------------------------------- servidor
def criar_app(args):
    app = FastAPI()
    # o .pt ja esta ao lado deste arquivo: acha ele de qualquer pasta, e sem internet
    caminho = args.model
    if not os.path.isabs(caminho) and (AQUI / caminho).exists():
        caminho = str(AQUI / caminho)
    modelo = YOLO(caminho)
    nome_modelo = os.path.splitext(os.path.basename(args.model))[0]
    print(f"[ok] modelo carregado: {nome_modelo}", flush=True)

    @app.middleware("http")
    async def sem_cache(request, call_next):
        """O navegador guardava app.js e index.html em cache e continuava rodando
        a versao antiga depois de editar. Em servidor local isso so atrapalha."""
        resp = await call_next(request)
        resp.headers["Cache-Control"] = "no-store"
        return resp

    @app.websocket("/ws")
    async def ws(sock: WebSocket):
        await sock.accept()
        print("[ws] navegador conectado", flush=True)
        jogo = Jogo()
        fps, t_ant = 0.0, None
        solo = False        # modo ensaio: uma pessoa joga contra si mesma
        pausado = False
        registrador = None  # grava quadro a quadro quando ligado
        latencia = None     # ida e volta medida pelo navegador

        def abrir_registro(tipo, rotulo):
            return Registrador(tipo, rotulo, meta={
                "modelo": nome_modelo, "imgsz": args.imgsz, "conf": args.conf,
                "modo ensaio": "ligado" if solo else "desligado",
            })

        def fechar_registro(reg):
            if reg is None:
                return
            caminho = reg.fechar()
            if caminho:
                print(f"[registro] relatório: {caminho}", flush=True)
            else:
                print("[registro] nenhum quadro gravado", flush=True)
        try:
            while True:
                msg = await sock.receive()
                if msg.get("type") == "websocket.disconnect":
                    break

                # mensagens de controle (teclado do navegador)
                if msg.get("text"):
                    cmd = json.loads(msg["text"])
                    acao = cmd.get("acao")
                    if acao == "comecar":
                        jogo.reset()
                        jogo.iniciar_rodada(Jogo.ORDEM[0])
                    elif acao == "tutorial":
                        jogo.tutorial = bool(cmd.get("ligado"))
                        # desligou com o tutorial na tela: pula na hora
                        if not jogo.tutorial and jogo.estado == "tutorial":
                            jogo._abrir_rodada()
                    elif acao == "sinal_visto":
                        # o navegador avisa QUANDO desenhou o sinal, no relógio
                        # dele. É desse instante que a reação é medida, e é o
                        # mesmo relógio que carimba cada quadro da câmera.
                        if jogo.estado == "far_sinal" and jogo.ts_sinal is None:
                            jogo.ts_sinal = float(cmd.get("ts") or 0)
                            jogo.t0 = time.time()
                    elif acao == "reiniciar":
                        jogo.reset()
                    elif acao == "pular":
                        # Ferramenta de teste: pula para a proxima rodada sem
                        # jogar a atual. Usa a mesma `proxima_rodada()` do jogo,
                        # entao pular a ultima encerra a partida - mas, sem
                        # ninguem ter pontuado, a corda fica em 0 e o fim e
                        # EMPATE, nao K.O. Para ver o K.O. existe a acao "ko".
                        if jogo.estado in ("espera", "fim"):
                            jogo.reset()
                            jogo.iniciar_rodada(Jogo.ORDEM[0])
                        else:
                            jogo.proxima_rodada()
                    elif acao == "rodada":
                        # Ferramenta de teste: vai direto para a rodada pedida.
                        nome = cmd.get("nome")
                        if nome in Jogo.ORDEM:
                            if jogo.estado in ("espera", "fim"):
                                jogo.reset()
                            jogo.iniciar_rodada(nome)
                    elif acao == "ko":
                        # Ferramenta de teste: encerra a partida COM vencedor.
                        # "pular" ate o fim nao serve para isto - sem ninguem
                        # ter pontuado a corda fica em 0, e `encerrar()` chama
                        # empate. Aqui a corda e levada ate a ponta de um lado,
                        # que e exatamente o estado que o K.O. representa.
                        lado = cmd.get("venc")
                        if lado not in (0, 1):
                            lado = 1 if jogo.corda > 0 else 0
                        jogo.corda = jogo.LIMITE if lado == 1 else -jogo.LIMITE
                        jogo.encerrar()
                    elif acao == "solo":
                        solo = bool(cmd.get("ligado"))
                        print(f"[ensaio] {'ligado' if solo else 'desligado'}", flush=True)
                    elif acao == "pausa":
                        pausado = bool(cmd.get("ligado"))
                    elif acao == "lat":
                        latencia = float(cmd.get("ms") or 0) or None
                    elif acao == "registrar":
                        if cmd.get("ligado"):
                            fechar_registro(registrador)
                            tipo = cmd.get("tipo") or ("simulado" if solo else "real")
                            registrador = abrir_registro(tipo, cmd.get("rotulo", ""))
                            print(f"[registro] gravando ({tipo}): "
                                  f"{registrador.caminho_jsonl.name}", flush=True)
                        else:
                            fechar_registro(registrador)
                            registrador = None
                    continue

                dados = msg.get("bytes")
                if not dados or len(dados) < 9:
                    continue

                # 8 bytes de timestamp do navegador (performance.now no instante
                # da captura) + JPEG. O timestamp é o que o Faroeste vai usar:
                # mede a reação a partir da captura, não do fim da inferência.
                ts = struct.unpack_from("<d", dados, 0)[0]
                img = cv2.imdecode(np.frombuffer(dados, np.uint8, offset=8), cv2.IMREAD_COLOR)
                if img is None:
                    continue
                H, W = img.shape[:2]

                t_inf = time.perf_counter()
                jogadores = await asyncio.to_thread(detectar, modelo, img, args.imgsz, args.conf)
                ms_inf = (time.perf_counter() - t_inf) * 1000
                detectados = len(jogadores)
                if solo and len(jogadores) == 1:
                    jogadores.append(duplicar(jogadores[0], W))
                    jogadores.sort(key=lambda j: (j["box"][0] + j["box"][2]) / 2)
                jogo.atualizar(jogadores, pausado, ts)

                if registrador is not None:
                    # "n" é quantos o YOLO achou de verdade, antes da cópia do
                    # modo ensaio: senão o registro esconderia o que interessa
                    registrador.anotar(
                        ms=round(ms_inf, 1),
                        n=detectados,
                        pts=[int((j["cf"] >= CONF_MIN).sum()) for j in jogadores[:2]],
                        score=[round(float(j["score"]), 2) for j in jogadores[:2]],
                        estado=jogo.estado,
                        sem=None if jogo.sim_atual is None else round(jogo.sim_atual, 1),
                        segs=jogo.segs,
                        corda=jogo.corda,
                        lider=jogo.lider,
                        lat=None if latencia is None else round(latencia, 1),
                        solo=solo,
                        # Os 17 pontos normalizados de cada jogador. É o que
                        # permite reexecutar a partida inteira fora do jogo:
                        # recalcular semelhança, testar outra regra, treinar a
                        # MLP. Um minuto de partida dá alguns KB — ou seja,
                        # dá para mandar por mensagem, ao contrário do vídeo.
                        kp=[[[round(float(x) / W, 3), round(float(y) / H, 3)]
                             for x, y in j["kp"]] for j in jogadores[:2]],
                        cf=[[round(float(c), 2) for c in j["cf"]] for j in jogadores[:2]],
                    )

                agora = time.time()
                if t_ant is not None:
                    inst = 1 / max(1e-6, agora - t_ant)
                    fps = 0.8 * fps + 0.2 * inst if fps else inst
                t_ant = agora

                dur = jogo.duracao_atual()
                payload = {
                    "ts": ts,
                    "fps": round(fps, 1),
                    "modelo": nome_modelo,
                    "largura": W,
                    "altura": H,
                    "solo": solo,
                    "pausado": pausado,
                    "jogadores": [
                        dict(score=round(j["score"], 2),
                             box=[round(float(v) / (W if i % 2 == 0 else H), 4)
                                  for i, v in enumerate(j["box"])],
                             **pose_para_json(j["kp"], j["cf"], W, H))
                        for j in jogadores
                    ],
                    "jogo": {
                        "estado": jogo.estado,
                        "corda": jogo.corda,
                        "limite": Jogo.LIMITE,
                        "lider": jogo.lider,
                        "restante": None if dur is None else round(jogo.restante(dur), 2),
                        "semelhanca": None if jogo.sim_atual is None else round(jogo.sim_atual, 1),
                        "melhor": round(jogo.melhor, 1),
                        "pior": jogo.pior,
                        "segs": jogo.segs,
                        "segsMin": SEGS_MIN,
                        "ultimo": jogo.ultimo_ponto,
                        "rodada": jogo.rodada,
                        "turno": jogo.turno,
                        "turnos": Jogo.TURNOS_ESPELHO,
                        "pontos": list(jogo.pontos_rodada),
                        "ultimaRodada": jogo.ultima_rodada,
                        "historico": jogo.historico,
                        "vencedor": jogo.vencedor,
                        "reacao": list(jogo.reacao),
                        "queimou": list(jogo.queimou),
                        "prontos": list(jogo.prontos),
                        "janela": round(jogo.janela_empate),
                        "polichinelos": list(jogo.polichinelos),
                        "tutorial": jogo.tutorial,
                        "msg": jogo.msg_result,
                        "alvo": (pose_para_json(jogo.alvo[0], jogo.alvo[1], W, H)
                                 if jogo.alvo is not None else None),
                    },
                }
                await sock.send_text(json.dumps(payload))
        except Exception as e:
            print("[ws] fim:", type(e).__name__, e, flush=True)
        finally:
            fechar_registro(registrador)   # não perde o teste se a aba fechar

    @app.get("/musicas")
    def musicas():
        """A lista da playlist, lida da PASTA a cada pedido.

        É isto que faz uma música nova entrar no jogo só copiando o arquivo
        para `web/musica/` — sem tocar em código. A ORDEM é a do nome do
        arquivo, então quem quiser mandar na ordem põe um número na frente.
        """
        pasta = WEB / "musica"
        if not pasta.is_dir():
            return []
        exts = {".mp4", ".m4a", ".mp3", ".ogg", ".oga", ".webm", ".wav"}
        achadas = [a.name for a in pasta.iterdir()
                   if a.is_file() and a.suffix.lower() in exts]
        return sorted(achadas, key=lambda n: n.lower())

    app.mount("/", StaticFiles(directory=str(WEB), html=True), name="web")
    return app


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="yolo11n-pose.pt", help="ex.: yolov8n-pose.pt")
    ap.add_argument("--imgsz", type=int, default=480)
    ap.add_argument("--conf", type=float, default=0.5)
    ap.add_argument("--porta", type=int, default=int(os.environ.get("PORT", 8000)))
    # 127.0.0.1 só aceita conexão da própria máquina. Para publicar na internet
    # (contêiner, túnel, outra máquina da rede) use --host 0.0.0.0
    ap.add_argument("--host", default="127.0.0.1")
    # ritmo da rodada Espelho, em segundos (ajuste fino no ensaio de domingo)
    ap.add_argument("--t-prepara", type=float, default=Jogo.T_PREPARA)
    ap.add_argument("--t-pose", type=float, default=Jogo.T_POSE)
    ap.add_argument("--t-copia", type=float, default=Jogo.T_COPIA)
    ap.add_argument("--t-result", type=float, default=Jogo.T_RESULT)
    args = ap.parse_args()

    Jogo.T_PREPARA, Jogo.T_POSE = args.t_prepara, args.t_pose
    Jogo.T_COPIA, Jogo.T_RESULT = args.t_copia, args.t_result

    if not WEB.is_dir():
        raise SystemExit(f"Não achei a pasta web/ em {WEB}")

    import uvicorn
    print(f"\n  Cabo de Guerra Neural", flush=True)
    print(f"  Abra no navegador:  http://localhost:{args.porta}\n", flush=True)
    uvicorn.run(criar_app(args), host=args.host, port=args.porta, log_level="warning")


if __name__ == "__main__":
    main()
