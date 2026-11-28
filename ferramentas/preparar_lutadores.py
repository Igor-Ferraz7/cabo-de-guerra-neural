"""
Prepara os retratos dos lutadores para a web.

    py -3.12 ferramentas\\preparar_lutadores.py

Lê de `arte-original/lutadores/` (fora do git) e escreve em `web/img/`:

| saída | tamanho | onde aparece |
|---|---|---|
| `<id>.webp` | 1000x1000 | o painel grande da seleção |
| `mini/<id>.webp` | 240x240 | os 14 ícones da grade e os avatares da partida |

**Por que existe o `mini`.** O ícone da grade tem ~50 px na tela, e são catorze
deles ao mesmo tempo. Usando o arquivo de 1000 px, o navegador decodifica 14
milhões de pixels só para desenhar miniaturas — e decodificação roda na mesma
linha de execução que a animação. Com o `mini` isso cai para 800 mil.

**Por que os originais ficam fora do repositório.** Eles são 4000x4000, cerca
de 5 MB cada, 70 MB no conjunto. Um 4000x4000 RGBA ocupa **64 MB de bitmap
descomprimido** na memória do navegador depois de decodificado; catorze deles
travam qualquer máquina. E, no git, 70 MB ficam no histórico para sempre.

O recorte do fundo é feito por preenchimento a partir das quinas, e só nos
arquivos listados em `RECORTAR` — os outros já vieram com o fundo recortado e
preenchê-los de novo só arriscaria comer parte do desenho.
"""
from pathlib import Path

from PIL import Image, ImageDraw

RAIZ = Path(__file__).parent.parent
ORIGEM = RAIZ / "arte-original" / "lutadores"
SAIDA = RAIZ / "web" / "img"
MINI = SAIDA / "mini"

GRANDE, PEQUENO = 1000, 240
QUALIDADE = 82

# O nome do arquivo tem de bater com o `id` em web/app.js. Quem salvar com
# outro nome entra aqui.
RENOMEAR = {"blindado dj": "blindado"}

# Só estes ainda têm fundo. Preencher os outros seria risco sem ganho.
RECORTAR = {"davi"}
TOLERANCIA = 40


def recortar_fundo(im):
    """Preenche o fundo a partir das quinas DE CIMA.

    Só de cima de propósito: em vários destes o personagem veste branco e a
    roupa encosta na borda de baixo. Partindo das quinas inferiores, o
    preenchimento entraria pela roupa e comeria metade do desenho.
    """
    im = im.convert("RGBA")
    L, A = im.size
    for x, y in ((1, 1), (L - 2, 1)):
        ImageDraw.floodfill(im, (x, y), (0, 0, 0, 0), thresh=TOLERANCIA)
    return im


def quinas_opacas(im):
    a = im.getchannel("A")
    L, A_ = im.size
    return sum(1 for xy in ((2, 2), (L - 3, 2), (2, A_ - 3), (L - 3, A_ - 3))
               if a.getpixel(xy) > 200)


def main():
    if not ORIGEM.is_dir():
        print(f"nao achei {ORIGEM}")
        print("Ponha os originais 4000x4000 la (a pasta fica fora do git).")
        return 1
    SAIDA.mkdir(parents=True, exist_ok=True)
    MINI.mkdir(parents=True, exist_ok=True)

    arqs = sorted(p for p in ORIGEM.iterdir()
                  if p.suffix.lower() in (".webp", ".png", ".jpg", ".jpeg"))
    if not arqs:
        print(f"nenhuma imagem em {ORIGEM}")
        return 1

    tot_g = tot_p = 0
    print(f"{'id':>12} {'grande KB':>10} {'mini KB':>8} {'quinas':>7}  obs")
    for p in arqs:
        nome = RENOMEAR.get(p.stem.lower(), p.stem.lower()).replace(" ", "")
        im = Image.open(p).convert("RGBA")
        obs = []
        if nome in RECORTAR:
            im = recortar_fundo(im)
            obs.append("fundo recortado")

        g = im.resize((GRANDE, GRANDE), Image.LANCZOS)
        cg = SAIDA / f"{nome}.webp"
        g.save(cg, quality=QUALIDADE, method=6)

        pq = im.resize((PEQUENO, PEQUENO), Image.LANCZOS)
        cp = MINI / f"{nome}.webp"
        pq.save(cp, quality=QUALIDADE, method=6)

        kg, kp = cg.stat().st_size / 1024, cp.stat().st_size / 1024
        tot_g += kg
        tot_p += kp
        q = quinas_opacas(g)
        if q:
            obs.append(f"{q} quina(s) opaca(s) - conferir")
        print(f"{nome:>12} {kg:>9.0f} {kp:>7.0f} {q:>7}  {', '.join(obs)}")

    print(f"{'TOTAL':>12} {tot_g:>9.0f} {tot_p:>7.0f} KB "
          f"({(tot_g + tot_p) / 1024:.1f} MB no total)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
