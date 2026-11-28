"""
Treina e avalia a MLP de poses do Cabo de Guerra Neural.

    py -3.11 jogo\\treinar.py                         # poses SINTÉTICAS (testa o código)
    py -3.11 jogo\\treinar.py --com-nenhuma           # idem, com a 6ª classe "nenhuma"
    py -3.11 jogo\\treinar.py --dados dados\\poses     # gravações de verdade (coletar.py)

O que sai:
    - acurácia e matriz de confusão da MLP **e da regra geométrica no mesmo
      conjunto de teste** — o resultado é a comparação, não a acurácia solta;
    - com 2+ pessoas: teste deixando UMA PESSOA INTEIRA de fora do treino, que é
      o caso da feira (o visitante nunca foi visto pela rede);
    - falso positivo: quanto ela "inventa" pose com confiança alta onde não há
      pose nenhuma (o número da regra é 38%);
    - o modelo salvo com joblib e um relatório .md em registros/treino/.

ATENÇÃO, honestidade: com poses sintéticas o gerador (bot.py) e a rede
concordam consigo mesmos. Isso testa o CÓDIGO, não a rede. Por isso o modelo
sintético é salvo com outro nome (mlp_poses_sintetico.joblib) e o jogo NÃO o
usa. O jogo só carrega jogo/mlp_poses.joblib, que sai de gente gravada.
"""
from __future__ import annotations

import argparse
import json
import math
import random
import sys
import time
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

AQUI = Path(__file__).parent
RAIZ = AQUI.parent
sys.path.insert(0, str(AQUI))
import poses as P                       # noqa: E402
import bot as B                         # noqa: E402

NENHUMA = "nenhuma"
CONF_ALTA = 0.85                        # o mesmo limiar do saque no Faroeste


# ------------------------------------------------------------------ dados
def carregar_gravacoes(pasta):
    """Lê os .jsonl do coletar.py. Devolve X (n×34), y (classes), pessoas, cfs."""
    X, y, pessoas, cfs = [], [], [], []
    arquivos = sorted(Path(pasta).glob("*.jsonl"))
    if not arquivos:
        sys.exit(f"Nenhum .jsonl em {pasta}. Grave com: py -3.11 jogo\\coletar.py --pessoa NOME")
    for arq in arquivos:
        for linha in arq.read_text(encoding="utf-8").splitlines():
            if not linha.strip():
                continue
            r = json.loads(linha)
            X.append(r["v"]); y.append(r["classe"]); pessoas.append(r["pessoa"])
            cfs.append(r.get("cf") or [r.get("conf_min", 0.9)] * 17)
    return np.asarray(X, float), np.asarray(y), np.asarray(pessoas), np.asarray(cfs, float)


def pose_longe_de_todas(rng, margem=25.0):
    """Ângulos sorteados a mais de `margem` graus de QUALQUER classe (o mesmo
    critério do teste de falso positivo do bot.py)."""
    while True:
        falsa = dict(ombro=rng.uniform(0, 180), cotovelo=rng.uniform(0, 150),
                     perna=rng.uniform(0, 35))
        dist = min(max(abs(falsa[k] - B.POSES[p][k]) for k in ("ombro", "cotovelo"))
                   for p in B.POSES)
        if dist > margem:
            return falsa


def esqueleto_de(pose_ou_angulos, rng, ruido):
    """bot.esqueleto() aceita só nome de pose; para ângulos soltos, registra
    temporariamente uma pose com nome reservado."""
    if isinstance(pose_ou_angulos, str):
        return B.esqueleto(pose_ou_angulos, ruido=ruido, rng=rng)
    B.POSES["__tmp__"] = pose_ou_angulos
    try:
        return B.esqueleto("__tmp__", ruido=ruido, rng=rng)
    finally:
        del B.POSES["__tmp__"]


