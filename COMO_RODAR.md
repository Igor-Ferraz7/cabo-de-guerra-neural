# Como rodar

## Uma vez só (instalação)

```powershell
py -3.12 -m pip install ultralytics fastapi "uvicorn[standard]" reportlab
```

> **Use `py -3.12`, não `python`.** Há quatro Pythons instalados nesta máquina
> (3.10, 3.11, 3.12 e 3.13) e o `python` do PowerShell não cai no 3.12. Se
> misturar, dá `ModuleNotFoundError: No module named 'cv2'` mesmo com tudo
> instalado. O `py -3.12` resolve sempre para o mesmo interpretador.

O modelo `jogo/yolo11n-pose.pt` já está baixado no repositório, então **não precisa
de internet para jogar** — importante para a feira na segunda.

## Jogar

```powershell
py -3.12 jogo\servidor.py
```

Depois abra **http://localhost:8000** no Chrome ou no Edge e permita o acesso à câmera.

Abre na **seleção de lutador**. Os jogadores escolhem com o corpo:

| Gesto | O que faz |
|---|---|
| Uma mão acima do ombro | troca de lutador (para o lado da mão levantada) |
| As duas mãos, segurando 1,2 s | confirma |

Confirmados os dois, a partida começa sozinha depois de 2 s.

Teclado, para quem opera o estande:

| Tecla | O que faz |
|---|---|
| `A` `D` + `F` | 1P move e confirma |
| `←` `→` + `Enter` | 2P move e confirma |
| `G` / `Backspace` | desfaz a confirmação do 1P / 2P |
| `R` | sorteia os dois e já começa (use quando a fila estiver grande) |
| `ESPAÇO` | recomeça a partida |
| `ESC` | volta para a seleção |
| `E` | modo ensaio: jogar sozinho |
| `P` | pausa |
| `C` | abre a configuração de câmera |
| `T` | tela cheia |

## Ver a rodada inteira sozinho

A rodada precisa de duas pessoas para andar. Sem ninguém por perto, aperte **`E`**.

Com **uma** pessoa no quadro, o jogo copia você para o outro lado e trata a cópia
como o 2P. A sua pose é fotografada no fim de **segure a pose**, e em **copie a
pose** você tem de reproduzi-la. Parado na mesma pose dá 100%; se mexer, cai.
Assim dá para percorrer todas as etapas e ver a vitória.

**`P`** pausa onde está — útil para olhar uma tela com calma ou tirar captura.

Com duas pessoas no quadro o modo ensaio não faz nada, então ele não estraga uma
partida de verdade. Mesmo assim, aparece **MODO ENSAIO** na tela o tempo todo:
desligue antes da feira.

## Escolher a câmera

Se o notebook tiver mais de uma webcam (a embutida e a USB, por exemplo), o
navegador escolhe uma sozinho e pode pegar a errada. Aperte **`C`** ou clique em
**CÂMERA** na tela de seleção: aparece a lista, e clicar troca na hora. A câmera
continua aparecendo atrás do painel, então dá para ver qual é qual.

A escolha fica gravada no navegador e volta sozinha na próxima vez. O painel
também mostra a **resolução e os quadros por segundo** que a câmera entregou —
confira isso na montagem de segunda.

Se a câmera escolhida estiver desligada quando o jogo abrir, ele cai na padrão
sem travar.

### Ajustar a imagem

No mesmo painel, abaixo da lista de câmeras:

| Controle | Observação |
|---|---|
| **Zoom digital** | 1× a 3×, funciona em qualquer câmera |
| **Enquadramento** | *Preencher* corta as bordas; *Quadro inteiro* mostra tudo, com tarja preta nas laterais se a câmera não for 16:9 |
| **Resolução** | troca reabre a câmera |
| Zoom, brilho, contraste, foco… | **só aparecem se a sua webcam permitir.** Cada câmera expõe um conjunto diferente |

Use **Quadro inteiro** se os pés estiverem saindo da imagem: a rodada Espelho
compara pernas e quadril, e o que não aparece não entra na conta.

