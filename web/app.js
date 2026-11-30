/* ==========================================================================
   Cabo de Guerra Neural - interface no navegador

     - este arquivo cuida da camera, do desenho, da selecao e do HUD;
     - o servidor.py cuida do YOLO-Pose e das regras da partida.

   O video NAO vai e volta pela rede: ele e exibido direto do getUserMedia,
   a 30 quadros por segundo. Para o servidor vai so um JPEG pequeno, e de
   volta vem so os 17 pontos de cada jogador.

   A selecao de lutador e feita PELO CORPO, com os mesmos pontos do YOLO:
   bracos estao longe do teclado numa feira. Levantar uma das maos troca de
   lutador, levantar as duas e segurar confirma. O teclado continua valendo
   para quem estiver operando o estande.
   ========================================================================== */

// ------------------------------------------------------------- lutadores
const LUTADORES = [
  {id:'blindado',  nome:'Blindado DJ',     curto:'Blindado',  ori:'Paredão de som',     estilo:'Passinho blindado',  cor:'#d4a017', fx:50, fy:38, stats:[5,3,3,4]},
  {id:'bolsonaro', nome:'Bolsonaro',       curto:'Bolsonaro', ori:'Arquibancada',       estilo:'Marcha batida',      cor:'#2fa84f', fx:50, fy:32, stats:[4,3,4,3]},
  {id:'davi',      nome:'Davi Brito',      curto:'Davi',      ori:'Casa mais vigiada',  estilo:'Jogo de cintura',    cor:'#ff7a1a', fx:50, fy:35, stats:[4,4,3,4]},
  {id:'katniss',   nome:'Katniss',         curto:'Katniss',   ori:'Distrito 12',        estilo:'Arco e flecha',      cor:'#5d6d7e', fx:50, fy:33, stats:[3,5,5,4]},
  {id:'lactea',    nome:'Láctea',          curto:'Láctea',    ori:'Academia 24 horas',  estilo:'Supino sorridente',  cor:'#19c3b2', fx:50, fy:33, stats:[5,2,3,3]},
  {id:'lula',      nome:'Lula',            curto:'Lula',      ori:'Torno mecânico',     estilo:'Queda de braço',     cor:'#e8322b', fx:50, fy:40, stats:[4,2,4,5]},
  {id:'poze',      nome:'MC Poze do Rodo', curto:'Poze',      ori:'Baile do Rodo',      estilo:'Corre de grau',      cor:'#c9ccd3', fx:50, fy:35, stats:[3,5,3,4]},
  {id:'michael',   nome:'Michael Scott',   curto:'Michael',   ori:'Escritório de papel',estilo:'Abraço corporativo', cor:'#2f6bff', fx:50, fy:33, stats:[2,3,4,2]},
  {id:'neymar',    nome:'Neymar Jr',       curto:'Neymar',    ori:'Beira do gramado',   estilo:'Drible e cai',       cor:'#ffd400', fx:50, fy:35, stats:[3,5,4,5]},
  {id:'mentalista',nome:'O Mentalista',    curto:'Mentalista',ori:'Sala de interrogatório', estilo:'Leitura de corpo', cor:'#4aa8ff', fx:50, fy:33, stats:[2,4,4,5]},
  {id:'pastor',    nome:'Pastor Mirim',    curto:'Pastor',    ori:'Púlpito',            estilo:'Oração em pé',       cor:'#1f7a8c', fx:50, fy:33, stats:[3,3,4,4]},
  {id:'rumpel',    nome:'Rumpelstiltskin', curto:'Rumpel',    ori:'Pântano de Shrek',   estilo:'Contrato rasteiro',  cor:'#7ac943', fx:50, fy:38, stats:[2,4,3,5]},
  {id:'vini',      nome:'Vini Jr',         curto:'Vini',      ori:'Ponta esquerda',     estilo:'Pedalada',           cor:'#8a3ffc', fx:50, fy:33, stats:[3,5,4,4]},
  {id:'virginia',  nome:'Virgínia',        curto:'Virgínia',  ori:'Live das 20h',       estilo:'Dancinha de corte',  cor:'#ff2d8a', fx:50, fy:33, stats:[3,4,3,4]},
  {id:'elon',      nome:'Elon Musk',       curto:'Elon',      ori:'Rumo a Marte',       estilo:'Foguete reutilizável', cor:'#a3542a', fx:50, fy:33, stats:[3,3,5,4]},
  {id:'jacare',    nome:'Rela no Jacaré',  curto:'Jacaré',    ori:'Beira da lagoa',     estilo:'Passinho de rabo',   cor:'#556b2f', fx:58, fy:22, stats:[5,2,4,3]},
  // ---- entraram em 30/11, com as cores escolhidas por DISTANCIA das 16 que
  // ja existiam (ver ARTE.md 2.3): duas cores parecidas fariam dois lutadores
  // diferentes parecerem o mesmo de longe, e o painel inteiro se pinta com ela.
  {id:'padrekelmom',  nome:'Padre Kelmom',   curto:'Kelmom',    ori:'Sermão sem corte',   estilo:'Bênção de cotovelo', cor:'#6b08b2', fx:50, fy:33, stats:[3,2,4,5]},
  {id:'williambonner',nome:'William Bonner', curto:'Bonner',    ori:'Bancada das 20h30',  estilo:'Boa noite de pé',    cor:'#0808b2', fx:50, fy:33, stats:[2,3,5,5]},
  {id:'jojotodynho',  nome:'Jojo Todynho',   curto:'Jojo',      ori:'Cozinha do baile',   estilo:'Grito de guerra',    cor:'#f248f2', fx:50, fy:33, stats:[5,3,3,4]},
  {id:'dileira',      nome:'Dileira',        curto:'Dileira',   ori:'Mesa de bar',        estilo:'Beija, mata ou casa',cor:'#b2086b', fx:50, fy:33, stats:[3,4,3,3]},
  {id:'neto',         nome:'Craque Neto',    curto:'Neto',      ori:'Mesa redonda',       estilo:'Berro de arquibancada', cor:'#d5f248', fx:50, fy:33, stats:[4,3,4,2]},
  {id:'gustavolima',  nome:'Gusttavo Lima',  curto:'Gusttavo',  ori:'Palco do sertanejo', estilo:'Embalo de embaixador',  cor:'#48f281', fx:50, fy:33, stats:[3,4,4,4]},
];
const ROTULOS = ['Força', 'Velocidade', 'Alcance', 'Técnica'];
const arte = (f) => `img/${f.id}.webp`;            // 1000px, so o painel grande
const mini = (f) => `img/mini/${f.id}.webp`;       // 240px, grade e avatares

/* Antes isto carregava os CATORZE retratos de 1000 px de uma vez, no load.
   Decodificar imagem roda na mesma linha de execucao que a animacao, entao a
   tela de selecao nascia engasgada. Agora: as miniaturas saem na frente,
   porque a grade precisa delas para desenhar; os grandes sao decodificados um
   a um em tempo ocioso, para a primeira troca de lutador nao gaguejar. */
LUTADORES.forEach(f => { const i = new Image(); i.src = mini(f); });

const ocioso = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
(function aquecerGrandes(n = 0) {
  if (n >= LUTADORES.length) return;
  ocioso(() => {
    const i = new Image();
    i.src = arte(LUTADORES[n]);
    const seguir = () => aquecerGrandes(n + 1);
    (i.decode ? i.decode().then(seguir, seguir) : (i.onload = seguir));
  });
})();

// ------------------------------------------------------------- constantes
const LARGURA_ANALISE = 480;
const QUALIDADE_JPEG  = 0.6;
const CONF_MIN        = 0.4;
const J1 = '#f5c542', J2 = '#ec5ca0';

const T_CONFIRMA = 1.2;    // segundos com os dois bracos no alto
const T_REPETE   = 320;    // ms entre trocas enquanto o braco fica no alto
const T_PAROU    = 350;    // ms sem trocar antes de valer "o cursor parou"
/* declarado aqui em cima de proposito: ja perdemos uma tela inteira com um
   `let` de modulo lido antes da declaracao (zona morta temporal) */
let cartazEntradaPendente = false;
const T_PRONTOS  = 2000;   // ms na tela "PRONTOS!" antes da partida
/* Pausa entre travar o 2P e entrar no face a face. Existe para o bordao do 2P
   ter tempo de falar sozinho: antes, travar o segundo cortava na hora para o
   Versus e os dois bordoes saiam por cima um do outro.
   Os arquivos de bordao tem 4 s (ver COMO_RODAR.md), e o bordao comeca 250 ms
   depois da trava, entao com 3 s ele ainda esta tocando quando a vinheta
   entra - e segue tocando por cima dela, que e melhor que ser cortado. Para a
   fala terminar ANTES do Versus, este numero teria de ser 4500.
   Em 30/11 subiu para 5000, com contagem regressiva na tela: assim a fala do
   2P termina inteira (4,25 s) antes do Versus, e quem esta no estande ve
   quanto falta em vez de olhar para uma tela parada. */
const T_ESPERA_2P = 5000;

const OSSOS = [[5,6],[5,7],[7,9],[6,8],[8,10],[5,11],[6,12],[11,12],
               [11,13],[13,15],[12,14],[14,16]];

// pontos COCO usados no controle por gesto
const PULSO_E = 9,  OMBRO_E = 5, COTOVELO_E = 7;  // aparecem na ESQUERDA da tela
const PULSO_D = 10, OMBRO_D = 6, COTOVELO_D = 8;  // (a imagem e espelhada)

// ------------------------------------------------------------- DOM
const $ = (s) => document.querySelector(s);
const video   = $('#video');
const cvEsq   = $('#esqueletos'), ctxEsq = cvEsq.getContext('2d');
const cvAlvo  = $('#alvo'),       ctxAlvo = cvAlvo.getContext('2d');
const palco   = $('#palco');
const elSelecao = $('#selecao'), elPartida = $('#partida');
const elNo = $('#no'), elTrilho = $('#trilho');
let cordaAnt = null;            // para saber quando a corda andou
const elVez = $('#vez'), elSelAviso = $('#sel-aviso'), roster = $('#roster');
const elContaVs = $('#conta-vs');
const elTitulo = $('#p-titulo'), elContagem = $('#p-contagem');
const elRotulo = $('#p-rotulo'), elValor = $('#p-valor'), elDica = $('#p-dica');
const elBlocoSem = $('#bloco-sem');

// ------------------------------------------------------------- estado
let ws = null, emVoo = false;
let dados = null, recebidoEm = 0, aviso = 'Ligando a câmera...';
let tela = 'selecao';           // 'selecao' | 'espera2p' | 'prontos' | 'partida'
let prontosEm = 0, tAnterior = 0;
let espera2pEm = 0;             // instante em que o 2P travou (pausa do bordao)
const durProntos = T_PRONTOS;   // o face a face nao fala mais: duracao fixa

const P = [
  { cur: 0, travado: false, conf: 0, ultimoMov: 0, paradoEm: 0, revelado: false,
    armado: true, repetiu: false, ladoAtivo: null },
  { cur: 7, travado: false, conf: 0, ultimoMov: 0, paradoEm: 0, revelado: false,
    armado: true, repetiu: false, ladoAtivo: null },
];

const captura = document.createElement('canvas');
const ctxCap  = captura.getContext('2d', { alpha: false });

// ------------------------------------------------------------- camera
let stream = null;        // fluxo em uso
let cameras = [];         // webcams encontradas
let camAtual = null;      // deviceId da que esta ligada

const guardar = (k, v) => { try { localStorage.setItem('cgn.' + k, v); } catch (e) {} };
const ler = (k) => { try { return localStorage.getItem('cgn.' + k); } catch (e) { return null; } };

