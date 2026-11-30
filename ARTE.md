# Direção de arte — Cabo de Guerra Neural

Documento único da identidade visual e das ideias de arte. Serve para nada se
perder em conversa. Dividido em **o que está decidido** (não rediscutir sem
motivo) e **o que está aberto**.

---

# 1. A regra que manda em todas as outras

A **Figura 2 do banner já foi enviada** ao professor. Ela mostra a partida com a
câmera, os dois esqueletos coloridos, a corda no topo, o painel central e a
trilha das três rodadas no pé.

Na segunda ele vai comparar o banner com a tela. Portanto:

- **Polir, animar e melhorar a arte:** sim. Lê como "versão mais acabada".
- **Refazer o layout ou trocar a paleta:** não. Lê como "outro programa".
- **A câmera com os esqueletos continua visível durante a partida.** Se a arte
  esconder o vídeo e colocar bonecos no lugar, a figura do banner deixa de
  corresponder — e o professor perde a evidência de que o YOLO está rodando.
  Arte entra **ao lado** do vídeo, não **no lugar** dele.

---

# 2. Decidido

## 2.1 Identidade: "Punho de Nanquim"

Arcade de luta dos anos 90 impresso em papel de HQ.

| Elemento | Valor |
|---|---|
| Tinta (fundo) | `#121015` |
| Papel (texto claro) | `#fff8e7` |
| Jogador 1 | `#f5c542` amarelo |
| Jogador 2 | `#ec5ca0` rosa |
| Destaque / cartaz | `#ffe14d` |
| Ciano (fantasma) | `#00e5ff` |
| Magenta (fantasma) | `#ff2d8a` |

As cores dos jogadores são **as mesmas da Figura 1 do banner**. Não mudam.

**Tipografia:** `Bangers` nos letreiros, `Open Sans` no texto corrido. As duas
locais em `web/fontes/`, sem depender de internet.

**Tratamento dos letreiros** (classe `.grito`): contorno escuro + fantasma ciano
à esquerda e magenta à direita + sombra dura. Tudo em `em`, para o efeito
encolher junto com a fonte.

**Texturas:** retícula de meio-tom, raios girando em `repeating-conic-gradient`,
placas tortas (`skew`) com borda preta grossa e sombra dura sem desfoque.

> A retícula fica **entre o vídeo e o canvas**. Por cima do canvas ela picota o
> esqueleto.

## 2.2 Esqueleto

Tronco preenchido translúcido, coluna, pescoço, mãos e pés como bolinhas
cheias, articulações marcadas em branco com anel preto. Traçado em duas
passadas: preto grosso por baixo, cor por cima — é o que dá o aspecto de
nanquim.

Cabeça medida **e centrada pelas orelhas** (raio 0,60 × distância entre
orelhas); olhos como alternativa quando o YOLO perde as orelhas, de perto.

## 2.3 Lutadores

Catorze retratos em `web/img/`, trocados em 26/11. Substituíram os oito
originais do protótipo "Punho de Nanquim".

