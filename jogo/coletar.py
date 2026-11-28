"""
Grava poses rotuladas para treinar a MLP. Só os PONTOS do corpo, nunca a imagem.

    py -3.11 jogo\\coletar.py --pessoa gabriel
    py -3.11 jogo\\coletar.py --pessoa maria --camera 1

Teclas (com a janela da câmera em foco):
    1 neutra · 2 Y · 3 T · 4 saque · 5 braços abertos · 0 nenhuma das cinco
        -> escolhe o rótulo e COMEÇA a gravar
    ESPAÇO  pausa / retoma
    Z       desfaz os últimos 3 segundos gravados (errou a pose? apaga)
    Q / ESC sai (o arquivo já está salvo; cada quadro é gravado na hora)

Grava em dados/poses/<pessoa>.jsonl, uma linha por quadro:
    {"pessoa", "classe", "v": [34 números normalizados], "cf": [17 confianças],
     "conf_min", "t"}

Grava SÓ quando a pose dá para normalizar (ombros e quadril visíveis) e quando
há exatamente UMA pessoa no quadro: com duas, não dá para saber de quem é o
rótulo. A imagem só aparece na tela; não vai para o disco em momento nenhum.

O "0 — nenhuma das cinco" importa tanto quanto as poses: andando, de lado,
coçando a cabeça, braços a meia altura. Sem isso a rede é obrigada a escolher
uma das cinco e volta a inventar pose (ver jogo/treinar.py, falso positivo).
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from collections import Counter
from pathlib import Path

import cv2
import numpy as np

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

AQUI = Path(__file__).parent
RAIZ = AQUI.parent
sys.path.insert(0, str(AQUI))
import poses as P                       # noqa: E402

TECLAS = {ord("1"): "neutra", ord("2"): "Y", ord("3"): "T", ord("4"): "saque",
          ord("5"): "bracos_abertos", ord("0"): "nenhuma"}
ORDEM = ["neutra", "Y", "T", "saque", "bracos_abertos", "nenhuma"]
ROTULO = {"neutra": "1 neutra", "Y": "2 Y", "T": "3 T", "saque": "4 saque",
          "bracos_abertos": "5 bracos abertos", "nenhuma": "0 nenhuma das cinco"}
META_POR_CLASSE = 300            # ~30 s a 10 FPS; a barra fica verde ao chegar
OSSOS = [(5, 6), (5, 7), (7, 9), (6, 8), (8, 10), (5, 11), (6, 12), (11, 12),
         (11, 13), (13, 15), (12, 14), (14, 16), (0, 5), (0, 6)]


def detectar_pessoas(modelo, img, imgsz, conf):
    """Todas as pessoas do quadro (pixels), da maior para a menor caixa."""
    r = modelo(img, imgsz=imgsz, conf=conf, verbose=False)[0]
    if r.keypoints is None or len(r.boxes) == 0:
        return []
    boxes = r.boxes.xyxy.cpu().numpy()
    kps = r.keypoints.xy.cpu().numpy()
    cfs = r.keypoints.conf.cpu().numpy() if r.keypoints.conf is not None else np.ones(kps.shape[:2])
    area = (boxes[:, 2] - boxes[:, 0]) * (boxes[:, 3] - boxes[:, 1])
    return [dict(box=boxes[i], kp=kps[i], cf=cfs[i]) for i in np.argsort(-area)]


def desenhar_esqueleto(img, kp, cf, cor):
    for a, b in OSSOS:
        if cf[a] >= P.CONF_MIN and cf[b] >= P.CONF_MIN:
            cv2.line(img, tuple(int(v) for v in kp[a]), tuple(int(v) for v in kp[b]), cor, 3, cv2.LINE_AA)
    for (x, y), c in zip(kp, cf):
        if c >= P.CONF_MIN:
            cv2.circle(img, (int(x), int(y)), 4, cor, -1, cv2.LINE_AA)


def texto(img, s, x, y, escala=0.6, cor=(255, 255, 255), grosso=1):
    cv2.putText(img, s, (x, y), cv2.FONT_HERSHEY_SIMPLEX, escala, (0, 0, 0), grosso + 3, cv2.LINE_AA)
    cv2.putText(img, s, (x, y), cv2.FONT_HERSHEY_SIMPLEX, escala, cor, grosso, cv2.LINE_AA)


def main():
    ap = argparse.ArgumentParser(description="Grava poses rotuladas (só os pontos)")
    ap.add_argument("--pessoa", required=True, help="nome de quem está gravando (vira o arquivo)")
    ap.add_argument("--camera", type=int, default=0)
    ap.add_argument("--imgsz", type=int, default=480, help="o mesmo do jogo")
    ap.add_argument("--conf", type=float, default=0.5)
    ap.add_argument("--model", default="yolo11n-pose.pt")
    ap.add_argument("--saida", default=str(RAIZ / "dados" / "poses"))
    args = ap.parse_args()

    from ultralytics import YOLO
    caminho = args.model if Path(args.model).is_absolute() else str(AQUI / args.model)
    modelo = YOLO(caminho if Path(caminho).exists() else args.model)

    pessoa = args.pessoa.strip().lower().replace(" ", "_")
    pasta = Path(args.saida); pasta.mkdir(parents=True, exist_ok=True)
    arquivo = pasta / f"{pessoa}.jsonl"

    # o que já foi gravado antes (retomar no meio é normal)
    linhas = arquivo.read_text(encoding="utf-8").splitlines() if arquivo.exists() else []
    contagem = Counter(json.loads(l)["classe"] for l in linhas if l.strip())

    cap = cv2.VideoCapture(args.camera, cv2.CAP_DSHOW)
    if not cap.isOpened():
        cap = cv2.VideoCapture(args.camera)
    if not cap.isOpened():
        sys.exit(f"Não abriu a câmera {args.camera}. Feche o jogo/Teams/Zoom ou tente --camera 1.")
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280); cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)

    janela = "Coleta de poses - Cabo de Guerra Neural"
    cv2.namedWindow(janela, cv2.WINDOW_NORMAL)
    classe, gravando = None, False
    recentes = []                       # (instante, classe) dos quadros gravados, para o Z
    fps, t_ant = 0.0, time.time()
    print(f"Gravando em {arquivo}. Aperte 1-5 ou 0 na janela da câmera para escolher o rótulo.")

    with open(arquivo, "a", encoding="utf-8") as f:
        while True:
            ok, img = cap.read()
            if not ok:
                print("A câmera parou de mandar imagem."); break
            pessoas = detectar_pessoas(modelo, img, args.imgsz, args.conf)
            agora = time.time(); fps = 0.8 * fps + 0.2 / max(1e-3, agora - t_ant); t_ant = agora

            aviso, salvou = "", False
            if len(pessoas) == 0:
                aviso = "ninguem no quadro"
            elif len(pessoas) > 1:
                aviso = f"{len(pessoas)} pessoas: so UMA pode aparecer"
            for j, p in enumerate(pessoas):
                desenhar_esqueleto(img, p["kp"], p["cf"], (60, 200, 245) if j == 0 else (120, 120, 120))

            if len(pessoas) == 1:
                v, okn = P.normalizar(pessoas[0]["kp"], pessoas[0]["cf"])
                if not okn:
                    aviso = "ombros e quadril precisam aparecer"
                elif gravando and classe:
                    cf = pessoas[0]["cf"]
                    f.write(json.dumps({
                        "pessoa": pessoa, "classe": classe,
                        "v": [round(float(x), 4) for x in v],
                        "cf": [round(float(c), 3) for c in cf],
                        "conf_min": round(float(cf.min()), 3),
                        "t": round(agora, 2),
                    }) + "\n")
                    f.flush()
                    contagem[classe] += 1
                    recentes.append((agora, classe))
                    salvou = True

            # ---- painel (a imagem é espelhada só para exibir, como um espelho)
            tela = cv2.flip(img, 1)
            h, w = tela.shape[:2]
            cv2.rectangle(tela, (0, 0), (w, 42), (20, 16, 18), -1)
            if gravando and classe:
                cor = (60, 60, 235) if salvou else (60, 160, 235)
                cv2.circle(tela, (22, 21), 9, cor, -1)
                texto(tela, f"GRAVANDO: {ROTULO[classe]}", 40, 29, 0.75, (255, 255, 255), 2)
            elif classe:
                texto(tela, f"PAUSADO ({ROTULO[classe]}) - ESPACO retoma", 14, 29, 0.7, (180, 220, 255), 2)
            else:
                texto(tela, "Escolha o rotulo: 1-5 ou 0", 14, 29, 0.7, (180, 220, 255), 2)
            texto(tela, f"{pessoa}  {fps:4.1f} FPS", w - 230, 29, 0.6)
            if aviso:
                texto(tela, aviso.upper(), 14, 72, 0.7, (80, 80, 255), 2)

            # contagem por classe, com barra até a meta
            y0 = h - 22 * len(ORDEM) - 40
            cv2.rectangle(tela, (8, y0 - 26), (340, h - 8), (20, 16, 18), -1)
            texto(tela, "quadros gravados (meta 300)", 16, y0 - 6, 0.5, (200, 200, 200))
            for k, c in enumerate(ORDEM):
                y = y0 + 22 * k + 16
                n = contagem[c]
                larg = int(min(1.0, n / META_POR_CLASSE) * 120)
                cv2.rectangle(tela, (200, y - 12), (320, y + 2), (60, 60, 60), -1)
                cv2.rectangle(tela, (200, y - 12), (200 + larg, y + 2),
                              (90, 200, 90) if n >= META_POR_CLASSE else (60, 160, 235), -1)
                texto(tela, f"{ROTULO[c][:18]:<18} {n:4d}", 16, y, 0.5,
                      (255, 255, 255) if c == classe else (200, 200, 200))
            texto(tela, "ESPACO pausa  Z desfaz 3 s  Q sai", 16, h - 14, 0.45, (180, 180, 180))
            cv2.imshow(janela, tela)

            tecla = cv2.waitKey(1) & 0xFF
            if tecla in (ord("q"), 27):
                break
            if tecla in TECLAS:
                classe, gravando = TECLAS[tecla], True
            elif tecla == 32 and classe:
                gravando = not gravando
            elif tecla in (ord("z"), ord("Z")):
                f.flush()
                limite = time.time() - 3.0
                apagar = [c for t, c in recentes if t >= limite]
                if apagar:
                    texto_atual = arquivo.read_text(encoding="utf-8").splitlines()
                    manter = texto_atual[:len(texto_atual) - len(apagar)]
                    f.seek(0); f.truncate()
                    f.write("\n".join(manter) + ("\n" if manter else "")); f.flush()
                    for c in apagar:
                        contagem[c] -= 1
                    recentes = [(t, c) for t, c in recentes if t < limite]
                    gravando = False
                    print(f"Apaguei {len(apagar)} quadros dos últimos 3 s. Gravação pausada.")

    cap.release(); cv2.destroyAllWindows()
    print("\nGravado até agora:")
    for c in ORDEM:
        print(f"  {ROTULO[c]:<22} {contagem[c]:5d}")
    print(f"\nArquivo: {arquivo}\nTreine com: py -3.11 jogo\\treinar.py --dados dados\\poses")


if __name__ == "__main__":
    main()