function mensagemCamera(e) {
  if (e.name === 'NotAllowedError')      return 'Permita o acesso à câmera e recarregue';
  if (e.name === 'NotFoundError')        return 'Nenhuma câmera encontrada';
  if (e.name === 'NotReadableError')     return 'A câmera está em uso por outro programa';
  if (e.name === 'OverconstrainedError') return 'Essa câmera não aceitou a configuração';
  return 'Erro na câmera: ' + e.name;
}

async function abrirCamera(id) {
  // solta a anterior antes de pedir outra: no Windows, duas ao mesmo tempo falham
  if (stream) { try { stream.getTracks().forEach(t => t.stop()); } catch (e) {} }
  const v = id ? { deviceId: { exact: id } } : { facingMode: 'user' };
  v.width = { ideal: parseInt(ler('resW'), 10) || 1280 };
  v.height = { ideal: parseInt(ler('resH'), 10) || 720 };
  stream = await navigator.mediaDevices.getUserMedia({ video: v, audio: false });
  video.srcObject = stream;
  await video.play();
  const cfg = stream.getVideoTracks()[0].getSettings();
  camAtual = cfg.deviceId || id || null;
  if (camAtual) guardar('camera', camAtual);
  aviso = null;
  await reaplicarAjustes();        // devolve brilho, foco e cia. da vez anterior
  return cfg;
}

async function listarCameras() {
  try {
    const todos = await navigator.mediaDevices.enumerateDevices();
    cameras = todos.filter(d => d.kind === 'videoinput');
  } catch (e) {
    cameras = [];
  }
  pintarConfig();
}

async function iniciarCamera() {
  const salva = ler('camera');
  try {
    try {
      await abrirCamera(salva || null);
    } catch (e) {
      if (!salva) throw e;
      await abrirCamera(null);        // a camera guardada sumiu: cai na padrao
    }
  } catch (e) {
    aviso = mensagemCamera(e);
    console.error(e);
  }
  // os nomes das cameras so vem depois que a permissao foi concedida
  await listarCameras();
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
    navigator.mediaDevices.addEventListener('devicechange', listarCameras);
  }
}

// ------------------------------------------------------------- painel de configuracao
const elConfig = $('#config');
const escapar = (s) => String(s).replace(/[&<>"]/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function pintarConfig() {
  const lista = $('#cfg-cameras');
  if (!cameras.length) {
    lista.innerHTML = '<p class="cfg-pe">Nenhuma câmera encontrada. Ligue a webcam e abra de novo.</p>';
  } else {
    lista.innerHTML = cameras.map((d, i) => {
      const ativa = d.deviceId && d.deviceId === camAtual;
      return `<button class="cam ${ativa ? 'ativa' : ''}" data-id="${escapar(d.deviceId)}">`
           + `<span class="n">${i + 1}</span>`
           + `<span class="rot">${escapar(d.label || 'Câmera ' + (i + 1))}</span>`
           + `<span class="marca">${ativa ? 'EM USO' : ''}</span></button>`;
    }).join('');
  }
  const t = stream && stream.getVideoTracks()[0];
  const s = t && t.getSettings ? t.getSettings() : null;
  $('#cfg-info').textContent = s
    ? `${s.width}×${s.height}${s.frameRate ? ' · ' + Math.round(s.frameRate) + ' quadros/s' : ''}`
    : (aviso || '');
}

async function trocarCamera(id) {
  const antes = camAtual;
  try {
    await abrirCamera(id);
  } catch (e) {
    aviso = mensagemCamera(e);
    if (antes && antes !== id) { try { await abrirCamera(antes); } catch (e2) {} }
  }
  await listarCameras();
}

function abrirConfig(sim) {
  elConfig.classList.toggle('escondido', !sim);
  document.body.classList.toggle('configurando', sim);
  if (sim) abrirAba(abaAtual);
  // o relogio so corre com o painel aberto na aba de audio: ele existe para
  // ver a musica passar de "esperando uma tecla" para "tocando"
  clearInterval(relogioSom); relogioSom = null;
  if (sim && abaAtual === 'audio') relogioSom = setInterval(pintarSom, 600);
}

/* ------------------------------------------------------- abas da configuracao
   Tres: CAMERA (o que se mexe na montagem do estande), AUDIO (uma vez) e JOGO
   (ensaio, tutorial, registro). A aba escolhida sobrevive ao fechar o painel:
   quem esta enquadrando a camera abre e fecha varias vezes seguidas. */
let abaAtual = 'camera';
let relogioSom = null;

function abrirAba(nome) {
  abaAtual = nome;
  document.querySelectorAll('.cfg-aba-b')
    .forEach((b) => b.classList.toggle('ativa', b.dataset.aba === nome));
  document.querySelectorAll('.cfg-aba')
    .forEach((d) => d.classList.toggle('escondido', d.dataset.aba !== nome));

  clearInterval(relogioSom); relogioSom = null;
  if (nome === 'camera') { listarCameras(); pintarControles(); }
  if (nome === 'audio') { pintarSom(); relogioSom = setInterval(pintarSom, 600); }
}

/* botoes de pular rodada, na aba JOGO - as mesmas acoes das teclas 1/2/3/N,
   para quem opera o estande com o mouse */
$('#cfg-pular').addEventListener('click', (e) => {
  const b = e.target.closest('[data-rodada]');
  if (!b) return;
  if (tela !== 'partida') irParaPartida();
  if (b.dataset.rodada === 'proxima') enviarAcao('pular');
  else if (b.dataset.rodada === 'ko') enviarAcao('ko', { venc: +b.dataset.venc });
  else enviarAcao('rodada', { nome: b.dataset.rodada });
  abrirConfig(false);          // senao o painel tapa justamente a animacao
});

$('#cfg-abas').addEventListener('click', (e) => {
  const b = e.target.closest('.cfg-aba-b');
  if (b) abrirAba(b.dataset.aba);
});

/* ------------------------------------------------------------------- audio
   O app.js nao importa a camada de efeitos (ver o cabecalho de fx/index.js):
   fala com ela por `window.FX`. Se ela nao carregar, o painel diz isso em vez
   de dar erro, e o jogo continua. */
const som = () => (window.FX && window.FX.som) || null;

function pintarSom() {
  const s = som();
  const info = $('#cfg-som-info');
  const bt = $('#cfg-mudo');
  const mus = $('#cfg-vol-musica');
  const ef = $('#cfg-vol-efeitos');

  if (!s || !s.carregado) {
    info.textContent = s
      ? 'O navegador nao carregou o audio. O jogo roda inteiro, sem som.'
      : 'A camada de efeitos nao carregou. O jogo roda inteiro, sem som.';
    info.classList.add('falta');
    return;
  }

  bt.classList.toggle('mudo', s.mudo);
  bt.classList.toggle('ligado', !s.mudo);
  bt.querySelector('.rot').textContent = s.mudo ? 'Som desligado' : 'Som ligado';
  bt.querySelector('.marca').textContent = s.mudo ? 'MUDO' : 'LIGADO';

  // nao reescrever o controle que esta sendo arrastado: o valor pularia
  if (document.activeElement !== mus) mus.value = Math.round(s.volMusica * 100);
  if (document.activeElement !== ef) ef.value = Math.round(s.volEfeitos * 100);
  $('#cfg-vol-musica-v').textContent = `${mus.value}%`;
  $('#cfg-vol-efeitos-v').textContent = `${ef.value}%`;

  /* nome da faixa da vez: a playlist tem tres e quem opera o estande precisa
     saber qual esta no ar para decidir se pula */
  const nf = $('#cfg-faixa-nome');
  if (nf) {
    nf.textContent = s.faixaNome
      ? `${s.faixaN()}/${s.faixasTotal()} \u00b7 ${s.faixaNome() || '-'}`
      : '';
  }

  let t, falta = false;
  if (s.mudo) t = 'Mudo. Nada toca.';
  else if (!s.musicaExiste()) {
    t = 'Nao achei nenhum arquivo em web/musica/. O jogo roda inteiro, so sem musica.';
    falta = true;
  } else if (s.musicaTocando()) {
    const n = s.faixasQuantas ? s.faixasQuantas() : 0;
    const tot = s.faixasTotal ? s.faixasTotal() : 0;
    t = `Tocando "${s.faixaNome()}" - ${n} faixa${n === 1 ? '' : 's'} na pasta`
      + (n < tot ? `, ${tot - n} sem tocar` : ', em laco') + '.';
  } else {
    t = 'Esperando uma tecla ou um clique: o navegador nao libera som antes disso.';
    falta = true;
  }
  info.textContent = t;
  info.classList.toggle('falta', falta);
}

$('#cfg-mudo').addEventListener('click', () => {
  const s = som();
  if (s) { s.alternarMudo(); s.musicaLigar(); }
  pintarSom();
});
$('#cfg-proxima').addEventListener('click', () => {
  const s = som();
  if (s) { s.proximaFaixa(); s.musicaLigar(); }
  pintarSom();
});
/* Reler a pasta sem reiniciar o jogo: copiou um arquivo novo para
   web/musica/, aperta aqui e ele ja entra no rodizio. */
$('#cfg-reler').addEventListener('click', async () => {
  const s = som();
  const b = $('#cfg-reler');
  b.disabled = true; b.textContent = 'LENDO…';
  if (s) { await s.montarPlaylist(); s.musicaLigar(); }
  b.disabled = false; b.textContent = 'RELER PASTA';
  pintarSom();
});
$('#cfg-vol-musica').addEventListener('input', (e) => {
  const s = som();
  if (s) { s.ajustarMusica(e.target.value / 100); s.musicaLigar(); }
  pintarSom();
});
$('#cfg-vol-efeitos').addEventListener('input', (e) => {
  const s = som();
  // um `tic` a cada arrasto: sem isto nao da para ouvir o que se esta ajustando
  if (s) { s.ajustarEfeitos(e.target.value / 100); s.tocar('tic', 1); }
  pintarSom();
});

$('#btn-config').addEventListener('click', () => abrirConfig(true));
$('#cfg-fechar').addEventListener('click', () => abrirConfig(false));
$('#cfg-cameras').addEventListener('click', (e) => {
  const b = e.target.closest('.cam');
  if (b) trocarCamera(b.dataset.id);
});

// ------------------------------------------------------------- WebSocket
function conectar() {
  // em pagina https o WebSocket tem de ser wss, senao o navegador bloqueia.
  // Sem isto o jogo so funciona em localhost.
  const protocolo = location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(`${protocolo}//${location.host}/ws`);
  ws.binaryType = 'arraybuffer';
  ws.onopen = () => {
    emVoo = false;
    if (modoSolo) mandarModo('solo', true);      // servidor reiniciou: remanda
    if (modoPausa) mandarModo('pausa', true);
  };
  ws.onmessage = (ev) => {
    dados = JSON.parse(ev.data);
    recebidoEm = performance.now();
    emVoo = false;
    $('#fps').textContent = dados.fps.toFixed(1);
    $('#lat').textContent = Math.round(recebidoEm - dados.ts);
    $('#modelo').textContent = dados.modelo;
    // o servidor nao tem como medir a ida e volta: quem mede e o navegador
    if (recebidoEm - latEnviadaEm > 1000) {
      latEnviadaEm = recebidoEm;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ acao: 'lat', ms: recebidoEm - dados.ts }));
      }
    }
    if (typeof dados.jogo.tutorial === 'boolean'
        && dados.jogo.tutorial !== tutorialLigado) {
      tutorialLigado = dados.jogo.tutorial; pintarModos();
    }
    if (typeof dados.solo === 'boolean' &&
        (dados.solo !== modoSolo || dados.pausado !== modoPausa)) {
      modoSolo = dados.solo; modoPausa = dados.pausado; pintarModos();
    }
  };
  ws.onclose = () => { emVoo = false; aviso = 'Servidor desligado. Rode o servidor.py de novo.'; setTimeout(conectar, 1500); };
  ws.onerror = () => ws.close();
}
function enviarAcao(acao, extra) {
  if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ acao, ...extra }));
}