Tudo fica gravado no navegador. **Restaurar padrões** limpa e reabre a câmera.

Opções úteis:

| Opção | Para quê |
|---|---|
| `--imgsz 640` | detecção melhor, mais lento (padrão é 480) |
| `--imgsz 384` | mais rápido num notebook fraco |
| `--model yolov8n-pose.pt` | se a aula usou YOLOv8 em vez de YOLO11 |
| `--porta 8001` | se a 8000 estiver ocupada |
| `--t-pose 8 --t-copia 10` | mais tempo ainda para montar e copiar a pose |

Ritmo da rodada Espelho, em segundos (padrão): `--t-prepara 4` · `--t-pose 6` ·
`--t-copia 8` · `--t-result 4`. Afine no ensaio de domingo: se a fila andar
devagar, baixe; se as pessoas estiverem correndo, suba.

**Barulho normal no terminal:** ao fechar a aba, o Windows solta
`ConnectionResetError: [WinError 10054]` com um traceback. É a forma como o
asyncio no Windows encerra o socket, não é erro do jogo. Pode ignorar.

## Tirar a captura para o banner

1. `T` para tela cheia (sem barra de navegador).
2. Os dois jogadores no quadro, de corpo inteiro.
3. Espere o estado **copiar a pose**, quando a tela mostra a pose-alvo e a
   porcentagem de semelhança — é o quadro que explica o jogo numa olhada.
4. `Win+Shift+S` → recorte a tela inteira → salve como
   `banner/figuras/figura2.png`.
5. Em `banner/build_banner.py`, deixe `USAR_CAPTURA_REAL = True` e gere o PDF.

Uma captura de 1920×1080 numa figura de ~10 cm no banner dá mais de 1000 dpi. Sobra.

## Arquitetura (a pergunta que o professor pode fazer)

```
NAVEGADOR                                SERVIDOR (Python)
  webcam  ──► exibe o vídeo a 30 fps
          └─► JPEG 480 px + timestamp ──► YOLO11-Pose ──► 17 pontos × 2 pessoas
                                                           │
              desenha esqueleto,  ◄──── JSON (pontos +  ◄──┘  regras do jogo
              corda e HUD                estado)              (semelhança por ângulos)
```

O vídeo **não** vai e volta pela rede: fica no navegador. Só os números trafegam.
Por isso a imagem continua fluida mesmo com o YOLO a 8–10 quadros por segundo.

Nenhuma imagem é gravada em disco em nenhum momento.

## O arquivo antigo

`jogo/jogo_prototipo.py` (versão OpenCV, janela do desktop) continua ali e
funcionando, como plano de retorno. A lógica de semelhança e a máquina de
estados do servidor são **as mesmas**, copiadas sem alteração.

## Registrar um teste

Aperte **`L`** (ou o botão em **REGISTRO DO TESTE**, no painel `C`). Dê um nome
antes, se quiser: ajuda a achar depois.

Ao parar, o jogo escreve dois arquivos em `registros/`:

| Arquivo | O que é |
|---|---|
| `*.md` | **relatório legível**, que aponta o que saiu fora do esperado |
| `*.jsonl` | um JSON por quadro, para análise em script |

Separados em `registros/real/` e `registros/simulado/`. Com o modo ensaio
ligado o teste entra como simulado automaticamente — os números de detecção
de um ensaio não valem como previsão para a feira.

**Nenhuma imagem é gravada.** O `.jsonl` guarda os 17 pontos de cada jogador,
não a imagem — o que permite reexecutar a partida fora do jogo e cabe em
alguns KB, ao contrário de um vídeo.

Os três primeiros quadros saem das contas: a primeira inferência do torch leva
3–4 segundos e não representa nada.

## Tutorial das rodadas

Antes de cada rodada aparece uma tela de instruções, com texto e desenho da
pose. **Tecla `I`** liga e desliga, e tem botão no painel `C`.

