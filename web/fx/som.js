/* som.js - Howler: efeitos, musica tema, desbloqueio e mudo.
 *
 * REGRA: o som e enfeite. Nenhuma informacao do jogo depende dele.
 * A feira e barulhenta (CLAUDE.md) e o jogo tem de funcionar no mudo.
 *
 * E o sinal do Faroeste NAO tem som, de proposito: o tempo de reacao e medido
 * a partir do quadro em que o sinal aparece, e o cerebro reage a som mais
 * rapido que a imagem. Som ali mudaria o que esta sendo medido, e o barulho do
 * salao deixaria a disputa injusta.
 *
 * --------------------------------------------------------------- a playlist
 *
 * As faixas sao lidas da PASTA `web/musica/`, pelo `/musicas` do servidor, em
 * ordem de nome. Nao ha lista nenhuma neste arquivo: copiar um arquivo novo
 * para a pasta ja o poe no rodizio, e so isso. Para mandar na ordem, ponha um
 * numero na frente do nome.
 *
 * Tocam em sequencia e em laco, na selecao E na partida, sem cortar na troca
 * de tela (sao a mesma pagina) e sem reiniciar a cada visitante. Ao COMECAR
 * uma partida a faixa da vez para e entra a seguinte - cada visitante pega o
 * jogo com outra musica.
 *
 * O laco e da PLAYLIST, nao da faixa: `loop` fica FALSE em todas, e quem
 * encadeia e o evento `ended` do proprio elemento <audio>.
 *
 * Por que o evento do elemento e nao o `onend` do Howler: em modo HTML5 o
 * Howler marca o fim com um `setTimeout` da duracao da faixa. Temporizador de
 * 5 min erra se a aba for congelada, e a feira passa a manha com a tela
 * ligada - a mesma razao pela qual o laco da faixa unica tambem saiu do
 * Howler. O `ended` e o navegador contando, nao nos.
 *
 * `html5: true` de proposito, por dois motivos:
 *   1. o arquivo e um .mp4 com faixa de VIDEO dentro. O caminho WebAudio
 *      (`html5: false`) baixa tudo e chama `decodeAudioData`, que nao tem de
 *      aceitar um container de video; o elemento <audio> toca so o audio.
 *   2. sao 6,5 MB. Em WebAudio isso vira PCM descomprimido na memoria; em
 *      HTML5 o navegador transmite do disco.
 *
 * Os arquivos NAO estao no git (sao trilha comercial, e o repositorio e
 * publico - ver .gitignore). Faixa que nao carregar e marcada e SALTADA; se
 * nenhuma carregar, o jogo roda inteiro sem musica. Nada aqui pode quebrar o
 * jogo por falta de um MP4.
 *
 * ---------------------------------------------------------- dois volumes
 *
 * Musica e efeitos tem controles separados: a musica fica alta no estande
 * vazio e tem de baixar quando alguem esta jogando, sem levar os efeitos
 * embora. Por isso `Howler.volume()` (que e global) fica FIXO em 1 e cada
 * volume e aplicado no seu proprio lugar - no `play()` dos efeitos e no
 * `volume()` da musica.
 */

const ARQUIVOS = ['tic', 'whoosh', 'impacto', 'carga', 'trava', 'cartaz', 'ponto', 'ko'];
const PASTA_MUSICA = 'musica/';
const LISTA_MUSICA = 'musicas';     // o servidor le a pasta e devolve os nomes
const CHAVE = 'cgn_som';

const bancos = {};
let vivos = {};                 // id da voz em curso, por som (para o fade da carga)
let lista = [];                 // [{ src, nome, h, ok }] - a playlist montada
let atual = 0;                  // indice da faixa da vez
let temMusica = false;          // false se NENHUM dos arquivos existir no disco