| id | Nome | Etiqueta | Estilo | Cor |
|---|---|---|---|---|
| blindado | Blindado DJ | Paredão de som | Passinho blindado | `#d4a017` |
| bolsonaro | Bolsonaro | Arquibancada | Marcha batida | `#2fa84f` |
| davi | Davi Brito | Casa mais vigiada | Jogo de cintura | `#ff7a1a` |
| katniss | Katniss | Distrito 12 | Arco e flecha | `#5d6d7e` |
| lactea | Láctea | Academia 24 horas | Supino sorridente | `#19c3b2` |
| lula | Lula | Torno mecânico | Queda de braço | `#e8322b` |
| poze | MC Poze do Rodo | Baile do Rodo | Corre de grau | `#c9ccd3` |
| michael | Michael Scott | Escritório de papel | Abraço corporativo | `#2f6bff` |
| neymar | Neymar Jr | Beira do gramado | Drible e cai | `#ffd400` |
| mentalista | O Mentalista | Sala de interrogatório | Leitura de corpo | `#4aa8ff` |
| pastor | Pastor Mirim | Púlpito | Oração em pé | `#1f7a8c` |
| rumpel | Rumpelstiltskin | Pântano de Shrek | Contrato rasteiro | `#7ac943` |
| vini | Vini Jr | Ponta esquerda | Pedalada | `#8a3ffc` |
| virginia | Virgínia | Live das 20h | Dancinha de corte | `#ff2d8a` |
| elon | Elon Musk | Rumo a Marte | Foguete reutilizável | `#a3542a` |
| jacare | Rela no Jacaré | Beira da lagoa | Passinho de rabo | `#556b2f` |
| padrekelmom | Padre Kelmom | Sermão sem corte | Bênção de cotovelo | `#6b08b2` |
| williambonner | William Bonner | Bancada das 20h30 | Boa noite de pé | `#0808b2` |
| jojotodynho | Jojo Todynho | Cozinha do baile | Grito de guerra | `#f248f2` |
| dileira | Dileira | Mesa de bar | Beija, mata ou casa | `#b2086b` |
| neto | Craque Neto | Mesa redonda | Berro de arquibancada | `#d5f248` |
| gustavolima | Gusttavo Lima | Palco do sertanejo | Embalo de embaixador | `#48f281` |

**Os seis últimos entraram em 30/11** e as cores deles foram **calculadas, não
escolhidas a olho**: um script pegou as 16 que já existiam e, de um leque de
matizes, separou as 6 mais distantes de todas elas e umas das outras — a menor
distância ficou em 83 (RGB), contra 122 da melhor. A tabela acima é a razão de
isso importar: a cor pinta o painel inteiro.

**A galeria passou a ter 2 fileiras de 11**, e não uma terceira fileira. O que
sobrava na tela era *largura*: a grade estava limitada a `98vmin`, que numa
tela 16:9 é a altura, e usava 55% da largura. Com o teto em `132vmin` cabem 22
com o ícone do mesmo tamanho que tinha com 16.

**Elon e Rela no Jacaré entraram em 29/11** (Gabriel), gerados no Gemini com os
retratos acima como referência de estilo. Vieram em fundo branco; o recorte foi
por regiões quase brancas ligadas à borda ou grandes (o miolo da cauda do jacaré
não encosta em quina nenhuma), mantendo olho e dente. Os PNG já recortados estão
em `arte-original/lutadores/`, então o `preparar_lutadores.py` refaz igual. Com 16
lutadores a galeria passou para **duas fileiras de 8**.

**As 14 cores são espalhadas de propósito** pelo círculo cromático, porque elas
pintam o painel da seleção, a faixa de vez e o cartaz de vitória. Duas cores
parecidas fariam dois lutadores diferentes parecerem o mesmo de longe.

**O campo "etiqueta" não é biografia.** É uma piada curta. Vários destes são
caricaturas de pessoas reais, e afirmar cidade ou data de nascimento num
repositório público seria arriscar errar um fato sobre alguém de verdade.

## 2.3.1 Preparo dos retratos (refeito em 28/11)

Os originais chegaram em **4000x4000, ~5 MB cada, 70 MB no conjunto**. Isso
derrubava a tela de seleção, e o motivo não é a banda: um 4000x4000 RGBA ocupa
**64 MB de bitmap descomprimido** na memória do navegador depois de
decodificado, e a decodificação roda na mesma linha de execução que a animação.
Catorze deles travam qualquer máquina.

```powershell
py -3.12 ferramentas\preparar_lutadores.py
```

Lê de `arte-original/lutadores/` e escreve duas saídas:

| saída | tamanho | onde aparece |
|---|---|---|
| `web/img/<id>.webp` | 1000x1000 | o painel grande, o close da revelação, a vinheta |
| `web/img/mini/<id>.webp` | 240x240 | os 14 ícones da grade, os avatares da corda, os cartazes |

**O `mini` existe porque o ícone tem ~50 px na tela e são catorze ao mesmo
tempo.** Com o arquivo de 1000 px, só para desenhar as miniaturas o navegador
decodificava 14 milhões de pixels; agora são 800 mil.

