# Cabo de Guerra Neural — contexto do projeto

Projeto de faculdade (disciplina de redes neurais) para o **5º Workshop de Trabalhos de Inteligência Artificial** da UniRV / FASOFT. Equipe de duas pessoas.

## Prazos

| O quê | Quando |
|---|---|
| Enviar o **PDF do banner** completamente pronto | **Quinta, 26/11/2026, de manhã** |
| Apresentação no workshop (formato feira) | **Segunda, 30/11/2026** |

O banner é enviado **antes** de o jogo estar completo. Por isso ele só pode afirmar o que já existe ou o que com certeza estará pronto até segunda.

## Como trabalhar comigo (preferências da usuária)

- Responda em **português**, de forma direta e concisa.
- **Não concorde por padrão.** Teste as ideias, aponte furos e premissas fracas primeiro. Concorde só depois de testar, e sem bajulação. Mas não seja cínico nem invente obstáculos.
- **Não comece a implementar sem pedido.** Quando eu pedir um plano, entregue o plano. Pergunte antes de escrever código ou gerar arquivos que eu não pedi.
- Nunca invente resultados, números ou testes que não aconteceram.

## O projeto

Jogo interativo em que **duas pessoas disputam um cabo de guerra virtual usando o próprio corpo** diante de uma webcam. Cada rodada vencida puxa a corda para o lado do vencedor. Vence quem levar a corda até a sua ponta.

**Rodadas:**
1. **Faroeste:** ao sinal na tela, quem fizer a pose de "saque" primeiro vence. Mede o tempo de reação em ms e detecta quem sacou antes do sinal (queimou a largada, perde pontos).
2. **Espelho:** um jogador faz uma pose e o outro tem alguns segundos para copiar. A semelhança define quantos passos a corda anda. Depois os papéis trocam.
3. **Polichinelo (final, vale o dobro):** 10 segundos. Cada polichinelo bem feito, validado pela rede, puxa 1 passo.

**Onde estão as redes neurais (pergunta que o professor vai fazer):**
- **YOLO-Pose** (pré-treinada no COCO): detecta os dois jogadores e os 17 pontos do corpo. É a rede que o professor mais trabalhou em aula.
- **Classificador de poses (MLP), treinado pela equipe** com gravações próprias: reconhece as poses (neutra, Y, T, saque, braços abertos). Uma única rede alimenta as três rodadas. Esse é o diferencial do projeto e **precisa existir até segunda**, porque o banner afirma isso.

**Restrições do formato feira** (o que guiou a escolha do tema):
- Qualquer visitante testa em 30 s a 2 min e vai embora.
- O ambiente é barulhento, então **nada depende de áudio**.
- Pouco equipamento: notebook + webcam (+ TV ou monitor, tripé, fita no chão).
- **Nenhuma imagem é gravada** (está escrito no banner).
- Espaço: duas pessoas de corpo inteiro lado a lado, uns 3 m de largura e 2,5 m de distância da câmera.

**Por que este tema:** ele mesclou três ideias de que gostamos (Faroeste, Espelho e Cabo de Guerra) num só jogo com a mesma base técnica. Outros temas da sala já usam YOLO (assistência visual, inglês com YOLO-World, capacete) e LSTM (Libras, símbolos no ar). O diferencial aqui é a rede treinada por nós e o jogo para duas pessoas.

## Estado atual

| Item | Situação |
|---|---|
| Música | **Playlist de 3 faixas** em `web/musica/` (fora do git): `tema.mp4`, `cool_jam_2.mp4`, `street_fighter.mp4`. Tecla do painel: aba ÁUDIO. |
| Modo TV | Tecla `V` ou botão na aba JOGO. **Ligar no estande.** |
| `jogo/servidor.py` + `web/` | **Versão atual.** Seleção de lutador + as **três rodadas** no navegador (YOLO-Pose no Python, interface em HTML/Canvas). **Já rodou com webcam real e duas pessoas** (25/11): é de onde saem os 8,5–9,4 FPS e a captura `banner/figuras/figura2.png`. O que ainda não foi testado com gente é o que mudou depois: Faroeste, Polichinelo, tutorial e os 14 lutadores. |
| `jogo/jogo_prototipo.py` | Versão OpenCV, mantida como plano de retorno. Mesma lógica de semelhança e mesma máquina de estados. |
| `banner/Banner_Cabo_de_Guerra_Neural_v1.pdf` | Primeira versão. Faltam nomes, e-mails, a Figura 2 real e o texto final de Resultados. |
| `banner/build_banner.py` | Gera o PDF a partir do template. Edite o bloco CONFIGURAÇÃO no topo. |
| Protótipo visual da interface (canvas no Claude) | https://claude.ai/artifact/Ct45KeyeMvgjkrx6hZh317 (pode ser exportado como imagem para a Figura 2 no plano B) |
| Comparação das ideias finalistas (doc) | https://claude.ai/artifact/QCiDxEynh2zNtQJpXP5VeZ |
| Rede de poses (MLP) | **Treinada com 2 pessoas** (29/11, Gabriel e Emanuela; 6 classes, com "nenhuma"; pessoa de fora: 84,2% na média, regra 52,8%). `jogo/coletar.py` grava os pontos; `jogo/treinar.py` treina e compara com a regra (matriz de confusão, pessoa de fora, falso positivo); `jogo/poses.py` carrega `jogo/mlp_poses.joblib` se existir, senão usa a regra. Uma terceira pessoa deixaria o "pessoa de fora" mais confiável — ver `PROXIMOS_PASSOS.md`. |
| Rodadas **Faroeste** e **Polichinelo** | Implementadas e validadas com bots. Depende da MLP só para trocar a regra geométrica pelo classificador treinado. |

## Estrutura da pasta

```
cabo-de-guerra-neural/
├── CLAUDE.md                         este arquivo
├── COMO_RODAR.md                     instalação, teclas, como tirar a captura
├── jogo/
│   ├── servidor.py                   YOLO-Pose + regras, serve a web/ (versão atual)
│   ├── yolo11n-pose.pt               modelo já baixado (roda sem internet)
│   └── jogo_prototipo.py             versão OpenCV, plano de retorno
├── web/
│   ├── index.html                    duas telas: seleção e partida
│   ├── estilo.css                    identidade visual (travada, ver abaixo)
│   ├── app.js                        câmera, esqueleto, seleção por gesto e HUD
│   ├── img/                          14 retratos 1000px + mini/ 240px
│   │                                 (gerados; originais em arte-original/,
│   │                                  fora do git - ver ARTE.md 2.3.1)
│   └── fontes/                       Bangers + Open Sans (locais, sem internet)
├── docs/
│   ├── build_documentacao.py         gera o PDF da documentação de engenharia
│   ├── Cabo_de_Guerra_Neural_Documentacao.pdf
│   └── figuras/partida.jpg           captura reduzida, embutida no PDF
└── banner/
    ├── build_banner.py               gera Banner_Cabo_de_Guerra_Neural.pdf
    ├── diagrama_fluxo.py             gera figuras/figura1_fluxo.png
    ├── Banner_Workshop_IA_template.pdf   template oficial do professor (Canva)
    ├── Banner_Cabo_de_Guerra_Neural_v1.pdf
    ├── fontes/                       Open Sans (mesma fonte do template)
    └── figuras/
        ├── figura1_fluxo.png         fluxo do sistema (Metodologia)
        └── figura2.png               hoje: esboço da interface. Trocar pela captura real
```

## Pendências do banner (até amanhã de manhã)

- [ ] Nomes completos e e-mails (`AUTORES`, `EMAILS` em `build_banner.py`)
- [ ] Conferir o título com o enviado no formulário. No banner ele foi encurtado para caber em 2 linhas: "Cabo de Guerra Neural: duelo corporal com reconhecimento de poses por redes neurais YOLO". No formulário ficou "...duelo corporal entre duas pessoas com reconhecimento de poses por redes neurais YOLO".
- [ ] Confirmar a versão do YOLO usada em aula (YOLO11 ou YOLOv8). Se for a v8, trocar a referência Ultralytics e usar `--model yolov8n-pose.pt` no jogo.
- [ ] Figura 2: captura real do jogo (salvar em `banner/figuras/figura2.png` e usar `USAR_CAPTURA_REAL = True`). Se não der tempo, plano B (`False`).
- [ ] Resultados: **sem dados estatísticos** (o template do professor não tem). O texto é qualitativo e já está nas duas versões no script (captura real / plano B). Cada frase precisa ser verdade.
- [ ] Gerar o PDF, revisar e enviar.

## Plano em blocos

### Parte A — Banner (hoje à noite → amanhã de manhã)

| Bloco | Entrega | Tempo | Depende de | Quem |
|---|---|---|---|---|
| A1 | Nomes, e-mails, título conferido, versão do YOLO | 10 min | — | Equipe |
| A2 | Protótipo Espelho rodando no notebook | 30 min | Notebook com internet | Equipe |
| A3 | 3–4 capturas reais com os dois jogando (tecla S) | 30 min | A2 + os dois juntos | Equipe |
| A4 | PDF final (`build_banner.py`) | 15 min | A1, A3 | Claude |
| A5 | Revisão e envio | 15 min (manhã) | A4 | Equipe |

