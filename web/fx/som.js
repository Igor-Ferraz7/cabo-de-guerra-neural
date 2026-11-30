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
 * ------------------------------------------------------------------ a musica
 *
 * `musica/tema.mp4` toca em laco na selecao E na partida, sem cortar na troca
 * de tela - sao a mesma pagina, e reiniciar a faixa a cada partida daria um
 * pulo audivel a cada visitante.
 *
 * `html5: true` de proposito, por dois motivos:
 *   1. o arquivo e um .mp4 com faixa de VIDEO dentro. O caminho WebAudio
 *      (`html5: false`) baixa tudo e chama `decodeAudioData`, que nao tem de
 *      aceitar um container de video; o elemento <audio> toca so o audio.
 *   2. sao 6,5 MB. Em WebAudio isso vira PCM descomprimido na memoria; em
 *      HTML5 o navegador transmite do disco.
 *
 * O arquivo NAO esta no git (e trilha comercial, e o repositorio e publico -
 * ver .gitignore). Se ele faltar, `onloaderror` apaga a musica e o resto do
 * jogo continua inteiro. Nada aqui pode quebrar o jogo por falta de um MP4.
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
const MUSICA = 'musica/tema.mp4';
const CHAVE = 'cgn_som';

const bancos = {};
let vivos = {};                 // id da voz em curso, por som (para o fade da carga)
let musica = null;
let temMusica = false;          // false se o arquivo nao existir no disco

/* ---- bordoes dos lutadores (sons/bordoes/<id>.mp3, fora do git) ---- */
const MAX_BORDAO_MS = 4000;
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

    musica = new Howl({
      src: [MUSICA], format: ['mp4'], html5: true, loop: true, preload: true,
      volume: this.mudo ? 0 : this.volMusica,
      onloaderror: () => { temMusica = false; },
      onplayerror: () => { /* bloqueio de autoplay: o desbloqueio tenta de novo */ },
      /* `loop: true` no Howl, em modo HTML5, e feito por um TEMPORIZADOR do
         Howler, nao pelo elemento <audio> - ele deixa `node.loop` em false.
         Temporizador de 5 min erra se a aba for congelada, e a feira passa
         horas com a tela ligada. Ligar o laco no proprio elemento manda o
         navegador fazer isso, que e o caminho que nao depende de nada nosso. */
      onplay: () => {
        const no = musica && musica._sounds[0] && musica._sounds[0]._node;
        if (no) no.loop = true;
      },
    });
    temMusica = true;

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

  musicaExiste() { return temMusica; },

  musicaTocando() { return !!(musica && musica.playing()); },

  musicaLigar() {
    if (!musica || !temMusica || this.mudo) return;
    if (!musica.playing()) musica.play();
  },

  musicaParar() { if (musica) musica.pause(); },

  ajustarMusica(v) {
    this.volMusica = Math.max(0, Math.min(1, v));
    if (musica) musica.volume(this.mudo ? 0 : this.volMusica);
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
    musica.fade(musica.volume(), alvo, 150);
  },

  musicaVoltar() {
    if (this.musicaTocando() && !this.mudo) musica.fade(musica.volume(), this.volMusica, 400);
  },

  /* ------------------------------------------------------------- mudo */

  alternarMudo() {
    this.mudo = !this.mudo;
    if (musica) {
      musica.volume(this.mudo ? 0 : this.volMusica);
      if (this.mudo) musica.pause(); else this.musicaLigar();
    }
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