def pessoas_sinteticas(n_pessoas, por_classe, com_nenhuma, semente):
    """Gera 'pessoas' com proporções de corpo diferentes (braço, perna,
    ombro...), ruído angular e tremor de pixel como o do YOLO. Assim o teste de
    deixar uma pessoa de fora já funciona antes de haver gravações."""
    rng = random.Random(semente)
    corpo_original = dict(B.CORPO)
    X, y, pessoas, cfs = [], [], [], []
    try:
        for k in range(n_pessoas):
            nome = f"sint{k + 1}"
            B.CORPO.update({c: v * rng.uniform(0.88, 1.12) for c, v in corpo_original.items()})
            classes = list(B.POSES) + ([NENHUMA] if com_nenhuma else [])
            for classe in classes:
                for _ in range(por_classe):
                    alvo = pose_longe_de_todas(rng) if classe == NENHUMA else classe
                    tronco = rng.uniform(40, 110)          # distância até a câmera
                    kp, cf = esqueleto_de(alvo, rng, ruido=rng.uniform(3, 10))
                    kp = kp / 70.0 * tronco                # reescala (o gerador usa 70)
                    kp = kp + np.random.default_rng(rng.randrange(1 << 30)).normal(0, 0.03 * tronco, kp.shape)
                    cf = np.clip(np.asarray(cf) - rng.uniform(0, 0.3), 0.45, 1.0)
                    v, ok = P.normalizar(kp, cf)
                    if not ok:
                        continue
                    X.append(v); y.append(classe); pessoas.append(nome); cfs.append(cf)
    finally:
        B.CORPO.clear(); B.CORPO.update(corpo_original)
    return np.asarray(X, float), np.asarray(y), np.asarray(pessoas), np.asarray(cfs, float)


# ------------------------------------------------------------------ modelo
def nova_mlp(semente):
    from sklearn.neural_network import MLPClassifier
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import StandardScaler
    # 34 entradas -> 32 -> 16 -> classes. Pequena de propósito: poucos dados,
    # e precisa rodar em CPU a cada quadro sem pesar no FPS do YOLO.
    return make_pipeline(
        StandardScaler(),
        MLPClassifier(hidden_layer_sizes=(32, 16), activation="relu", alpha=1e-3,
                      learning_rate_init=1e-3, max_iter=800, early_stopping=True,
                      validation_fraction=0.15, n_iter_no_change=25, random_state=semente),
    )


def prever_lote(classificador, X, cfs):
    """Roda um classificador do jogo (regra ou MLP) sobre vetores já normalizados.
    normalizar() de um vetor já normalizado devolve ele mesmo (origem 0, tronco 1)."""
    saida = []
    for v, cf in zip(X, cfs):
        classe, conf = classificador.prever(v.reshape(17, 2), cf)
        saida.append((classe if classe is not None else NENHUMA, conf))
    return saida


# ------------------------------------------------------------------ métricas
def matriz(y_true, y_pred, classes):
    m = np.zeros((len(classes), len(classes)), int)
    ix = {c: i for i, c in enumerate(classes)}
    for t, p in zip(y_true, y_pred):
        if t in ix and p in ix:
            m[ix[t], ix[p]] += 1
    return m


def tabela_matriz(m, classes):
    curto = {"bracos_abertos": "abertos", NENHUMA: "nenhuma"}
    nomes = [curto.get(c, c) for c in classes]
    w = max(8, max(len(n) for n in nomes) + 1)
    linhas = ["real \\ previsto".ljust(16) + "".join(n.rjust(w) for n in nomes) + "   acerto"]
    for i, n in enumerate(nomes):
        tot = m[i].sum()
        ac = f"{m[i, i] / tot * 100:6.1f}%" if tot else "     —"
        linhas.append(n.ljust(16) + "".join(str(x).rjust(w) for x in m[i]) + "   " + ac)
    return "\n".join(linhas)


def falso_positivo_sintetico(classificador, n, semente):
    """O MESMO teste do bot.py --classificador: poses a mais de 25° de qualquer
    classe; conta as que saem como pose do jogo (não neutra) com confiança ≥ 0,85."""
    rng = random.Random(semente)
    altas = 0
    for _ in range(n):
        kp, cf = esqueleto_de(pose_longe_de_todas(rng), rng, ruido=3.0)
        classe, conf = classificador.prever(kp, cf)
        if classe not in (None, "neutra", NENHUMA) and conf >= CONF_ALTA:
            altas += 1
    return altas / n