// ------------------------------------------------------------- modos de ensaio
let modoSolo = false, modoPausa = false;
let gravando = false;
// declarado aqui junto dos outros modos: pintarModos() roda no carregamento e
// lê esta variável, então declarar lá embaixo deixava tudo em zona morta
let tutorialLigado = true;
let latEnviadaEm = 0;

// ajustes de imagem do lado do navegador
let zoomDigital = 1;              // 1 = sem zoom
let modoEnq = 'preencher';        // 'preencher' (cover) ou 'inteiro' (contain)

/* ------------------------------------------------------------------ modo TV
   O workshop e numa TV e o navegador nao tem como saber disso: uma TV de
   1080p e um monitor de 1080p sao a mesma tela para o CSS, e o que muda e a
   distancia de quem le. Nenhuma media query mede distancia. Por isso o modo e
   interruptor (tecla V ou o botao na aba JOGO) e fica GRAVADO - o estande nao
   pode ter de ligar de novo a cada recarregamento da pagina.
   A classe entra no <html> enquanto este script roda, ou seja antes do
   primeiro quadro desenhado: nao ha um instante de texto pequeno. */
let modoTV = ler('tv') === '1';

function aplicarTV() {
  document.documentElement.classList.toggle('tv', modoTV);
}

function alternarTV(v) {
  modoTV = (v === undefined) ? !modoTV : v;
  guardar('tv', modoTV ? '1' : '0');
  aplicarTV();
  pintarModos();
}

aplicarTV();

function pintarModos() {
  $('#m-ensaio').classList.toggle('escondido', !modoSolo);
  $('#m-pausa').classList.toggle('escondido', !modoPausa);
  $('#m-gravando').classList.toggle('escondido', !gravando);
  $('#cfg-registrar').classList.toggle('gravando', gravando);
  $('#cfg-registrar').querySelector('.marca').textContent = gravando ? 'GRAVANDO' : '';
  for (const [sel, lig] of [['#cfg-solo', modoSolo], ['#cfg-pausa', modoPausa],
                            ['#cfg-tutorial', tutorialLigado],
                            ['#cfg-tv', modoTV]]) {
    const b = $(sel);
    b.classList.toggle('ligado', lig);
    b.querySelector('.marca').textContent = lig ? 'LIGADO' : '';
  }
}

function mandarModo(acao, ligado) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ acao, ligado }));
  }
}
function alternarSolo(v) {
  modoSolo = (v === undefined) ? !modoSolo : v;
  mandarModo('solo', modoSolo);
  pintarModos();
}
function alternarPausa(v) {
  modoPausa = (v === undefined) ? !modoPausa : v;
  mandarModo('pausa', modoPausa);
  pintarModos();
}

function alternarRegistro(v) {
  gravando = (v === undefined) ? !gravando : v;
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({
      acao: 'registrar',
      ligado: gravando,
      tipo: modoSolo ? 'simulado' : 'real',   // ensaio nunca conta como real
      rotulo: ($('#cfg-rotulo').value || '').trim(),
    }));
  }
  pintarModos();
}

$('#cfg-registrar').addEventListener('click', () => alternarRegistro());
$('#cfg-tutorial').addEventListener('click', () => alternarTutorial());
$('#cfg-tv').addEventListener('click', () => alternarTV());
$('#cfg-solo').addEventListener('click', () => alternarSolo());
$('#cfg-pausa').addEventListener('click', () => alternarPausa());
pintarModos();

// ------------------------------------------------------------- envio de quadros
/* Recorte da fonte realmente usado. Vale a pena entender esta funcao, porque
   ela e o que faz o esqueleto encaixar no corpo:

   - "preencher": o retangulo central do video com a proporcao da tela, que e
     exatamente o que o object-fit: cover mostra;
   - "inteiro": o quadro todo, que e o que o object-fit: contain mostra;
   - depois os dois encolhem por 1/zoom em torno do centro, que e o mesmo que o
     transform: scale(zoom) faz na tela.

   Como a analise usa ESTE retangulo e a tela mostra ESTE retangulo, o que o
   YOLO ve e o que o jogador ve sao a mesma coisa. */
function recorteFonte() {
  const vw = video.videoWidth, vh = video.videoHeight;
  if (!vw || !vh) return null;
  let sw = vw, sh = vh;
  if (modoEnq === 'preencher') {
    const r = palco.getBoundingClientRect();
    const asp = r.width / Math.max(1, r.height);
    sh = sw / asp;
    if (sh > vh) { sh = vh; sw = vh * asp; }
  }
  sw /= zoomDigital;
  sh /= zoomDigital;
  return { sx: (vw - sw) / 2, sy: (vh - sh) / 2, sw, sh };
}

function capturar() {
  const R = recorteFonte();
  if (!R) return;
  const h = Math.max(1, Math.round(LARGURA_ANALISE * R.sh / R.sw));
  if (captura.width !== LARGURA_ANALISE || captura.height !== h) {
    captura.width = LARGURA_ANALISE; captura.height = h;
  }
  ctxCap.save();
  ctxCap.translate(captura.width, 0);
  ctxCap.scale(-1, 1);                   // espelhado, igual ao que aparece na tela
  ctxCap.drawImage(video, R.sx, R.sy, R.sw, R.sh, 0, 0, captura.width, captura.height);
  ctxCap.restore();

  const ts = performance.now();          // instante da captura: e o que o Faroeste vai usar
  emVoo = true;
  captura.toBlob(async (blob) => {
    if (!blob || !ws || ws.readyState !== WebSocket.OPEN) { emVoo = false; return; }
    const ab = await blob.arrayBuffer();
    const buf = new ArrayBuffer(8 + ab.byteLength);
    new DataView(buf).setFloat64(0, ts, true);
    new Uint8Array(buf, 8).set(new Uint8Array(ab));
    ws.send(buf);
  }, 'image/jpeg', QUALIDADE_JPEG);
}

// ------------------------------------------------------------- geometria
/* onde o recorte caiu na tela, para o esqueleto cair junto */
function enquadramento() {
  const r = palco.getBoundingClientRect();
  const R = recorteFonte();
  if (!R) return null;
  const esc = modoEnq === 'inteiro'
      ? Math.min(r.width / R.sw, r.height / R.sh)
      : Math.max(r.width / R.sw, r.height / R.sh);
  const dw = R.sw * esc, dh = R.sh * esc;
  return { ox: (r.width - dw) / 2, oy: (r.height - dh) / 2, dw, dh, w: r.width, h: r.height };
}

function ajustarCanvas(q) {
  const dpr = window.devicePixelRatio || 1;
  const lw = Math.round(q.w * dpr), lh = Math.round(q.h * dpr);
  if (cvEsq.width !== lw || cvEsq.height !== lh) { cvEsq.width = lw; cvEsq.height = lh; }
  ctxEsq.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// ------------------------------------------------------------- esqueleto
/* Desenha o jogador. O YOLO-Pose do COCO da 17 pontos e so: nao da para pedir
   mais articulacoes ao modelo. O que da e parar de desenhar palito -- tronco
   preenchido, coluna, pescoco, maos e pes, e a cabeca medida pelas orelhas em
   vez de chutada pela largura dos ombros. */
/* Mistura duas cores em hexa. Usada pelo retorno ao vivo da semelhanca. */
function misturar(a, b, t) {
  const n = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const c = [0, 1, 2].map(i => Math.round(n(a, i) + (n(b, i) - n(a, i)) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/* RETORNO AO VIVO DA SEMELHANCA (ARTE.md 3.4).
 *
 * Enquanto o jogador copia a pose, o esqueleto DELE engrossa e esquenta de cor
 * conforme a nota sobe. E a ideia de melhor custo-beneficio da lista de arte:
 * nao precisa de nenhum desenho novo e e o unico momento em que a rede neural
 * fica VISIVEL — o visitante ve a maquina reagindo ao corpo dele, quadro a
 * quadro, em vez de um numero aparecendo no fim.
 *
 * Faixa util: abaixo de 45 nao acende (a nota ainda nao diz nada), 90 e o
 * maximo. Os limiares do jogo sao 80 e 60, entao o dourado cheio chega perto
 * de onde a corda anda dois passos.
 *
 * So espessura e cor: nada de `shadowBlur`, que custa caro por quadro e a
 * regra de desempenho do plano proibe.
 */
const OURO = '#ffe14d';
const realceSemelhanca = (v) =>
  v == null ? 0 : Math.max(0, Math.min(1, (v - 45) / 45));

function desenharJogador(j, cor, q, realce = 0) {
  if (realce > 0) cor = misturar(cor, OURO, realce);
  const ctx = ctxEsq;
  const px = (n) => q.ox + n[0] * q.dw;
  const py = (n) => q.oy + n[1] * q.dh;
  const Pt = (i) => [px(j.kp[i]), py(j.kp[i])];
  const ok = (...is) => is.every(i => j.cf[i] >= CONF_MIN);
  const meio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const esp = Math.max(2, q.h / 170) * (1 + realce * 0.85);

  ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  // --- tronco preenchido
  if (ok(5, 6, 11, 12)) {
    const p = [Pt(5), Pt(6), Pt(12), Pt(11)];
    ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < 4; i++) ctx.lineTo(p[i][0], p[i][1]);
    ctx.closePath();
    ctx.fillStyle = cor + '33';
    ctx.fill();
  }

  // --- linhas do corpo, duas passadas (preto por baixo = tracado de nanquim)
  const linhas = [];
  for (const [a, b] of OSSOS) if (ok(a, b)) linhas.push([Pt(a), Pt(b)]);
  if (ok(5, 6, 11, 12)) linhas.push([meio(Pt(5), Pt(6)), meio(Pt(11), Pt(12))]);  // coluna

  // Cabeca. A versao antiga usava raio = 0,42 x largura dos ombros, centrado
  // no nariz: grande demais (ombro mede ~2,5 cabecas) e deslocado para baixo.
  // Agora o circulo e medido E centrado pelas orelhas, que e o que elas sao.
  // Os fatores vieram de medir o proprio video do teste: orelha/ombro ~= 0,50,
  // e de perto o YOLO perde as orelhas e so acha os olhos.
  let cab = null, desloca = 0;
  if (ok(3, 4)) {
    cab = { c: meio(Pt(3), Pt(4)), r: dist(Pt(3), Pt(4)) * 0.60 }; desloca = 0.10;
  } else if (ok(1, 2)) {                       // de perto, so os olhos
    cab = { c: meio(Pt(1), Pt(2)), r: dist(Pt(1), Pt(2)) * 1.40 }; desloca = 0.30;
  } else if (ok(0) && ok(5, 6)) {              // ultimo recurso
    cab = { c: Pt(0), r: dist(Pt(5), Pt(6)) * 0.28 }; desloca = 0.20;
  }
  if (cab) {
    cab.r = Math.max(esp * 2, cab.r);
    // olhos e nariz ficam abaixo do centro da cabeca: sobe o circulo na
    // direcao do pescoco para ele cair em volta da cabeca, nao do rosto
    if (desloca && ok(5, 6)) {
      const o = meio(Pt(5), Pt(6));
      const d = Math.max(1e-6, dist(o, cab.c));
      cab.c = [cab.c[0] + (cab.c[0] - o[0]) / d * cab.r * desloca,
               cab.c[1] + (cab.c[1] - o[1]) / d * cab.r * desloca];
    }
  }
  if (cab && ok(5, 6)) {   // pescoco: do meio dos ombros ate a base da cabeca
    const o = meio(Pt(5), Pt(6));
    const d = Math.max(1e-6, dist(o, cab.c));
    const base = [cab.c[0] + (o[0] - cab.c[0]) / d * cab.r,
                  cab.c[1] + (o[1] - cab.c[1]) / d * cab.r];
    linhas.push([o, base]);
  }

  for (const passada of [0, 1]) {
    ctx.lineWidth  = passada === 0 ? esp * 2.6 : esp * 1.4;
    ctx.strokeStyle = passada === 0 ? '#000' : cor;
    for (const [a, b] of linhas) {
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    if (cab) {
      ctx.beginPath(); ctx.arc(cab.c[0], cab.c[1], cab.r, 0, 7); ctx.stroke();
    }
  }

  // --- maos e pes: bolinhas cheias nas pontas
  for (const i of [9, 10, 15, 16]) {
    if (!ok(i)) continue;
    const p = Pt(i);
    ctx.beginPath(); ctx.arc(p[0], p[1], esp * 1.7, 0, 7);
    ctx.fillStyle = cor; ctx.fill();
    ctx.lineWidth = esp * 0.9; ctx.strokeStyle = '#000'; ctx.stroke();
  }

  // --- articulacoes: ombro, cotovelo, quadril e joelho (os pontos de flexao)
  const r = Math.max(3, q.h / 170);
  for (const i of [5, 6, 7, 8, 11, 12, 13, 14]) {
    if (!ok(i)) continue;
    const p = Pt(i);
    ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7);
    ctx.fillStyle = '#fff'; ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.6); ctx.strokeStyle = '#000'; ctx.stroke();
  }
}

function desenharAlvo(alvo, W, H, cor) {
  const c = cvAlvo, ctx = ctxAlvo;
  ctx.clearRect(0, 0, c.width, c.height);
  if (!alvo) return;
  const pts = alvo.kp.map(([x, y]) => [x * W, y * H]);
  const usados = [];
  for (let i = 5; i < 17; i++) if (alvo.cf[i] >= CONF_MIN) usados.push(i);
  if (alvo.cf[0] >= CONF_MIN) usados.push(0);
  if (usados.length < 4) return;

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const i of usados) {
    minX = Math.min(minX, pts[i][0]); maxX = Math.max(maxX, pts[i][0]);
    minY = Math.min(minY, pts[i][1]); maxY = Math.max(maxY, pts[i][1]);
  }
  const esc = Math.min(c.width / Math.max(1, maxX - minX), c.height / Math.max(1, maxY - minY)) * 0.82;
  const offX = c.width / 2 - ((minX + maxX) / 2) * esc;
  const offY = c.height / 2 - ((minY + maxY) / 2) * esc;
  const Pt = (i) => [pts[i][0] * esc + offX, pts[i][1] * esc + offY];

  ctx.lineCap = 'round';
  for (const passada of [0, 1]) {
    ctx.lineWidth = passada === 0 ? 13 : 7;
    ctx.strokeStyle = passada === 0 ? '#000' : cor;
    for (const [a, b] of OSSOS) {
      if (Math.min(alvo.cf[a], alvo.cf[b]) < CONF_MIN) continue;
      const pa = Pt(a), pb = Pt(b);
      ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
    }
    if (alvo.cf[0] >= CONF_MIN && Math.min(alvo.cf[5], alvo.cf[6]) >= CONF_MIN) {
      const p = Pt(0), a = Pt(5), b = Pt(6);
      ctx.beginPath();
      ctx.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); ctx.lineTo(p[0], p[1]); ctx.stroke();
      ctx.beginPath();
      ctx.arc(p[0], p[1], Math.max(7, Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.42), 0, 7);
      ctx.stroke();
    }
  }
}

