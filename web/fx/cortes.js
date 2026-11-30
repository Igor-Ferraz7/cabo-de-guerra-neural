/* cortes.js - acha o corte reto do retrato e abre uma janela que o esconde.
 *
 * O PROBLEMA. Vários retratos de `web/img/` têm o personagem cortado por uma
 * linha vertical reta - sobra de como a arte foi gerada. No painel da seleção
 * isso aparece como um corte seco no ombro ou no braço, e o contorno do
 * `drop-shadow` ainda DESENHA essa linha, que é o pior dos dois mundos: em vez
 * de disfarçar, sublinha.
 *
 * A SOLUÇÃO. O personagem só aparece dentro de uma faixa vertical inclinada no
 * meio do painel, e o resto escurece - os slots do 2XKO. Para cada lutador, a
 * janela é aberta o mais larga possível SEM mostrar o corte.
 *
 * COMO O CORTE É ACHADO. Desenhando o retrato num canvas de 240 px de altura e
 * lendo o canal alfa. Para cada linha, guarda-se a primeira e a última coluna
 * opaca. Um CONTORNO DE VERDADE varia de linha para linha; um CORTE, não - ele
 * é a mesma coluna em dezenas de linhas seguidas. Então: se pelo menos 8% das
 * linhas começam (ou terminam) na mesma coluna, com 1 px de tolerância, aquilo
 * é corte. É isto que dispensa uma tabela escrita à mão com 16 lutadores, que
 * teria de ser refeita a cada arte nova.
 *
 * POR QUE SCRIPT CLÁSSICO E NÃO MÓDULO, estando em `fx/`: quem precisa disto é
 * o `app.js`, que é script clássico e pinta o primeiro lutador ainda durante o
 * carregamento. Módulo só executa DEPOIS de todos os scripts clássicos, e a
 * primeira pintura sairia sem janela - um pulo visível a cada abertura da
 * página. Fala por `window.CORTES`, a mesma convenção do `window.FX`.
 *
 * NADA AQUI PODE QUEBRAR A SELEÇÃO. Se `getImageData` falhar (canvas "sujo",
 * que é o que acontece abrindo a página por `file://`, onde cada arquivo é uma
 * origem diferente), o lutador é tratado como SEM corte e sai a JANELA PADRÃO:
 * a mais larga, centrada - a mesma que levam os retratos que de fato não têm
 * corte. O aviso sai uma vez no console e o jogo segue inteiro. Faltando o
 * próprio `cortes.js`, `com-janela` nunca entra e o painel fica como era.
 *
 * MEDIDO (30/11): com `getImageData` lançando SecurityError de propósito, sai
 * `{fe: null, fd: null}`, a janela fica em 0,780 centrada, a figura continua
 * visível e a grade continua montada.
 */