**Os originais ficam fora do git** (`arte-original/`, no `.gitignore`). 70 MB
entram no histórico para sempre e não saem mais.

Resultado: de **70 MB para 1,2 MB**. A página inteira da seleção carrega 2 MB.

Dois defeitos corrigidos junto: o arquivo do Blindado veio como
`Blindado DJ.webp`, com espaço e maiúsculas, e o `app.js` pede
`img/blindado.webp` — **aquele retrato estava dando 404**. E o `davi` era o
único que ainda tinha fundo branco; o recorte dele é feito só pelas **quinas de
cima**, porque ele veste branco e a roupa encosta na borda de baixo — partindo
dali, o preenchimento comeria a camisa.

**Preparo da arte** (versão de 26/11, mantida como registro):

- redimensionadas para 1000×1000 — o maior uso na tela tem ~500 px de altura;
- **fundo cinza recortado para transparente**, por preenchimento a partir das
  quatro quinas com tolerância 38. Preenchendo só a partir da borda, cinza
  *dentro* do desenho (roupa, sombra) não some. Sem isso aparecia um retângulo
  cinza colado por cima do painel colorido;
- 991 KB no total, contra 5,3 MB dos JPEG.

**As artes são quadradas**, ao contrário das antigas, que eram retrato. Por
isso `.quadro .fig` usa `height: 100%` e não 108%: com 108% o topo saía
cortado — chapéu, mão levantada, cabelo.

**Galeria em duas fileiras de 7.** Em fileira única, 14 retratos ficariam com
~6,5vmin de largura cada, e ninguém reconheceria o personagem a 2,5 m da tela.
A troca por gesto passou de 420 ms para **320 ms** por passo: atravessar 14 a
420 ms levaria 5,9 s de braço levantado.

## 2.3.2 Esconder o corte reto dos retratos — tentado e recusado (30/11)

Vários retratos têm o personagem cortado por uma **linha vertical reta**, e o
`drop-shadow` ainda desenha um contorno em cima dela. Duas tentativas de
esconder isso foram feitas e **as duas foram recusadas ao serem vistas na
tela**. O código saiu inteiro; fica o registro para não voltarem iguais.

1. **Janela adaptativa.** O personagem só dentro de uma faixa inclinada no
   meio do painel, o resto escurecido, nome correndo atrás — os slots do
   2XKO. **A faixa é medida em altura do painel e o personagem não é**, então
   ela passava por cima de ombro e braço. Trocava um corte reto por outro, em
   lugar pior. Para tentar de novo seria preciso alinhar a faixa ao **corpo**,
   não ao painel — ou seja, medir onde o corpo está, não só onde a imagem
   acaba.
2. **Esmaecido no próprio corte.** Uma passagem de ~7% da largura do retrato
   exatamente onde a imagem corta. Não cortava nada a mais, mas também não
   agradou.

**Decisão: fica como está, com o corte à mostra.** O conserto de verdade é
arte nova nos retratos cujo corte fica longe da borda da imagem — medidos:
`neymar` (0,229 e 0,646 da largura), `jacaré` (0,071 e 0,654) e `elon` (0,037
e 0,875). Nos outros treze o corte está na borda ou perto dela.

## 2.3.3 O cartão da seleção (30/11)

> **A estática de TV dos ícones da grade saiu em 30/11.** Eram dois quadros de
> ruído no ícone de destino a cada troca. Com 22 lutadores e a troca a cada
> 320 ms ela passou a ficar **presa** em vários ícones ao mesmo tempo — a
> timeline liga o ruído em t=0 e desliga em t=80 ms, e uma troca que começasse
> antes disso deixava o anterior ligado. 80 ms num ícone de 145 px não paga o
> conserto: quem olha para a grade está procurando um rosto.


Dentro do cartão (`.quadro`), de baixo para cima:

| camada | o que é |
|---|---|
| `.raios` + `.retic` | o fundo: raios girando e retícula de meio-tom |
| `.escuro` | **35% de preto** chapado — escurece o fundo e **só o fundo** |
| `.fita` | o nome do lutador correndo em letras vazadas |
| `.fig` | o personagem |
| `.tag` + `.placa` | a etiqueta 1P/2P e a placa do nome |