// ------------------------------------------------------------- selecao
roster.innerHTML = LUTADORES.map((f, i) => `
  <button class="tile" data-i="${i}" style="--fc:${f.cor}" aria-label="${f.nome}">
    <span class="in"><img src="${mini(f)}" alt="" decoding="async"
      style="object-position:${f.fx}% ${f.fy}%;transform:scale(1.75);transform-origin:${f.fx}% ${f.fy}%"></span>
    <span class="marcas"></span><span class="n">${f.curto}</span>
  </button>`).join('');
const tiles = [...roster.querySelectorAll('.tile')];

function pintarLado(p, animar) {
  const f = LUTADORES[P[p].cur];
  const el = $('#sel' + (p + 1));
  const quadro = el.querySelector('.quadro');
  el.style.setProperty('--fc', f.cor);
  const fig = el.querySelector('.fig');
  if (fig.getAttribute('src') !== arte(f)) { fig.src = arte(f); fig.alt = f.nome; }
  el.querySelector('.nome').textContent = f.nome;
  el.querySelector('.meta').textContent = `${f.ori} · ${f.estilo}`;
  /* Fita: o nome repetido 6 vezes, e o bloco todo DUAS vezes seguidas - a
     animacao anda -50%, entao o laco nao tem emenda, qualquer que seja o
     tamanho do nome. textContent, nao innerHTML: nome de lutador e dado, e
     um dia pode ter um `&` dentro. */
  const faixa = (f.nome.toUpperCase() + ' \u2022 ').repeat(6);
  el.querySelectorAll('.fita span').forEach((sp) => { sp.textContent = faixa + faixa; });
  el.querySelector('.stats').innerHTML = f.stats.map((v, i) =>
    `<div class="linha"><span>${ROTULOS[i]}</span><span class="barra">${
      [0,1,2,3,4].map(k => `<i class="${k < v ? 'on' : ''}"></i>`).join('')}</span></div>`).join('');
  el.classList.toggle('pronto', P[p].travado);
  if (animar) { quadro.classList.remove('entrou'); void quadro.offsetWidth; quadro.classList.add('entrou'); }
}

function pintarRoster() {
  tiles.forEach((t, i) => {
    const a = P[0].cur === i, b = P[1].cur === i;
    t.classList.toggle('c1', a); t.classList.toggle('c2', b);
    t.querySelector('.marcas').innerHTML =
      (a ? '<b class="marca m1">1P</b>' : '') + (b ? '<b class="marca m2">2P</b>' : '');
  });
  const falta = !P[0].travado ? 0 : !P[1].travado ? 1 : -1;
  elVez.textContent = falta === 0 ? 'Vez do 1P' : falta === 1 ? 'Vez do 2P' : 'PRONTOS!';
  elVez.style.color = falta === 0 ? J1 : falta === 1 ? J2 : 'var(--cap)';
}

/* A camada de efeitos (web/fx/) escuta estes eventos. Ela e OPCIONAL: todas as
   chamadas sao `window.FX?.emit`, entao o jogo continua inteiro sem ela. */
function escolher(p, i, dir) {
  if (P[p].travado || P[p].cur === i) return;
  const de = P[p].cur;
  const arteDe = arte(LUTADORES[de]);
  P[p].cur = (i + LUTADORES.length) % LUTADORES.length;
  // com a camada de efeitos ligada, a animacao da troca e dela, nao do CSS
  pintarLado(p, !(window.FX && window.FX.ativo)); pintarRoster();
  P[p].paradoEm = performance.now(); P[p].revelado = false;
  if (window.FX) window.FX.emit('sel:mover', { p, de, para: P[p].cur, dir: dir || 1, arteDe });
}
function mover(p, d) { escolher(p, (P[p].cur + d + LUTADORES.length) % LUTADORES.length, d); }
function travar(p) {
  if (P[p].travado) return;
  P[p].travado = true; P[p].conf = 0;
  pintarLado(p, false); pintarRoster();
  // os bordoes carregam na primeira trava: no face a face a duracao ja e conhecida
  if (window.FX && window.FX.som && window.FX.som.prepararBordoes) {
    window.FX.som.prepararBordoes(LUTADORES.map(f => f.id));
  }
  if (window.FX) window.FX.emit('sel:travou', { p, i: P[p].cur, id: LUTADORES[P[p].cur].id, cor: LUTADORES[P[p].cur].cor });
  if (P[0].travado && P[1].travado) {
    /* Nao entra no Versus agora: espera T_ESPERA_2P para o bordao do 2P falar
       sozinho. Quem desistir (G / Backspace) nesta janela cancela, porque
       `destravar()` troca a tela e o laco so olha para 'espera2p'. */
    tela = 'espera2p'; espera2pEm = performance.now();
    elContaVs.classList.remove('escondido');
  }
}

/* Fim da pausa: ai sim o face a face. */
function entrarNoVersus() {
  tela = 'prontos'; prontosEm = performance.now();
  elContaVs.classList.add('escondido');
  if (!window.FX) return;
  const ficha = (i) => {
    const f = LUTADORES[P[i].cur];
    return { id: f.id, nome: f.nome, curto: f.curto, cor: f.cor, arte: arte(f), fx: f.fx, fy: f.fy };
  };
  window.FX.emit('sel:prontos', { a: ficha(0), b: ficha(1), dur: durProntos });
}
function destravar(p) {
  if (!P[p].travado || tela === 'partida') return;
  P[p].travado = false; tela = 'selecao'; prontosEm = 0; espera2pEm = 0;
  elContaVs.classList.add('escondido');        // desistiu no meio da contagem
  pintarLado(p, false); pintarRoster();
  if (window.FX) {
    window.FX.emit('sel:cancelar-vinheta', {});   // desfez enquanto ela corria
    window.FX.emit('sel:destravou', { p, i: P[p].cur, cor: LUTADORES[P[p].cur].cor });
  }
}

function maoCima(j, pulso, ombro) {
  return j.cf[pulso] >= CONF_MIN && j.cf[ombro] >= CONF_MIN &&
         j.kp[pulso][1] < j.kp[ombro][1];
}

/* ------------------------------------------------- a alavanca do antebraco
 *
 * O braco vira uma alavanca de fliperama. O BRACO (ombro -> cotovelo) fica
 * parado na horizontal, apontando para fora do corpo, e so o ANTEBRACO
 * (cotovelo -> pulso) gira em volta do cotovelo. Tres posicoes:
 *
 *   antebraco EM PE .......... NEUTRO, a alavanca arma
 *   antebraco ABERTO (~180) .. proximo lutador a DIREITA
 *   antebraco DESCIDO ........ proximo lutador a ESQUERDA
 *     (descido = girado na direcao do corpo, o lado contrario do aberto)
 *
 * Por que medir ANGULO e nao altura da mao: altura depende de quao longe a
 * pessoa esta da camera e do tamanho dela. Angulo entre dois ossos nao
 * depende de nenhum dos dois - mesma razao pela qual a semelhanca do Espelho
 * compara angulos.
 *
 * E por que converter para PIXEL antes de medir: os pontos viajam
 * normalizados 0-1, e num quadro 16:9 isso achata o eixo y. Medir angulo ali
 * daria um "horizontal" que nao e horizontal (ver a nota sobre coordenadas
 * no CLAUDE.md).
 */
const LEV = {
  BRACO_HORIZ: 38,       // graus que o braco pode fugir da horizontal
  NEUTRO: [60, 125],     // antebraco em pe: arma a alavanca
  DIREITA: [-25, 30],    // antebraco aberto para fora
  ESQUERDA: [-150, -55], // antebraco descido na direcao do corpo
  MIN_OSSO: 0.02,        // fracao da largura: osso menor que isto e ruido
  T_SEGURA: 600,         // ms segurando no canto antes de comecar a repetir
};
/* As tres faixas nao se encostam: sobram ~30 graus de ZONA MORTA entre cada
   par, e nela a alavanca nao vale nada. Medido antes de existir: com as
   faixas quase coladas, o antebraco parado perto da fronteira pulava entre
   'direita' e 'esquerda' de um quadro para o outro, e a 9 FPS isso e um
   lutador trocando sozinho. A zona morta e o que faz uma posicao parada
   continuar parada. */

/* Onde a alavanca de UM braco esta: 'neutro' | 'direita' | 'esquerda' | null
   (postura invalida, zona morta, ou ponto sem confianca). */