(function () {
  'use strict';

  const ALTURA = 240;          // altura da análise; a largura sai da proporção
  const OPACO = 128;           // alfa acima disto é desenho
  const MIN_LINHAS = 0.05;     // menos linhas com desenho que isto: nada a medir
  const MIN_CORTE = 0.08;      // fração das linhas que tem de cair na MESMA coluna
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

    const esq = [], dir = [];
    for (let y = 0; y < h; y++) {
      let l = -1, r = -1;
      for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > OPACO) { l = x; break; }
      if (l < 0) continue;                          // linha vazia
      for (let x = w - 1; x >= 0; x--) if (d[(y * w + x) * 4 + 3] > OPACO) { r = x; break; }
      esq.push(l); dir.push(r);
    }

    /* A coluna mais repetida da borda. Se ela se repete em pelo menos 8% das
       linhas, é corte; senão é contorno e não há nada a esconder. */
    const corte = (v) => {
      if (v.length < h * MIN_LINHAS) return null;
      const conta = new Map();
      for (const x of v) conta.set(x, (conta.get(x) || 0) + 1);
      let melhor = -1, n = 0;
      conta.forEach((c, x) => { if (c > n) { n = c; melhor = x; } });
      let k = 0;
      for (const x of v) if (Math.abs(x - melhor) <= TOLERANCIA) k++;
      return k >= h * MIN_CORTE ? melhor : null;
    };

    const ce = corte(esq), cd = corte(dir);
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

  /* --------------------------------------------------- calcular a janela */
  /* Abre o mais largo que der entre os dois cortes e, quando o corte é de um
     lado só, desloca a janela para o lado livre em vez de estreitar à toa. */
  function janelaDe(c) {
    const lo = c.fe == null ? -0.15 : c.fe + MARGEM;
    const hi = c.fd == null ? 1.15 : c.fd - MARGEM;
    const w = Math.max(MIN, Math.min(MAX, hi - lo));
    let cx = Math.min(Math.max(0.5, lo + w / 2), hi - w / 2);
    /* Espaço livre menor que o mínimo: não dá para esconder os dois cortes.
       Centraliza no que sobrou e aceita - o resto é arte nova, não código. */
    if (hi - lo < MIN) cx = (lo + hi) / 2;
    return { w, c: cx, apertado: hi - lo < MIN };
  }

  /* ----------------------------------------------------------- a camada */
  /* O `fx/selecao.js` cria a `.fx-camada` e REAPROVEITA uma que já exista, de
     modo que criá-la aqui antes dele é seguro. Criar é necessário: sem ela não
     há o que recortar, e o escurecimento de fora da janela cobriria a figura. */
  function garantirCamada(quadro) {
    let camada = quadro.querySelector('.fx-camada');
    if (camada) return camada;
    const fig = quadro.querySelector('.fig');
    if (!fig) return null;
    camada = document.createElement('div');
    camada.className = 'fx-camada';
    quadro.insertBefore(camada, fig);
    camada.appendChild(fig);
    return camada;
  }

  /* ------------------------------------------------------------- a fita */
  /* Nome do lutador correndo em letras vazadas atrás da janela, nas fitas do
     2XKO. O texto vai DUAS vezes seguidas e a animação anda -50%: assim o laço
     não tem emenda, qualquer que seja o tamanho do nome. */
  function fita(quadro, nome) {
    let f = quadro.querySelector('.fita');
    if (!f) {
      f = document.createElement('div');
      f.className = 'fita';
      f.innerHTML = '<span></span><span></span>';
      const raios = quadro.querySelector('.raios');
      quadro.insertBefore(f, raios ? raios.nextSibling : quadro.firstChild);
    }
    const t = ((nome || '').toUpperCase() + ' • ').repeat(6);
    f.querySelectorAll('span').forEach((s) => { s.textContent = t + t; });
  }

  /* ---------------------------------------------------------- aplicar */
  /* `lado2` inverte o sinal de --jx porque o painel do 2P é espelhado
     (`scale: -1 1`): sem isso a janela fugiria para o lado errado nele. */
  function aplicar(quadro, src, lado2, nome) {
    if (!quadro) return Promise.resolve(null);
    garantirCamada(quadro);
    fita(quadro, nome);
    /* Marca de quem é a janela que está sendo medida. A análise é assíncrona e
       o gesto troca de lutador a cada 320 ms: sem isto, uma medida antiga
       chegando atrasada pintaria a janela do lutador anterior. */
    quadro.dataset.janela = src;
    return analisar(src).then((c) => {
      if (quadro.dataset.janela !== src) return null;
      const j = janelaDe(c);
      quadro.style.setProperty('--jwn', j.w.toFixed(3));
      quadro.style.setProperty('--jx', ((lado2 ? -1 : 1) * (j.c - 0.5)).toFixed(3));
      quadro.classList.add('com-janela');
      return { corte: c, janela: j };
    });
  }

  function aquecer(srcs) { (srcs || []).forEach(analisar); }

  window.CORTES = { analisar, janelaDe, aplicar, aquecer, MARGEM, MIN, MAX };
})();