> **O escurecimento é uma camada por baixo do personagem, não um filtro no
> cartão.** Um filtro apagaria os dois juntos; a camada deixa o personagem no
> brilho original e só derruba o fundo. Se 35% ficar claro ou escuro demais, o
> valor é `#00000059` em `.quadro .escuro`.

> **A fita mora fora da `.fig`.** A `.fig` do 2P leva `scale: -1 1`; o texto
> sairia espelhado se estivesse dentro dela. É textura, não informação — o
> nome já está na placa —, então o traço é fino e quase transparente
> (`#ffffff38`). Se competir com o rosto, baixe esse alfa.

Para conferir: `estudio.html?folha=cartao` e `?folha=cartao&lado=1`.

## 2.4 Cursores

`web/cursores/nanquim.svg` (seta) em toda a tela, `mao.svg` (mão apontando) no
que é clicável. SVG 32×32 — acima disso o sistema pode ignorar. Comparação em
`web/cursores.html`.

## 2.5 Cartazes de HQ

Overlay que entra batendo e some sozinho.

| Momento | Conteúdo | Fundo |
|---|---|---|
| Entra na partida | `RODADA 2` / `ESPELHO` | tela cheia amarela |
| Fim de turno | `+2` / `PARA MARA` | faixa na cor do personagem |
| Fim da partida | `K.O.!` e depois `NOME` / `VENCEU!` | tela cheia, magenta e depois a cor do personagem |

Quem marcou vem do servidor em `jogo.ultimo_ponto`.

---

# 3. Aberto — ideias de arte, por ordem de retorno

## 3.1 Os lutadores puxando a corda  ⟵ maior salto

Hoje a corda é uma barra de interface. Com os personagens de corpo inteiro nas
duas pontas, **puxando**, aquilo vira cena — e fica visível a partida inteira,
não um segundo e meio como os cartazes.

- **8 desenhos**, um por lutador, corpo inteiro, de perfil, puxando corda.
- O do lado direito pode ser o mesmo espelhado.
- Inclinação reagindo a quem está ganhando: quem perde é arrastado.
- Precisa caber na faixa da corda sem cobrir o vídeo.

## 3.2 Ilustração de K.O. e de vitória

Substitui o retrato recortado nos cartazes de fim de partida por uma ilustração
de pose vitoriosa. 8 desenhos, ou 1 genérico se o tempo apertar.

## 3.3 Cartões de abertura das rodadas

Arte de fundo para `RODADA 1 · FAROESTE` e `RODADA 3 · POLICHINELO`, nos moldes
do cartaz que já existe.

## 3.4 Animação que não precisa de arte nenhuma  ⟵ melhor custo-benefício

**Retorno ao vivo da semelhança** durante "copie a pose": o esqueleto engrossa e
brilha conforme a nota sobe, com a cor indo do cinza ao dourado.

Torna a rede neural **visível**, que é o argumento do trabalho, e faz o visitante
querer tentar de novo. Zero imagens geradas.

## 3.5 Outras animações

- Transição entre seleção e partida (hoje é corte seco).
- Corda com inércia e tremor quando o nó se aproxima da ponta.
- Partículas de impacto no K.O.

---

# 4. Gerar arte com o Nano Banana

**Consistência é mais importante que qualidade individual.** Oito desenhos bons
em estilos diferentes ficam piores que oito medianos no mesmo estilo.

Fixar em todos os pedidos:

- traço de tinta preta, preenchimento chapado, sem sombreado realista;
- fundo branco liso, para recortar;
- mesmo enquadramento dentro da série (todos busto, ou todos corpo inteiro);
- mesma direção de luz e mesma espessura de linha;
- a cor do personagem na tabela 2.3 aparecendo na roupa.

Gerar **a série inteira de uma vez**, não um por dia.

## 4.1 As texturas de nanquim — feitas, convertidas e ligadas (27/11)