function alavanca(j, ombro, cotovelo, pulso, larg, alt) {
  if (j.cf[ombro] < CONF_MIN || j.cf[cotovelo] < CONF_MIN || j.cf[pulso] < CONF_MIN) return null;
  const pt = (i) => [j.kp[i][0] * larg, j.kp[i][1] * alt];
  const o = pt(ombro), c = pt(cotovelo), w = pt(pulso);

  const bx = c[0] - o[0], by = c[1] - o[1];     // braco
  const ax = w[0] - c[0], ay = w[1] - c[1];     // antebraco
  const minimo = larg * LEV.MIN_OSSO;
  if (Math.hypot(bx, by) < minimo || Math.hypot(ax, ay) < minimo) return null;

  // o braco tem de estar na horizontal
  const grausBraco = Math.abs(Math.atan2(by, bx) * 180 / Math.PI);
  if (Math.min(grausBraco, 180 - grausBraco) > LEV.BRACO_HORIZ) return null;

  /* Angulo do antebraco no referencial "para fora": assim a conta e a mesma
     nos dois bracos, sem espelhar nada. 90 = em pe, 0 = aberto para fora,
     -90 = descido na direcao do corpo. */
  const fora = Math.sign(bx) || 1;
  const ang = Math.atan2(-ay, ax * fora) * 180 / Math.PI;

  const dentro = (f) => ang >= f[0] && ang <= f[1];
  if (dentro(LEV.NEUTRO)) return 'neutro';
  if (dentro(LEV.DIREITA)) return 'direita';
  if (dentro(LEV.ESQUERDA)) return 'esquerda';
  return null;                                  // zona morta entre as faixas
}

/* ------------------------------------------------------- controle de Xbox
 *
 * Gamepad API. NAO ha evento de botao: o navegador so entrega um retrato do
 * controle quando se pede, entao a leitura acontece uma vez por quadro, junto
 * com o resto, e a borda (soltou -> apertou) e deduzida comparando com o
 * quadro anterior. Sem essa comparacao, um toque de meio segundo a 60 quadros
 * por segundo viraria trinta travadas.
 *
 * Mapeamento padrao do Xbox no navegador ("standard gamepad"):
 *   0 A    1 B    2 X    3 Y    8 Back   9 Start
 *   12 cima  13 baixo  14 esquerda  15 direita     eixo 0 = analogico X
 *
 * DOIS controles = dois jogadores (o 0 e o 1P, o 1 e o 2P). Com UM controle
 * so, ele comanda quem ainda nao travou - a mesma regra do mouse, para o
 * estande funcionar com um controle so se faltar o segundo.
 *
 * O controle nao precisa de permissao, mas o navegador so o enxerga depois de
 * um botao apertado nele: antes disso `getGamepads()` vem vazio. Por isso nao
 * ha aviso de "ligue o controle" - nao da para distinguir desligado de
 * ligado e nunca tocado.
 */
const BOTAO = { A: 0, B: 1, X: 2, Y: 3, BACK: 8, START: 9,
                CIMA: 12, BAIXO: 13, ESQ: 14, DIR: 15 };
const EIXO_MORTO = 0.5;          // alem disto o analogico conta como direcao
const padAnt = [];               // botoes apertados no quadro anterior, por controle
const padMov = [];               // ultimo passo de cada controle, para a repeticao

function lerControles(agora) {
  if (!navigator.getGamepads) return;
  const pads = [...navigator.getGamepads()].filter(Boolean);
  if (!pads.length) return;

  pads.forEach((gp, n) => {
    const antes = padAnt[n] || (padAnt[n] = {});
    const apertou = (b) => {
      const v = !!(gp.buttons[b] && gp.buttons[b].pressed);
      const novo = v && !antes[b];
      antes[b] = v;
      return novo;
    };
    const segurando = (b) => !!(gp.buttons[b] && gp.buttons[b].pressed);

    /* de quem e este controle: com dois, e o indice; com um so, e de quem
       ainda nao travou (e, se os dois travaram, do 1P) */
    let p = n;
    if (pads.length === 1) p = !P[0].travado ? 0 : (!P[1].travado ? 1 : 0);
    if (p > 1) return;                       // um terceiro controle nao faz nada

    if (tela === 'partida') {
      if (apertou(BOTAO.START)) enviarAcao('comecar');
      if (apertou(BOTAO.BACK) || apertou(BOTAO.B)) voltarParaSelecao();
      return;
    }
    if (tela !== 'selecao') return;          // na contagem e no Versus, so espera

    const x = gp.axes[0] || 0;
    const dir = segurando(BOTAO.DIR) || x > EIXO_MORTO ? 1
              : segurando(BOTAO.ESQ) || x < -EIXO_MORTO ? -1 : 0;
    if (dir) {
      /* mesma cadencia da alavanca do corpo: um passo na hora, e so repete
         depois de T_SEGURA, para um toque nao virar dois lutadores */
      const m = padMov[n] || (padMov[n] = { dir: 0, em: 0, repetiu: false });
      if (m.dir !== dir) { mover(p, dir); m.dir = dir; m.em = agora; m.repetiu = false; }
      else if (agora - m.em > (m.repetiu ? T_REPETE : LEV.T_SEGURA)) {
        mover(p, dir); m.em = agora; m.repetiu = true;
      }
    } else if (padMov[n]) padMov[n].dir = 0;

    if (apertou(BOTAO.A)) travar(p);
    if (apertou(BOTAO.B)) destravar(p);
    if (apertou(BOTAO.START)) { travar(0); travar(1); }   // comeca com os dois
    if (apertou(BOTAO.Y)) abrirConfig(elConfig.classList.contains('escondido'));
  });
}

/* controle por gesto: a alavanca do antebraco troca, as duas maos confirmam */
function selecaoPorCorpo(dt, agora) {
  const js = dados ? dados.jogadores : [];
  const larg = (dados && dados.largura) || 640;
  const alt = (dados && dados.altura) || 360;

  for (let p = 0; p < 2; p++) {
    const barra = $('#sel' + (p + 1)).querySelector('.conf i');
    const j = js[p];
    if (!j || P[p].travado) { P[p].conf = 0; barra.style.width = '0%'; continue; }

    // confirmar continua sendo as DUAS maos acima do ombro, seguradas
    const esq = maoCima(j, PULSO_E, OMBRO_E);
    const dir = maoCima(j, PULSO_D, OMBRO_D);
    if (esq && dir) {
      P[p].conf += dt;
      barra.style.width = `${Math.min(100, (P[p].conf / T_CONFIRMA) * 100)}%`;
      if (window.FX) window.FX.emit('sel:carga', { p, k: Math.min(1, P[p].conf / T_CONFIRMA) });
      if (P[p].conf >= T_CONFIRMA) travar(p);
      continue;
    }
    if (P[p].conf > 0 && window.FX) window.FX.emit('sel:cancela', { p });
    P[p].conf = 0; barra.style.width = '0%';

    /* Vale a alavanca de QUALQUER um dos bracos: numa feira ninguem pergunta
       qual e o certo. O primeiro braco em postura valida manda. */
    const lado = alavanca(j, OMBRO_E, COTOVELO_E, PULSO_E, larg, alt)
              || alavanca(j, OMBRO_D, COTOVELO_D, PULSO_D, larg, alt);

    if (lado === 'neutro' || lado === null) {
      // voltou ao meio, ou o braco saiu da postura: a alavanca rearma
      P[p].armado = true;
      P[p].ultimoMov = 0;
      P[p].repetiu = false;
      P[p].ladoAtivo = null;
      continue;
    }

    const passo = lado === 'direita' ? 1 : -1;
    if (P[p].armado) {
      mover(p, passo);
      P[p].armado = false;
      P[p].ladoAtivo = lado;
      P[p].ultimoMov = agora;
    } else if (lado === P[p].ladoAtivo && P[p].ultimoMov &&
               agora - P[p].ultimoMov > (P[p].repetiu ? T_REPETE : LEV.T_SEGURA)) {
      /* Segurou no canto: continua andando. A primeira repeticao demora mais
         (T_SEGURA) para um movimento unico nao virar dois.
         `lado === ladoAtivo` prende a repeticao ao lado que disparou: sem
         isso, um tremor que atravessasse a zona morta faria a selecao ir e
         voltar sozinha enquanto o braco esta parado. Para trocar de sentido
         e preciso voltar ao neutro, que e o que rearma. */
      mover(p, passo);
      P[p].ultimoMov = agora;
      P[p].repetiu = true;
    }
  }
}

function atualizarSelecao(dt, agora) {
  const n = dados ? dados.jogadores.length : 0;
  elSelAviso.textContent = aviso ? aviso : (n < 2 ? 'Entrem os dois no quadro' : '');
  if (!aviso) selecaoPorCorpo(dt, agora);

  /* "parou" = T_PAROU sem trocar de lutador. E o gatilho da revelacao completa
     (secao 3.2 do PLANO_ANIMACAO): enquanto o cursor anda, vale so a troca
     rapida, que cabe nos 320 ms do gesto. */
  for (let p = 0; p < 2; p++) {
    const s = P[p];
    if (s.paradoEm && !s.revelado && !s.travado && agora - s.paradoEm > T_PAROU) {
      s.revelado = true;
      const f = LUTADORES[s.cur];
      // fx/fy sao o ponto de enquadramento do retrato: e nele que o close centra
      if (window.FX) window.FX.emit('sel:parou',
        { p, i: s.cur, arte: arte(f), fx: f.fx, fy: f.fy, cor: f.cor });
    }
  }

  if (tela === 'espera2p') {
    const resta = T_ESPERA_2P - (agora - espera2pEm);
    // Math.ceil: mostra 5 no instante 0 e 1 no ultimo segundo, como um
    // cronometro de verdade - com floor apareceria um "0" antes de sair
    elContaVs.textContent = Math.max(1, Math.ceil(resta / 1000));
    if (resta <= 0) entrarNoVersus();
  }
  if (tela === 'prontos' && agora - prontosEm > durProntos) irParaPartida();
}

// ------------------------------------------------------------- trocar de tela
function pintarAvatar(p) {
  const f = LUTADORES[P[p].cur];
  const el = $('#av' + (p + 1));
  el.style.setProperty('--fc', f.cor);
  const img = el.querySelector('img');
  img.src = mini(f); img.alt = f.nome;
  img.style.objectPosition = `${f.fx}% ${f.fy}%`;
  el.querySelector('.nome').textContent = f.curto;
}
/* A musica anda uma faixa a cada virada de tela - entrando na partida E
   voltando para a selecao. Num estande que roda a manha inteira, a mesma
   faixa abrindo tudo cansa quem fica por perto: os visitantes trocam, a dupla
   do estande nao. */
function trocarMusicaDaPartida() {
  const s = som();
  if (s && s.musicaExiste && s.musicaExiste()) { s.proximaFaixa(); s.musicaLigar(); }
}

function irParaPartida() {
  trocarMusicaDaPartida();
  tela = 'partida';
  pintarAvatar(0); pintarAvatar(1);
  elSelecao.classList.add('escondido');
  elPartida.classList.remove('escondido');
  document.body.classList.remove('selecionando');
  enviarAcao('comecar');
  estadoAnt = null;
  /* O cartaz de entrada ANUNCIAVA "RODADA 2 - ESPELHO" fixo, mas o servidor
     comeca pelo Faroeste (ORDEM = ["faroeste", ...]). Aqui o cliente ainda nao
     sabe qual rodada e: ele acabou de mandar 'comecar'. Entao o cartaz fica
     pendente e sai em pintarRodada(), com a rodada que o servidor mandar. */
  /* A partida comeca sempre pelo Faroeste, mas o primeiro quadro do servidor
     so chega depois da primeira inferencia do torch, que leva 3-4 s. Sem isto
     a tela fica esses segundos mostrando a rodada da partida ANTERIOR - ou,
     na primeira partida, o que estiver escrito no index.html.
     ANTES de marcar o cartaz como pendente, de proposito: assim esta chamada
     so acerta a pilula e os chips, e o CARTAZ continua saindo com a rodada
     que o servidor mandar, nao com um palpite do cliente. */
  pintarRodada({ rodada: 'faroeste', estado: 'espera' });
  cartazEntradaPendente = true;
}
function voltarParaSelecao() {
  trocarMusicaDaPartida();   // volta da partida: proxima faixa
  tela = 'selecao'; prontosEm = 0; espera2pEm = 0;
  elContaVs.classList.add('escondido');
  cartazEntradaPendente = false;
  cordaAnt = null;              // senao a primeira corda da partida nova "anda"
  if (window.FX) window.FX.emit('sel:cancelar-vinheta', {});
  P[0].travado = P[1].travado = false;
  P[0].conf = P[1].conf = 0;
  P[0].revelado = P[1].revelado = false;
  elPartida.classList.add('escondido');
  elSelecao.classList.remove('escondido');
  document.body.classList.add('selecionando');
  enviarAcao('reiniciar');
  estadoAnt = null;
  limparCartaz();
  pintarLado(0, false); pintarLado(1, false); pintarRoster();
}