Ele **volta ligado sozinho a cada partida nova**, mesmo que você tenha
desligado na anterior — na feira, quem chega nunca viu o jogo. Desligue para
quem já jogou: economiza 24 segundos por partida.

As figuras são geradas das mesmas poses que o jogo reconhece. Se algum dia os
ângulos de `jogo/bot.py` mudarem, rode de novo para as instruções não ficarem
ensinando uma pose errada:

```powershell
py -3.12 jogo\figuras_tutorial.py
```

## Pular rodada (para conferir animação)

Ferramenta de **teste**: serve para ver as animações sem ter de jogar a partida
inteira com duas pessoas. As teclas valem em qualquer tela — da seleção, já
entram na partida. Os mesmos botões estão na configuração (`C`), aba **JOGO**.

| Tecla | O que faz |
|---|---|
| `1` `2` `3` | vai direto para o Faroeste, o Espelho ou o Polichinelo |
| `N` | próxima rodada |
| `0` | força o **K.O.** |

**Por que `0` existe, se `N` na última rodada já encerra.** Encerra, mas sem
ninguém ter pontuado a corda está em zero, e aí o fim é **EMPATE**, não K.O.
O `0` leva a corda até a ponta de um lado — que é o estado que o K.O.
representa — e encerra. Pela tecla ganha quem estiver na frente; pelos botões
do painel você escolhe o lado.

Cada rodada abre com o tutorial dela. Para ir direto à rodada, `I` desliga o
tutorial e pula o que estiver na tela.

## Som e animação

A camada de efeitos (`web/fx/`) entrou em 27/11. Ela é **opcional**: o jogo
funciona inteiro sem ela, porque o `app.js` só avisa o que aconteceu
(`window.FX?.emit`) e quem anima é a camada.

| Tecla | O que faz |
|---|---|
| `M` | liga e desliga o som (música **e** efeitos) |
| `C` | abre a configuração, onde fica a aba **ÁUDIO** |

## Trocar o bordão de um lutador

Precisa de `yt-dlp` (`py -3.12 -m pip install yt-dlp`) e `ffmpeg`, os dois já
instalados nesta máquina. **Pelo terminal de verdade, não pelo Claude:** o pip
dentro da ferramenta não chega ao disco.

**1. Baixar o áudio inteiro e as legendas** para `originais/`, que fica fora do
git. As legendas dizem onde está a frase:

```powershell
py -3.12 -m yt_dlp -x --audio-format mp3 --audio-quality 0 --write-auto-subs --sub-lang pt --convert-subs srt -P "C:\Users\igors\cabo-de-guerra-neural\web\sons\bordoes\originais" -o "ID.%(ext)s" "URL"
```

**2. Achar a pausa.** Não corte num número redondo: corte numa pausa, senão a
palavra fica partida. O `silencedetect` não serve em vídeo com música por
baixo — não há silêncio, há vale. O jeito que funcionou foi medir o envelope
de volume em janelas de 40 ms e procurar os vales.

**3. Cortar**, com fade nas duas pontas e o volume no nível dos outros
(**-20 dB de média**; os 14 antigos vão de -18,7 a -21,3):

```powershell
ffmpeg -y -ss INICIO -t DURACAO -i "web\sons\bordoes\originais\ID.mp3" -af "afade=t=in:st=0:d=0.06,afade=t=out:st=FIM,d=0.20,volume=GANHOdB" -ar 44100 -ac 2 -b:a 128k "web\sons\bordoes\ID.mp3"
```

Para descobrir o ganho: corte primeiro sem `volume=`, meça com
`ffmpeg -i arquivo.mp3 -filter:a volumedetect -f null -` e aplique a diferença
até -20 dB.

> **O teto é 4 s, não 5.** `MAX_BORDAO_MS` corta em 4 s, e a espera de 5 s
> antes do Versus foi escolhida para um bordão de 4 s caber. Um arquivo mais
> longo é cortado no meio da palavra pelo próprio código.

## Enquadramento: os PÉS têm de aparecer