def falso_positivo_em(previsoes, y_true):
    """Para dados reais: dos quadros gravados como 'nenhuma', quantos viram
    pose do jogo com confiança ≥ 0,85."""
    alvo = [(c, conf) for (c, conf), t in zip(previsoes, y_true) if t == NENHUMA]
    if not alvo:
        return None
    return sum(1 for c, conf in alvo if c not in (NENHUMA, "neutra") and conf >= CONF_ALTA) / len(alvo)


class _Embrulho:
    """Faz uma MLP recém-treinada responder como o ClassificadorMLP do jogo."""
    def __init__(self, modelo):
        self.c = P.ClassificadorMLP()
        self.c.modelo = modelo
        self.nome = self.c.nome

    def prever(self, kp, cf):
        return self.c.prever(kp, cf)


# ------------------------------------------------------------------ principal
def main():
    ap = argparse.ArgumentParser(description="Treina a MLP de poses")
    ap.add_argument("--dados", help="pasta com os .jsonl do coletar.py (sem isso: sintético)")
    ap.add_argument("--com-nenhuma", action="store_true",
                    help="sintético: inclui a 6ª classe 'nenhuma' (poses fora do jogo)")
    ap.add_argument("--pessoas", type=int, default=4, help="sintético: quantas pessoas")
    ap.add_argument("--por-classe", type=int, default=300, help="sintético: amostras por classe e pessoa")
    ap.add_argument("--semente", type=int, default=7)
    ap.add_argument("--saida", help="onde salvar o modelo (padrão depende da origem)")
    args = ap.parse_args()

    from sklearn.metrics import accuracy_score
    from sklearn.model_selection import train_test_split
    import joblib

    t0 = time.time()
    if args.dados:
        origem = f"gravações reais ({args.dados})"
        X, y, pessoas, cfs = carregar_gravacoes(args.dados)
        saida = Path(args.saida or AQUI / "mlp_poses.joblib")
    else:
        origem = "SINTÉTICO (bot.py) — testa o código, NÃO é resultado"
        X, y, pessoas, cfs = pessoas_sinteticas(args.pessoas, args.por_classe,
                                                args.com_nenhuma, args.semente)
        saida = Path(args.saida or AQUI / "mlp_poses_sintetico.joblib")

    classes = [c for c in P.CLASSES + [NENHUMA] if c in set(y)]
    rel = []                                       # linhas do relatório .md
    def dizer(s=""):
        print(s); rel.append(s)

    dizer(f"# Treino da MLP de poses — {time.strftime('%d/%m/%Y %H:%M')}")
    dizer()
    dizer(f"Origem: {origem}")
    contagem = Counter(y)
    dizer(f"Amostras: {len(y)} · pessoas: {len(set(pessoas))} ({', '.join(sorted(set(pessoas)))})")
    dizer("Por classe: " + " · ".join(f"{c} {contagem[c]}" for c in classes))
    if NENHUMA in contagem:
        dizer("Classe 'nenhuma' presente: a rede tem 6 classes. O documento entregue diz 5 — avisar o Igor.")
    pequenas = [c for c in classes if contagem[c] < 100]
    if pequenas:
        dizer(f"ATENÇÃO: poucas amostras em {', '.join(pequenas)} (< 100). Grave mais dessas.")

    regra = P.ClassificadorRegra()

    # 1) divisão aleatória estratificada
    dizer("\n## 1. Divisão aleatória (80% treino / 20% teste)\n")
    Xtr, Xte, ytr, yte, _, cfte = train_test_split(X, y, cfs, test_size=0.2, stratify=y,
                                                  random_state=args.semente)
    mlp = nova_mlp(args.semente).fit(Xtr, ytr)
    emb = _Embrulho(mlp)
    pred_mlp = prever_lote(emb, Xte, cfte)
    pred_regra = prever_lote(regra, Xte, cfte)
    ac_mlp = accuracy_score(yte, [c for c, _ in pred_mlp])
    ac_regra = accuracy_score(yte, [c for c, _ in pred_regra])
    dizer(f"Acurácia MLP:  {ac_mlp * 100:.1f}%")
    dizer(f"Acurácia regra geométrica no MESMO teste: {ac_regra * 100:.1f}%")
    dizer(f"(a regra não conhece 'nenhuma': nessa classe ela sempre erra)" if NENHUMA in classes else "")
    dizer("\nMatriz de confusão — MLP (linhas = pose real, colunas = o que a rede disse):\n")
    dizer("```\n" + tabela_matriz(matriz(yte, [c for c, _ in pred_mlp], classes), classes) + "\n```")
    dizer("\nMatriz de confusão — regra geométrica:\n")
    dizer("```\n" + tabela_matriz(matriz(yte, [c for c, _ in pred_regra], classes), classes) + "\n```")

    # 2) deixando uma pessoa inteira de fora
    if len(set(pessoas)) >= 2:
        dizer("\n## 2. Deixando uma pessoa inteira de fora (o caso da feira)\n")
        dizer("Treina com as outras pessoas e testa só na que ficou de fora.\n")
        dizer("| pessoa de fora | amostras | MLP | regra |")
        dizer("|---|---|---|---|")
        acs = []
        for p in sorted(set(pessoas)):
            fora = pessoas == p
            m = nova_mlp(args.semente).fit(X[~fora], y[~fora])
            pm = [c for c, _ in prever_lote(_Embrulho(m), X[fora], cfs[fora])]
            pr = [c for c, _ in prever_lote(regra, X[fora], cfs[fora])]
            a_m, a_r = accuracy_score(y[fora], pm), accuracy_score(y[fora], pr)
            acs.append((a_m, a_r))
            dizer(f"| {p} | {fora.sum()} | {a_m * 100:.1f}% | {a_r * 100:.1f}% |")
        dizer(f"| **média** | | **{np.mean([a for a, _ in acs]) * 100:.1f}%** | "
              f"**{np.mean([b for _, b in acs]) * 100:.1f}%** |")
    else:
        dizer("\n## 2. Pessoa de fora: precisa de 2+ pessoas gravadas. Ainda não dá para medir.")

    # 3) modelo final com tudo + falso positivo
    final = nova_mlp(args.semente).fit(X, y)
    dizer("\n## 3. Falso positivo (inventar pose onde não há)\n")
    dizer(f"Conta pose do jogo (não neutra) com confiança ≥ {CONF_ALTA}.\n")
    fp_regra = falso_positivo_sintetico(regra, 400, args.semente + 1)
    fp_mlp = falso_positivo_sintetico(_Embrulho(final), 400, args.semente + 1)
    dizer("| teste | MLP | regra |")
    dizer("|---|---|---|")
    dizer(f"| poses geradas a > 25° de qualquer classe (o teste do bot.py) | {fp_mlp * 100:.0f}% | {fp_regra * 100:.0f}% |")
    if args.dados and NENHUMA in contagem:
        fp_m = falso_positivo_em(pred_mlp, yte)
        fp_r = falso_positivo_em(pred_regra, yte)
        if fp_m is not None:
            dizer(f"| quadros gravados como 'nenhuma' (teste da seção 1) | {fp_m * 100:.0f}% | {fp_r * 100:.0f}% |")
    if not args.dados:
        dizer("\nLembrete: no sintético a primeira linha é o único teste de falso positivo,"
              " e mesmo ele usa o mesmo gerador. Vale só para conferir o código.")

    joblib.dump(final, saida)
    try:
        mostrar = saida.resolve().relative_to(RAIZ.resolve())
    except ValueError:                      # salvo fora do projeto
        mostrar = saida
    dizer(f"\nModelo final (treinado com todas as {len(y)} amostras) salvo em `{mostrar}`.")
    dizer("Rede: 34 → 32 → 16 → %d classes (ReLU, Adam, StandardScaler na entrada)." % len(classes))
    dizer(f"Tempo total: {time.time() - t0:.1f} s")
    if not args.dados:
        dizer("O jogo NÃO usa este arquivo: ele só carrega `jogo/mlp_poses.joblib`.")

    pasta = RAIZ / "registros" / "treino"
    pasta.mkdir(parents=True, exist_ok=True)
    nome = ("real" if args.dados else "sintetico") + time.strftime("-%Y%m%d-%H%M%S") + ".md"
    (pasta / nome).write_text("\n".join(rel) + "\n", encoding="utf-8")
    print(f"\nRelatório: registros/treino/{nome}")


if __name__ == "__main__":
    main()