- **Caminho crítico:** A2 → A3 → A4. O A1 corre em paralelo.
- **Prazo de corte:** se as capturas não saírem até o horário combinado, usar o **plano B**: Figura 2 = protótipo da interface, legenda "Protótipo da interface", texto de Resultados do plano B. O banner sai de qualquer jeito, sem afirmar nada que não existe.

### Parte B — Projeto (quinta → segunda)

| Bloco | Entrega | Quando | Tempo | Depende de |
|---|---|---|---|---|
| B1 | Rede de poses: gravar poses com 3–4 pessoas e treinar a MLP | Quinta | ~3 h | A2 |
| B2 | Rodada Faroeste | Sexta | ~2–3 h | B1 (reconhece o saque) |
| B3 | Rodada Polichinelo + corda somando as 3 rodadas | Sábado | ~3 h | B1, B2 |
| B4 | Montagem e ensaio: tripé, fita no chão, tela grande, teste com pessoas de fora | Domingo | ~2–3 h | B3 |
| B5 | Montar o estande cedo, testar luz e enquadramento | Segunda | 30 min | B4 |

- O banner já promete **3 rodadas + rede treinada pela equipe**. Isso é obrigatório. Se faltar tempo, corta-se só acabamento (ranking, efeitos), nunca o que o banner afirma.
- Domingo é a única folga. Ensaio mais curto, sim; sem ensaio, não.
- **Contingência na feira:** levar um vídeo gravado de uma partida funcionando.

### Perguntas em aberto

1. Quanto tempo a equipe tem hoje à noite e se estará junta (A3 precisa dos dois na mesma câmera).
2. Divisão sugerida: uma pessoa no notebook e no código (A2, B1–B3), a outra no banner, nos testes e na montagem (A1, A5, B4).
3. Horário de corte para o plano B do banner.

## Decisões técnicas

**Ambiente:** `py -3.12 -m pip install ultralytics fastapi "uvicorn[standard]" reportlab`, e rodar com `py -3.12 jogo\servidor.py`. **Sempre `py -3.12`, nunca `python`:** esta máquina tem 3.10, 3.11, 3.12 e 3.13, e o `python` do PowerShell não cai no 3.12 — o sintoma é `ModuleNotFoundError: No module named 'cv2'` mesmo com tudo instalado. O `yolo11n-pose.pt` e as fontes já estão na pasta, então **o jogo roda sem internet** — isso vale para a feira na segunda.

**Arquitetura (a interface roda no navegador):**

```
NAVEGADOR                                SERVIDOR (Python)
  webcam  ──► exibe o vídeo a 30 fps
          └─► JPEG 480 px + timestamp ──► YOLO11-Pose ──► 17 pontos × 2 pessoas
              desenha esqueleto,  ◄──── JSON (pontos + estado) ◄── regras do jogo
              corda e HUD
```

- O vídeo **não** trafega: fica no navegador. Só os números vão e voltam. A imagem continua fluida mesmo com o YOLO a 8–10 quadros por segundo.
- O navegador só manda o próximo quadro depois de receber a resposta do anterior. Isso se regula sozinho na velocidade real da máquina e nunca forma fila.
- O quadro leva o `performance.now()` **do instante da captura**. O Faroeste tem que medir a reação a partir disso, não do fim da inferência, senão a fila entra na medida.
- Coordenadas trafegam normalizadas (0–1); as contas do jogo são feitas em pixel no servidor (normalizar x e y por valores diferentes distorce ângulo).
- A classe `Jogo` veio do protótipo sem alteração. A `semelhanca()` **evoluiu** depois do primeiro teste com gente de verdade (ver abaixo).

**Semelhança — 2ª versão (25/11 à noite, depois do teste real).** O YOLO-Pose do COCO entrega **17 pontos e ponto final**: não dá para pedir mais articulações ao modelo. O que dá é comparar mais segmentos formados por esses mesmos 17 pontos.

- Passou de **8 para 14 segmentos**: braços e pernas (como antes) + tronco, linha dos ombros, linha do quadril e direção da cabeça.
- Isso importa muito quando as pernas ficam fora do quadro: antes sobravam 4 segmentos, agora sobram 10.
- **Pesos**, porque nem todo segmento discrimina igual: membros 1,0 · tronco 0,8 · ombros, quadril e cabeça 0,5. Com os dois de frente para a câmera, a linha dos ombros é quase horizontal em todo mundo — sem peso menor ela só inflaria a nota.
- Mínimo de 6 segmentos (era 4). Abaixo disso a interface mostra "entrem inteiros no quadro" em vez de uma nota.
- Medido nos quadros do vídeo de teste: pose contra ela mesma dá 100,0 exato; os pares reais deram 47, 73, 76 e 89 com 9–10 segmentos.

**Ritmo da rodada (ajustável sem mexer no código).** Depois do teste, os tempos subiram: prepara 2,5→**4 s**, pose 3→**6 s**, cópia 4→**8 s**, resultado 2,5→**4 s**. Para afinar no ensaio de domingo: `--t-prepara --t-pose --t-copia --t-result`.

**Desempenho real medido** (notebook da equipe, duas pessoas no quadro, `imgsz 480`): **8,5 a 9,4 FPS, ~100 ms de ida e volta**. O número de ~29 FPS que apareceu antes era com quadro vazio e não vale. Consequência para o Faroeste (B2): a granularidade da medida de reação é de ~110 ms, não de 33 ms. Ou se aceita isso e se mostra empate numa janela maior, ou se baixa o `--imgsz` para 384.

**Identidade visual — "Punho de Nanquim", travada na noite de 25/11 (2ª versão).** Não muda mais até o workshop. O banner é enviado antes do jogo ficar pronto, então a captura da Figura 2 precisa continuar parecida com o que o professor vai ver na segunda. Esta versão substituiu a primeira (arcade pixel) **antes** de qualquer captura ter sido tirada — por isso a troca não custou nada. Depois da captura, custaria.

- Estética: arcade de luta dos anos 90 em papel de HQ. Tinta `#121015`, papel `#fff8e7`, retícula de meio-tom, raios girando, placas tortas com sombra dura, letreiros com fantasma ciano/magenta.
- Tipografia: **Bangers** nos letreiros + Open Sans no texto corrido (a mesma do banner). Ambas locais, sem internet.
- Paleta dos jogadores **inalterada**: amarelo `#f5c542` / rosa `#ec5ca0` — as mesmas da Figura 1, para o banner não ficar incoerente consigo mesmo.
- **A câmera com os esqueletos continua visível na partida.** Os retratos dos lutadores entram como avatar pequeno nas pontas da corda, nunca por cima do vídeo.
- **Aviso de vez:** faixa larga no topo do painel com retrato + `1P`/`2P` + nome em caixa alta grande. Fundo chapado **na cor do personagem**; o texto vira preto ou creme conforme a luminância da cor, para ler de longe tanto com Sasha (azul escuro) quanto com Rui (amarelo). A etiqueta `1P`/`2P` fica na cor do jogador (amarelo/rosa), que é o que amarra o aviso ao esqueleto na tela.
- **Esqueleto:** tronco preenchido, coluna, pescoço, mãos e pés, e articulações marcadas. A cabeça é medida **e centrada pelas orelhas** (raio 0,60 × distância entre orelhas), com os olhos como alternativa de perto, quando o YOLO perde as orelhas. A versão anterior usava 0,42 × largura dos ombros centrado no nariz: círculo grande demais e baixo demais. Fatores conferidos no vídeo do teste (orelha/ombro ≈ 0,50).
- **Cursor temático** em `web/cursores/` (SVG, 32×32): `nanquim.svg` (seta em traço de nanquim) em toda a tela e `mao.svg` (mão apontando) em tudo que é clicável. Só esses dois. Houve uma luva de boxe, descartada por feia e por não ter ponta de mira. O `cursor: none` da primeira versão saiu — escondia o mouse de quem opera o estande. Comparação em `web/cursores.html`. Acima de 32×32 o cursor pode ser ignorado pelo sistema, por isso o desenho é simples.
- A retícula de meio-tom fica **entre o vídeo e o canvas**. Por cima do canvas ela picota o esqueleto, que é justamente o que precisa estar nítido na Figura 2.
- O que pode entrar depois sem invalidar a captura: animação da corda, partículas, transições, placar, falas dos lutadores.

**Seleção de câmera.** Com mais de uma webcam no notebook, o `getUserMedia` pegava a padrão, que podia ser a errada. Agora há um painel de configuração (botão **CÂMERA** na seleção, ou tecla `C`):

- `enumerateDevices()` só devolve os **nomes** das câmeras depois que a permissão foi concedida — por isso a lista é montada *depois* do primeiro `getUserMedia`, não antes.
- A escolha fica no `localStorage`. Se a câmera guardada tiver sido desligada, o jogo cai na padrão sozinho.
- Trocar de câmera para a anterior antes de pedir a nova: no Windows, abrir duas ao mesmo tempo falha.
- Se a nova câmera falhar, volta para a que estava funcionando e mostra o motivo.
- O painel mostra a resolução e os quadros por segundo realmente obtidos — útil para conferir o enquadramento na montagem de segunda.
- Reage a `devicechange`: plugar ou desplugar uma webcam atualiza a lista sozinho.

