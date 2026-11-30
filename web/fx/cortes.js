/* cortes.js - acha onde o retrato foi cortado por uma linha reta.
 *
 * O PROBLEMA. Vários retratos de `web/img/` têm o personagem cortado por uma
 * linha vertical reta - sobra de como a arte foi gerada. No painel da seleção
 * isso aparece como um corte seco no ombro ou no braço, e o contorno do
 * `drop-shadow` ainda DESENHA essa linha, que é o pior dos dois mundos: em vez
 * de disfarçar, sublinha.
 *
 * O QUE SE FAZ COM A MEDIDA (o CSS, em `.quadro.com-corte .fig`): um esmaecido
 * curto EXATAMENTE onde a imagem já corta. A linha dura vira uma passagem de
 * ~7% da largura do retrato e o contorno se dissolve junto. Nada além disso é
 * escondido, nada é escurecido, nada se move.
 *
 * ANTES DISTO FOI TENTADA UMA JANELA - o personagem só dentro de uma faixa
 * inclinada no meio do painel, o resto escurecido, nos slots do 2XKO. Foi
 * descartada ao ser vista com gente dentro: a faixa é medida em ALTURA do
 * painel, o personagem não é, e ela passava por cima de ombro e braço. Trocava
 * um corte reto por outro, em lugar pior. O que mede o corte - que é o miolo
 * deste arquivo - não mudou; mudou o que se faz com a medida.
 *
 * COMO O CORTE É ACHADO. Desenhando o retrato num canvas de 240 px de altura e
 * lendo o canal alfa. Para cada linha, guarda-se a primeira e a última coluna
 * opaca. Um CONTORNO DE VERDADE varia de linha para linha; um CORTE, não - ele
 * é a mesma coluna em dezenas de linhas SEGUIDAS.
 *
 * A palavra "seguidas" custou caro. A primeira versão contava as linhas
 * espalhadas pela imagem inteira, e assim qualquer borda vertical do desenho
 * - a lateral de um paletó, a aba de um chapéu - passava por corte: o
 * esmaecido comia desenho de verdade. MEDIDO nos 16: contando espalhado,
 * `pastor` dava 29 linhas na coluna 43, mas só 15 SEGUIDAS; `vini`, 32 na
 * coluna 64 e 11 seguidas; `rumpel`, 31 na 169 e 10 seguidas. Nenhum dos três
 * é corte. Exigindo 8% da altura em sequência, só sobra o que de fato é uma
 * linha reta. É isto que dispensa uma tabela escrita à mão com 16 lutadores,
 * que teria de ser refeita a cada arte nova.
 *
 * POR QUE SCRIPT CLÁSSICO E NÃO MÓDULO, estando em `fx/`: quem precisa disto é
 * o `app.js`, que é script clássico e pinta o primeiro lutador ainda durante o
 * carregamento. Módulo só executa DEPOIS de todos os scripts clássicos, e a
 * primeira pintura sairia sem o tratamento - um pulo visível a cada abertura
 * da página. Fala por `window.CORTES`, a mesma convenção do `window.FX`.
 *
 * NADA AQUI PODE QUEBRAR A SELEÇÃO. Se `getImageData` falhar (canvas "sujo",
 * que é o que acontece abrindo a página por `file://`, onde cada arquivo é uma
 * origem diferente), o lutador é tratado como SEM corte: `--fe` vai a -1 e
 * `--fd` a 2, a rampa inteira cai fora do retrato e o painel fica igual ao de
 * antes. O aviso sai uma vez no console e o jogo segue inteiro. Faltando o
 * próprio `cortes.js`, `com-corte` nunca entra e nada muda.
 *
 * MEDIDO (30/11): com `getImageData` lançando SecurityError de propósito, sai
 * `{fe: null, fd: null}`, a figura continua visível e a grade continua
 * montada.
 */