Medido na gravação de 30/11: em **48,7% dos quadros os dois tornozelos estavam
fora da imagem**, grudados na borda de baixo. Quando isso acontece o YOLO não
vê as pernas, chuta, e o chute é simétrico — é daí que vem o esqueleto
"levantando as duas pernas juntas num ângulo esquisito".

Na montagem, antes de qualquer outra coisa: abra a configuração (`C`), olhe a
câmera e **recue até os pés dos dois jogadores entrarem no quadro**. É o ajuste
de maior retorno do estande, e não custa nada.

> O que o modelo **não** faz, por mais bem enquadrado que esteja: braço
> cruzado. Na gravação inteira ele não cruzou os braços uma única vez — ele
> atribui cada pulso ao lado mais provável, e aí o esquerdo vira o direito.
> Nenhuma das cinco poses que o jogo pede cruza os braços; o problema só
> aparece se um jogador inventar uma pose cruzada no Espelho.

## Modo TV — ligue no estande

Aperte **`V`** (ou o botão no topo da aba **JOGO** da configuração). O texto do
tutorial, das instruções e dos chips de rodada cresce ~40%, para ler de 3 m.
A escolha fica gravada neste navegador.

Não é automático de propósito: **o navegador não sabe que a tela é uma TV**.
Uma TV de 1080p e um monitor de 1080p são a mesma tela para o CSS, e o que
muda é a distância de quem lê — isso nenhuma media query mede.

> O painel do lutador encolhe um pouco (36vh → 30vh) para o texto maior caber.
> É de propósito: medido a 1920x1080, sem isso o painel saía da área dele.

## A música

**A playlist é a pasta `web/musica/`.** O que estiver lá dentro toca, em
sequência e em laço, **na ordem do nome do arquivo**. Hoje:

1. `01-cool-jam.mp4`
2. `02-cool-jam-2-iori.mp4`
3. `03-guile-theme.mp4`

**Para pôr uma música nova: copie o arquivo para a pasta e aperte RELER PASTA**
na aba ÁUDIO. Não precisa mexer em código nem reiniciar o servidor. O número na
frente do nome é o que manda na ordem; o nome que aparece no painel sai do
arquivo, sem o número.

Cada partida que começa **pula para a faixa seguinte** — num estande que roda a
manhã inteira, a mesma música abrindo todas as partidas cansa quem fica por
perto. Quando a última acaba, volta para a primeira. **Nenhuma vai no repositório**
(são faixas comerciais e o repositório é público — ver `LICENCAS.md`): quem
monta o estande copia a pasta `web/musica/` à mão. **Faixa que faltar é
saltada**; faltando todas, o jogo roda inteiro, só sem música.

Na aba **ÁUDIO** da configuração: volume da música e dos efeitos separados, o
nome da faixa que está tocando e um botão **PRÓXIMA FAIXA**.

## Como se escolhe o lutador

### Pelo corpo: a alavanca do antebraço

O braço vira uma alavanca de fliperama. **O braço fica parado na horizontal**,
apontando para fora, e só o **antebraço** gira em volta do cotovelo:

| antebraço | o que faz |
|---|---|
| **em pé** | neutro — é daqui que a alavanca dispara |
| **aberto para fora** (o mais perto de 180° que der) | próximo lutador à direita |
| **descido na direção do corpo** | próximo à esquerda |

Depois de disparar, **volte ao neutro** para trocar de novo. Segurando a
alavanca no canto ela repete sozinha, mas só depois de 600 ms — assim um
movimento único não vira dois lutadores.

Vale **qualquer um dos braços**. Confirmar continua sendo **as duas mãos
acima do ombro**, seguradas.

> Repare que a postura armada já deixa a mão acima do ombro. Armar os **dois**
> braços ao mesmo tempo começa a barra de confirmação — para dirigir, use um
> braço só.

### Pelo controle de Xbox

Ligue o controle e **aperte qualquer botão nele**: o navegador só o enxerga
depois disso.