**Ajustes de imagem.** O que o navegador pode mexer na câmera depende do que ela declara em `getCapabilities()`, e isso muda de webcam para webcam. Por isso os controles são **montados a partir das capacidades reais**, não de uma lista fixa que mentiria em metade das máquinas. Aparecem só os que existem: zoom, brilho, contraste, saturação, nitidez, exposição, foco, temperatura de cor, giro. Exposição, foco e balanço de branco são postos em `manual` antes de aceitar valor.

Dois controles são feitos **no navegador** e por isso funcionam em qualquer câmera:

- **Zoom digital** (1× a 3×) e **enquadramento** (`preencher` = cover, `inteiro` = contain).
- Eles mudam o `recorteFonte()`, que é o retângulo da imagem usado **tanto na análise quanto na tela**. É isso que faz o esqueleto encaixar no corpo: o que o YOLO vê e o que o jogador vê são o mesmo retângulo. Antes a análise usava o quadro inteiro e a tela mostrava um recorte — quem fosse detectado fora da área visível era desenhado fora da tela.
- Resolução também é escolhível; trocar reabre a câmera.
- Tudo fica no `localStorage` e é reaplicado ao abrir a câmera.

**Cartazes de HQ.** Overlay `#cartaz` que entra batendo e some sozinho, disparado nas viradas de etapa:

- fim de turno: `+2` / `PARA MARA`, faixa na cor do personagem, com retrato;
- fim de partida: `K.O.!` em magenta, tela cheia, e 1,05 s depois `MARA OKAFOR` / `VENCEU!` na cor do personagem;
- entrada na partida: `RODADA 2` / `ESPELHO`.
- Quem marcou vem do servidor em `jogo.ultimo` (`{vencedor, pts}`), para a interface não ter de interpretar a frase do resultado.
- Fundo chapado na cor temática + raios girando + faixa torta com borda preta e sombra dura. `pointer-events: none`: é só visual, não atrapalha o jogo.

**Modo ensaio (jogar sozinho) e pausa.** A máquina de estados trava com menos de duas pessoas, então sem uma segunda pessoa não dava para ver as etapas da rodada. Teclas `E` e `P`, ou botões na configuração.

- **Ensaio:** quando há **exatamente uma** pessoa no quadro, o servidor copia essa pessoa para o outro lado da imagem (deslocada 33% da largura, **sem espelhar**) e a trata como o segundo jogador.
- Como a semelhança compara ângulos, e ângulo não muda com deslocamento, o ensaio é honesto: a pose é fotografada no fim da etapa `pose` e, na etapa `copia`, você tem de reproduzir a sua própria pose de segundos atrás. **Medido:** parado na mesma pose dá **100,0%**; uma pose diferente dá 89,5%.
- Só age com **uma** pessoa. Com duas no quadro ele não faz nada — por isso não há risco de ficar ligado por engano na feira. Ainda assim há aviso permanente na tela e um lembrete no painel.
- **Pausa:** congela o relógio da etapa empurrando `t0` junto com o tempo. Serve para parar em qualquer etapa e olhar com calma, e também para tirar captura.
- Os dois modos são reenviados ao servidor quando o WebSocket reconecta, para sobreviverem a um reinício do servidor.

**Repositório e publicação.** A pasta virou repositório git (branch `main`) em 26/11, com `README.md`, `LICENCAS.md`, `requirements.txt`, `.gitignore` e `Dockerfile`. 38 arquivos, ~15 MB.

- **A Ultralytics é AGPL-3.0, e a AGPL alcança uso em rede.** Se o jogo for hospedado publicamente, o código completo tem de estar disponível para quem o usa. Com o repositório **público**, está atendido; a partir de um repositório **privado**, não estaria. Isso decide a visibilidade do repositório.
- `web/app.js` usa `wss:` quando a página é `https:`. Sem isso o jogo só funciona em localhost.
- `servidor.py` aceita `--host 0.0.0.0` (e lê a variável `PORT`), necessário para contêiner.
- `getUserMedia` exige HTTPS fora do localhost. Qualquer publicação tem de ser por HTTPS.
- A fonte `PressStart2P.ttf` foi removida: sobra da identidade antiga, não referenciada.
- O `CLAUDE.md` contém dois links de artifact privados (linhas da tabela de estado). Decidir se saem antes do primeiro `push`, porque o histórico do git é público para sempre.

**Registro de testes (`jogo/registro.py`).** Substitui mandar vídeo para análise. Tecla `L` ou botão no painel `C`.

- Uma linha por quadro em `registros/{real,simulado}/*.jsonl`: `ms` de inferência, `n` de pessoas, pontos confiáveis, `score`, estado, semelhança, segmentos, corda, latência, **e os 17 pontos normalizados de cada jogador**.
- Os pontos são o que importa: permitem reexecutar a partida fora do jogo (recalcular semelhança, testar outra regra, treinar a MLP) e cabem em alguns KB. Um vídeo de 67 s tem 84 MB.
- Ao parar, escreve um `.md` que **aponta problemas**, não só números: FPS baixo, detecção instável, poucos segmentos (gente cortada pela borda), latência alta. É esse arquivo que se manda para análise.
- `n` guarda quantos o YOLO achou **de verdade**, antes da cópia do modo ensaio.
- Os 3 primeiros quadros saem das estatísticas: a primeira inferência do torch leva 3–4 s. Sem isso a latência p90 de um teste real deu 921 ms em vez de 102 ms.
- O tipo (real/simulado) fica na pasta **e** dentro do arquivo. Modo ensaio ligado ⇒ simulado.
- Os `.jsonl` são ignorados pelo git; os `.md` ficam versionados.
- **Nenhuma imagem é gravada em nenhum momento.**

**Direção de arte:** está toda em `ARTE.md` — identidade travada, lutadores, cartazes, e a fila de ideias de arte por ordem de retorno. Não rediscutir em conversa o que está na seção "Decidido".

**Medição de `imgsz`** (um quadro do teste de perto, 26/11): 640 → 8,5 FPS e **só 1 pessoa**; 480 → 15,0 FPS, 23 pontos; 384 → 17,9; 320 → 20,7; 256 → **25,4 FPS e 24 pontos**. Menor foi mais rápido **e não pior**. **Ressalva séria:** isso é um quadro, de perto. A 2,5 m a conclusão pode inverter. Refazer a medição na distância real antes de mudar o padrão.

**Classificador de poses (`jogo/poses.py`).** Duas implementações atrás da mesma interface `prever(kp, cf) -> (classe, confiança)`: `ClassificadorRegra` (geometria, existe) e `ClassificadorMLP` (a treinar, B1). A normalização é a que o banner descreve — origem no meio do quadril, escala pelo tronco — e é a mesma para as duas.

A regra existe para destravar Faroeste e Polichinelo antes de haver gravações, para servir de **linha de base comparável** ("a MLP acertou X% contra Y% da regra" é resultado; acurácia solta não é) e como rede de segurança.

Medido com `py -3.12 jogo\bot.py --classificador`: **100% de acerto** nas cinco poses geradas com 6° de ruído. Falso positivo em poses a mais de 25° de qualquer classe: **38%** com confiança ≥ 0,85 — regra frouxa. É o número a bater com a MLP. Para o Faroeste, mitigar exigindo confiança alta **e** a pose se mantendo por 2 quadros seguidos.

**Bots (`jogo/bot.py`).** Poses geradas por **ângulos de articulação** e cinemática direta, enquanto o classificador mede **posições** — representações diferentes, então concordar diz alguma coisa. Testa máquina de estados, pontuação, troca de papéis e semelhança. **Não testa** YOLO, enquadramento, luz, FPS nem latência: ali não há imagem.

Os bots acharam quatro coisas em uma tarde:

1. **Constante errada no classificador.** "Pernas juntas" nunca dava menos que 0,74 porque o quadril sozinho já afasta os tornozelos ~0,44 tronco. "Y" acertava 30%. Corrigido para juntas ≤ 0,85 e abertas ≥ 1,15; foi para 100%.
2. **Semelhança sem alcance útil.** Com os pesos de 25/11, poses *diferentes* davam 71 de média e até **88** ("Y" contra "braços abertos"), e 45° de erro ainda dava 82 — os limiares 80/60 não significavam nada. Recalibrado: braço com peso 1,0, perna 0,6, tronco 0,25, ombros/quadril 0,10, cabeça 0,15, e `DIVISOR_ANGULO` de 90° para **45°**. Poses diferentes caíram para 45 de média (máx 70); mesma pose com 10° de erro dá 87.
3. **A nota premiava quem tremia.** Era o máximo de um quadro solto na janela de cópia: quem se mexia acertava um quadro por sorte. Agora é o máximo de uma **média de 5 quadros seguidos** (`JANELA_POSE`). A etapa se chama "segure a pose".
4. **A partida não termina.** Ver abaixo — é decisão de regra, não bug.

**A partida é feita de RODADAS, e a corda anda uma vez por rodada** (decidido e implementado em 26/11).

O código anterior puxava a corda a cada turno do Espelho e tratava essa rodada como a partida inteira — herança do protótipo. Não terminava: com os papéis alternando e quem copia quase sempre ganhando, a corda ficava indo e voltando. Medido com bots: **21 de 30 partidas** não acabavam em 400 s, e as que acabavam passavam de 2 minutos só nesta rodada, com o orçamento do visitante inteiro sendo 2 minutos.