(function () {
  'use strict';

  const ALTURA = 240;          // altura da análise; a largura sai da proporção
  const OPACO = 128;           // alfa acima disto é desenho
  const MIN_LINHAS = 0.05;     // menos linhas com desenho que isto: nada a medir
  const MIN_CORTE = 0.08;      // fração da altura na mesma coluna, EM SEQUÊNCIA
  const TOLERANCIA = 1;        // px

  /* A janela, em frações da ALTURA do painel. A arte é quadrada e ocupa a
     altura toda, então 1 unidade da imagem = 100cqh - é o que faz as contas do
     CSS baterem com as medidas daqui. */
  const MARGEM = 0.015;        // folga entre a borda da janela e o corte
  const MIN = 0.44;            // mais estreita que isto não vale a pena
  const MAX = 0.78;            // mais larga que isto deixa de ser janela

  const cache = new Map();     // src -> Promise<{fe, fd}>
  let avisou = false;

  /* ------------------------------------------------------- medir a imagem */
  function medir(im) {
    const h = ALTURA;
    const w = Math.max(1, Math.round(im.naturalWidth * h / im.naturalHeight));
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;     // pode lançar: ver o cabeçalho

    /* `esq`/`dir` sem as linhas vazias, para a contagem; `porLinha*` com um
       lugar por linha (-1 onde não há desenho), para medir SEQUÊNCIA. */
    const esq = [], dir = [];
    const porLinhaE = new Array(h).fill(-1), porLinhaD = new Array(h).fill(-1);
    for (let y = 0; y < h; y++) {
      let l = -1, r = -1;
      for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > OPACO) { l = x; break; }
      if (l < 0) continue;                          // linha vazia
      for (let x = w - 1; x >= 0; x--) if (d[(y * w + x) * 4 + 3] > OPACO) { r = x; break; }
      esq.push(l); dir.push(r);
      porLinhaE[y] = l; porLinhaD[y] = r;
    }

    /* A coluna mais repetida da borda. Vale como corte só se ela aparecer em
       pelo menos 8% da altura EM SEQUÊNCIA - ver o cabeçalho. */
    const corte = (v, linhas) => {
      if (v.length < h * MIN_LINHAS) return null;
      const conta = new Map();
      for (const x of v) conta.set(x, (conta.get(x) || 0) + 1);
      let melhor = -1, n = 0;
      conta.forEach((c, x) => { if (c > n) { n = c; melhor = x; } });
      if (melhor < 0) return null;
      /* a maior sequência de linhas seguidas naquela coluna */
      let maior = 0, atual = 0;
      for (let y = 0; y < h; y++) {
        const x = linhas[y];
        if (x >= 0 && Math.abs(x - melhor) <= TOLERANCIA) { atual++; if (atual > maior) maior = atual; }
        else atual = 0;
      }
      return maior >= h * MIN_CORTE ? melhor : null;
    };

    const ce = corte(esq, porLinhaE), cd = corte(dir, porLinhaD);
    return {
      fe: ce == null ? null : ce / w,
      fd: cd == null ? null : (cd + 1) / w,         // +1: a coluna inteira é desenho
      larg: w, alt: h,
    };
  }

  function analisar(src) {
    if (cache.has(src)) return cache.get(src);
    const p = new Promise((pronto) => {
      const im = new Image();
      im.onload = () => {
        try {
          pronto(medir(im));
        } catch (e) {
          if (!avisou) {
            avisou = true;
            console.warn('[cortes] não dá para ler os pixels dos retratos '
              + '(página aberta por file://?). Os painéis ficam sem janela, '
              + 'e o jogo segue igual.', e && e.message);
          }
          pronto({ fe: null, fd: null, sujo: true });
        }
      };
      im.onerror = () => pronto({ fe: null, fd: null, faltou: true });
      im.src = src;
    });
    cache.set(src, p);
    return p;
  }

  /* ---------------------------------------------------------- aplicar */
  /* Não há sinal a inverter para o 2P: a máscara é aplicada no espaço do
     próprio elemento e só depois o `scale: -1 1` a espelha junto com a
     imagem. (A janela, que era posicionada no painel, precisava inverter.) */
  function aplicar(quadro, src) {
    if (!quadro) return Promise.resolve(null);
    /* Marca de quem é a medida em curso. A análise é assíncrona e o gesto
       troca de lutador a cada 320 ms: sem isto, uma medida antiga chegando
       atrasada esmaeceria o retrato do lutador seguinte no lugar errado. */
    quadro.dataset.corte = src;
    return analisar(src).then((c) => {
      if (quadro.dataset.corte !== src) return null;
      /* Sem corte de um lado: o valor vai para FORA da imagem, e aquele lado
         não esmaece. -1 e 2 deixam a rampa inteira fora do retrato. */
      quadro.style.setProperty('--fe', c.fe == null ? -1 : c.fe.toFixed(4));
      quadro.style.setProperty('--fd', c.fd == null ? 2 : c.fd.toFixed(4));
      quadro.classList.add('com-corte');
      return { corte: c };
    });
  }

  function aquecer(srcs) { (srcs || []).forEach(analisar); }

  window.CORTES = { analisar, aplicar, aquecer };
})();