// ------------------------------------------------------------- HUD da partida
const corDe    = (i) => (i === 0 ? J1 : J2);
const classeDe = (i) => (i === 0 ? 'cor-j1' : 'cor-j2');
const nomeDe   = (i) => LUTADORES[P[i].cur].curto;
const mostrar  = (el, sim) => el.classList.toggle('escondido', !sim);

/* preto ou creme por cima da cor do personagem, conforme a luminancia:
   o aviso tem de ser legivel com Sasha (azul escuro) e com Rui (amarelo) */
function contraste(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#121015' : '#fff8e7';
}

/* faixa grande dizendo de quem e a vez: retrato + 1P/2P + nome */
function mostrarQuem(i) {
  const faixa = $('#p-quem');
  if (i === null) { faixa.classList.add('escondido'); return; }
  const f = LUTADORES[P[i].cur];
  faixa.classList.remove('escondido');
  faixa.style.setProperty('--fc', f.cor);
  faixa.style.setProperty('--fct', contraste(f.cor));
  faixa.style.setProperty('--jc', i === 0 ? J1 : J2);
  const img = $('#p-retrato');
  if (!img.src.endsWith(mini(f))) img.src = mini(f);
  $('#p-tag').textContent = i === 0 ? '1P' : '2P';
  $('#p-nome').textContent = f.nome.toUpperCase();
}

/* Faroeste e Polichinelo so comecam com os dois de bracos para baixo
   (servidor.py, _ambos_prontos). Enquanto isso, a dica diz quem falta. */
function textoProntos(g, pedido, depois) {
  const p = g.prontos || [false, false];
  if (p[0] && p[1]) return depois;
  return ['1P', '2P'].map((n, i) => p[i] ? `${n} ✔ pronto` : `${n}: ${pedido}`).join(' · ');
}

function atualizarHUD() {
  if (aviso || !dados) {
    mostrarQuem(null);
    elTitulo.textContent = aviso || 'CONECTANDO...';
    mostrar(elTitulo, true); mostrar(cvAlvo, false);
    mostrar(elContagem, false); mostrar(elBlocoSem, false); mostrar(elDica, false);
    return;
  }

  const g = dados.jogo;
  verificarEventos(g);
  pintarRodada(g);
  mostrarSinal(g.estado === 'far_sinal');
  const n = dados.jogadores.length;
  const lid = g.lider, cop = 1 - g.lider;
  const restante = g.restante === null ? null
      : Math.max(0, g.restante - (performance.now() - recebidoEm) / 1000);

  mostrarTutorial(g, restante);
  let quem = null, titulo = '', contagem = '', valor = '', dica = '', rotulo = 'SEMELHANÇA';
  let verAlvo = false, verContagem = false, verSem = false, balao = false;
  let corValor = '', corContagem = '';

  if (n < 2) {
    titulo = 'AGUARDANDO OS DOIS';
    dica = 'fiquem nas marcas do chão, de corpo inteiro';
  } else if (g.estado === 'tutorial') {
    titulo = '';
  } else if (g.estado === 'poli_prepara') {
    titulo = 'PREPARAR!';
    dica = textoProntos(g, 'braços embaixo', 'prontos! já vai começar');
    contagem = Math.ceil(restante); verContagem = restante > 0;
  } else if (g.estado === 'poli') {
    titulo = 'POLICHINELO!';
    verSem = true; rotulo = 'POLICHINELOS';
    valor = (g.polichinelos || [0, 0]).join(' — ');
    dica = `${Math.ceil(restante)} s`;
  } else if (g.estado === 'far_prepara') {
    titulo = 'FAROESTE';
    dica = textoProntos(g, 'braços para baixo', 'ao sinal, mãos na cintura');
    contagem = Math.ceil(restante); verContagem = restante > 0;
  } else if (g.estado === 'far_espera') {
    titulo = 'ESPEREM O SINAL...';
    dica = 'quem sacar antes entrega a rodada';
  } else if (g.estado === 'far_sinal') {
    titulo = '';
    dica = '';
  } else if (g.estado === 'espera') {
    titulo = 'APERTE ESPAÇO';
  } else if (g.estado === 'prepara') {
    quem = lid; titulo = 'PREPARE UMA POSE!';
    contagem = Math.ceil(restante); verContagem = true; corContagem = classeDe(lid);
  } else if (g.estado === 'pose') {
    quem = lid; titulo = 'SEGURE A POSE!';
    contagem = Math.ceil(restante); verContagem = true; corContagem = classeDe(lid);
  } else if (g.estado === 'copia' || g.estado === 'resultado') {
    const copiando = g.estado === 'copia';
    quem = cop;
    titulo = copiando ? 'COPIE A POSE!' : 'RESULTADO';
    verAlvo = true; verSem = true; corValor = classeDe(cop);
    const v = copiando ? g.semelhanca : g.melhor;
    valor = (v === null || v === undefined) ? '--' : `${Math.round(v)}%`;
    if (copiando) {
      if (v === null || v === undefined) {
        // menos segmentos que o minimo: alguem esta cortado pela borda
        dica = 'entrem inteiros no quadro'; balao = true;
      } else if (v < 85 && g.pior) {
        dica = `${g.pior} fora da pose`; balao = true;
      } else {
        dica = `${Math.ceil(restante)} s`;
      }
    } else {
      dica = g.msg;
    }
  } else if (g.estado === 'fim_rodada') {
    const r = g.ultimaRodada || {};
    quem = (r.vencedor === 0 || r.vencedor === 1) ? r.vencedor : null;
    const faroeste = r.rodada === 'faroeste';
    titulo = quem === null ? 'RODADA EMPATADA' : 'LEVA A RODADA!';
    verSem = true;
    const poli = r.rodada === 'polichinelo';
    rotulo = faroeste ? 'TEMPO DE REAÇÃO'
           : poli ? 'POLICHINELOS' : 'PONTOS DA RODADA';
    valor = faroeste ? ''
          : (poli ? (r.polichinelos || [0, 0]) : (g.pontos || [0, 0])).join(' — ');
    corValor = quem === null ? '' : classeDe(quem);
    dica = faroeste ? textoFaroeste(g)
         : (quem === null ? 'a corda não anda' : `a corda anda ${r.passos} para o lado dele`);
  } else if (g.estado === 'fim') {
    quem = (g.vencedor === 0 || g.vencedor === 1) ? g.vencedor : null;
    titulo = quem === null ? 'EMPATE!' : 'VENCEU!';
    dica = 'ESPAÇO joga de novo · ESC troca de lutador';
  }

  mostrarQuem(quem);

  elTitulo.textContent = titulo; mostrar(elTitulo, !!titulo);
  elContagem.textContent = contagem;
  elContagem.className = 'bangers grito ' + corContagem;
  mostrar(elContagem, verContagem);

  elRotulo.textContent = rotulo; mostrar(elRotulo, !!rotulo);
  elValor.textContent = valor;
  elValor.className = 'bangers grito ' + corValor;
  mostrar(elBlocoSem, verSem);

  elDica.textContent = dica;
  elDica.classList.toggle('balao', balao);
  mostrar(elDica, !!dica);

  mostrar(cvAlvo, verAlvo);
  if (verAlvo) desenharAlvo(g.alvo, dados.largura, dados.altura, corDe(lid));

  const util = elTrilho.clientWidth * 0.41 - elNo.clientWidth / 2;
  elNo.style.setProperty('--pos', `${(g.corda / g.limite) * util}px`);
  elNo.classList.toggle('pulsando', g.estado === 'resultado');

  /* A corda e o unico placar da partida, e ela andava em silencio. Agora o
     passo tem som e sacode o trilho, e a zona do lado que esta a UM passo de
     ganhar pisca - o visitante ve que a partida vai acabar antes de acabar. */
  if (cordaAnt !== null && g.corda !== cordaAnt) {
    if (window.FX) window.FX.emit('ponto', {});
    elTrilho.classList.remove('bateu');
    void elTrilho.offsetWidth;                       // reinicia a animacao
    elTrilho.classList.add('bateu');
  }
  cordaAnt = g.corda;
  const beirando = g.estado !== 'fim' && Math.abs(g.corda) >= g.limite - 1;
  elTrilho.classList.toggle('beira1', beirando && g.corda < 0);
  elTrilho.classList.toggle('beira2', beirando && g.corda > 0);
}

// ------------------------------------------------------------- laco principal
function quadro(agora) {
  const dt = tAnterior ? Math.min(0.1, (agora - tAnterior) / 1000) : 0;
  tAnterior = agora;

  const q = enquadramento();
  if (q) {
    ajustarCanvas(q);
    ctxEsq.clearRect(0, 0, q.w, q.h);
    if (dados) {
      /* so quem esta COPIANDO acende, e so durante a etapa da copia: fora
         dali a nota nao esta sendo medida e acender seria mentira visual */
      const g = dados.jogo;
      const copiador = g && g.estado === 'copia' ? 1 - g.lider : -1;
      const brilho = g ? realceSemelhanca(g.semelhanca) : 0;
      dados.jogadores.forEach((j, i) =>
        desenharJogador(j, corDe(i), q, i === copiador ? brilho : 0));
    }
  }

  lerControles(agora);        // o controle vale nas duas telas
  if (tela === 'partida') atualizarHUD();
  else atualizarSelecao(dt, agora);

  if (!emVoo && !aviso && ws && ws.readyState === WebSocket.OPEN) capturar();
  requestAnimationFrame(quadro);
}

// ------------------------------------------------------------- teclado
tiles.forEach((t, i) => {
  t.addEventListener('mouseenter', () => { const a = !P[0].travado ? 0 : !P[1].travado ? 1 : -1; if (a >= 0) escolher(a, i); });
  t.addEventListener('click', () => { const a = !P[0].travado ? 0 : !P[1].travado ? 1 : -1; if (a >= 0) { escolher(a, i); travar(a); } });
});