- `TURNOS_ESPELHO = 2`: uma pose para cada jogador. Os pontos do turno vão para `pontos_rodada`; a corda **não** anda no turno.
- No fim da rodada, quem somou mais pontos leva. Empate em pontos desempata pela melhor cópia da rodada.
- `PASSOS = {faroeste: 1, espelho: 1, polichinelo: 2}`. Somam 4, que é o `LIMITE`: quem ganhar as três leva a corda até a ponta.
- Estado novo `fim_rodada` (4,5 s) mostra o placar e avança **mesmo sem duas pessoas no quadro** — senão travaria se alguém saísse depois do último turno.
- Empate na corda ao fim da partida é decidido pela **última rodada**, que é a de maior peso. Convenção de jogo de luta: quem leva a última, leva.
- `encerrar()` é o ponto onde Faroeste e Polichinelo vão se encadear.

Medido depois da mudança: **todas as partidas terminam**, mediana de 2 turnos e **49 s**. Bot com precisão 0,85 ganha de 0,60 por 52 a 8 em 60 partidas. Com as três rodadas, a partida deve fechar perto de 90 s.

**Música tema e painel de configuração em abas (28/11).**

- A música é `web/musica/tema.mp4` (arranjo da trilha de *The King of Fighters
  '97*). Toca **em laço**, na seleção e na partida, sem reiniciar na troca de
  tela — é a mesma página.
- **O arquivo não vai no git.** O repositório é público por causa da AGPL da
  Ultralytics, e subir faixa comercial para repositório público é
  redistribuir. Está no `.gitignore`; o jogo procura e, se não achar, roda
  inteiro sem música. Ver `LICENCAS.md`.
- `html5: true` de propósito: é um `.mp4` **com faixa de vídeo dentro**, e o
  caminho WebAudio chamaria `decodeAudioData` num container de vídeo. Além
  disso são 6,5 MB, que em WebAudio virariam PCM na memória.
- **O laço é ligado no próprio elemento `<audio>`** (`no.loop = true` no
  `onplay`). O `loop: true` do Howl, em modo HTML5, é feito por um
  temporizador do Howler — e temporizador de 5 min erra se a aba for
  congelada, coisa que uma manhã inteira de feira produz. **Medido:** pulando
  para 2 s do fim, 4,5 s depois a faixa estava em 2,26 s, sem pausa.
- **Dois volumes separados**, música e efeitos: a música fica alta no estande
  vazio e baixa quando alguém joga, sem levar os efeitos junto. Por isso
  `Howler.volume()` (que é global) ficou **fixo em 1** e cada volume é
  aplicado no seu lugar — no `play()` dos efeitos e no `volume()` da música.
- Configuração em **três abas**: CÂMERA (o que se mexe na montagem), ÁUDIO
  (uma vez) e JOGO (tutorial, ensaio, registro). A lista já não cabia numa
  rolagem só.
- **Teclado não é atalho dentro de um `<input>`** (corrigido junto): escrever o
  nome do teste no painel disparava tela cheia no `t`, ensaio no `e` e
  registro no `l`.

**A partida abria anunciando "RODADA 2" (corrigido em 28/11).** A causa de
verdade estava no **servidor**: `reset()` deixava `self.rodada = "espelho"`.
Entre o navegador mandar `comecar` e o servidor processar, o navegador ja tinha
recebido um quadro com o estado velho — e era desse quadro que o cartaz de
entrada saia. Agora `reset()` usa `self.ORDEM[0]`.

Tres coisas no cliente somavam ao mesmo erro, e foram junto:

- o `index.html` nascia com a pilula escrita `RODADA 2 - ESPELHO` e o chip 2
  marcado como ativo. Entre entrar na partida e chegar o primeiro quadro do
  servidor passam **3-4 s** (a primeira inferencia do torch), e era esse texto
  que ficava na tela esse tempo todo;
- o padrao do `pintarRodada()` era `RODADAS[g.rodada] || RODADAS.espelho`;
- o cartaz disparava com `g.rodada` sozinho, que **sempre** tem valor. Agora
  espera o estado sair de `espera`, que e o que garante que a rodada ja e
  desta partida.

A pilula tambem era preta sobre creme, e foi para letra clara sobre fundo
escuro — a mesma decisao dos chips, logo abaixo.

**Pular rodada (ferramenta de teste, 28/11).** Para conferir animacao sem ter
de jogar a partida inteira com duas pessoas. Teclas, ou botoes na aba JOGO:

| | |
|---|---|
| `1` `2` `3` | vao direto para a rodada (acao `rodada`) |
| `N` | proxima rodada (acao `pular`) |
| `0` | forca o K.O. (acao `ko`) |

- Da selecao, qualquer uma delas ja entra na partida.
- `pular` usa a **mesma** `proxima_rodada()` do jogo, entao a ultima encerra a
  partida. Mas, **sem ninguem ter pontuado, a corda fica em 0 e `encerrar()`
  chama EMPATE, nao K.O.** Foi por isso que a acao `ko` teve de existir: ela
  leva a corda ate a ponta de um lado, que e o estado que o K.O. representa.
  Pela tecla `0` ganha quem estiver na frente; pelos botoes se escolhe o lado.
- As teclas nao disparam dentro de um `<input>` (ver o conserto do teclado,
  acima).

**Medido** (`Jogo` direto e pelo WebSocket, com quadro preto): parado em
`espera` ja reporta `faroeste`; `1/2/3` levam a rodada pedida; `N` faz
faroeste → espelho → polichinelo → `fim`; `ko` com lado 0 e 1 da corda −4 e
+4 e vencedor 0 e 1.

**A MLP esta ativa nesta maquina, e o `bot.py` deixou de servir para avalia-la
(28/11).** `scikit-learn` e `joblib` foram instalados e entraram no
`requirements.txt`; `classificador_padrao()` agora devolve `ClassificadorMLP`
(6 classes: `T, Y, bracos_abertos, nenhuma, neutra, saque`).

| teste | regra | MLP |
|---|---|---|
| poses do gerador (`bot.py --classificador`, ruido 6°) | 100% | **0%** |
| falso positivo a mais de 25° de qualquer pose, conf ≥ 0,85 | 38% | 0% |
| `dados/poses/gabriel.jsonl` (5.793 quadros, 1 pessoa) | — | 98,8% |

**Esta tabela e do modelo ANTERIOR** (56 KB). O Gabriel retreinou em 29/11 com
duas pessoas (54 KB) e tirou o numero que faltava, o de **pessoa de fora**:
Emanuela de fora **96,2%** (regra 67,6%), Gabriel de fora **72,3%** (regra
38,0%) — a MLP ganha da regra nos dois sentidos. Nos dados de treino do
modelo novo: 99,6% (emanuela) e 98,0% (gabriel), que continuam sendo numeros
de treino e nao de generalizacao.

| saque, em pessoa de verdade (medido pelo Gabriel) | **12%** | — |

**Os 0% nao significam que a MLP esta quebrada.** Nos bonecos ela responde
`nenhuma` com confianca 1,000, ate para um "Y" perfeito. Nao e erro de escala
— vetores reais vao de −2,03 a +1,74 (media |v| 0,609), os do bot de −1,87 a
+1,45 (0,715), mesma faixa. E que cada classificador so acerta na distribuicao
de onde saiu: **a regra foi calibrada nos bonecos do `bot.py` e o Gabriel
mediu que ela quebra num corpo real (12% do saque, 0,5% de bracos abertos); a
MLP foi treinada num corpo real e nao reconhece boneco.** Os dois resultados
sao o mesmo fenomeno visto dos dois lados.

Duas consequencias praticas:

1. **`bot.py --classificador` nao avalia mais a MLP.** Para os testes de
   maquina de estados e pontuacao continuarem valendo, rodar com
   `CLASSIFICADOR=regra` (medido: volta aos 100% / 38%). O numero que vale
   para a MLP e o de pessoa de fora, que ainda nao existe.
2. **O plano B automatico virou armadilha.** `classificador_padrao()` cai na
   regra sozinho se o `joblib` faltar, imprimindo um aviso de uma linha — e
   foi exatamente o que aconteceu aqui sem ninguem notar. So que a regra foi
   medida em **12% do saque** numa pessoa de verdade: cair nela na feira e
   pior que falhar alto. **Conferir na montagem de segunda que o aviso
   `[aviso] MLP nao carregou` NAO aparece ao subir o servidor.**
   Aconteceu **duas vezes**: a instalacao de 28/11 nao chegou ao disco, e so
   em 30/11 de manha, instalando pelo terminal, o aviso parou de sair. O
   aviso aparece **quando o navegador conecta**, nao quando o servidor sobe —
   e por isso que ele passa despercebido. Confira com a pagina ja aberta.

**O que continua sem medida:** a MLP numa pessoa que nao gravou. Os 98,8% sao
sobre os dados do proprio treino e nao podem ser apresentados como
generalizacao. E o teste barato de `PROXIMOS_PASSOS.md`, e segue por fazer.

**Bordoes: um de cada vez, e a musica abaixa de verdade (30/11).** Tres
coisas, todas na mesma cena de escolher o lutador.

1. **A musica nao abaixava o suficiente.** O desconto era so proporcional
   (`0,3 x volMusica`). Com a musica alta no painel — que e como ela fica num
   estande vazio chamando gente — 30% de 1,0 da 0,30, quase o nivel da
   propria voz (0,9 x volume dos efeitos). Agora sao **dois limites**:
   `min(volMusica x 0,22, 0,12)`, com teto **absoluto**. Assim a musica fica
   baixa enquanto alguem fala em qualquer ajuste do painel.
   **Medido** no proprio elemento `<audio>`: 0,45 → **0,099**, e volta a 0,45
   quando a fala acaba.
2. **O face a face nao fala mais.** Travar o 2P cancelava o bordao dele
   (`clearTimeout(bordaoPendente)` dentro de `sel:prontos`) e disparava os
   **dois juntos** na vinheta. **Medido antes:** `blindado.mp3` e
   `michael.mp3` tocando sobrepostos por 3,5 s — nao se entendia nenhum dos
   dois. Agora cada lutador fala sozinho, na sua trava.
3. **Pausa de 3 s depois de travar o 2P** (`T_ESPERA_2P`), estado novo
   `espera2p` entre `selecao` e `prontos`. Antes, travar o segundo cortava na
   hora para o Versus. **Medido:** bordao comeca 251 ms depois da trava,
   Versus entra a 3.132 ms, partida a 5.080 ms, e **no maximo 1 bordao
   tocando** em qualquer instante. Desistir (`G` / `Backspace`) dentro da
   janela cancela: nao entra na partida.

**Ressalva sobre os 3 s:** os arquivos de bordao tem **4 s** (11 dos 14; so
lula 2,1 s, elon e rumpel 3 s). Comecando em +250 ms, a fala termina em
4,25 s. Com a pausa em 3 s o fim do bordao toca **por cima** da vinheta, em
vez de ser cortado. Para a fala terminar antes do Versus, `T_ESPERA_2P` teria
de ser **4500** — ao custo de 1,5 s a mais por visitante, num orcamento de
2 min.

**Os 22 tem bordão desde 30/11.** O 404 continua tratado, para um arquivo que
falte nao quebrar nada.

**O que o YOLO NAO consegue, medido na gravacao de 30/11 (teste0).**

A Igor jogou 150 s sozinho, gravou com a tecla `L` e relatou dois problemas:
pernas dobradas a 90 graus que o esqueleto nao acompanha, e bracos cruzados
que ele nao cruza, trocando esquerdo com direito. Os 1.353 quadros do
`registros/simulado/2026-11-30_1218_teste0.jsonl` dizem o seguinte.

**1. Metade do tempo os pes estavam FORA do quadro.** Os dois tornozelos
aparecem grudados na borda de baixo (`y >= 0,995`) em **48,7% dos quadros**,
com confianca media de 0,56 e 0,60 - o YOLO nao os ve, poe no chao e segue.
Dai o "levanta levemente as duas pernas juntas num angulo meio nada a ver":
sem os pes, o modelo cai no palpite, e o palpite e simetrico.
**Isso e enquadramento, nao codigo.** Afastar a camera ou recuar os jogadores
ate os pes entrarem resolve a maior parte sozinho.

**2. O modelo tem vies forte para perna esticada.** Angulo do joelho, so com
quadril, joelho e tornozelo acima de 0,40 (2.325 medidas): **mediana 173
graus**, p10 117, **minimo 84**. Abaixo de 120 graus, 266 medidas (11%);
abaixo de 90 graus, **22 de 2.325**. Ou seja: o joelho dobrado de verdade
quase nunca sai dos numeros, mesmo com os pontos "confiaveis" - a confianca
do joelho e alta (0,83 e 0,85) **enquanto o modelo esta errado**, entao
apertar `CONF_MIN` nao ajuda em nada aqui.

**3. Bracos cruzados: o modelo nunca cruzou. Nem uma vez.** Em 1.252 quadros
com ombros e pulsos acima de 0,40, os dois pulsos atravessaram o meio do
tronco em **0,0%** deles, e pulso em lado invertido em relacao ao ombro, em
**0,0%**. O lado dos pulsos so trocou entre quadros seguidos 5 vezes em 1.300
pares (0,4%) - ou seja nem tremor ha. **Nao e bug de desenho:** o `app.js`
desenha pelos indices do COCO, o quadro mandado ao servidor ja vai espelhado
(`ctxCap.scale(-1, 1)`, o mesmo que a tela mostra), e o filtro de confianca e
o mesmo dos dois lados. O que acontece e o modelo **se recusar a cruzar**:
quando os pulsos atravessam, ele atribui cada um ao lado mais provavel pela
posicao, e ai o que era o pulso esquerdo vira o direito. E o modo de falha
mais conhecido de estimador de pose 2D de um estagio so, e o `n` (nano) e o
mais fraco da familia.

**O que daria para fazer, em ordem de retorno:**

1. **Enquadrar o corpo inteiro** (de graca, e o maior ganho medido).
2. **Trocar para `yolo11s-pose.pt` - considerado e RECUSADO em 30/11.**
   Medido localmente, montando as arquiteturas pelo YAML (sem baixar pesos):
   `n` 2,91 M parametros e **7,8 GFLOPs**; `s` 9,95 M e **23,6 GFLOPs**; `m`
   20,97 M e 72,4. Ou seja o `s` e **3,0x** o custo do `n`, e em CPU isso cai
   quase linear no tempo: os 81 ms de inferencia medianos do teste0 viram uns
   240 ms, e os 12,4 FPS viram uns 4 - com duas pessoas no quadro, menos
   ainda (a medida real de duas pessoas era 8,5 a 9,4 FPS).
   **O custo cai exatamente nas duas rodadas que dependem de FPS:** a janela
   de empate do Faroeste e `max(40 ms, intervalo entre quadros)`, entao ela
   iria de ~80 ms para ~250 ms e quase todo duelo sairia empatado; e o
   Polichinelo, que a 9 FPS ja tem so ~2 quadros por fase, comecaria a perder
   salto. O ganho, em troca, seria em poses que o jogo **nunca pede**.
   Tambem nao daria para prever o ganho antes: o jogo nao grava imagem
   nenhuma, de proposito, entao nao ha como reexecutar a gravacao com outro
   modelo - so medindo ao vivo, com os dois, no mesmo enquadramento.
3. **Aceitar.** As cinco poses que o jogo PEDE - neutra, Y, T, saque, bracos
   abertos - nao cruzam braco nem dobram joelho. O problema so aparece no
   Espelho, quando o jogador inventa uma pose cruzada por conta propria.

**Relatorio de fim de partida (30/11, noite).** A partida passa em ~90 s e o
placar de cada rodada morria quando a seguinte comecava: no fim so sobrava
quem ganhou. Agora, depois dos cartazes de K.O., entra uma tela com as tres
rodadas e o que cada jogador fez em cada uma.

- O servidor guarda `self.historico`, uma entrada por rodada FECHADA, com o
  detalhe da propria rodada (reacao, pontos ou polichinelos) e a corda
  **depois** do puxao - e o mesmo dicionario que ja alimentava a tela de fim
  de rodada, entao nenhuma conta nova foi inventada.
- A interface so formata. Nenhuma regra de jogo do lado do navegador.
- **Entra 4,2 s depois do `fim`**, que e 1,05 s + 3 s dos dois cartazes de
  K.O. mais folga: aparecer junto cobriria o K.O., que e o momento da
  partida. No empate ha um cartaz so, e a espera cai para 2,8 s.
- Some sozinho ao sair de `fim` (recomecou, ou voltou para a selecao), e o
  temporizador e cancelado se isso acontecer antes de ele disparar.
- **Medido:** partida inteira de bots (`bot.py`, semente 7) enche as tres
  entradas na ordem, cada uma com o seu detalhe e a corda do momento; na tela,
  escondido a 3,5 s e visivel a 4,7 s; sai ao recomecar; com historico vazio
  (K.O. forcado pelo botao de teste) mostra "Nenhuma rodada foi ate o fim";
  e o temporizador cancelado nao dispara depois.
- **O que NAO foi exercitado de ponta a ponta:** o caminho servidor -> tela,
  porque o `requestAnimationFrame` nao roda no navegador de teste e o jogo so
  pede quadro novo dentro desse laco - sem ele o navegador nao manda imagem e
  o servidor nao responde. O historico foi conferido em Python, a tela foi
  conferida no navegador, mas as duas metades nao se encontraram.

**A estatica dos icones saiu, e a musica anda nas duas viradas de tela
(30/11, noite).**

**A estatica de TV dos icones da grade foi removida.** Ela era dois quadros de
ruido no icone de destino a cada troca. Na pratica aparecia FORA de hora: a
timeline liga o ruido em t=0 e desliga em t=80 ms, e uma troca que comecasse
antes disso deixava o icone ANTERIOR ligado. Com 22 lutadores e a troca a cada
320 ms isso ficou comum - varios icones ao mesmo tempo com cara de chuvisco,
que e como a Igor viu ("quando passa o mouse").

Daria para consertar apagando todos os ruidos no inicio de cada troca, mas o
efeito custava mais atencao do que entregava: 80 ms num icone de 145 px,
enquanto quem olha para a grade esta procurando um rosto. `alvoTile` devolve
`ruido: null` e o `corte()` do motor ja ignora camada nula - nenhuma timeline
precisou mudar. **Conferido:** zero elementos e zero regras depois de
percorrer os 22 a cada 35 ms, que e o ritmo em que o defeito aparecia.

**A musica anda uma faixa tambem ao VOLTAR para a selecao**, nao so ao entrar
na partida. **Medido:** selecao 1 -> partida 2 -> selecao 3 -> partida 1.

**Seis lutadores novos, playlist que le a pasta, e o cartao da selecao
(30/11, noite).**

**22 lutadores.** Entraram Padre Kelmom, William Bonner, Jojo Todynho,
Dileira, Craque Neto e Gusttavo Lima. As artes chegaram em **4000x4000** na
`web/img/` - o tamanho que a ARTE.md 2.3.1 diz que derruba a tela: um
4000x4000 RGBA e 64 MB de bitmap descomprimido na memoria do navegador. Foram
movidas para `arte-original/lutadores/` (fora do git) e passadas pelo
`preparar_lutadores.py`. As 22 + as 22 miniaturas dao **2,0 MB** no total.

**As cores foram escolhidas por DISTANCIA**, nao a olho: um script pegou as 16
cores existentes e, de um leque de matizes, escolheu as 6 mais longe de todas
elas e umas das outras (distancia minima de 83 a 122 em RGB). ARTE.md 2.3 diz
por que isso importa - a cor pinta o painel inteiro, e duas parecidas fariam
dois lutadores diferentes parecerem o mesmo de longe.

**A grade nao ganhou uma terceira fileira; ganhou LARGURA.** Medido a
1920x1080, a arena tinha ~32 px de folga e uma fileira a mais custa ~120 px.
A grade estava com teto de `98vmin`, que numa tela 16:9 e a ALTURA: ela usava
55% da largura e deixava o resto preto. Com o teto em `132vmin` cabem 11 por
fileira com o icone do mesmo tamanho de antes (149 px contra 151 px) e a
altura total igual. **Medido:** `150vmin` levava a grade a 366 px e a folga a
**-1 px** (o painel saindo); `132vmin` devolve 336 px e **+38 px** de folga.

**A playlist passou a ser A PASTA.** O servidor ganhou `/musicas`, que le
`web/musica/` a cada pedido e devolve os nomes em ordem. Nao ha lista nenhuma
no codigo: copiar um arquivo para a pasta ja o poe no rodizio, e o botao
**RELER PASTA** (aba AUDIO) faz isso sem reiniciar o jogo. **A ordem e a do
nome do arquivo**, entao as tres foram renomeadas para `01-cool-jam.mp4`,
`02-cool-jam-2-iori.mp4` e `03-guile-theme.mp4` - quem quiser mandar na ordem
poe um numero na frente. O nome que aparece no painel sai do arquivo, sem o
numero.

- **Remontar a lista nao corta a musica:** a faixa que ja estava tocando e
  reaproveitada pelo `src`, e so o que sumiu da pasta e descarregado.
- **Cada partida que comeca pula para a faixa seguinte** (`irParaPartida`).
  Os visitantes trocam, mas a dupla do estande fica a manha inteira ouvindo:
  a mesma faixa abrindo todas as partidas cansa quem nao vai embora.
- **Medido:** `/musicas` devolve as tres; tres partidas seguidas deram faixa
  1 -> 2 -> 3.

**O cartao da selecao ganhou fundo escurecido e fita com o nome.** O cartao e
o `.quadro`; o fundo sao `.raios` + `.retic`; o personagem e a `.fig`.

- `.escuro` e uma camada chapada de **35% de preto** (`#00000059`) ENTRE o
  fundo e o personagem. Nao e filtro no cartao inteiro - isso apagaria o
  personagem junto.
- `.fita` e o nome repetido em letras vazadas, correndo atras do personagem.
  Fica **fora da `.fig`** de proposito: a `.fig` do 2P leva `scale: -1 1` e o
  texto sairia espelhado se morasse dentro dela. **Conferido na folha:** nos
  quatro lutadores do 2P o texto le da esquerda para a direita.
- As duas camadas estao na MARCACAO, nao criadas em JS: o estudio puxa o molde
  do painel do proprio `index.html`, entao a folha de contato ja nasce com
  elas. Quem preenche o texto continua sendo o JS, com `textContent`.
- **`z-index` explicito em tudo**, inclusive onde o valor e 0: a `.retic` vem
  depois da `.fig` na marcacao e sem numero pintava por cima do personagem; e
  a `.fx-camada` precisa de numero proprio para as nove camadas de animacao
  dentro dela nao competirem uma a uma com estas. Ordem: raios 0, reticula 0,
  escuro 1, fita 2, personagem e camada de efeitos 3, etiqueta e placa 5,
  carimbo 6.
- A moldura clara do cartao e `outline` do proprio `.quadro`, e outline pinta
  DEPOIS de todos os descendentes: nenhuma camada a cobre, sem precisar de
  recuo.
- Folha de contato: `estudio.html?folha=cartao` e `?folha=cartao&lado=1`.

**Mais seis bordoes (30/11, noite).** Mesma receita dos dois primeiros - pausa
achada pelo envelope de volume, -20 dB de media, fade nas duas pontas.
**Os 22 falam.** Trechos: Kelmom 3,60 s, Bonner 2,00 s, Jojo 3,48 s, Dileira
4,00 s (do segundo 19,1, como pedido), Neto 3,60 s, Gusttavo 3,40 s.

- **O do Bonner tem DUAS falas, e a primeira versao comeu a segunda.** O
  envelope em janelas de 40 ms mostrou um vale de 2,16 s depois de 2,3 s, e eu
  tratei o resto como rabicho. Em janelas de 20 ms aparece o que faltava: ha
  fala de novo de **4,46 a 5,08 s**, e a pausa no meio e parte da piada. O
  corte passou a ser 0,30 a 5,10 s, **4,80 s**, com tudo dentro.
  **Licao para o proximo:** um vale longo no meio nao quer dizer que o audio
  acabou. Olhar o envelope ATE O FIM do arquivo, nao so ate o primeiro
  silencio grande.
- Por causa dele, `MAX_BORDAO_MS` subiu de 4000 para **5200**. Os outros 21
  continuam abaixo de 4 s, entao na pratica so muda o dele. A fala termina por
  volta de 5,05 s depois da trava e o Versus entra aos 5 s: ela passa uns
  50 ms por cima da vinheta. Para caber inteira antes, `T_ESPERA_2P` teria de
  ir a 5400, ao custo de 0,4 s por visitante.
- O download do Bonner falhou na primeira vez com **HTTP 429** nas legendas;
  refazer sem `--write-auto-subs` resolveu.

**Os dois bordoes que faltavam (30/11, noite).** `vini` e `lactea` sairam de
Shorts do YouTube escolhidos pela Igor, com `yt-dlp` e `ffmpeg` - ver a receita
no `COMO_RODAR.md` e as origens no `LICENCAS.md`.

- **O corte sai de uma PAUSA, nao de um numero redondo.** O `silencedetect` do
  ffmpeg nao achou nada nos dois: sao Shorts com musica por baixo o tempo
  todo, entao nao ha silencio, ha vale. Medindo o envelope de volume em
  janelas de 40 ms, as pausas aparecem: no do `vini`, 2,16-2,60 e 7,40-7,68;
  no da `lactea`, 2,52-3,40 (0,88 s). Os cortes caem nelas, e por isso nenhuma
  palavra fica partida.
- **As legendas automaticas dizem ONDE esta a frase** (`--write-auto-subs`),
  o envelope diz onde da para cortar. Uma coisa nao substitui a outra.
- **4 s e o teto real, nao 5.** `MAX_BORDAO_MS` corta em 4 s, e o
  `T_ESPERA_2P` de 5 s foi escolhido justamente para um bordao de 4 s
  terminar antes do Versus. Um arquivo de 5 s seria cortado no meio da
  palavra pelo proprio codigo.
- **Os dois ficaram em -20,0 dB de volume medio**, que e a media dos outros 14
  (medidos: de -18,7 a -21,3). Um bordao fora desse nivel saltaria no meio dos
  outros. Picos em -4,9 e -5,1 dB, dentro da faixa dos existentes.
- Entram com fade de 60 ms na entrada e 200 ms na saida, para o corte nao dar
  estalo.
- **Medido no navegador:** os 16 respondem 200 e `duracaoBordao` devolve
  3.960 ms e 2.120 ms - nenhum dos dois bate no teto de 4 s.

**Playlist de tres faixas e modo TV (30/11, tarde).**

**A musica virou playlist:** `tema.mp4` (Cool Jam) -> `cool_jam_2.mp4` ->
`street_fighter.mp4` -> volta para a primeira. Os dois arquivos novos foram
renomeados para nomes sem espaco nem parentese; `tema.mp4` ficou com o nome
antigo de proposito, porque ja esta na maquina de quem montou o estande.

- **O laco e da PLAYLIST, nao da faixa.** `loop` fica `false` em todas, e quem
  encadeia e o evento `ended` do proprio `<audio>` - pela mesma razao que tirou
  o laco do Howler em 28/11: em modo HTML5 o Howler marca o fim com um
  `setTimeout` da duracao da faixa, e temporizador de 5 min erra se a aba for
  congelada.
- **Faixa que faltar e saltada** (`onloaderror` marca `ok = false`). Faltando
  todas, o jogo roda inteiro sem musica. Nenhum dos tres esta no git.
- Botao **PROXIMA FAIXA** e o nome da faixa da vez na aba AUDIO.
- **Medido no navegador:** 1 -> 2 -> 3 -> 1, sempre com exatamente uma faixa
  tocando e a anterior zerada; o abafamento do bordao leva as tres de 0,45
  para 0,099 e volta.

**Defeito encontrado e corrigido no caminho - a fila travada do Howler.**
Trocar de faixa e mexer no volume no MESMO instante perdia a mudanca de
volume. O Howler liga `_playLock` enquanto a promessa de `node.play()` nao
resolve; um `volume()` ou `fade()` pedido nessa janela vai para `_queue` com
`event: 'volume'`, e essa fila so anda quando chega um evento do mesmo tipo -
que nunca chega, porque foi o pedido que ficou na fila. **Medido:** apertar M
junto da troca pausava a musica mas deixava o volume em 0,45, e ele voltava
alto no desmudo. Agora todo acesso passa por `comHowl()`, que adia 30 ms
enquanto estiver travado. **Medido depois:** no mesmo tique o volume ainda e
0,45 com `_playLock` ligado; 500 ms depois as tres estao em 0 e pausadas.

**Modo TV (tecla `V`, botao no topo da aba JOGO, gravado no localStorage).**

**O CSS nao tem como saber que a tela e uma TV:** uma TV de 1080p e um monitor
de 1080p sao identicos para o navegador. O que muda e a distancia de quem le,
e distancia nenhuma `@media` mede. Por isso e interruptor, nao automatico.

- Todo o layout ja esta em `vmin` e numa tela 16:9 `vmin` e a altura, entao a
  tela inteira escala junto com o monitor. O que nao escala com a distancia e
  a **densidade do texto**. O modo TV aumenta so o que e texto para ler
  (`--tve: 1.42`) e deixa o layout onde esta.
- **O tutorial cresceu para todos**, nao so no modo TV: era a queixa
  (`#tut-texto` 2 -> 2,3vmin, titulo 4 -> 4,4vmin, caixa 76 -> 86vmin, com
  `max-height: 92vh` e rolagem). No modo TV vai a 35 px de corpo e 96vmin de
  caixa.
- **A arena da selecao e `1fr`:** tudo que cresce em volta come dela. Medido a
  1920x1080, folga entre o painel do lutador e a arena: **+32 px** no normal,
  **-30 px** no modo TV com o quadro em 32vh (painel saindo), **+19 px** com o
  quadro em 30vh e o espacamento da dica apertado. So encolher o quadro nao
  bastava.
- As linhas de **teclado e controle** da dica (`.dica-op`) ficam no tamanho
  normal: quem le o gesto esta a 2,5 m jogando, quem le as teclas esta no
  notebook operando. E e essa diferenca que devolve altura para a arena.
- **Conferido** a 1920x1080, nas duas telas: nada estoura, os chips das
  rodadas cabem e o `#teclas` continua abaixo deles.

**Alavanca do antebraco, controle de Xbox e contagem no VS (30/11).**

**A espera do 2P foi de 3 s para 5 s, com contagem regressiva abaixo do VS.**
Agora a fala do 2P (que acaba em 4,25 s) termina **antes** do Versus, que era
a intencao desde o inicio. A contagem usa `Math.ceil`: mostra 5 no instante
zero e 1 no ultimo segundo, como cronometro; com `floor` apareceria um "0"
antes de sair. Sai da tela em `entrarNoVersus()`, em `destravar()` e em
`voltarParaSelecao()` — tres saidas, porque quem desiste no meio da contagem
nao pode deixar um numero preso na tela.

**O gesto de trocar de lutador mudou: virou uma alavanca de fliperama.** O
braco (ombro -> cotovelo) fica parado na horizontal e so o **antebraco**
(cotovelo -> pulso) gira em volta do cotovelo:

| antebraco | o que faz |
|---|---|
| em pe (~90 graus) | NEUTRO — arma a alavanca |
| aberto para fora (~0) | proximo lutador a direita |
| descido na direcao do corpo (~-90) | proximo a esquerda |

- **Mede angulo, nao altura da mao.** Altura depende da distancia a camera e
  do tamanho da pessoa; angulo entre dois ossos nao depende de nenhum dos
  dois — a mesma razao pela qual a semelhanca do Espelho compara angulos.
- **Converte para pixel antes de medir.** Os pontos viajam normalizados 0-1 e
  um quadro 16:9 achata o eixo y; medir angulo ali daria um "horizontal" que
  nao e horizontal.
- **O angulo e medido no referencial "para fora"** (`Math.sign(bx)`), entao a
  conta e identica nos dois bracos, sem espelhar nada. **Medido** com
  esqueletos sinteticos: braco esquerdo e direito dao a mesma zona para o
  mesmo gesto.
- **As tres faixas nao se encostam:** sobram ~30 graus de **zona morta** entre
  cada par. Na primeira versao elas ficaram quase coladas (10 graus entre
  direita e esquerda) e o antebraco parado perto da fronteira pulava de zona
  a cada quadro — a 9 FPS isso e um lutador trocando sozinho.
- **Rearme:** depois de disparar, so dispara de novo passando pelo neutro.
  Segurando no canto, repete — a primeira repeticao so depois de 600 ms
  (`T_SEGURA`), para um movimento unico nao virar dois. A repeticao fica
  **presa ao lado que disparou** (`ladoAtivo`): sem isso um tremor atravessando
  a zona morta faria a selecao ir e voltar sozinha.
- **Medido** (funcao real extraida do `app.js` servido): 90/70 graus = neutro,
  0/-25 = direita, -90/-150 = esquerda, as fronteiras caem em zona morta;
  braco inclinado 30 graus ainda vale, 50 graus nao; ponto sem confianca
  devolve `null`.

**Cuidado que sobrou:** confirmar continua sendo **as duas maos acima do
ombro**, seguradas 1,2 s. Mas a postura armada ja poe a mao acima do ombro —
entao **armar os DOIS bracos ao mesmo tempo comeca a barra de confirmacao**.
Para dirigir, use um braco so. Se isso incomodar no ensaio, o lugar de mudar
e `maoCima()`.

**Controle de Xbox (Gamepad API).** Nao ha evento de botao: o navegador so
entrega um retrato do controle quando se pede. A leitura acontece **uma vez
por quadro**, junto com o resto, e a borda (soltou -> apertou) e deduzida
comparando com o quadro anterior — sem isso, um toque de meio segundo a 60
quadros viraria trinta travadas.

| | selecao | partida |
|---|---|---|
| D-pad / analogico | troca de lutador | — |
| A | confirma | — |
| B | desfaz | volta para a selecao |
| Start | trava os dois e comeca | recomeca |
| Back | — | volta para a selecao |
| Y | abre a configuracao | — |

- **Dois controles = dois jogadores** (0 e o 1P, 1 e o 2P). Com **um so**, ele
  comanda quem ainda nao travou — mesma regra do mouse, para o estande
  funcionar se faltar o segundo controle.
- Durante a contagem e o Versus nada responde, de proposito.
- O navegador so enxerga o controle **depois de um botao apertado nele**:
  antes disso `getGamepads()` vem vazio. Por isso nao ha aviso de "ligue o
  controle" — nao da para distinguir desligado de ligado e nunca tocado.
- **Medido** (funcao real extraida do `app.js` servido, com um controle
  falso): um toque no D-pad = **um** passo; segurando, repete so depois de
  600 ms e dai a cada 320 ms; `A` segurado trava **uma** vez; analogico
  equivale ao D-pad; Start/Back fazem o certo em cada tela; na contagem,
  nenhuma chamada.

**O que NAO foi testado ao vivo:** nada disto passou por camera nem por um
controle de verdade. E o `requestAnimationFrame` **nao roda** no navegador de
teste (nem para um callback proprio), entao a contagem na tela e a leitura do
controle dentro do laco nao foram vistas acontecendo — so a logica, exercitada
fora do laco, e o elemento da contagem, conferido no lugar certo (5 px abaixo
do VS, centrado, Bangers na cor de destaque). A pulsacao da contagem tambem
nao da para ver ali: o navegador de teste roda com `prefers-reduced-motion` e
o `estilo.css` desliga toda animacao nesse caso.

**Cor das rodadas e contorno dos retratos (28/11).**

- Os chips de rodada eram texto **preto sobre amarelo** na rodada ativa. De
  perto passa; na TV do estande, não. Agora o texto é creme nos três, e a
  ativa se distingue pelo **contorno e pela sombra** na cor de destaque. Texto
  claro sobre fundo escuro é o único par que funciona nos três ao mesmo tempo:
  manter o fundo amarelo obrigaria a letra a voltar ao preto.
- Os retratos ganharam **contorno sombreado** (`drop-shadow`): sem ele a borda
  do recorte encosta na cor chapada do fundo sem transição nenhuma e lê-se
  como colagem. São três sombras — duas de deslocamento zero empilhadas, que
  fazem o halo curto, e uma deslocada, que é a sombra projetada e põe o
  personagem **na frente** do fundo. `drop-shadow` segue o canal alfa, não a
  caixa, e é por isso que `box-shadow` não serviria.
- **Não** entra contorno no retrato do cartaz nem nos ícones da grade: os dois
  são `object-fit: cover` preenchendo a caixa, e a sombra apareceria cortada
  na borda — pior que sombra nenhuma.

**Sem cache.** O servidor manda `Cache-Control: no-store` em tudo. Sem isso o navegador continuava rodando o `app.js` antigo depois de editar o arquivo — o sintoma é "mudei o código e nada aconteceu".

**Seleção de lutador (`web/`):** **14 retratos** (trocados em 26/11; eram 8 do protótipo "Punho de Nanquim"). A lista, as cores e o preparo das imagens estão em `ARTE.md`. Vários são caricaturas de pessoas reais — ver a ressalva em `LICENCAS.md`, que mudou quando o repositório virou público. A escolha é feita **pelo corpo**, com os mesmos pontos do YOLO — numa feira os jogadores estão a 2,5 m do notebook, longe do teclado:

- levantar **uma** das mãos acima do ombro troca de lutador (1 passo a cada 420 ms enquanto a mão fica no alto);
- levantar **as duas** e segurar 1,2 s confirma, com barra de progresso;
- confirmados os dois, 2 s de "PRONTOS!" e a partida começa sozinha.
- Teclado continua valendo para quem opera o estande: `A`/`D`+`F` (1P), `←`/`→`+`Enter` (2P), `G`/`Backspace` desfaz, `R` sorteia e começa, `T` tela cheia, `ESC` volta à seleção.
- Toda a seleção é do lado do navegador. O servidor não sabe de lutador nenhum — recebe só `comecar` / `reiniciar`.
- As 4 barrinhas (Força, Velocidade, Alcance, Técnica) são **enfeite**, não afetam o jogo. Se o professor perguntar, é isso mesmo.

**`jogo_prototipo.py` (já implementado):**
- Jogadores = as 2 maiores caixas de "pessoa", ordenadas pela posição horizontal (esquerda = J1 Amarelo, direita = J2 Rosa). A webcam é espelhada.
- Semelhança (Espelho) = comparação dos **ângulos** de 8 segmentos (braço, antebraço, coxa, perna dos dois lados). Nota por segmento = `max(0, 1 − Δângulo/90°)`; média × 100. Pontos com confiança < 0,4 são ignorados, e são necessários pelo menos 4 segmentos. Também aponta o pior membro ("braço direito fora da pose").
- Pontuação: semelhança ≥ 80 → quem copiou puxa 2; 60–79 → puxa 1; < 60 → quem fez a pose puxa 1. Corda vai de −4 a +4.
- Estados: espera → prepara (2,5 s) → pose (3 s) → cópia (4 s) → resultado (2,5 s) → troca de papéis → … → fim.
- Textos com PIL (o OpenCV não desenha acentos). Painéis semitransparentes com `cv2.addWeighted`.
- Teclas: ESPAÇO começa, S salva captura, F tela cheia, Q sai. `--source video.mp4` roda sobre vídeo (plano B). `--imgsz 480` deixa mais rápido.

**Rede de poses (a fazer, B1):**
- Entrada: 17 pontos normalizados (origem no meio do quadril, escala pelo tamanho do tronco) → 34 valores (+ confianças opcionais).
- Classes: neutra, Y, T, saque, braços abertos.
- Modelo: MLP pequena (por exemplo `sklearn.neural_network.MLPClassifier`) ou Keras.
- Avaliação honesta: testar numa **pessoa que não participou do treino** (deixar uma pessoa de fora), além da divisão aleatória.
- Coleta: programa que grava os pontos (não as imagens) com o rótulo escolhido por tecla, uns 30 s por pose por pessoa.

**Faroeste — implementado em 26/11.** Estados `far_prepara` (3 s) → `far_espera` (2–5 s aleatórios) → `far_sinal` (até 4 s) → `fim_rodada`.

**De que relógio sai o tempo de reação.** Este foi o ponto delicado: o servidor e o navegador têm relógios diferentes, e somar os dois daria um número inventado. A solução é medir **inteiramente no relógio do navegador**:

1. o servidor entra em `far_sinal` mas **não começa a contar**;
2. o navegador desenha o sinal e manda `{acao:"sinal_visto", ts:performance.now()}`;
3. o servidor guarda esse `ts` e só então o relógio da etapa vale;
4. cada quadro da câmera já vem carimbado com o `performance.now()` da captura;
5. reação = `ts do quadro` − `ts do sinal`. Mesmo relógio dos dois lados.

O sinal (`#sinal`) **não tem animação de entrada**, de propósito: tem de aparecer inteiro de uma vez, senão o instante medido fica ambíguo.

**Contra falso positivo:** o saque exige confiança ≥ 0,85 **e** 2 quadros seguidos — a regra geométrica erra para o lado frouxo (38% em poses aleatórias distantes). O custo é um quadro de atraso, descontado usando o `ts` do **primeiro** quadro da sequência, não do último; senão a reação sairia ~100 ms maior do que foi.

**Janela de empate:** `max(40 ms, intervalo entre quadros)`, com o intervalo medido ao vivo. Abaixo disso os dois saques são indistinguíveis e dizer quem foi mais rápido seria inventar precisão. A interface mostra os tempos com `± janela`.

**Queimar a largada:** sacar durante `far_espera` entrega a rodada ao adversário. Os dois queimando = ninguém leva.

Medido com bots (60 partidas, reflexos 320 ms × 520 ms, 10% de chance de queimar): Bot-A leva o Faroeste 52 a 8, **zero empates falsos**, queimadas em 11 partidas, reação medida com mediana de 500 ms. As partidas completas (Faroeste + Espelho) levam **61 s**.

**Polichinelo — implementado em 26/11.** Estados `poli_prepara` (3 s) → `poli` (10 s) → `fim_rodada`. Conta a transição **braços no alto → braços embaixo**, fechando o ciclo; quem fizer mais leva a rodada, que vale 2 passos.

- Aceita **`bracos_abertos` e `Y`** como "alto". O que separa essas duas classes é a perna, e no meio do salto a perna aparece de qualquer jeito: o braço no alto é o sinal confiável aqui.
- A própria máquina de fases é o antirruído — não dá para contar duas vezes sem passar pela outra fase —, então basta confiança ≥ 0,75, sem exigir quadros seguidos. Isso importa: a 9 FPS, uma fase de polichinelo rápido dura só 2 quadros.
- Medido com bots de ritmo 1,6 e 1,1 por segundo em 10 s: contou **16 e 11**, exato.

**Tutorial por rodada.** Estado `tutorial` (8 s) antes de cada rodada, com texto e figura.

- **Volta ligado a cada partida nova**, mesmo se tiver sido desligado na anterior — quem chega na feira nunca viu o jogo. O servidor é dono do estado e o reinicia em `reset()`.
- Tecla `I` ou botão no painel `C`. Desligar com o tutorial na tela pula na hora.
- As figuras são **geradas** por `jogo/figuras_tutorial.py` a partir das mesmas poses de `bot.POSES` que o classificador reconhece. Desenhar à mão arriscaria ensinar uma pose que o jogo não aceita mais; assim basta rodar o script de novo.

**Partida completa:** 79 s sem tutorial, ~103 s com os três. Mais a seleção de lutador, fica perto do limite de 2 minutos por visitante — que é exatamente o motivo de o tutorial poder ser desligado para quem já jogou.

## Referências usadas no banner

- JOCHER, G.; QIU, J. Ultralytics YOLO11. Versão 11.0.0. Ultralytics, 2024. https://github.com/ultralytics/ultralytics
- LIN, T.-Y. et al. Microsoft COCO: common objects in context. ECCV 2014, p. 740-755.
- MAJI, D. et al. YOLO-Pose: enhancing YOLO for multi person pose estimation using object keypoint similarity loss. CVPR Workshops 2022, p. 2637-2646.
- REDMON, J. et al. You only look once: unified, real-time object detection. CVPR 2016, p. 779-788.

**Documentação de engenharia (27/11).** Segunda entrega pedida pelo professor, separada do banner: identificação, descritivo técnico, diagrama de arquitetura e status/próximos passos. Gerada por `docs/build_documentacao.py` (reportlab, mesma fonte e o mesmo azul do banner, para as duas peças combinarem).

Erros que a versão inicial do documento afirmava e que foram corrigidos contra o código:

- **"OpenCV: captura da webcam e desenho dos esqueletos".** Isso é o `jogo_prototipo.py`, não a versão atual. Hoje a captura é `getUserMedia` no navegador, o desenho é Canvas 2D, e o OpenCV entra só no `cv2.imdecode` do JPEG recebido.
- **FastAPI, uvicorn e WebSocket não apareciam.** São o servidor inteiro, e o professor pediu frameworks explicitamente.
- **"6 classes de pose", incluindo "braços fechados".** São **5**: `neutra, Y, T, saque, bracos_abertos` (`jogo/poses.py`).
- **FPS/latência listados como "falta medir".** Já foram medidos (8,5–9,4 FPS, ~100 ms). O que falta é **repetir a 2,5 m** — a medição existente é de perto.
- **"Escolher o esqueleto mais próximo" listado como pendente.** Já é o critério (`np.argsort(-area)[:2]`). O que falta é restringir a área válida de cada lado.

A Open Sans do template **não tem os glifos de seta, visto e círculo vazio**: eles saem como espaço em branco. As marcas de lista são desenhadas em vetor (`marca()` em `docs/build_documentacao.py`). Qualquer texto novo com `→` some sem avisar.

**Três campos dependem da equipe** e saem em vermelho no PDF enquanto não forem preenchidos no topo do script: nome completo e papel real de cada integrante. O link do repositório foi montado a partir do usuário do GitHub (`Igor-Ferraz7`) e **só passa a ser verdade depois do `git push`** — o que a AGPL torna obrigatório de qualquer forma.