Sete imagens geradas no Gemini entraram no projeto. **Os originais ficam fora
do repositório**; só o resultado da conversão é versionado, em `web/arte/`:

| arquivo | origem | como o CSS usa |
|---|---|---|
| `varrida1/2/3.png` | 3 pinceladas diagonais | **máscara** da varrida da trava e da revelação |
| `mancha1/2.png` | 2 respingos de impacto | **máscara** da mancha atrás do carimbo `PRONTO!` |
| `hachura.webp` | linhas a 45° | o quadro cinza da revelação, em `multiply` |
| `papel.webp` | grão de papel de HQ | véu sobre a tela de seleção, em `multiply` |
| `mancha3.png` | respingo com direção | entra no rodízio dos respingos de impacto |
| `mancha4.png` | borrão denso, poucas pontas | **fundo do carimbo `PRONTO!`** |
| `rasgo1.png` | borda rasgada | a cortina da vinheta, que antes tinha borda reta |

**A mancha4 é a única que serve de fundo para o carimbo.** As outras três são
explosões, e explosão tem o centro ralo: as letras creme do `PRONTO!` caíam em
cima de furos e sumiam a 2,5 m. As explosões ficaram para o **respingo do
golpe**, que entra preto junto com o flash branco da trava — nanquim sobre
branco é o contraste mais forte que a identidade tem.

**A cortina da vinheta usa duas camadas de máscara somadas**, não a arte
esticada: a esquerda é um retângulo opaco e só a faixa da direita carrega a
borda rasgada. Esticada sobre a cortina inteira, a parte preta da arte não
chegaria à outra ponta da tela e sobraria uma fresta **no exato instante da
troca de tela** — que é o único momento em que a cortina precisa ser opaca.
As duas camadas se sobrepõem de propósito (36% + 68% = 104%): encostadas
exatamente, sobrava uma costura de subpixel na emenda.

**A ideia que faz as três varridas servirem para os catorze lutadores:** elas
entram como `mask-image`, não como `background-image`. O CSS pinta um retângulo
com a cor do lutador e a arte **recorta a forma**. Uma pincelada, catorze cores,
nenhum arquivo a mais. A escolha de qual das três é feita na montagem da cena,
pelo índice do lutador, para a trava não sair idêntica todas as vezes.

Converter é um comando, e dá para repetir quando houver arte nova:

```powershell
py -3.12 ferramentas\preparar_arte.py <pasta-com-os-originais>
```

O script inverte a luminância para virar alfa (tinta preta → opaco, papel branco
→ transparente) e grava em **LA**, não RGBA: numa máscara só o alfa conta, e
guardar três canais de cor idênticos dobrava o arquivo. Total: **727 KB**.

> **Armadilha, e ela vale para qualquer camada nova:** o GSAP, ao animar
> `scale`, reescreve a propriedade `transform` e **engole o `translate` do
> CSS**. As camadas centradas por `translate: -50% -50%` iam parar fora do
> painel assim que recebiam escala. Centre por geometria — `left`, `top`,
> `width`, `height` —, nunca por `translate`, em qualquer elemento que a
> timeline vá escalar.

**O que isto aposentou:** a hachura em `repeating-linear-gradient` e a faixa em
gradiente linear, que eram substitutos enquanto não havia arte. O gradiente era
uma barra; agora é uma pincelada com falha de pincel e respingo na ponta.

**O papel só aparece na seleção.** A regra da seção 1 diz que nada cobre o vídeo
da partida — é a prova de que o YOLO está rodando. A regra do CSS é
`body.selecionando::after`, e a classe some ao entrar na partida.

> **Pendência registrada no `LICENCAS.md`:** anotar como a arte foi produzida.
> É pergunta provável na apresentação, e a condição de uso de cada ferramenta é
> diferente.

---

# 5. Onde a arte entra no cronograma

Arte e animação ficam **depois** das três rodadas e da MLP, que são o que o
banner afirma. É a parte que dá para cortar sem quebrar promessa.

A exceção é a **3.4**, que não depende de arte e pode entrar a qualquer momento.
