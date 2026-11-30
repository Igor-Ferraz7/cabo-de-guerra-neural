# Licenças de terceiros

## Ultralytics YOLO11 — AGPL-3.0

`jogo/yolo11n-pose.pt` e a biblioteca `ultralytics` são distribuídos sob a
**GNU Affero General Public License v3.0**.

A AGPL tem uma cláusula que a GPL comum não tem: ela alcança o **uso em rede**.
Se a aplicação for oferecida pela internet, o código-fonte completo do trabalho
tem de ficar disponível para quem a usa — não basta estar disponível para quem
roda localmente.

**Consequência prática para este projeto:** enquanto este repositório for
público e contiver o código completo, a exigência está atendida. Se o projeto
for hospedado publicamente a partir de um repositório **privado**, não estará.

Uso comercial sem abrir o código exige licença comercial da Ultralytics.
Este é um trabalho acadêmico sem fim comercial.

- Licença: <https://www.ultralytics.com/legal/agpl-3-0-software-license>
- Licenciamento comercial: <https://www.ultralytics.com/license>

## Conjunto COCO

A YOLO11-Pose foi pré-treinada no **Microsoft COCO**. O conjunto não é
redistribuído aqui; só os pesos resultantes, que seguem a licença acima.

## Fontes

### Bangers — SIL Open Font License 1.1

`web/fontes/Bangers.ttf`, obtida do repositório oficial do Google Fonts
(`ofl/bangers/`). A OFL permite uso, modificação e redistribuição, desde que a
fonte continue sob OFL e o aviso de copyright acompanhe os arquivos.

- <https://github.com/google/fonts/tree/main/ofl/bangers>

### Open Sans — SIL Open Font License 1.1

`web/fontes/OS-*.ttf` e `banner/fontes/OS-*.ttf`.

> **A conferir:** estes arquivos vieram do template do workshop, não do Google
> Fonts. A Open Sans está sob OFL 1.1 desde março de 2021; cópias anteriores
> circulavam sob Apache License 2.0. Se os arquivos tiverem vindo de uma cópia
> antiga, o aviso correto é o da Apache 2.0. Vale confirmar a origem antes de
> considerar este item fechado.

- <https://fonts.google.com/specimen/Open+Sans>

## Arte dos lutadores

`web/img/*.webp` — catorze retratos, trocados em 26/11. Substituíram os oito
personagens originais do protótipo "Punho de Nanquim".

> **Atenção, e isto mudou de 25 para 26/11:** vários destes retratos são
> **caricaturas de pessoas reais e identificáveis** — políticos, atletas,
> personalidades de TV e internet —, junto de personagens de ficção.
>
> Enquanto o projeto rodava só no notebook, isso não tinha consequência
> nenhuma. **Agora o repositório é público**, por causa da AGPL da Ultralytics,
> e o jogo vai ser apresentado num evento aberto. Caricatura de figura pública
> em trabalho acadêmico sem fim comercial costuma ser tolerada, mas é uma
> decisão consciente da equipe, não um detalhe.
>
> Dois pontos a ter resposta pronta na apresentação:
>
> 1. **como a arte foi produzida** (qual ferramenta, se foi gerada por IA);
> 2. **por que estes personagens** — inclusive a leitura que o público pode
>    fazer de duas figuras políticas em lados opostos de um cabo de guerra.

## Música — NENHUMA faixa está no repositório

A trilha é uma **playlist de três faixas**, tocadas em sequência e em laço:

| arquivo | faixa | origem |
|---|---|---|
| `web/musica/tema.mp4` | *Cool Jam (Arashi no Saxophone 3)* | **The King of Fighters '97** (SNK) |
| `web/musica/cool_jam_2.mp4` | *Cool Jam 2*, tema do Iori | **The King of Fighters '97** (SNK) |
| `web/musica/street_fighter.mp4` | *Guile Theme* | **Super Street Fighter II** (Capcom) |

As três são obra comercial de terceiro.

> **Por isso a pasta inteira está no `.gitignore`.** O repositório é
> **público** por obrigação da AGPL da Ultralytics, e subir faixa comercial
> num repositório público é redistribuí-la — coisa diferente de tocar música
> de fundo num trabalho acadêmico apresentado uma manhã.
>
> Os arquivos ficam no disco de quem monta o estande. O jogo procura por eles
> ao abrir; **faixa que não achar é saltada, e faltando todas ele roda
> inteiro, só sem música** (`web/fx/som.js`).
>
> Quem clonar o repositório não recebe nenhuma das três, e isso é proposital.

Se o professor pedir que o jogo rode igual em qualquer máquina sem nada a
copiar à mão, a saída é trocar por faixas livres (CC0 ou CC-BY) e só então
versioná-las aqui.

## Bordões dos lutadores — ESTÃO no repositório

`web/sons/bordoes/*.mp3` são trechos de até 4 s de vídeos de terceiros (TV,
entrevistas, filmes, memes do YouTube), um por lutador, tocados ao confirmar a
escolha e no face a face.

**Os 16 lutadores têm bordão desde 30/11.** Os dois que faltavam saíram de
Shorts do YouTube escolhidos pela Igor:

| lutador | origem | trecho |
|---|---|---|
| `vini` | `youtube.com/shorts/apx2h-uc9pw` | 3,44 s a 7,40 s do vídeo (3,96 s) |
| `lactea` | `youtube.com/shorts/LahN9bZvrtQ` | 0,40 s a 2,52 s do vídeo (2,12 s) |

**Os seis lutadores de 30/11 à noite**, também de vídeos escolhidos pela Igor:

| lutador | origem | trecho |
|---|---|---|
| `padrekelmom` | `youtube.com/shorts/RBkF65v1fCU` | 2,60 s a 6,20 s (3,60 s) |
| `williambonner` | `youtube.com/shorts/FYWXlqLCDJ4` | 0,30 s a 5,10 s (4,80 s) |
| `jojotodynho` | `youtube.com/watch?v=aWGPDOeB1yY` | 0,28 s a 3,76 s (3,48 s) |
| `dileira` | `youtube.com/shorts/5wpMq33cfBM` | 19,10 s a 23,10 s (4,00 s) |
| `neto` | `youtube.com/shorts/dBAEBSp5q2g` | 0,00 s a 3,60 s (3,60 s) |
| `gustavolima` | `youtube.com/shorts/rptfxOlPEik` | 0,00 s a 3,40 s (3,40 s) |

> **Ao contrário da música, estes estão versionados, por decisão da dupla em
> 29/11:** sem eles o jogo funciona, mas os lutadores não falam, e copiar a
> pasta à mão para cada máquina era um passo fácil de esquecer na feira.
>
> São trechos curtos usados numa paródia em trabalho acadêmico, mas continuam
> sendo obra de terceiros num repositório público. Se algum titular pedir, ou
> se o repositório continuar público depois da feira, o caminho é o mesmo da
> música: voltar `web/sons/bordoes/` para o `.gitignore` e apagar do
> histórico. Os downloads brutos (`originais/`) nunca entram.

## Template do banner

`banner/Banner_Workshop_IA_template.pdf` é o template oficial fornecido pelo
workshop. Está aqui só para o script conseguir regerar o PDF, e pertence aos
organizadores do evento.