/* ---- bordoes dos lutadores (sons/bordoes/<id>.mp3, fora do git) ---- */
/* Teto de seguranca para um audio comprido nao travar a selecao. Subiu de
   4000 para 5200 em 30/11: o bordao do Bonner tem DUAS falas, uma ate 2,3 s e
   outra de 4,46 a 5,08 s, com uma pausa no meio que e parte da piada. Cortar
   em 4 s comia a segunda. Os outros 21 continuam abaixo de 4 s, entao na
   pratica isto so muda o dele.
   CONSEQUENCIA: a fala do Bonner termina por volta de 5,05 s depois da trava
   e o Versus entra aos 5 s (`T_ESPERA_2P`), ou seja ela passa uns 50 ms por
   cima da vinheta. Para ela caber inteira antes, `T_ESPERA_2P` teria de ir a
   5400 - ao custo de 0,4 s por visitante. */
const MAX_BORDAO_MS = 5200;
/* Quanto a musica cai enquanto um lutador fala. Sao DOIS limites, de
   proposito: a proporcao sozinha nao resolvia, porque o volume da musica e
   escolhido no painel. Com a musica em 100%, 30% dela ainda da 0,30 - quase o
   nivel da propria voz (0,9 x volume dos efeitos), e quem esta no estande
   diz, com razao, que "a musica nao abaixa". O teto absoluto garante que
   enquanto alguem fala a musica fica baixa de verdade, em qualquer ajuste. */
const ABAIXA_MUSICA = 0.22;     // proporcao do volume escolhido
const TETO_FALANDO = 0.12;      // ...e nunca acima disto, em termos absolutos
const bordoes = {};             // id do lutador -> Howl (false = arquivo nao existe)
let falando = [];               // bordoes tocando agora: [{ h, voz, corte }]

function howlBordao(id) {
  if (!id || typeof Howl === 'undefined') return null;
  let h = bordoes[id];
  if (h === false) return null;                     // ja sabemos que nao existe
  if (!h) {
    h = bordoes[id] = new Howl({ src: [`sons/bordoes/${id}.mp3`], preload: true });
    h.once('loaderror', () => { bordoes[id] = false; });
  }
  return h;
}

function calar(fala, fadeMs) {
  const i = falando.indexOf(fala);
  if (i < 0) return;
  falando.splice(i, 1);
  clearTimeout(fala.corte);
  const { h, voz } = fala;
  if (fadeMs > 0 && h.playing(voz)) {
    h.fade(h.volume(voz), 0, fadeMs, voz);
    setTimeout(() => h.stop(voz), fadeMs + 20);
  } else h.stop(voz);
  if (!falando.length) SOM.musicaVoltar();         // ninguem falando: musica volta
}

function faixa() { return lista[atual] || null; }

/* Nome legivel a partir do arquivo: tira a extensao, o numero da frente que
   so serve para ordenar, e troca _ e - por espaco. */
function nomeDe(src) {
  return src.split('/').pop().replace(/\.[^.]+$/, '')
    .replace(/^\d+\s*[-_.]\s*/, '')
    .replace(/[_-]+/g, ' ').trim();
}

function criarFaixa(src, som) {
  const f = { src, nome: nomeDe(src), ok: true, h: null };
  f.h = new Howl({
    src: [src], html5: true, loop: false, preload: true,
    volume: som.mudo ? 0 : som.volMusica,
    onloaderror: () => {
      f.ok = false;
      if (!tocaveis().length) temMusica = false;
      else if (faixa() === f) SOM.proximaFaixa();   // era a da vez: salta
    },
    onplayerror: () => { /* bloqueio de autoplay: o desbloqueio tenta de novo */ },
    onplay: () => ligarFim(f),
  });
  return f;
}

/* ------------------------------------------- a fila travada do Howler
   MEDIDO (30/11, no navegador): mudar de faixa e mexer no volume no MESMO
   instante perdia a mudanca de volume. O caminho: em modo HTML5, `node.play()`
   devolve uma promessa e o Howler liga `_playLock` enquanto ela nao resolve;
   um `volume()` ou `fade()` pedido nessa janela nao e aplicado, vai para
   `_queue` com `event: 'volume'` - e essa fila so ANDA quando chega um evento
   do mesmo tipo, que nunca chega porque foi exatamente o pedido que ficou na
   fila. O sintoma era: apertar M junto da troca de faixa pausava a musica (o
   `pause` tambem fica na fila, mas o navegador ja parou o elemento) e o volume
   continuava no valor antigo, voltando ALTO no desmudo.

   Nao da para contornar escrevendo em `node.volume` direto: o Howler
   sobrescreveria na chamada seguinte, com o `_volume` dele, que estaria
   errado. Entao: se estiver travado, tenta de novo no quadro seguinte. A
   promessa de um `<audio>` local resolve em milissegundos; as 20 tentativas de
   30 ms existem para o caso patologico, nao para o normal. */