document.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();

  /* Digitando num campo, letra e letra - nao atalho. Sem isto, escrever o nome
     do teste no painel disparava tela cheia no `t`, ensaio no `e`, registro no
     `l`... O Escape passa, para fechar o painel de dentro do campo. */
  if (e.target.tagName === 'INPUT' && e.key !== 'Escape') return;

  if (k === 't') {                                  // tela cheia
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
    return;
  }

  if (k === 'c') { abrirConfig(elConfig.classList.contains('escondido')); return; }
  if (k === 'e') { alternarSolo(); return; }
  if (k === 'p') { alternarPausa(); return; }
  if (k === 'l') { alternarRegistro(); return; }
  if (k === 'i') { alternarTutorial(); return; }
  if (k === 'v') { alternarTV(); return; }      // texto grande, para a TV

  /* Pular rodada: ferramenta de TESTE, para conferir animacao sem ter de
     jogar a partida inteira com duas pessoas.
       1 2 3  vao direto para a rodada
       N      proxima rodada; na ultima, encerra - mas sem ninguem ter
              pontuado a corda esta em 0 e o fim e EMPATE
       0      forca o K.O.: leva a corda ate a ponta e encerra. E a unica
              forma de ver a animacao de K.O. sem jogar de verdade.
     Da selecao, qualquer uma delas ja entra na partida. Dentro de um <input>
     nada disto dispara: ha um `return` la em cima. */
  if (k === 'n' || k === '0' || k === '1' || k === '2' || k === '3') {
    if (tela !== 'partida') irParaPartida();
    if (k === 'n') enviarAcao('pular');
    else if (k === '0') enviarAcao('ko', {});
    else enviarAcao('rodada', { nome: ORDEM_RODADAS[+k - 1] });
    return;
  }

  if (!elConfig.classList.contains('escondido')) {
    if (e.key === 'Escape') abrirConfig(false);
    return;                      // com a configuracao aberta, nada mais responde
  }

  if (tela === 'partida') {
    if (e.code === 'Space') { e.preventDefault(); enviarAcao('comecar'); }
    else if (e.key === 'Escape') voltarParaSelecao();
    return;
  }

  // selecao
  if (k === 'a') mover(0, -1);
  else if (k === 'd') mover(0, 1);
  else if (k === 'f') travar(0);
  else if (k === 'g') destravar(0);
  else if (e.key === 'ArrowLeft')  { e.preventDefault(); mover(1, -1); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); mover(1, 1); }
  else if (e.key === 'Enter')      { escolher(1, P[1].cur); travar(1); }
  else if (e.key === 'Backspace')  { e.preventDefault(); destravar(1); }
  else if (k === 'r') {            // sorteia os dois e ja comeca
    P[0].travado = P[1].travado = false;
    escolher(0, Math.floor(Math.random() * LUTADORES.length));
    let b; do { b = Math.floor(Math.random() * LUTADORES.length); } while (b === P[0].cur);
    escolher(1, b);
    travar(0); travar(1);
  }
});

// ------------------------------------------------------------- partida
pintarLado(0, false); pintarLado(1, false); pintarRoster();
iniciarCamera();
conectar();
requestAnimationFrame(quadro);

// ------------------------------------------------------------- ajustes de imagem
/* O navegador so deixa mexer no que a camera declara em getCapabilities(), e
   isso muda de webcam para webcam: algumas expoem zoom, foco e exposicao,
   outras nao expoem nada. Por isso os controles sao montados a partir das
   capacidades reais, e nao de uma lista fixa que mentiria na metade das
   maquinas. O zoom digital e o enquadramento sao feitos aqui no navegador,
   entao funcionam em qualquer camera. */
const AJUSTES = [
  { k: 'zoom',                 rot: 'Zoom da câmera' },
  { k: 'brightness',           rot: 'Brilho' },
  { k: 'contrast',             rot: 'Contraste' },
  { k: 'saturation',           rot: 'Saturação' },
  { k: 'sharpness',            rot: 'Nitidez' },
  { k: 'exposureCompensation', rot: 'Compensação de exposição' },
  { k: 'exposureTime',         rot: 'Exposição',          modo: ['exposureMode', 'manual'] },
  { k: 'focusDistance',        rot: 'Foco',               modo: ['focusMode', 'manual'] },
  { k: 'colorTemperature',     rot: 'Temperatura de cor', modo: ['whiteBalanceMode', 'manual'] },
  { k: 'pan',                  rot: 'Giro horizontal' },
  { k: 'tilt',                 rot: 'Giro vertical' },
];
const RESOLUCOES = [[640, 480], [960, 540], [1280, 720], [1600, 900], [1920, 1080]];

const trilha = () => (stream && stream.getVideoTracks ? stream.getVideoTracks()[0] : null);

async function aplicar(k, valor, modo) {
  const t = trilha();
  if (!t || !t.applyConstraints) return false;
  try {
    // exposicao, foco e balanco so aceitam valor manual depois de sair do automatico
    if (modo) { try { await t.applyConstraints({ advanced: [{ [modo[0]]: modo[1] }] }); } catch (e) {} }
    await t.applyConstraints({ advanced: [{ [k]: valor }] });
    guardar('aj.' + k, valor);
    return true;
  } catch (e) {
    console.warn('ajuste recusado:', k, e.name);
    return false;
  }
}

async function reaplicarAjustes() {
  const t = trilha();
  if (!t || !t.getCapabilities) return;
  const caps = t.getCapabilities() || {};
  for (const a of AJUSTES) {
    const v = ler('aj.' + a.k);
    if (v === null || !caps[a.k]) continue;
    await aplicar(a.k, parseFloat(v), a.modo);
  }
}

function linhaSlider(k, rot, min, max, passo, valor, texto) {
  return `<div class="aj">
    <span class="aj-rot">${rot}</span>
    <input type="range" data-k="${k}" min="${min}" max="${max}" step="${passo}" value="${valor}">
    <span class="aj-val">${texto}</span></div>`;
}

function pintarControles() {
  const alvo = $('#cfg-controles');
  if (!alvo) return;
  const t = trilha();
  const caps = (t && t.getCapabilities) ? (t.getCapabilities() || {}) : {};
  const cfg = (t && t.getSettings) ? t.getSettings() : {};

  let h = linhaSlider('dig', 'Zoom digital', 1, 3, 0.05, zoomDigital, zoomDigital.toFixed(2) + '×');

  h += `<div class="aj"><span class="aj-rot">Enquadramento</span><span class="aj-bs">
      <button class="aj-b ${modoEnq === 'preencher' ? 'on' : ''}" data-enq="preencher">Preencher</button>
      <button class="aj-b ${modoEnq === 'inteiro' ? 'on' : ''}" data-enq="inteiro">Quadro inteiro</button>
    </span></div>`;

  const maxW = caps.width ? caps.width.max : 1920;
  const maxH = caps.height ? caps.height.max : 1080;
  const res = RESOLUCOES.filter(([w, hh]) => w <= maxW && hh <= maxH);
  if (res.length) {
    h += `<div class="aj"><span class="aj-rot">Resolução</span><span class="aj-bs">`
       + res.map(([w, hh]) => `<button class="aj-b ${cfg.width === w ? 'on' : ''}" data-res="${w}x${hh}">${w}×${hh}</button>`).join('')
       + `</span></div>`;
  }

  let achou = 0;
  for (const a of AJUSTES) {
    const c = caps[a.k];
    if (!c || typeof c.min !== 'number' || c.max === c.min) continue;
    achou++;
    const passo = c.step || (c.max - c.min) / 100;
    const v = (cfg[a.k] !== undefined && cfg[a.k] !== null) ? cfg[a.k] : (c.min + c.max) / 2;
    h += linhaSlider(a.k, a.rot, c.min, c.max, passo, v, String(Math.round(v * 100) / 100));
  }

  alvo.innerHTML = h + `<button class="aj-b" id="aj-reset">Restaurar padrões</button>`;
  $('#cfg-caps').textContent = achou
    ? `Esta câmera deixa o navegador mexer em ${achou} ajuste${achou > 1 ? 's' : ''} pelo driver. O zoom digital e o enquadramento funcionam em qualquer câmera.`
    : 'Esta câmera não expõe nenhum ajuste pelo driver. Restam o zoom digital e o enquadramento, que são feitos aqui no navegador e sempre funcionam.';
}

function aplicarZoom(v) {
  zoomDigital = v;
  guardar('zoom', v);
  document.documentElement.style.setProperty('--zoom', v);
}
function aplicarEnq(m) {
  modoEnq = m;
  guardar('enq', m);
  document.documentElement.style.setProperty('--fit', m === 'inteiro' ? 'contain' : 'cover');
}

$('#cfg-controles').addEventListener('input', (e) => {
  const el = e.target;
  if (el.type !== 'range') return;
  const v = parseFloat(el.value);
  const saida = el.parentElement.querySelector('.aj-val');
  if (el.dataset.k === 'dig') {
    aplicarZoom(v);
    if (saida) saida.textContent = v.toFixed(2) + '×';
  } else {
    const a = AJUSTES.find((x) => x.k === el.dataset.k);
    aplicar(el.dataset.k, v, a && a.modo);
    if (saida) saida.textContent = Math.round(v * 100) / 100;
  }
});

$('#cfg-controles').addEventListener('click', async (e) => {
  const b = e.target.closest('.aj-b');
  if (!b) return;
  if (b.dataset.enq) { aplicarEnq(b.dataset.enq); pintarControles(); return; }
  if (b.dataset.res) {
    const [w, hh] = b.dataset.res.split('x').map(Number);
    guardar('resW', w); guardar('resH', hh);
    await trocarCamera(camAtual);
    pintarControles();
    return;
  }
  if (b.id === 'aj-reset') {
    for (const a of AJUSTES) { try { localStorage.removeItem('cgn.aj.' + a.k); } catch (err) {} }
    try { localStorage.removeItem('cgn.resW'); localStorage.removeItem('cgn.resH'); } catch (err) {}
    aplicarZoom(1);
    aplicarEnq('preencher');
    await trocarCamera(camAtual);
    pintarControles();
  }
});

// estado guardado da vez anterior
aplicarZoom(parseFloat(ler('zoom')) || 1);
aplicarEnq(ler('enq') === 'inteiro' ? 'inteiro' : 'preencher');

// ------------------------------------------------------------- rodadas
const RODADAS = {
  faroeste:    { n: 1, nome: 'FAROESTE' },
  espelho:     { n: 2, nome: 'ESPELHO' },
  polichinelo: { n: 3, nome: 'POLICHINELO' },
};
// a mesma ORDEM do servidor (Jogo.ORDEM), para as teclas 1/2/3 de teste
const ORDEM_RODADAS = ['faroeste', 'espelho', 'polichinelo'];
const elSinal = $('#sinal');
let sinalMostrado = false;

/* Instruções de cada rodada. As figuras são geradas por
   jogo/figuras_tutorial.py a partir das mesmas poses que o classificador
   reconhece — desenhar à mão arriscaria ensinar uma pose que o jogo não
   aceita mais. */
const TUTORIAIS = {
  faroeste: {
    img: 'img/tutorial/faroeste.svg',
    texto: 'Fiquem de <b>braços para baixo</b> e esperem. Quando a tela gritar '
         + '<b>SAQUE!</b>, levem as duas mãos à cintura, cotovelos para fora. '
         + 'Quem fizer primeiro leva a rodada. Sacar <b>antes</b> do sinal '
         + 'entrega a rodada ao adversário.',
  },
  espelho: {
    img: 'img/tutorial/espelho.svg',
    texto: 'Um jogador faz uma pose e <b>segura</b>. O outro tem alguns segundos '
         + 'para copiar. Quanto mais parecida, mais pontos. Depois os papéis '
         + 'trocam: são <b>dois turnos</b>, um para cada.',
  },
  polichinelo: {
    img: 'img/tutorial/polichinelo.svg',
    texto: '<b>Dez segundos.</b> Façam o máximo de polichinelos que conseguirem: '
         + 'braços acima da cabeça e de volta para baixo. Quem fizer mais leva a '
         + 'rodada — e esta <b>vale o dobro</b>.',
  },
};
const elTutorial = $('#tutorial');

function mostrarTutorial(g, restante) {
  const ver = g.estado === 'tutorial';
  elTutorial.classList.toggle('escondido', !ver);
  if (!ver) return;
  const r = RODADAS[g.rodada] || RODADAS.faroeste;
  const t = TUTORIAIS[g.rodada] || TUTORIAIS.espelho;
  $('#tut-n').textContent = r.n;
  $('#tut-titulo').textContent = r.nome;
  $('#tut-tempo').textContent = restante === null ? '' : Math.ceil(restante) + ' s';
  const img = $('#tut-img');
  if (!img.src.endsWith(t.img)) img.src = t.img;
  $('#tut-texto').innerHTML = t.texto;
}