| | na seleção | na partida |
|---|---|---|
| D-pad ou analógico | troca de lutador | — |
| **A** | confirma | — |
| **B** | desfaz | volta para a seleção |
| **Start** | trava os dois e começa | recomeça |
| **Back** | — | volta para a seleção |
| **Y** | abre a configuração | — |

Com **dois controles**, o primeiro é o 1P e o segundo é o 2P. Com **um só**,
ele comanda quem ainda não travou — dá para rodar o estande com um controle.

### Bordões dos lutadores

Cada lutador fala ao ser **travado**, e a música abaixa enquanto ele fala.
Fala **um de cada vez**: o face a face não dispara bordão nenhum.

Depois que o 2P trava, o jogo **espera 5 s** antes de entrar no Versus, com
contagem regressiva abaixo do VS. Como os arquivos têm 4 s e a fala começa
250 ms depois da trava, ela termina inteira antes do Versus. O número é
`T_ESPERA_2P`, no topo de `web/app.js`.

`lactea` e `vini` ainda não têm arquivo de bordão: ficam mudos, sem quebrar
nada.

### Música tema

A música toca **em laço**, na seleção e na partida, sem reiniciar na troca de
tela — é a mesma página, e recomeçar a faixa a cada visitante daria um pulo
audível.

O arquivo é `web/musica/tema.mp4` e **não está no git** (é faixa comercial, e o
repositório é público — ver `LICENCAS.md`). Quem for montar o estande copia o
arquivo a mão para essa pasta. **Sem o arquivo o jogo roda inteiro, só sem
música**, e a aba ÁUDIO diz isso em vez de dar erro.

Música e efeitos têm **volumes separados**, na aba ÁUDIO: a música fica alta no
estande vazio, chamando gente, e baixa quando alguém está jogando, sem levar os
efeitos junto. Os dois volumes ficam gravados no navegador.


**Se aparecer `SOM: APERTE T` no canto**, o navegador ainda não liberou o
áudio. Ele só libera depois de um clique ou uma tecla, e aqui a seleção é feita
pelo **corpo** — dá para abrir o jogo e nunca tocar no teclado. O `T` de tela
cheia, que quem monta o estande já aperta, resolve.

Os sons são gerados, não baixados. Para reajustar algum, mude o número em
`ferramentas/gerar_sons.py` e rode:

```powershell
py -3.12 ferramentas\gerar_sons.py
```

**O sinal do Faroeste não tem som, de propósito.** O tempo de reação é medido a
partir do quadro em que o sinal aparece, e o cérebro reage a som antes de
imagem. Som ali mudaria o que está sendo medido, e o barulho do salão deixaria
a disputa injusta.

### Conferir uma animação quadro a quadro

Com o servidor de pé, abra **<http://localhost:8000/estudio.html?folha=troca>**.
Ele monta a seleção sem câmera e sem partida, numa grade em que cada cópia está
parada num instante diferente. A página inteira já é a folha de contato.

| URL | O que mostra |
|---|---|
| `estudio.html?folha=troca` | a troca rápida em 7 instantes |
| `estudio.html?folha=troca&t=0,0.04,0.08,0.12` | só os instantes pedidos |
| `estudio.html?cena=troca&t=0.04` | uma cena só, grande |
| `...&dir=-1` | a troca no sentido contrário |

> **Com o painel do navegador escondido o `requestAnimationFrame` para**, o GSAP
> congela e parece que nada anima. Antes de concluir que uma animação quebrou,
> confira se a janela está à vista.

As cenas prontas no estúdio:

| URL | Cena |
|---|---|
| `?folha=troca` | troca rápida (3.1) |
| `?folha=revelacao` | revelação completa (3.2) |
| `?folha=carga` | carga da confirmação (3.3) — por `k`, de 0 a 1 |
| `?folha=trava` | confirmação (3.4) |
| `?folha=destrava` | desfazer a confirmação (3.5) |
| `?folha=vinheta` | entrada na partida (4) — tela inteira, em 3 colunas |