function comHowl(h, fn, tentativas = 20) {
  if (!h) return;
  if (h._playLock && tentativas > 0) {
    setTimeout(() => comHowl(h, fn, tentativas - 1), 30);
    return;
  }
  fn(h);
}

function tocaveis() { return lista.filter((f) => f.ok); }

/* Encadeia a proxima faixa no evento do proprio <audio>. O no e o mesmo
   durante a vida do Howl e `onplay` dispara a cada play, entao a marca no
   dataset impede empilhar um ouvinte por tecla apertada. */
function ligarFim(f) {
  const no = f.h && f.h._sounds[0] && f.h._sounds[0]._node;
  if (!no) return;
  no.loop = false;                                 // o laco e da playlist
  if (no.dataset.cgnFim === '1') return;
  no.dataset.cgnFim = '1';
  no.addEventListener('ended', () => { if (faixa() === f) SOM.proximaFaixa(); });
}

export const SOM = {
  mudo: false,
  volEfeitos: 0.6,
  volMusica: 0.45,              // abaixo dos efeitos: ela e fundo, nao evento
  carregado: false,

  iniciar() {
    let guardado = {};
    try { guardado = JSON.parse(localStorage.getItem(CHAVE) || '{}'); } catch (e) { }
    this.mudo = !!guardado.mudo;
    // `volume` e a chave antiga, de quando havia um volume so
    const antigo = typeof guardado.volume === 'number' ? guardado.volume : 0.6;
    this.volEfeitos = typeof guardado.efeitos === 'number' ? guardado.efeitos : antigo;
    this.volMusica = typeof guardado.musica === 'number' ? guardado.musica : 0.45;

    if (typeof Howl === 'undefined') return;           // sem vendor: segue mudo
    ARQUIVOS.forEach((id) => {
      bancos[id] = new Howl({ src: [`sons/${id}.wav`], preload: true, html5: false });
    });

    /* A lista chega do servidor, entao a montagem e assincrona. Enquanto ela
       nao chega, `temMusica` ja e true para o painel nao dizer "nao achei
       musica" antes de ter procurado. */
    temMusica = true;
    /* a lista vem do servidor; so depois dela da para tentar tocar */
    this.montarPlaylist().then(() => this.musicaLigar());

    Howler.volume(1);            // ver o comentario do cabecalho: fica fixo
    this.carregado = true;

    /* O navegador nao toca som antes de um clique ou tecla, e aqui a selecao e
       feita pelo CORPO: da para jogar a manha inteira sem tocar no teclado.
       Por isso a primeira tecla ou clique destrava, e enquanto nao destravar
       aparece um aviso na tela (ver index.js). */
    const destravar = () => {
      if (window.Howler && Howler.ctx && Howler.ctx.state !== 'running') Howler.ctx.resume();
      this.musicaLigar();
    };
    addEventListener('keydown', destravar, { passive: true });
    addEventListener('pointerdown', destravar, { passive: true });

    /* Tenta tocar ja. Em maquina onde o navegador confia no site (e a do
       estande vai ser, depois de alguns usos) a musica comeca sozinha com a
       tela aberta, que e o que se quer num estande vazio chamando gente.
       Onde o navegador bloquear, cai no `onplayerror` e nada acontece - o
       aviso na tela e a primeira tecla resolvem. */
    this.musicaLigar();
  },

  destravado() {
    if (!this.carregado) return false;
    // com musica em HTML5 o audio pode estar tocando mesmo sem contexto WebAudio
    if (this.musicaTocando()) return true;
    if (!window.Howler || !Howler.ctx) return false;
    return Howler.ctx.state === 'running';
  },

  /* ------------------------------------------------------------- musica */

  /* Monta a playlist a partir do que existe na pasta. Chamada no inicio e
     pelo botao RELER PASTA do painel - ninguem precisa reiniciar o jogo para
     uma musica nova entrar. */
  async montarPlaylist() {
    let nomes = [];
    try {
      const resp = await fetch(LISTA_MUSICA, { cache: 'no-store' });
      if (resp.ok) nomes = await resp.json();
    } catch (e) { /* servidor fora: segue sem musica */ }
    if (!Array.isArray(nomes) || !nomes.length) {
      lista.forEach((f) => { if (f.h) f.h.unload(); });
      lista = []; atual = 0; temMusica = false;
      return 0;
    }
    /* o que ja estava tocando continua: remontar do zero cortaria a musica a
       cada releitura da pasta */
    const antes = new Map(lista.map((f) => [f.src, f]));
    lista = nomes.map((n) => {
      const src = PASTA_MUSICA + n;
      const ja = antes.get(src);
      if (ja) { antes.delete(src); return ja; }
      return criarFaixa(src, this);
    });
    antes.forEach((f) => { if (f.h) f.h.unload(); });   // sumiu da pasta
    const tocando = lista.findIndex((f) => f.h && f.h.playing());
    atual = tocando >= 0 ? tocando : Math.min(atual, lista.length - 1);
    temMusica = true;
    return lista.length;
  },

  musicaExiste() { return temMusica; },

  musicaTocando() { const f = faixa(); return !!(f && f.h && f.h.playing()); },

  /* nome da faixa da vez e quantas existem no disco - o painel mostra isso */
  faixaNome() { const f = faixa(); return f ? f.nome : ''; },
  faixaN()    { return atual + 1; },
  faixasQuantas() { return tocaveis().length; },
  faixasTotal()   { return lista.length; },

  musicaLigar() {
    const f = faixa();
    if (!f || !f.ok || !temMusica || this.mudo) return;
    if (!f.h.playing()) f.h.play();
  },

  musicaParar() { const f = faixa(); if (f && f.h) f.h.pause(); },

  /* Passa para a faixa seguinte que exista e toca. Chamada pelo `ended` da
     faixa e pelo botao do painel. Faixa que nao carregou e saltada; se
     nenhuma carregou, nao faz nada. */
  proximaFaixa() {
    if (!lista.length) return;
    if (!tocaveis().length) { temMusica = false; return; }
    const antes = faixa();
    if (antes && antes.h) antes.h.stop();
    let n = atual;
    for (let k = 0; k < lista.length; k++) {
      n = (n + 1) % lista.length;
      if (lista[n].ok) break;
    }
    atual = n;
    this.musicaLigar();
  },

  /* O volume vai em TODAS as faixas, nao so na que toca: a seguinte ja comeca
     no nivel certo, inclusive se a troca cair no meio de um bordao. */
  volumeMusica(v) { lista.forEach((f) => comHowl(f.h, (h) => h.volume(v))); },

  ajustarMusica(v) {
    this.volMusica = Math.max(0, Math.min(1, v));
    this.volumeMusica(this.mudo ? 0 : this.volMusica);
    this.gravar();
  },

  /* ------------------------------------------------------------- efeitos */

  tocar(id, vol = 1) {
    if (this.mudo || !this.carregado) return null;
    const h = bancos[id];
    if (!h) return null;
    const voz = h.play();
    h.volume(this.nivel(vol), voz);
    vivos[id] = voz;
    return voz;
  },

  nivel(vol) { return Math.max(0, Math.min(1, vol * this.volEfeitos)); },

  /* a carga e um som longo cujo volume acompanha o quanto ja foi segurado */
  volumeDe(id, vol) {
    const h = bancos[id];
    if (h && vivos[id] != null) h.volume(this.nivel(vol), vivos[id]);
  },

  parar(id, fadeMs = 100) {
    const h = bancos[id];
    if (!h || vivos[id] == null) return;
    const voz = vivos[id];
    h.fade(h.volume(voz), 0, fadeMs, voz);
    setTimeout(() => h.stop(voz), fadeMs + 20);
    vivos[id] = null;
  },

  tocando(id) { return vivos[id] != null && bancos[id] && bancos[id].playing(vivos[id]); },

  ajustarEfeitos(v) {
    this.volEfeitos = Math.max(0, Math.min(1, v));
    this.gravar();
  },

  /* ------------------------------------------------------------- bordoes */

  /* Bordao do lutador ao travar: sons/bordoes/<id>.mp3, no maximo 4 s.
     Os arquivos ja saem cortados em 4 s, mas o limite fica aqui tambem para
     um audio novo e comprido nao travar a selecao. Sem o arquivo, nao toca
     nada e o jogo segue igual. Um bordao novo cala o que estiver tocando. */
  bordao(id) { this.bordoesJuntos([id]); },

  /* Toca um ou mais bordoes. Hoje o jogo so chama com UM id de cada vez: os
     dois lutadores falando ao mesmo tempo no face a face viravam uma mistura
     em que nao se entendia nenhum dos dois. Agora cada um fala na sua vez, ao
     travar. A funcao continua aceitando lista porque calar/abaixar a musica ja
     era feito em conjunto, e porque e ela que garante que um bordao novo cala
     o anterior. */
  bordoesJuntos(ids) {
    this.pararBordao(0);
    if (this.mudo || !this.carregado) return;
    ids.forEach((id) => {
      const h = howlBordao(id);
      if (!h) return;
      const voz = h.play();
      h.volume(this.nivel(0.9), voz);
      const fala = { h, voz, corte: 0 };
      // o corte dos 4 s cala so ESTA voz
      fala.corte = setTimeout(() => calar(fala, 300), MAX_BORDAO_MS - 300);
      h.once('end', () => calar(fala, 0), voz);
      falando.push(fala);
    });
    if (falando.length) this.musicaAbaixar();
  },

  /* carrega todos de uma vez, para a duracao ja ser conhecida no face a face */
  prepararBordoes(ids) {
    if (this.carregado) ids.forEach(howlBordao);
  },

  /* quanto tempo (ms) o bordao vai ocupar: 0 se nao vai tocar. Olha o contexto
     WebAudio, nao destravado(): a musica (HTML5) pode tocar sem ele, e o
     bordao (WebAudio) nao. */
  duracaoBordao(id) {
    if (this.mudo || !window.Howler || !Howler.ctx || Howler.ctx.state !== 'running') return 0;
    const h = howlBordao(id);
    if (!h) return 0;
    if (h.state() !== 'loaded') return MAX_BORDAO_MS;  // ainda carregando: reserva o maximo
    return Math.min(h.duration() * 1000, MAX_BORDAO_MS);
  },

  /* cala todos os bordoes (nova trava, destravar, voltar para a selecao) */
  pararBordao(fadeMs = 300) {
    falando.slice().forEach((fala) => calar(fala, fadeMs));
  },

  /* so mexe na musica se ela estiver tocando: sem o arquivo (fora do git) o
     Howl fica carregando, e um fade pedido ai ficaria na fila do Howler */
  musicaAbaixar() {
    if (!this.musicaTocando() || this.mudo) return;
    const alvo = Math.min(this.volMusica * ABAIXA_MUSICA, TETO_FALANDO);
    const f = faixa();
    comHowl(f.h, (h) => h.fade(h.volume(), alvo, 150));
    lista.forEach((o) => { if (o !== f) comHowl(o.h, (h) => h.volume(alvo)); });
  },

  musicaVoltar() {
    if (this.mudo) return;
    const f = faixa();
    const alvo = this.volMusica;
    if (f && f.h) comHowl(f.h, (h) => { if (h.playing()) h.fade(h.volume(), alvo, 400); });
    lista.forEach((o) => { if (o !== f) comHowl(o.h, (h) => h.volume(alvo)); });
  },

  /* ------------------------------------------------------------- mudo */

  alternarMudo() {
    this.mudo = !this.mudo;
    this.volumeMusica(this.mudo ? 0 : this.volMusica);
    if (this.mudo) lista.forEach((f) => comHowl(f.h, (h) => h.pause()));
    else this.musicaLigar();
    if (this.mudo) ARQUIVOS.forEach((id) => { if (bancos[id]) bancos[id].stop(); });
    if (this.mudo) this.pararBordao(0);
    this.gravar();
    return this.mudo;
  },

  gravar() {
    try {
      localStorage.setItem(CHAVE, JSON.stringify({
        mudo: this.mudo, efeitos: this.volEfeitos, musica: this.volMusica,
      }));
    } catch (e) { }
  },
};
