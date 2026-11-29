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

  /* ------------------------------------------------------------- mudo */

  alternarMudo() {
    this.mudo = !this.mudo;
    if (musica) {
      musica.volume(this.mudo ? 0 : this.volMusica);
      if (this.mudo) musica.pause(); else this.musicaLigar();
    }
    if (this.mudo) ARQUIVOS.forEach((id) => { if (bancos[id]) bancos[id].stop(); });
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