function alternarTutorial(v) {
  tutorialLigado = (v === undefined) ? !tutorialLigado : v;
  mandarModo('tutorial', tutorialLigado);
  pintarModos();
}

/* O sinal aparece e, no mesmo instante, o navegador avisa o servidor em que
   momento do relógio DELE isso aconteceu. É desse carimbo que a reação é
   medida, e é o mesmo relógio que carimba cada quadro da câmera — então os
   dois lados da conta vivem no mesmo tempo. */
function mostrarSinal(sim) {
  if (sim === sinalMostrado) return;
  sinalMostrado = sim;
  elSinal.classList.toggle('escondido', !sim);
  if (sim && ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ acao: 'sinal_visto', ts: performance.now() }));
  }
}

function pintarRodada(g) {
  const r = RODADAS[g.rodada] || RODADAS.faroeste;
  /* `g.rodada` sozinho nao servia: o servidor sempre tem uma rodada guardada,
     inclusive parado em `espera` com a rodada da partida anterior. O primeiro
     quadro que chegava depois de entrar na partida ainda era o estado VELHO -
     o "comecar" nem tinha sido processado -, e o cartaz anunciava a rodada
     errada. Esperar sair de `espera` e o que garante que a rodada ja e desta
     partida. */
  const rodando = g.rodada && g.estado !== 'espera' && g.estado !== 'fim';
  if (cartazEntradaPendente && rodando) {
    cartazEntradaPendente = false;
    cartaz({ texto: `RODADA ${r.n}`, sub: r.nome, cor: '#ffe14d', cheio: true, dur: 1800 });
  }
  const emTurno = ['prepara', 'pose', 'copia', 'resultado'].includes(g.estado);
  $('#pilula').textContent = `RODADA ${r.n} · ${r.nome}`
    + (emTurno && g.turnos ? ` · TURNO ${g.turno}/${g.turnos}` : '');
  document.querySelectorAll('.chip').forEach((c, i) => {
    c.classList.toggle('ativo', i + 1 === r.n);
  });
}

function textoFaroeste(g) {
  const r = g.ultimaRodada || {};
  const q = r.queimou || [false, false];
  if (q[0] && q[1]) return 'os dois queimaram a largada';
  if (q[0] || q[1]) return `${nomeDe(q[0] ? 0 : 1)} queimou a largada`;
  const t = r.reacao || [null, null];
  const f = (v) => (v === null ? '—' : `${Math.round(v)} ms`);
  return `${nomeDe(0)} ${f(t[0])} · ${nomeDe(1)} ${f(t[1])}`
       + (r.janela ? ` (± ${r.janela} ms)` : '');
}

/* ------------------------------------------------- relatorio de fim de partida
 *
 * A partida inteira passa em ~90 s e o placar de cada rodada some quando a
 * seguinte comeca: quem jogou sai sem saber o que aconteceu, a nao ser quem
 * ganhou. Esta tela mostra as tres rodadas e o que cada um fez em cada uma.
 *
 * O historico vem PRONTO do servidor (`g.historico`), uma entrada por rodada
 * fechada, cada uma com o detalhe da sua rodada - reacao, pontos ou
 * polichinelos. A interface so formata; nenhuma conta de jogo acontece aqui.
 *
 * Entra DEPOIS dos cartazes de K.O.: sao 1,05 s ate o nome do vencedor mais
 * 3 s dele na tela. Aparecer junto cobriria o K.O., que e o momento da
 * partida. Com empate nao ha segundo cartaz, entao a espera e menor.
 */
const elRelatorio = $('#relatorio');
const T_RELATORIO_KO = 4200;      // 1050 + 3000 do segundo cartaz, com folga
const T_RELATORIO_EMPATE = 2800;  // so um cartaz
let relTimer = null;

function esconderRelatorio() {
  clearTimeout(relTimer);
  elRelatorio.classList.add('escondido');
}

/* linha de detalhe de uma rodada, por jogador */
function detalheRodada(r, p) {
  if (r.rodada === 'faroeste') {
    if ((r.queimou || [])[p]) return 'queimou';
    const t = (r.reacao || [])[p];
    return t === null || t === undefined ? 'não sacou' : `${Math.round(t)} ms`;
  }
  if (r.rodada === 'polichinelo') {
    const n = (r.polichinelos || [0, 0])[p];
    return `${n} polichinelo${n === 1 ? '' : 's'}`;
  }
  const n = (r.pontos || [0, 0])[p];
  return `${n} ponto${n === 1 ? '' : 's'}`;
}

function montarRelatorio(g) {
  const venc = (g.vencedor === 0 || g.vencedor === 1) ? g.vencedor : null;

  /* faixa do vencedor, na cor do personagem - o mesmo par de regras do aviso
     de vez: fundo chapado e texto preto ou creme conforme a luminancia */
  const elVenc = $('#rel-venc');
  if (venc === null) {
    elVenc.textContent = 'EMPATE';
    elVenc.style.background = '#ffe14d';
    elVenc.style.color = '#121015';
  } else {
    const f = LUTADORES[P[venc].cur];
    elVenc.textContent = `${f.nome.toUpperCase()} VENCEU`;
    elVenc.style.background = f.cor;
    elVenc.style.color = contraste(f.cor);
  }

  /* os dois jogadores, com retrato, para ninguem ter de lembrar quem era 1P */
  $('#rel-placar').innerHTML = [0, 1].map((p) => {
    const f = LUTADORES[P[p].cur];
    const ganhou = (g.historico || []).filter((r) => r.vencedor === p).length;
    return `<div class="rel-j j${p + 1}" style="--fc:${f.cor}">
      <img src="${mini(f)}" alt="">
      <span class="rel-tag bangers">${p + 1}P</span>
      <span class="rel-nome bangers">${f.nome}</span>
      <span class="rel-ganhou">${ganhou} de ${(g.historico || []).length} rodadas</span>
    </div>`;
  }).join('<div class="rel-x bangers">X</div>');

  const hist = g.historico || [];
  const alvo = $('#rel-rodadas');
  if (!hist.length) {
    alvo.innerHTML = '<p class="rel-vazio">Nenhuma rodada foi at&eacute; o fim.</p>';
  } else {
    alvo.innerHTML = hist.map((r) => {
      const d = RODADAS[r.rodada] || RODADAS.faroeste;
      const q = (r.vencedor === 0 || r.vencedor === 1) ? r.vencedor : null;
      const premio = q === null ? 'EMPATE'
        : `+${r.passos} PARA ${q + 1}P`;
      return `<div class="rel-linha${q === null ? ' empate' : ' venc' + (q + 1)}">
        <span class="rel-n bangers">${d.n}</span>
        <span class="rel-rodada bangers">${d.nome}</span>
        <span class="rel-v rel-v1${q === 0 ? ' ganhou' : ''}">${detalheRodada(r, 0)}</span>
        <span class="rel-v rel-v2${q === 1 ? ' ganhou' : ''}">${detalheRodada(r, 1)}</span>
        <span class="rel-premio bangers">${premio}</span>
      </div>`;
    }).join('');
  }

  /* onde a corda parou. `corda` e negativa para o 1P e positiva para o 2P -
     a mesma convencao do servidor. */
  const c = g.corda || 0;
  $('#rel-corda').textContent = c === 0
    ? 'A corda terminou no meio.'
    : `A corda terminou ${Math.abs(c)} de ${g.limite} para o lado do `
      + `${c < 0 ? '1P' : '2P'}, ${nomeDe(c < 0 ? 0 : 1)}.`;
}

function mostrarRelatorio(g) {
  montarRelatorio(g);
  elRelatorio.classList.remove('escondido');
}

// ------------------------------------------------------------- cartaz de HQ
const elCartaz = $('#cartaz');
let czTimer = null, czFila = null;

function cartaz(op) {
  if (window.FX) window.FX.emit(op && op.som === 'ko' ? 'ko' : 'cartaz', {});
  const { texto, sub = '', cor = '#00e5ff', retrato = null, cheio = false, dur = 1600 } = op;
  elCartaz.style.setProperty('--cz', cor);
  // mesmo cálculo da faixa de vez: com 14 lutadores as cores vão de amarelo
  // claro a cinza escuro, e texto fixo some numa das pontas
  elCartaz.style.setProperty('--cz-txt', contraste(cor));
  elCartaz.classList.toggle('cheio', cheio);
  elCartaz.classList.toggle('ko', op.som === 'ko');
  elCartaz.classList.remove('escondido');
  const img = $('#cz-retrato');
  if (retrato) { img.src = retrato; img.classList.remove('escondido'); }
  else img.classList.add('escondido');
  $('#cz-texto').textContent = texto;
  $('#cz-sub').textContent = sub;
  // reinicia as animacoes mesmo se o cartaz anterior ainda estava na tela
  for (const el of [elCartaz.querySelector('.cz-faixa'), elCartaz.querySelector('.cz-mancha'),
                   $('#cz-texto'), $('#cz-sub'), img]) {
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  }
  clearTimeout(czTimer);
  czTimer = setTimeout(() => elCartaz.classList.add('escondido'), dur);
}

function limparCartaz() {
  mostrarSinal(false);
  elTutorial.classList.add('escondido');
  esconderRelatorio();
  clearTimeout(czTimer); clearTimeout(czFila);
  elCartaz.classList.add('escondido');
}

/* dispara os cartazes nas viradas de etapa. O servidor manda quem marcou em
   jogo.ultimo, para a interface nao ter de interpretar a frase do resultado. */
let estadoAnt = null;
function verificarEventos(g) {
  if (g.estado === estadoAnt) return;
  const anterior = estadoAnt;
  estadoAnt = g.estado;
  if (anterior === null) return;        // primeira leitura: nao dispara nada

  if (g.estado === 'resultado' && g.ultimo) {
    const f = LUTADORES[P[g.ultimo.vencedor].cur];
    cartaz({ texto: '+' + g.ultimo.pts, sub: 'PARA ' + f.nome.toUpperCase(),
             cor: f.cor, retrato: mini(f), dur: 1700 });
  } else if (g.estado === 'fim_rodada') {
    const r = g.ultimaRodada || {};
    if (r.vencedor === 0 || r.vencedor === 1) {
      const f = LUTADORES[P[r.vencedor].cur];
      cartaz({ texto: (RODADAS[r.rodada] || RODADAS.faroeste).nome,
               sub: `${f.nome.toUpperCase()} LEVA A RODADA`,
               cor: f.cor, retrato: mini(f), cheio: true, dur: 2200 });
    } else {
      cartaz({ texto: 'EMPATE', sub: 'A CORDA NÃO ANDA',
               cor: '#ffe14d', cheio: true, dur: 2000 });
    }
  } else if (g.estado === 'fim') {
    const venc = (g.vencedor === 0 || g.vencedor === 1) ? g.vencedor : null;
    if (venc === null) {
      cartaz({ texto: 'EMPATE!', cor: '#ffe14d', cheio: true, dur: 2600 });
      clearTimeout(relTimer);
      relTimer = setTimeout(() => mostrarRelatorio(g), T_RELATORIO_EMPATE);
      return;
    }
    const f = LUTADORES[P[venc].cur];
    cartaz({ texto: 'K.O.!', cor: '#ff2d8a', cheio: true, dur: 1100, som: 'ko' });
    clearTimeout(czFila);
    czFila = setTimeout(() => cartaz({
      texto: f.nome.toUpperCase(), sub: 'VENCEU!', cor: f.cor,
      retrato: mini(f), cheio: true, dur: 3000,
    }), 1050);
    clearTimeout(relTimer);
    relTimer = setTimeout(() => mostrarRelatorio(g), T_RELATORIO_KO);
  } else {
    /* saiu de 'fim' para qualquer outra coisa: recomecou ou voltou para a
       selecao. O relatorio nao pode ficar por cima da partida nova. */
    esconderRelatorio();
  }
}
