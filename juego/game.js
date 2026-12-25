{
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const KEY = 'delta-heroe-v3';
let mem = { lv: 1, mute: false, best: [], luz: true, vib: true };
try { mem = { ...mem, ...JSON.parse(localStorage.getItem(KEY)) } } catch { }
const OSC = 65, LUC = 75; // oscuridad y luces de fábrica, iguales en todos los escenarios
mem.osc ??= OSC; mem.luc ??= LUC;
// Cuánto cambian contra lo de fábrica: [claridad del lugar, fuerza de las luces]
const ajuste = () => [mem.osc <= OSC ? 1 + (OSC - mem.osc) / OSC * .7 : 1 - (mem.osc - OSC) / (100 - OSC) * .68, mem.luc <= LUC ? .25 + .75 * mem.luc / LUC : 1 + (mem.luc - LUC) / (100 - LUC) * .8];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)) } catch { } };
let R = null, S = null, scr = 'title', token = 0;
// train: '' en la partida, 'libre' en Entrenar, 'guia' en la primera pelea. lec: lección en curso
let train = '', lec = null, tras = '';
const clockTxt = ms => `${ms / 60000 | 0}:${String((ms / 1000 | 0) % 60).padStart(2, '0')}`;

// ---- sonido
// Vibración: Android la permite después del primer toque; iPhone no la ofrece en el navegador
const VIB = { toque: 12, golpe: 28, combo: [35, 45, 35, 45, 90], defensa: 40, completa: [30, 40, 60], esquiva: [18, 30, 18], fallo: 15, dano: 150, imparable: 260, aviso: [25, 60, 25, 60, 25], super: [40, 40, 60, 40, 220], ko: [70, 50, 70, 50, 320] };
const canVib = typeof navigator.vibrate === 'function' && matchMedia('(pointer:coarse)').matches;
const buzz = k => { if (canVib && mem.vib) try { navigator.vibrate(VIB[k]) } catch { } };
let ac = null; const buf = {}; let mus = null, musN = '';
const FALTA = new Set(), oye = n => buf[n] ??= fetch(`snd/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(FALTA.add(n))).then(b => ac.decodeAudioData(b));
// alt: sonido de repuesto si el archivo no está
async function snd(n, vol = .8, alt = '') {
  if (mem.mute || !ac) return;
  if (FALTA.has(n)) return alt && snd(alt, vol);
  try {
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = await oye(n); g.gain.value = vol; s.connect(g).connect(ac.destination); s.start();
  } catch { delete buf[n]; if (alt && FALTA.has(n)) snd(alt, vol) }
}
// Sonidos de cada arma. prep: al cargar · lanza: al soltar el golpe, en ese avance del anillo · da: al herir a Delta
const ARMA = { espadon: { lanza: 'espadon', en: .62, da: 'espadon_da' }, magia: { lanza: 'magia', en: .5, da: 'magia_da' }, arco: { prep: 'arco_tensa', lanza: 'flecha', en: .7, da: 'flecha_da' }, daga: { da: 'daga' }, rayo: { lanza: 'espadon', en: .62, da: 'rayo_da' } };
// Fanfarria al ganar: calla la música, suena una vez y sigue en las mejoras. Al terminar vuelve la que toque
let fan = null;
const callaFan = (s = .25) => { if (!fan) return; const { src, g } = fan; fan = null; src.onended = null; try { g.gain.setTargetAtTime(0, ac.currentTime, s / 3); src.stop(ac.currentTime + s * 2) } catch { } };
async function fanfarria(n) {
  if (mem.mute || !ac) return; const mio = fan = {};
  try { const b = await oye(n); if (fan !== mio) return; const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = b; g.gain.value = .55; src.connect(g).connect(ac.destination); fan = { src, g }; src.onended = () => { fan = null; music() }; src.start() } catch { delete buf[n]; if (fan === mio) { fan = null; music() } }
}
// Espera a que termine la fanfarria. Un toque la salta
async function finFanfarria(t) {
  if (!fan) return; let ya = 0; const salta = () => { if (!stopped()) ya = 1 }, t0 = T; big('Toca para continuar', 'w'); $('fight').addEventListener('pointerdown', salta); addEventListener('keydown', salta);
  try { while (fan && !ya && T - t0 < (fan.src ? 9000 : 1500)) { await wait(50); alive(t) } if (fan) callaFan() } finally { $('fight').removeEventListener('pointerdown', salta); removeEventListener('keydown', salta) }
}
// Música: una sola pista (`mus`) para todo el juego, así nunca suenan dos. El volumen va por Web Audio (`musG`)
// porque iPhone no deja cambiar audio.volume
let musG = null, sonando = '';
const callaMus = () => { musN = ''; if (!mus || !sonando) return; const c = ac.currentTime; sonando = ''; musG.gain.cancelScheduledValues(c); musG.gain.setTargetAtTime(0, c, .09); setTimeout(() => { if (!sonando) mus.pause() }, 380) };
// En la fase 2 la misma música va un poco más rápido, sin cambiar de tono
let ritmo = 1; const compas = v => { ritmo = v; if (mus && sonando !== 'menu') mus.playbackRate = v };
function music(n) {
  if (n) musN = n; if (fan && !mem.mute && (!n || n === 'menu')) return; if (fan) fan.src ? callaFan() : fan = null;
  if (mem.mute || !ac || !musN) { if (mus) mus.pause(); sonando = ''; return }
  if (!mus) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch { } mus = new Audio(); mus.loop = true; mus.preservesPitch = true; musG = ac.createGain(); ac.createMediaElementSource(mus).connect(musG).connect(ac.destination) }
  if (sonando !== musN) { sonando = musN; mus.src = `snd/m_${musN}.mp3`; const c = ac.currentTime; musG.gain.cancelScheduledValues(c); musG.gain.setValueAtTime(.32, c) }
  mus.defaultPlaybackRate = mus.playbackRate = musN === 'menu' ? 1 : ritmo;
  if (mus.paused) mus.play().catch(e => { if (e.name === 'NotAllowedError') sonando = '' });
}
addEventListener('pointerdown', () => { try { if (!ac) { ac = new (window.AudioContext || webkitAudioContext)(); for (const k of ['golpe_fuerte', 'golpe_ligero', 'parry', 'golpe_aire']) buf[k] = fetch(`snd/${k}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)) } ac.resume(); music() } catch { } }, true);

// ---- imágenes
const IM = {};
// Cambia la tela azul de un soldado por el color de su unidad y, si lleva, el cabello rojo por el suyo
function tela(i, cp) {
  const [c, p] = cp.split('-'), cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }), T = TELA[c], H = PELO[p]; cv.width = i.width; cv.height = i.height; g.drawImage(i, 0, 0); const m = g.getImageData(0, 0, cv.width, cv.height), d = m.data;
  for (let k = 0; k < d.length; k += 4) {
    if (!d[k + 3]) continue; const r = d[k], v = d[k + 1], b = d[k + 2];
    if (b > 50 && b - r > 38 && b - v > 26) { const v = b / 235, e = Math.max(0, v - 1) * 60; d[k] = T[0] * v + e; d[k + 1] = T[1] * v + e; d[k + 2] = T[2] * v + e }
    else if (H && r > 38 && r - Math.max(v, b) > r * .42) { const l = r / 215, e = Math.min(v, b) * .55; d[k] = H[0] * l + e; d[k + 1] = H[1] * l + e; d[k + 2] = H[2] * l + e }
  }
  g.putImageData(m, 0, 0); return cv;
}
// Retrato de cualquiera. Con otro cabello se pinta la primera vez y se cambia donde ya esté puesto
const CARA = {};
function cara(k) {
  const [u, p] = k.split('-'), src = `img/${u}_cara.webp`; if (!p) return src; if (CARA[k]) return CARA[k];
  const tmp = src + '#' + p; if (!(k in CARA)) { CARA[k] = ''; const [t, c] = u.split('_'); img(t + '_azul_cara').then(i => { if (!i) return delete CARA[k]; CARA[k] = tela(i, c + '-' + p).toDataURL(); for (const e of document.querySelectorAll('img')) if (e.getAttribute('src') === tmp) e.src = CARA[k] }) }
  return tmp;
}
const TROPAS = TIPOS.join('|'), esTela = new RegExp(`^(${TROPAS})_([a-z-]+)_(?!cara)(\\w+)$`);
const img = p => IM[p] ??= esTela.test(p) ? (([, t, c, a]) => img(t + '_' + a).then(i => i && (IM['$' + p] = tela(i, c))))(p.match(esTela)) : new Promise(ok => { const i = new Image(); i.onload = () => { IM['$' + p] = i; ok(i) }; i.onerror = () => { delete IM[p]; ok(null) }; i.src = `img/${p}.webp` });
const pic = p => IM['$' + p];
const hojas = F => [F.k + '_idle', F.k + '_golpe', F.k + '_ko', F.k.split('-')[0] + '_cara', ...F.moves.flatMap(m => [m, ...m.hits]).filter(m => m.an).map(m => F.k + '_' + m.an), ...(F.sup ? [F.k + '_super', F.k + '_cutin'] : [])];
// La fase 2 se carga con la pelea ya empezada, para no alargar la espera
const carga2 = F => { if (ac && !mem.mute) for (const n of [F.son, ...Object.values(ARMA[F.arma] || {})]) if (typeof n === 'string') oye(n).catch(() => { delete buf[n] }); return Promise.all([...hojas(F), F.k + '_cutin', F.k + '_furia', 'fx_' + (F.fx || F.k)].map(img)) };
async function preload(L0) {
  const need = ['delta_cutin', 'delta_cara', ...Object.keys(SPR.dr).map(a => 'dr_' + a), 'fx_delta', 'fx_parry', escImg(S.st, W, H)];
  for (const F of L0) { need.push('fx_' + (F.fx || F.k), ...hojas(F)) }
  // Los sonidos de sus armas se cargan antes, para que el primero no llegue tarde
  if (ac && !mem.mute) oye(L0.some(F => F.weak || F.elite) ? 'fanfarria' : 'fanfarria_jefe').catch(() => { });
  if (ac && !mem.mute) for (const F of L0) for (const n of [...Object.values(ARMA[F.arma] || {}), F.esc && 'coraza', F.esc && 'coraza_rota', ...F.moves.map(m => m.cura ? 'cura' : m.sombra ? 'sombra' : m.carga && 'conjuro'), F.moves.some(m => m.carga) && 'conjuro_roto']) if (typeof n === 'string') oye(n).catch(() => { delete buf[n] });
  let n = 0; const L = $('load'), done = need.every(pic); L.hidden = done; L.lastChild.style.setProperty('--v', '0%');
  await Promise.all(need.map(p => img(p).then(() => L.lastChild.style.setProperty('--v', ++n / need.length * 100 + '%'))));
  // Suelta de la memoria las hojas de soldados que esta pelea no usa
  for (const p in IM) if (p[0] !== '$' && TIPOS.includes(p.split('_')[0]) && !p.endsWith('_cara') && !need.includes(p)) { FX?.free(IM['$' + p]); delete IM['$' + p]; delete IM[p] }
  L.hidden = true;
}

// ---- reloj propio: se detiene en pausa
let T = 0, last = 0, W = 1, H = 1, dpr = 1; const waits = [], tweens = [];
const stopped = () => scr !== 'fight' || document.hidden || !!document.querySelector('dialog[open]');
const wait = ms => new Promise(ok => waits.push({ t: T + ms, ok }));
const move = (o, p, to, ms) => { tweens.push({ o, p, a: o[p], b: to, t: T, ms }); return wait(ms) };
const alive = t => { if (t !== token) throw 'fin' };

// ---- peleadores y efectos
const cv = $('cv'), cx = cv.getContext('2d'), FX = makeFX($('gl'));
let rate = 1, rateT = 0, real = 16, prev = [{}, {}];
// Cámara lenta: el juego corre a esa velocidad por esos milisegundos reales
const slow = (r, ms) => { if (!calm && mem.luz && FX) { rate = r; rateT = ms } };
let P = [], FXS = [], POP = [], ring = null, orb = null, BG = null, cam = { z: 1, x: .5, y: .5 }, shake = 0, front = 0, flash = 0, motes = [];
const loop = an => ({ an, at: T, fr: t => (t / 115 | 0) % 8 });
// Cubierto, Delta espera con la espada en alto
const idle = o => { o.a = o === P[0] && S?.guardia ? { an: 'parry', at: T, fr: () => 1 } : loop('idle') };
// Reproduce una lista de cuadros en el orden dado y vuelve a reposo
function seq(o, an, L, ms) { const at = T, me = o.a = { an, at, fr: t => L[Math.min(L.length - 1, t / ms | 0)] }; wait(L.length * ms).then(() => { if (o.a === me) idle(o) }) }
// Reproduce del cuadro a al b y vuelve a reposo, o se queda en el último
function once(o, an, a, b, ms = 70, stay = 0) { const at = T, me = o.a = { an, at, fr: t => Math.min(b, a + (t / ms | 0)) }; if (!stay) wait((b - a + 1) * ms).then(() => { if (o.a === me) idle(o) }) }
const TINT = { delta: [.35, .8, 2.4], verde: [.3, 2, 1], bjorn: [2.6, 1.1, .3], vespera: [1.5, .4, 2.6], nyxara: [2.6, 1.7, .4], lilith: [2.6, .3, .6], parry: [2.6, 1.7, .5] };
const spark = (i, k, big = 1) => {
  FXS.push({ i, k, t: T, big }); if (!FX) return; const x = px(i), y = py(i), s = scale(), c = TINT[k] || TINT.delta;
  FX.sparks(x, y, 130 * s, Math.round(20 * big + (big > 1.2 ? 16 : 0)), c.map(v => v * 1.5), i ? 1 : -1, .7 + big * .35); FX.sparks(x, y, 130 * s, 7, [3, 2.4, 1.6], i ? 1 : -1, 1);
  FX.flash(x + (i ? -30 : 30) * s, y + 10, 120 * s, c.map(v => Math.min(1.6, v)), 170 + 70 * big, 260); if (big > 1) FX.wave(x, y - 130 * s, Math.min(1.25, big * .85)); if (k !== 'parry') FX.smoke(x, y, 4);
};
const pop = (i, txt, c = '#fff', size = 40) => POP.push({ i, txt: String(txt), c, size, t: T, n: POP.filter(p => p.i === i && T - p.t < 420).length });
const jolt = n => { if (!calm) shake = Math.max(shake, n) };

function fit() {
  const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (!w || !h) return;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h } W = r.width; H = r.height;
}
// Cámara desde arriba: Delta abajo a la izquierda, el rival arriba a la derecha, sobre la diagonal del piso (2 a 1)
const PX = 2, scale = () => Math.min(H * .3 + 34, W * .46, 250) / 272;
const spread = () => Math.min(W * .225, 170 * scale());
const mid = () => ({ x: W / 2, y: H * (W > H ? .6 : .5) });
const ROOM = () => { const m = mid(), w = Math.ceil(W / PX), h = Math.ceil(H / PX); if (!BG || BG.st !== S.st || BG.w !== w || BG.h !== h || (!BG.fondo && pic(escImg(S.st, w, h)))) { img(escImg(S.st, w, h)); BG = { ...arena(S.st, w, h, Math.round(m.x / PX), Math.round(m.y / PX), Math.max(.6, scale() * .98)), st: S.st, w, h } } return BG };
// P[0] es Delta y P[1..3] los rivales. sx, sy: su lugar en la formación
const C = () => S.cur + 1, order = () => P.map((_, i) => i).sort((a, b) => py(a) - py(b) || b - a);
const base = i => mid().x + (i ? 1 : -1) * spread() + (P[i]?.sx || 0) * scale(), baseY = i => mid().y + (i ? -.5 : .5) * spread() + (P[i]?.sy || 0) * scale();
// ox: avance hacia el rival por la diagonal · mx, my: paso lateral sobre el piso
const px = i => base(i) + (P[i].ox * (i ? -1 : 1) + P[i].mx) * scale();
const py = (i, ox = P[i].ox) => baseY(i) + (ox * (i ? .5 : -.5) + P[i].my) * scale();
const dash = reach => Math.max(20, spread() * 2 / scale() - reach);

function sprite(i, alpha = 1, ox = P[i].ox) {
  const o = P[i], im = pic(`${o.k}_${o.a.an}`), m = SPR[o.k][o.a.an]; if (!im || !m) return;
  if (i && S.foes[i - 1].oculto) alpha *= .3; alpha *= queda(o); const s = scale(), z = (m[3] || 1) * (o.z || 1), f = Math.min(m[2] - 1, o.a.fr(T - o.a.at));
  cx.save(); cx.translate(base(i) + (ox * (i ? -1 : 1) + o.mx) * s, py(i, ox)); cx.scale(i ? -s : s, s); cx.globalAlpha = alpha;
  if (T - o.hit < 90) cx.filter = 'brightness(2.2)';
  cx.drawImage(im, f * m[0], 0, m[0], m[1], -m[0] * z / 2, -m[1] * z + 5, m[0] * z, m[1] * z); cx.restore();
}
const progress = q => { const e = T - q.t0, h = q.cue * .5; return e < h ? e / q.cue : e < h + q.hold ? .5 : (e - q.hold) / q.cue };

// Color de poder del rival, para su aura y su arma
const KI = (i = C()) => { const n = parseInt((S.foes[i - 1] || S.foes[0]).F.ki.slice(1), 16), a = [n >> 16, n >> 8 & 255, n & 255].map(v => (v / 255) ** 1.7), m = Math.max(...a); return a.map(v => v / m) };
// Prepara luces, estelas y partículas, y le pasa la escena a la capa WebGL
function scene(dt, shk) {
  const s = scale(), rm = ROOM(), lights = [], q = ring, S1 = Math.min(1, dt / 16), rnd = (a, b) => a + Math.random() * (b - a);
  const c0 = C(), chars = order().map(i => {
    const o = P[i], m = SPR[o.k][o.a.an], im = pic(`${o.k}_${o.a.an}`); if (!im || !m) return null; const x = px(i), y = py(i), sal = queda(o); if (o.adios && T > o.adios.t - 60 && T < o.adios.t + o.adios.m) { const c = o.adios.c.map(v => (Math.min(255, v * 1.1 + 12) / 255) ** 2.2); for (let n = dt * .2 + Math.random(); n >= 1; n--) FX.humo(x + rnd(-85, 85) * s, y, rnd(-4, 70) * s, c.map(v => v * [.3, .55, .85, 1.15][Math.random() * 4 | 0]), s); FX.ember(x + rnd(-70, 70) * s, y, rnd(0, 90) * s, c.map(v => v * 3 + .1), { life: 700, vz: rnd(40, 130) }) } if (!sal) return null; const pv = prev[i] ??= {}, v = pv.x == null ? 0 : Math.hypot(x - pv.x, y - pv.y) / Math.max(1, dt) * 16;
    pv.h = [...(pv.h || []), { x, y }].slice(-9); pv.x = x; pv.y = y; if (v > 5 * s && Math.random() < .7 * S1) FX.smoke(x, y, 1);
    const sup = !i && sigOn && ring, atk = q && !q.done && (q.i ? 0 : c0) === i, aura = i ? KI(i) : [.15, .5, 1.6];
    const est = i ? S.foes[i - 1] : 0; if (est.conj && Math.random() < .8 * S1) FX.ember(x + rnd(-60, 60) * s, y, rnd(0, 60) * s, KI(i).map(v => v * 3.4), { life: 800, vz: rnd(90, 190) });
    if (i && est.F.fase && Math.random() < .5 * S1) FX.ember(x + rnd(-80, 80) * s, y, rnd(0, 190) * s, KI(i).map(v => v * 3.2), { life: 420, s: rnd(2, 5) * s });
    return { im, sal, velo: !!est.oculto, f: Math.min(m[2] - 1, o.a.fr(T - o.a.at)), n: m[2], x, y, s, w: m[0] * s * (m[3] || 1) * (o.z || 1), h: m[1] * s * (m[3] || 1) * (o.z || 1), flip: i ? -1 : 1, hit: Math.max(0, 1 - (T - o.hit) / 110), aura, ghosts: v > 4 * s ? [0, 3, 6].map((k, n) => ({ ...pv.h[k], a: .04 + n * .05 })).filter(g => g.x != null) : [], glow: est.conj ? .3 + .16 * Math.sin(T / 110) : i && i === tgt && aimA > .02 ? aimA * (.34 + .16 * Math.sin(T / 130)) : sup ? .32 : atk ? .22 * Math.max(0, progress(q) - .35) : 0 };
  }).filter(Boolean);
  const D = { x: px(0), y: py(0) }, E = { x: px(c0), y: py(c0) };
  // La espada de Delta se enciende al cargar y con la súper
  const an = P[0].a.an, sword = ['pomo', 'tajo', 'tajo2', 'estocada', 'sablazo', 'filo'].includes(an), ch = q && q.i && !q.done ? Math.min(1.1, progress(q)) : 0, sk = an === 'filo' || (sigOn && ch) ? 2.4 : an === 'estocada' || an === 'sablazo' ? 1.5 : .9;
  lights.push({ x: D.x + 42 * s, y: D.y + 6, z: 150 * s, col: [.3, .62, 1], k: .32 + (sword ? .5 + ch * sk : 0), r: sword ? 170 : 95, halo: sword ? 60 + 60 * ch * sk : 0 });
  if (sword && ch > .2 && Math.random() < sk * .5 * S1) FX.ember(D.x + rnd(-50, 70) * s, D.y, rnd(0, 170) * s, [.5, 1.5, 4]);
  // El arma del rival se carga en su color, o en rojo si es imparable
  if (q && !q.i && !q.done) { const p = Math.min(1.1, progress(q)), c = q.dir ? [1.1, .16, .2] : KI(); lights.push({ x: E.x - 50 * s, y: E.y + 6, z: 110 * s, col: c, k: .5 + p * 1.7, r: 170, halo: 40 + 80 * p }); if (Math.random() < p * .8 * S1) FX.ember(E.x + rnd(-80, 30) * s, E.y, rnd(20, 170) * s, c.map(v => v * 3)) }
  // Magia y dagas que cruzan hacia Delta
  if (orb === 1 && q && !q.done) { const p = Math.max(0, (progress(q) - .55) / .45); if (p > 0 && p < 1.05) { const x = E.x - 90 * s + (D.x + 110 * s - E.x) * p, y = E.y + (D.y - E.y) * p; lights.push({ x, y, z: 145 * s, col: q.dir ? [1.1, .2, .3] : KI(), k: 2.4, r: 170, halo: 90 * s, core: 26 * s }); for (let n = 0; n < 2; n++) FX.ember(x + rnd(-8, 8), y, 145 * s + rnd(-9, 9), KI().map(v => v * 3), { life: 420 }) } }
  for (const n of vivos(S)) if (S.foes[n].burnT) { const E = { x: px(n + 1), y: py(n + 1) }; lights.push({ x: E.x, y: E.y + 8, z: 70 * s, col: [.25, .6, 1.2], k: 1.1 + Math.sin(T / 60) * .2, r: 130, halo: 90 * s }); if (Math.random() < .7 * S1) FX.ember(E.x + rnd(-50, 50) * s, E.y, rnd(0, 130) * s, [.4, 1.3, 4], { s: rnd(3, 7) * s, life: 620 }) }
  // Ambiente: brasas del horno y las antorchas, polvo en el aire
  if (!calm) for (const l of rm.lights) { const k = l.kind === 'horno' ? .16 : l.kind === 'antorcha' ? .05 : l.kind === 'cristal' && S.st !== 'lago' ? .022 : 0; if (Math.random() < k * S1) FX.ember(l.x * PX + rnd(-16, 16) * (l.kind === 'horno' ? 2.4 : .3), (l.y + l.z) * PX, l.z * PX + rnd(-8, 8), l.rgb.map(v => v * 3)) }
  sigA += (Math.max(sigOn, S.guardia ? .7 : 0) - sigA) * Math.min(1, dt / 130); if (sigA > .02) { lights.push({ x: D.x + 30 * s, y: D.y + 34 * s, z: 60 * s, col: [.35, .65, 1.2], k: sigA * 1.5, r: 190, halo: 0 }); if (Math.random() < sigA * .5 * S1) FX.ember(D.x + rnd(-95, 95) * s, D.y + rnd(-40, 40) * s, 0, [.4, 1.5, 4]) }
  // Rival marcado: sello, luz desde el piso y chispas de su color
  aimA += ((target ? 1 : 0) - aimA) * Math.min(1, dt / 90); if (!P[tgt]) tgt = 1; const M = { x: px(tgt), y: py(tgt) }, mr = markR() * s * (P[tgt].z || 1);
  if (aimA > .02) { lights.push({ x: M.x - 30 * s, y: M.y + 40 * s, z: 70 * s, col: KI(tgt), k: aimA * 2.6, r: 200, halo: 0 }); for (let n = 0; n < 2; n++) if (Math.random() < aimA * .6 * S1) { const a = Math.random() * 6.3; FX.ember(M.x + Math.cos(a) * mr, M.y + Math.sin(a) * mr * .5, 0, KI(tgt).map(v => v * 3.4), { life: 900, vz: rnd(60, 150) }) } }
  if (!calm && (S.st === 'lago' || S.st === 'hadas') && Math.random() < .3 * S1) FX.ember(rnd(-40, W), rnd(H * .3, H), rnd(120, 260), [1.5, .62, 1], { vx: rnd(14, 46), vz: -rnd(26, 52), life: 4200, s: rnd(4, 7) });
  FXS = FXS.filter(f => T - f.t < 300); const fx = FXS.map(f => { const im = pic('fx_' + f.k); return im && { im, n: Math.min(3, (T - f.t) / 75 | 0), x: px(f.i), y: py(f.i) - 130 * s, z: 250 * s * f.big } }).filter(Boolean);
  dimK += ((q ? 1 : target ? 1.25 : 0) - dimK) * Math.min(1, dt / 120);
  { const j = S.foes.findIndex(f => f.F.fase && f.ehp > 0) + 1; cos += ((j && cosOn ? 1 : 0) - cos) * Math.min(1, dt / 700); if (j) { cosC = KI(j); cosP = [px(j) / PX, (py(j) - 110 * s) / PX] } if (cos > .02 && !calm && Math.random() < cos * .3 * S1) FX.ember(rnd(0, W), rnd(H * .1, H * .8), rnd(0, 60), cosC.map(v => v * 2.6 + .5), { vx: rnd(-8, 8), vz: rnd(8, 30), life: 2600, s: rnd(2, 4) }) }
  const aj = ajuste(); return FX.render({ cosmo: { col: [...cosC, cos], xy: cosP }, W, H, dt, T, dpr, real, calm, room: rm, chars, lights, fx, sigs: [{ im: SIG, x: D.x, y: D.y - 4 * s, r: 150 * s * (.7 + .3 * sigA), rot: T / 2600, a: sigA, col: [.3, 1.05, 3.2] }, { im: SIG, x: M.x, y: M.y - 4 * s, r: mr, rot: -T / 1500 - markR() / 60, a: aimA * 1.15, col: KI(tgt).map(v => v * 3 + .25) }], amb: rm.amb, ajuste: aj, dark: 2 ** ((50 - OSC) / 16) * aj[0], light: (LUC / 50) ** 1.6 * aj[1], cam: [W * cam.x, H * cam.y, cam.z], shake: shk, dim: dimK * .55, flash: Math.max(0, flash) * .8, ca: .0012 + shake * .0009 });
}
// Cosmos de la fase 2: cuánto se ve, su color y de quién sale
let cos = 0, cosOn = 0, cosC = [0, 0, 0], cosP = [0, 0];
let dimK = 0, sigOn = 0, sigA = 0;
const markR = () => 138 + (calm ? 0 : 260 * Math.max(0, 1 - (T - aimT) / 320) ** 2 + 5 * Math.sin(T / 130));
const SIG = (() => {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 512; g.translate(256, 256); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'butt';
  const ar = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke() }; ar(246, 7); ar(206, 3); ar(118, 4);
  for (let i = 0; i < 24; i++) { g.save(); g.rotate(i * Math.PI / 12); g.translate(0, -226); g.lineWidth = 4; g.beginPath(); for (let k = 0; k < 4; k++) { const v = Math.sin(i * 7.3 + k * 4.1); g[k ? 'lineTo' : 'moveTo'](v * 9, -12 + k * 8) } g.moveTo(-8, i % 3 * 6 - 6); g.lineTo(8, i % 4 * 5 - 7); g.stroke(); g.restore() }
  for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); g.beginPath(); g.moveTo(0, -204); g.lineTo(26, -72); g.lineTo(0, -44); g.lineTo(-26, -72); g.closePath(); g.lineWidth = 6; g.stroke(); g.globalAlpha = .45; g.fill(); g.globalAlpha = 1; g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, -204); g.lineTo(11, -122); g.lineTo(-11, -122); g.closePath(); g.fill(); g.restore() } return c })();
function draw(dt) {
  const s = scale(), nw = FX && mem.luz; cx.setTransform(dpr, 0, 0, dpr, 0, 0); $('gl').hidden = !nw; if (nw) cx.clearRect(0, 0, W, H); else { cx.fillStyle = '#0a1230'; cx.fillRect(0, 0, W, H) } if (!P.length) return;
  place(); shake *= .86; const sx = (Math.random() - .5) * shake, sy = (Math.random() - .5) * shake;
  const fx = W * cam.x, fy = H * cam.y; cx.save(); cx.translate(fx + sx, fy + sy); cx.scale(cam.z, cam.z); cx.translate(-fx, -fy);
  if (nw) { if (!scene(dt, [sx, sy])) mem.luz = false; if (flash > 0) flash -= dt / 260 } else {
  const rm = ROOM(); cx.imageSmoothingEnabled = false; cx.drawImage(rm.cv, 0, 0, rm.w * PX, rm.h * PX); cx.imageSmoothingEnabled = true;
  if (!calm) { cx.globalCompositeOperation = 'lighter'; rm.lights.forEach((l, n) => { const a = .07 + .07 * Math.sin(T / 190 + n * 1.9), R = Math.min(85, l.r) * PX * .7; cx.fillStyle = `rgba(${l.c},${Math.max(0, a)})`; cx.beginPath(); cx.arc(l.x * PX, l.y * PX, R * .45, 0, 7); cx.fill() }); cx.globalCompositeOperation = 'source-over' }
  { const j = cosOn ? S.foes.findIndex(f => f.F.fase && f.ehp > 0) + 1 : 0; if (j) { const c = S.foes[j - 1].F.ki; cx.fillStyle = 'rgba(4,3,16,.72)'; cx.fillRect(-W, -H, W * 3, H * 3); const q = cx.createRadialGradient(px(j), py(j) - 110 * s, 10, px(j), py(j) - 110 * s, 300 * s); q.addColorStop(0, c + '55'); q.addColorStop(1, c + '00'); cx.fillStyle = q; cx.fillRect(-W, -H, W * 3, H * 3); for (let i = 0; i < 70; i++) { cx.globalAlpha = .35 + .5 * Math.abs(Math.sin(T / 600 + i * 1.7)); cx.fillStyle = i % 3 ? '#fff' : c; const z = 2 + i % 2 * 2; cx.fillRect(i * 137.5 % W, i * 89.3 % (H * .75), z, z) } cx.globalAlpha = 1 } }
  // Oscurece el fondo mientras se carga un golpe, para que resalte el sello
  if (ring) { cx.fillStyle = 'rgba(10,18,48,.42)'; cx.fillRect(-W, -H, W * 3, H * 3) }
  for (const m of motes) { m.y += m.v * dt; m.x += Math.sin(T / 900 + m.p) * .012 * dt; if (m.y > H) m.y = -9; if (m.y < -10) m.y = H; cx.globalAlpha = .75; cx.fillStyle = m.c; cx.fillRect(m.x * W / 100, m.y, m.s, m.s) } cx.globalAlpha = 1;
  for (const i of P.keys()) { cx.fillStyle = `rgba(5,8,25,${.5 * queda(P[i])})`; cx.beginPath(); cx.ellipse(px(i), py(i) - 4 * s, 84 * s, 30 * s, 0, 0, 7); cx.fill() }
  if (target) { const r = markR() * s; cx.save(); cx.translate(px(tgt), py(tgt) - 4 * s); cx.scale(1, .5); cx.rotate(-T / 1500); cx.shadowColor = S.foes[tgt - 1].F.ki; cx.shadowBlur = 18 * dpr; cx.drawImage(SIG, -r, -r, r * 2, r * 2); cx.restore() }
  for (const i of order()) {
    const o = P[i]; o.tr.push(o.ox); if (o.tr.length > 7) o.tr.shift();
    if (Math.abs(o.tr[0] - o.ox) > 24) { sprite(i, .18, o.tr[0]); sprite(i, .32, o.tr[3] ?? o.ox) }
    sprite(i); if (o.adios && T > o.adios.t - 60 && T < o.adios.t + o.adios.m + 250) { const e = (T - o.adios.t + 60) / (o.adios.m + 310); cx.fillStyle = `rgb(${o.adios.c})`; for (let n = 0; n < 16; n++) { const z = (16 + n % 4 * 7) * s * (.5 + e); cx.globalAlpha = .75 * (1 - e); cx.fillRect(px(i) + Math.sin(n * 2.4) * 80 * s - z / 2, py(i) - (n * 6 + e * 70) * s - z / 2, z, z) } cx.globalAlpha = 1 }
    if (i && S.foes[i - 1].burnT && S.foes[i - 1].ehp > 0) for (let n = 0; n < 5; n++) { const q = ((T / 700 + n * .37) % 1); cx.globalAlpha = 1 - q; cx.fillStyle = n % 2 ? '#7fe0ff' : '#2f8dff'; const z = (9 - q * 6) * s; cx.fillRect(px(i) + Math.sin(n * 2.4 + T / 300) * 46 * s, py(i) - (20 + q * 170) * s, z, z); cx.globalAlpha = 1 }
  }
  if (orb === 1 && ring) { const p = Math.max(0, (progress(ring) - .55) / .45), a = px(C()) - 90 * s, b = px(0) + 20 * s, y = py(C()) - 150 * s + (py(0) - py(C()) + 20 * s) * Math.min(1, p); if (p > 0 && p < 1.05) { const x = a + (b - a) * p, r = (17 + Math.sin(T / 40) * 3) * s; cx.fillStyle = '#35c6cf66'; cx.beginPath(); cx.arc(x, y, r * 1.8, 0, 7); cx.fill(); cx.fillStyle = '#e9ffff'; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill() } }
  FXS = FXS.filter(f => T - f.t < 300); for (const f of FXS) { const im = pic('fx_' + f.k); if (!im) continue; const n = Math.min(3, (T - f.t) / 75 | 0), w = im.width / 4, z = 250 * s * f.big; cx.drawImage(im, n * w, 0, w, im.height, px(f.i) - z / 2, py(f.i) - 130 * s - z / 2, z, z) }
  }
  // Flecha en vuelo
  if (orb === 2 && ring && !ring.done) { const p = (progress(ring) - .72) / .28; if (p > 0 && p < 1.03) { const c = C(), ax = px(c) - 80 * s, ay = py(c) - 150 * s, bx = px(0) + 24 * s, by = py(0) - 125 * s, a = Math.atan2(by - ay, bx - ax), k = 1.5 * s, col = ring.dir ? '#ff4763' : S.F.ki; cx.save(); cx.translate(ax + (bx - ax) * p, ay + (by - ay) * p); cx.rotate(a); const g = cx.createLinearGradient(-150 * k, 0, 0, 0); g.addColorStop(0, col + '00'); g.addColorStop(1, col); cx.fillStyle = g; cx.beginPath(); cx.moveTo(-150 * k, 0); cx.lineTo(0, -5 * k); cx.lineTo(0, 5 * k); cx.fill(); cx.lineCap = 'butt'; for (const [w, q] of [[7, '#0a1230'], [3.2, '#e9f1ff']]) { cx.lineWidth = w * k; cx.strokeStyle = q; cx.beginPath(); cx.moveTo(-46 * k, 0); cx.lineTo(16 * k, 0); cx.stroke() } cx.fillStyle = '#fff'; cx.strokeStyle = '#0a1230'; cx.lineWidth = 2 * k; cx.beginPath(); cx.moveTo(30 * k, 0); cx.lineTo(12 * k, -8 * k); cx.lineTo(12 * k, 8 * k); cx.closePath(); cx.stroke(); cx.fill(); cx.fillStyle = col; cx.fillRect(-48 * k, -6 * k, 13 * k, 4 * k); cx.fillRect(-48 * k, 2 * k, 13 * k, 4 * k); cx.restore() } }
  if (ring) drawRing(s);
  cx.restore();
  if (!nw && flash > 0) { cx.fillStyle = `rgba(255,255,255,${flash})`; cx.fillRect(0, 0, W, H); flash -= dt / 260 }
  POP = POP.filter(p => T - p.t < 950); cx.textAlign = 'center'; cx.lineJoin = 'round';
  for (const p of POP) { const e = T - p.t, z = Math.min(1, e / 90) * (e < 160 ? 1.25 - e / 640 : 1); cx.globalAlpha = Math.min(1, (950 - e) / 250); cx.font = `italic 400 ${p.size * z}px Anton,"Barlow Condensed",sans-serif`; const mw = cx.measureText(p.txt).width / 2 + 8, x = Math.max(mw, Math.min(W - mw, px(p.i))), y = Math.max(84, py(p.i) - 265 * s - e * .035 - p.n * 34); cx.lineWidth = 7; cx.strokeStyle = '#0a1230'; cx.strokeText(p.txt, x, y); cx.fillStyle = p.c; cx.fillText(p.txt, x, y) } cx.globalAlpha = 1;
}
// Sellos de ritmo: el rombo del alma para atacar, un escudo para defender y una flecha roja para esquivar.
// La figura grande se cierra sobre la pequeña; detrás gira la brújula de Delta
const FIG = { a: [0, -1.18, .92, 0, 0, 1.18, -.92, 0], d: [-.9, -.74, 0, -1.04, .9, -.74, .9, .12, .56, .7, 0, 1.16, -.56, .7, -.9, .12], u: [-.95, -.86, .36, -.86, 1.24, 0, .36, .86, -.95, .86] };
const figura = (k, r) => { const L = FIG[k]; cx.beginPath(); for (let i = 0; i < L.length; i += 2) cx.lineTo(L[i] * r, L[i + 1] * r); cx.closePath() };
const sigC = {}, sigDe = c => sigC[c] ??= (() => { const v = document.createElement('canvas'), h = v.getContext('2d'); v.width = v.height = 256; h.drawImage(SIG, 0, 0, 256, 256); h.globalCompositeOperation = 'source-in'; h.fillStyle = c; h.fillRect(0, 0, 256, 256); return v })();
function drawRing(s) {
  const q = ring, p = progress(q), k = q.dir ? 'u' : q.i ? 'a' : 'd', c = q.dir ? '#ff4763' : q.i ? '#4dc3ff' : '#ffc94d', hot = T >= q.t1 - q.pre && !q.press, r0 = 34, r = r0 + Math.max(0, 1 - p) * (q.dir ? 76 : 92), giro = { r: 0, d: Math.PI / 2, l: Math.PI, u: -Math.PI / 2 }[q.dir] || 0;
  cx.save(); cx.translate(px(q.i), py(q.i) - 125 * s); cx.lineJoin = 'miter'; if (q.press && !q.good) cx.globalAlpha = .4; const al = cx.globalAlpha;
  cx.save(); cx.globalAlpha = al * (hot ? .95 : .5); cx.rotate(calm ? 0 : T / 1400 * (q.i ? 1 : -1)); const z = hot ? 76 : 70; cx.drawImage(sigDe(c), -z, -z, z * 2, z * 2); cx.restore();
  cx.rotate(giro);
  // La pequeña: a dónde hay que llegar. Se enciende cuando ya se puede tocar
  const r1 = q.press && q.good ? r0 * 1.22 : hot ? r0 * 1.08 : r0; figura(k, r1); cx.fillStyle = q.press && q.good ? '#fff' : hot ? c : '#0a1230d9'; cx.fill(); cx.lineWidth = 10; cx.strokeStyle = '#0a1230'; cx.stroke(); cx.lineWidth = 4.5; cx.strokeStyle = '#fff'; cx.stroke();
  // Dibujo del centro: espada, escudo partido o flecha
  cx.fillStyle = q.press && q.good ? c : hot ? '#0a1230' : '#fff'; cx.beginPath();
  if (q.dir) { cx.translate(Math.sin(T / 70) * 3, 0); cx.moveTo(26, 0); cx.lineTo(4, -17); cx.lineTo(4, -7); cx.lineTo(-19, -7); cx.lineTo(-19, 7); cx.lineTo(4, 7); cx.lineTo(4, 17); cx.closePath(); cx.fill(); cx.translate(-Math.sin(T / 70) * 3, 0) }
  else if (q.i) { cx.save(); cx.rotate(.62); cx.moveTo(0, -25); cx.lineTo(4.5, -18); cx.lineTo(4.5, 6); cx.lineTo(-4.5, 6); cx.lineTo(-4.5, -18); cx.closePath(); cx.fill(); cx.fillRect(-11, 8, 22, 4.5); cx.fillRect(-2.5, 14, 5, 10); cx.restore() }
  else { cx.moveTo(-3, -20); cx.lineTo(-17, -15); cx.lineTo(-17, 4); cx.lineTo(-10, 14); cx.lineTo(-3, 21); cx.closePath(); cx.moveTo(3, -20); cx.lineTo(17, -15); cx.lineTo(17, 4); cx.lineTo(10, 14); cx.lineTo(3, 21); cx.closePath(); cx.fill() }
  // La grande, con una punta de la brújula en cada lado
  if (!(q.press && q.good)) { figura(k, r); cx.lineWidth = 11; cx.strokeStyle = '#0a1230'; cx.stroke(); cx.lineWidth = 6; cx.strokeStyle = c; cx.stroke();
    if (r > r0 + 12) for (let i = 0; i < 4; i++) { cx.save(); cx.rotate(i * Math.PI / 2); cx.translate(0, -r * (k === 'a' ? i % 2 ? .92 : 1.18 : i % 2 ? .9 : k === 'u' ? .86 : i ? 1.16 : 1.04)); cx.beginPath(); cx.moveTo(0, 15); cx.lineTo(7, 0); cx.lineTo(0, -11); cx.lineTo(-7, 0); cx.closePath(); cx.lineWidth = 5; cx.strokeStyle = '#0a1230'; cx.stroke(); cx.fillStyle = '#fff'; cx.fill(); cx.restore() } }
  cx.restore();
}

function tick(ts) {
  requestAnimationFrame(tick); let dt = Math.min(50, ts - last); real += (ts - last - real) * .1; last = ts; if (stopped()) { if (scr === 'fight' && $('luces').open) draw(0); return }
  if (rateT > 0) { rateT -= dt; dt *= rate } else rate = 1;
  // En la guía el tiempo se detiene justo cuando hay que tocar
  if (lec?.espera && ring && !ring.press && !ring.done && T + dt > ring.t1 - 6) { dt = Math.max(0, ring.t1 - 6 - T); if (!ring.av) { ring.av = 1; buzz('toque'); if (!ring.dir) $('big').firstChild.data = '¡Toca ahora!' } }
  T += dt; if (R && !train) R.ms += dt;
  for (let i = tweens.length; i--;) { const w = tweens[i], k = Math.min(1, (T - w.t) / w.ms); w.o[w.p] = w.a + (w.b - w.a) * (1 - (1 - k) ** 3); if (k >= 1) tweens.splice(i, 1) }
  for (let i = waits.length; i--;) if (T >= waits[i].t) waits.splice(i, 1)[0].ok();
  if (ring?.son && progress(ring) >= ring.en) { snd(ring.son, .7, 'golpe_aire'); ring.son = '' }
  if (ring && !ring.done) { const q = ring; if (T >= q.t1 && (q.press || T >= q.t1 + q.post)) { q.done = 1; q.ok(q.press && q.good ? 1 : 0) } }
  draw(dt);
}

// ---- el toque a tiempo
const stamp = e => T + Math.max(0, Math.min(40, (e?.timeStamp || last) - last));
function press(e) {
  if (stopped() || !ring || ring.dir || ring.press || ring.done) return;
  const t = stamp(e), q = ring; if (t < q.t0 + q.dead || (lec?.espera && t < q.t1 - q.pre)) return;
  q.press = t; q.good = t >= q.t1 - q.pre; $('big').classList.add('p');
  if (!q.i) once(P[0], 'parry', 1, 7, 55);
  if (!q.good) { pop(q.i, 'Temprano', '#b4c2ec', 26); snd('golpe_aire', .5) }
}
// Esquiva: hacia dónde se mueve Delta
function dodge(d, e) {
  if (stopped() || !ring || !ring.dir || ring.press || ring.done) return;
  const t = stamp(e), q = ring, o = P[0]; if (t < q.t0 + q.dead || (lec?.espera && (t < q.t1 - q.pre || d !== q.dir))) return;
  q.press = t; q.good = t >= q.t1 - q.pre && d === q.dir; snd('esquiva');
  const ax = d === 'l' || d === 'r' ? 'mx' : 'my', far = d === 'l' ? -Math.max(45, Math.min(150, (base(0) - 110 * scale()) / scale())) : d === 'r' ? 150 : d === 'u' ? -115 : 95;
  seq(o, 'esquiva', d === 'l' || d === 'd' ? [4, 5, 6, 6, 1, 2, 7] : [1, 2, 3, 3, 4, 5, 7], 76); move(o, ax, far, 200).then(() => wait(130)).then(() => move(o, ax, 0, 200));
  document.querySelector(`#pad [data-m=${d}]`)?.classList.add('on');
  if (!q.good) pop(0, d !== q.dir ? 'Lado equivocado' : 'Temprano', '#b4c2ec', 26);
}
// i: sobre quién se dibuja el sello. who: quién ataca
function cue(i, who, an, h, from) {
  const L = LEVELS[train ? 0 : R.lv], win = 1 + S.b.win, vary = train ? 1 : 1 + (Math.random() * 2 - 1) * L.vary, c = h.cue * (train ? 1.25 : L.speed) * vary;
  // El rival puede amagar cualquier golpe que no sea demasiado corto
  const hold = h.hold || (!train && !i && !h.u && c > 380 && Math.random() < L.feint ? 160 + Math.random() * 260 : 0);
  return new Promise(ok => {
    const q = ring = { i, t0: T, cue: c, hold, t1: T + c + hold, pre: L.pre * win + (h.u ? 30 : 0), post: L.post * win, press: 0, good: 0, ok, dir: h.u ? h.u[Math.random() * h.u.length | 0] : '' };
    q.dead = Math.max(20, Math.min(90, c - q.pre - 20));
    const n = Math.max(from, h.f - 1); an = h.an || an;
    // El cuerpo carga despacio y suelta el golpe justo en el impacto
    P[who].a = { an, at: T, fr: () => { const p = progress(q); return p >= 1 ? h.f : p > .84 ? n : from + Math.floor(Math.min(.999, p / .84) * Math.max(1, n - from)) } };
    if (lec) dice(lec.n, lec.cue);
    if (h.u) pad(q.dir); else big(i ? '¡Ataca!' : '¡Defiende!', i ? 'a' : 'd', h.no, h.of);
  });
}

// ---- pantalla de pelea
const sinLimite = () => !LEVELS[R.lv].vidas;
const nivel = () => R && !train ? `<b class="df d${R.lv}">${LEVELS[R.lv].n}</b>` : '';
const hearts = () => { const n = LEVELS[R.lv].vidas; return `<span class="lv" role="img" aria-label="${n ? `${R.lives} ${R.lives === 1 ? 'vida' : 'vidas'}` : 'Vidas sin límite'}">${Array.from({ length: n ? Math.max(n, R.lives) : 1 }, (_, i) => `<svg viewBox="0 0 24 24" class="${!n || i < R.lives ? 'on' : ''}"><path d="M12 21C5 15 2 12 2 8a5 5 0 0110-2 5 5 0 0110 2c0 4-3 7-10 13z"/></svg>`).join('')}${n ? '' : '<svg viewBox="0 0 24 24" class="inf"><path d="M12 12c-2-3-4-4.5-6-4.5a4.5 4.5 0 000 9c2 0 4-1.5 6-4.5s4-4.5 6-4.5a4.5 4.5 0 010 9c-2 0-4-1.5-6-4.5z"/></svg>'}</span>` };
const barH = (el, k, n, hp, max, c, x) => {
  const e = $(el); e.style.setProperty('--c', c);
  if (!e.firstChild || e.dataset.k !== k) { e.dataset.k = k; e.innerHTML = `<div class="n"><img src="${cara(k)}" alt="">${n}<span class="num"></span></div><div class="hp"><i class="lag"></i><i class="now"></i></div><div class="x"></div>` }
  e.querySelector('.num').textContent = hp; for (const i of e.querySelectorAll('.hp i')) i.style.transform = `scaleX(${hp / max})`; const t = e.querySelector('.x'); if (t.dataset.h !== x) { t.dataset.h = x; t.innerHTML = x }
};
function hud() {
  barH('h0', 'delta', 'Delta', S.hp, S.max, '#3da9ff', `<div id="mods">${train ? '' : hearts()}${S.ayuda ? `<span class="al">Aliento −${Math.round(S.ayuda * 100)}%</span>` : ''}${S.b.streak && S.streak > 1 ? `<span>Racha +${Math.min(50, (S.streak - 1) * 5)}%</span>` : ''}</div>`);
  { const n = $('h0').querySelector('.n'); let m = n.querySelector('.mal'); if (!m) { m = document.createElement('span'); m.className = 'mal'; n.insertBefore(m, n.querySelector('.num')) } const h = (W < 400 && (S.sangre || S.marca || S.guardia) ? '' : nivel()) + (S.sangre ? `<i class="sg">Sangrado ${S.sangre}</i>` : '') + (S.marca ? '<i class="mk">Marcado</i>' : '') + (S.guardia ? '<i class="gu">Cubierto</i>' : ''); if (m.dataset.h !== h) { m.dataset.h = h; m.innerHTML = h } }
  // Una barra por rival. En grupo son chicas y dicen cuánto pega su siguiente golpe
  const many = S.foes.length > 1, bars = $('bars'); bars.classList.toggle('many', many); while (bars.children.length > S.foes.length) bars.lastChild.remove(); while (bars.children.length < S.foes.length) { const d = document.createElement('div'); d.className = 'bar'; d.id = 'h' + (bars.children.length + 1); bars.append(d) }
  S.foes.forEach(({ F, ehp, emax, next: m, conj, esc, oculto }, i) => {
    const un = m?.hits.some(h => h.u), x = m ? m.cura ? 'Curar' : m.sombra ? 'Esconderse' : m.carga && !conj ? 'Conjurar' : m.carga ? `Conjuro ${m.d}` : many ? `${m.hits[0].d || m.d}${m.hits.length > 1 ? `×${m.hits.length}` : ''}${un ? '<b>!</b>' : ''}` : `${m.n}${m.hits.length > 1 ? ` ×${m.hits.length}` : ''}${un ? '<b>¡Imparable!</b>' : ''}` : '';
    barH('h' + (i + 1), F.k, many ? F.corto || F.n : F.n, ehp, emax, F.ki, m && ehp > 0 ? `<div class="next ${un ? 'un' : conj ? 'cj' : ''}">${x}</div>${esc ? `<div class="es" aria-label="Coraza ${esc}">${'<u></u>'.repeat(esc)}</div>` : ''}${oculto ? '<div class="es oc">Oculta</div>' : ''}` : ''); $('h' + (i + 1)).classList.toggle('out', !(ehp > 0));
  });
  // Línea de turnos: el primero es el actual
  const now = S.now == null || (S.now !== 'd' && !(S.foes[S.now].ehp > 0)) ? [] : [S.now], q = [...now, ...queue(S, 8)].slice(0, 8), fe = new Set(), W1 = w => w === 'd' ? { k: 'delta', n: 'Delta', ki: '#16b4ff' } : S.foes[w].F;
  const un = S.foes.map(f => f.next?.hits.some(h => h.u) ? 1 : 0), key = q.join('') + un.join('') + S.d + S.foes.map(f => f.e).join(), tl = $('turns');
  if (tl.dataset.k !== key) { tl.dataset.k = key; tl.innerHTML = q.map((w, n) => { const f = W1(w), red = w !== 'd' && un[w] && !fe.has(w); fe.add(w); return `<span class="${w === 'd' ? '' : 'e'}${n ? '' : ' at'}${red ? ' un' : ''}" style="--c:${f.ki};--n:${n}"><i><img src="${cara(f.k)}" alt=""></i>${n ? '' : `<b>${f.n}</b>`}${red ? '<u>!</u>' : ''}</span>` }).join(''); tl.setAttribute('aria-label', 'Siguientes turnos: ' + q.map(w => W1(w).n).join(', ')) }
  const so = $('soul'); so.className = S.soul === SOUL ? 'full' : ''; so.innerHTML = Array.from({ length: SOUL }, (_, i) => `<b class="${i < S.soul ? 'on' : ''}"></b>`).join(''); so.setAttribute('role', 'img'); so.setAttribute('aria-label', `Alma ${S.soul} de ${SOUL}`);
}
const ARW = { l: 'M20 12H5m6-7l-7 7 7 7', r: 'M4 12h15m-6-7l7 7-7 7', u: 'M12 20V5M5 11l7-7 7 7', d: 'M12 4v15m-7-6l7 7 7-7' }, DN = { l: 'Izquierda', u: 'Arriba', d: 'Abajo', r: 'Derecha' };
// Qué muestra el panel de abajo: 'acts' ataques, 'sel' elegir rival, '' nada
const mode = m => { if (m) $('fight').dataset.m = m; else delete $('fight').dataset.m; $('acts').hidden = m !== 'acts'; $('sel').hidden = m !== 'sel'; if (m !== 'sel') $('aims').replaceChildren(); if (m) $('big').hidden = $('pad').hidden = true };
const pad = dir => { mode(''); $('big').hidden = true; const p = $('pad'); p.hidden = false; p.innerHTML = Object.keys(DN).map(k => `<button data-m="${k}" aria-label="${DN[k]}" class="${train && k === dir ? 'tip' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="${ARW[k]}"/></svg></button>`).join('') };
const big = (t, c, no = 0, of = 0) => { mode(''); $('pad').hidden = true; const b = $('big'); b.hidden = false; b.className = c; b.innerHTML = t + (of > 1 ? `<i>${Array.from({ length: of }, (_, n) => `<u class="${n + 1 < no ? 'on' : n + 1 === no ? 'at' : ''}"></u>`).join('')}</i>` : ''); b.setAttribute('aria-label', of > 1 ? `${t} ${no} de ${of}` : t) };
let choose = null, target = null;
// Izquierda: golpes que dan alma, Cubrir y Tomar aire. Derecha: las tres especiales
const ORDER = ['pomo', 'tajo', 'cubrir', 'aire', 'estocada', 'sablazo', 'filo'];
// Rivales en pie que se pueden elegir, de izquierda a derecha
const foes = () => (L => L.some(i => !S.foes[i].oculto) ? L.filter(i => !S.foes[i].oculto) : L)(vivos(S)).map(i => i + 1).sort((a, b) => base(a) - base(b));
let tgt = 1, aimT = 0, aimA = 0;
// Marca a un rival: el sello se cierra bajo sus pies
const mark = i => { tgt = i; aimT = T; S.cur = i - 1; const F = S.F, h = $('sel').querySelector('em'); $('sel').style.setProperty('--c', F.ki); if (h) h.textContent = F.corto || F.n; foeCam(i); wait(300).then(() => { if (target && FX && mem.luz) FX.wave(px(i), py(i) - 40 * scale(), .55) }) };
function aimAt(a) {
  mode('sel'); if (lec) dice(lec.n, lec.sel); const many = foes().length > 1; const all = a.todos && many;
  $('sel').innerHTML = `<h3>${all ? `${a.n} a todos <em hidden></em>` : `${a.n} a <em></em>`}</h3>${S.F.tipo ? '<button class="ver" aria-label="Ver detalle del rival">Detalle</button>' : ''}<button class="bk">Volver</button>${many ? '<button class="sw">Cambiar rival</button>' : ''}<button class="at">Atacar</button>`; $('sel').classList.toggle('many', many);
  $('aims').innerHTML = foes().map(i => `<button class="aim" data-i="${i}" tabindex="-1" aria-label="Atacar a ${S.foes[i - 1].F.n}"></button>`).join(''); mark(foes().includes(tgt) ? tgt : foes()[0]); place();
  return new Promise(ok => target = ok);
}
const pick = i => { if (target && !stopped()) { buzz('toque'); snd(i ? 'ui_aceptar' : 'ui_mover'); const f = target; target = null; f(i) } };
const swap = (n = 1) => { const L = foes(); if (target && L.length > 1) { snd('ui_mover'); mark(L[(L.indexOf(tgt) + n + L.length) % L.length]) } };
// Tocar a un rival lo marca; si solo queda uno, ataca
$('aims').onclick = e => { const b = e.target.closest('.aim'); if (b) +b.dataset.i === tgt ? foes().length < 2 && pick(tgt) : (snd('ui_mover'), mark(+b.dataset.i)) };
$('sel').onclick = e => { const b = e.target.closest('button'); if (b) b.matches('.ver') ? ficha(S.foes.filter(f => f.ehp > 0).map(f => f.F), S.F) : b.matches('.sw') ? swap() : pick(b.matches('.at') ? tgt : 0) };
// Pone la barra del rival a sus pies y las miras encima, siguiendo a la cámara
function place() {
  const s = scale() * cam.z, X = x => (x - W * cam.x) * cam.z + W * cam.x, Y = y => (y - H * cam.y) * cam.z + H * cam.y, land = W > H, low = land ? H - 8 : $('me').offsetTop - 8;
  const puestas = []; for (const h of [...$('bars').children].sort((a, b) => baseY(+a.id.slice(1)) - baseY(+b.id.slice(1)))) { if (h.classList.contains('out')) continue; const i = +h.id.slice(1), w = h.offsetWidth, hh = h.offsetHeight, hx = X(base(i)), hy = Y(baseY(i)); if (P[i]) { const x = Math.round(Math.max(6, Math.min(W - w - 6, hx - w / 2))); let y = Math.max(64, Math.min(low - hh, hy + (P.length > 2 ? 4 : 8))); for (const o of puestas) if (x < o.x + o.w && o.x < x + w && y < o.y + o.h && o.y < y + hh) y = o.y + o.h + 2; puestas.push({ x, y, w, h: hh }); h.style.transform = `translate(${x}px,${Math.round(y)}px)` } }
  for (const b of $('aims').children) { const i = +b.dataset.i, aw = Math.max(110, 170 * s), ah = 222 * s, x0 = Math.max(12, X(px(i)) - aw / 2), x1 = Math.min(W - 12, X(px(i)) + aw / 2), y1 = Y(py(i)), y0 = Math.max(70, y1 - ah); b.style.cssText = `width:${x1 - x0}px;height:${y1 - y0}px;transform:translate(${x0}px,${y0}px)` }
}
const puede = k => canUse(S, k) && (!lec || lec.acts.includes(k));
function menu() {
  mode('acts'); if (lec) dice(lec.n, lec.menu); const A = $('acts'), b = S.b;
  A.innerHTML = ORDER.map((k, i) => {
    const a = ACTS[k];
    const n = a.hits?.length, d = a.guard ? `−${a.guard * 100}% daño` : a.heal ? `Cura ${a.heal + b.heal}` : `${n > 1 ? n + ' × ' : ''}${Math.round(a.d * (1 + b.dmg) * (a.c ? 1 + b.skill : 1))}${a.todos && S.foes.length > 1 ? ' a todos' : '<span class="dn"> daño</span>'}`, cls = k === 'filo' && S.soul >= a.c ? 's' : a.heal || a.guard ? 'h' : a.c ? 'k' : '';
    return `<button data-k="${k}" class="${cls}${lec?.acts?.includes(k) ? ' tip' : ''}" style="--x:${i < 4 ? -60 : 60}px;animation-delay:${i % 4 * 45}ms" ${puede(k) ? '' : 'disabled'}><span>${a.n}</span><small>${d} ${n ? `<span aria-label="${n} toques">${'<u></u>'.repeat(n)}</span>` : ''}</small><span class="co">${a.heal ? S.uses : a.c ? '−' + a.c : '+' + (n > 1 ? 2 : 1)}<em>${a.heal ? 'usos' : 'alma'}</em></span></button>`
  }).join('');
  return new Promise(ok => choose = ok);
}
const act = k => { if (choose && !stopped() && puede(k)) { buzz('toque'); snd('golpe_aire', .7); snd('ui_aceptar', .5); const c = choose; choose = null; c(k) } };
$('acts').onclick = e => { const b = e.target.closest('button'); if (b) act(b.dataset.k) };
function show(id, html, c) { const d = document.createElement('div'); d.id = id; if (c) d.style.setProperty('--c', c); d.innerHTML = html; $('fx').replaceChildren(d); return () => d.remove() }
async function cutin(k, n, c) { snd('super_activacion'); buzz('super'); if (k === 'delta') snd('delta_super', 1); const off = show('cut', `<img src="img/${k}_cutin.webp" alt=""><b>${n}</b>`, c); await wait(1050); off(); flash = .7 }
// Acerca la cámara dejando el pecho del personaje en el punto (tx, ty) de la pantalla
const aim = (i, z, tx, ty, ms = 260) => { if (calm) return; const x = px(i) / W, y = (py(i) - 130 * scale()) / H, f = (p, t) => Math.max(0, Math.min(1, (t - p * z) / (1 - z))); move(cam, 'z', z, ms); move(cam, 'x', f(x, tx), ms); move(cam, 'y', f(y, ty), ms) };
const focus = (i, z = 1.14) => { if (calm) return; if (i == null || z <= 1) { move(cam, 'z', 1, 260); return } const x = px(i) / W, y = (py(i) - 130 * scale()) / H; aim(i, z, x + (.5 - x) * .25, y + (.48 - y) * .2) };
// Con el menú abierto: Delta a un lado y todos los rivales a la vista
const heroCam = () => W > H ? aim(0, H < 520 ? 1.32 : 1.22, .56, H < 520 ? .7 : .6, 340) : aim(0, 1.06, .25, P.length > 2 ? .46 : .44, 340);
const foeCam = i => P.length > 2 ? W > H ? aim(i, 1.2, .7, .45, 260) : aim(i, 1.12, .58, .36, 260) : W > H ? aim(i, 1.25, .7, .46, 260) : aim(i, 1.16, .56, H < 700 ? .31 : .36, 260);
const splash = (n, heal) => { show('spl', n).c = 0; const d = $('spl'); if (heal) d.className = 'h' };

async function myTurn(t) {
  { const d = sangraTick(S); if (d) { P[0].hit = T; pop(0, d, '#ff5d6c', 38); pop(0, 'Sangrado', '#ff8a9c', 26); snd('golpe_ligero', .5); hud(); await wait(420); alive(t) } }
  idle(P[0]); hud(); sigOn = 1; let k;
  for (; ;) { heroCam(); k = await menu(); alive(t); if (ACTS[k].heal || ACTS[k].guard) break; const i = await aimAt(ACTS[k]); alive(t); if (i) { S.cur = i - 1; break } }
  const a = ACTS[k], c = C(), group = S.foes.length > 1; front = 0;
  // Al elegir, la cámara entra a Delta y cruza el nombre del ataque
  mode(''); if (!a.cut) { splash(a.n, a.heal || a.guard); W > H ? aim(0, 2.3, .4, .5, 200) : aim(0, 2.25, .42, .5, 200); if (FX) FX.flash(px(0), py(0) + 12, 150 * scale(), [.4, .8, 1.6], 200, 420); await wait(480); alive(t); $('fx').replaceChildren() } sigOn = 0;
  if (a.heal) { focus(0, 1.3); sigOn = 1; const h = breathe(S); once(P[0], 'victoria', 1, 4, 180); pop(0, '+' + h, '#7be08a'); snd('super_lista'); hud(); await wait(750); alive(t); sigOn = 0; focus(null); return }
  if (a.guard) { focus(0, 1.3); cubre(S); idle(P[0]); pop(0, '+1 de alma', '#4dc3ff', 28); snd('cubrir', .8, 'parry'); buzz('defensa'); if (FX) FX.wave(px(0), py(0) - 120 * scale(), .9); hud(); await wait(650); alive(t); sigOn = 0; focus(null); return }
  S.soul -= a.c; hud(); if (a.cut) { sigOn = 1; await cutin('delta', a.n, '#3da9ff'); alive(t) }
  sigOn = a.cut ? 1 : 0; focus(c, group ? 1.2 : 1.32); snd('golpe_aire', .5); move(P[0], 'mx', P[c].sx, 240); move(P[0], 'my', P[c].sy, 240); await move(P[0], 'ox', dash(k === 'estocada' ? 172 : k === 'pomo' ? 125 : 150), 240); alive(t);
  let full = 1, lh = a.hits[0];
  for (let i = 0; i < a.hits.length && (S.ehp > 0 || (a.todos && vivos(S).length)) && full; i++) {
    const h = { ...a.hits[i], no: i + 1, of: a.hits.length }, ok = await cue(c, 0, a.an, h, h.s ?? (i ? Math.max(0, h.f - 1) : 0)); alive(t); lh = h; ring = null; if (!train) { R.all++; R.ok += ok }
    buzz(!ok ? 'fallo' : i + 1 === h.of && h.of > 1 ? 'combo' : 'golpe'); const r = S.ehp > 0 ? strike(S, k, ok) : null; if (!ok) full = 0; P[0].a = { an: h.an || a.an, at: T, fr: () => h.f };
    const hurtFoe = (i, r) => { if (r.miss) { pop(i, '¡Lo esquivó!', '#cfd8f5', 30); snd('esquiva', .7); move(P[i], 'ox', -70, 110).then(() => wait(90)).then(() => move(P[i], 'ox', 0, 170)); return } if (r.rota) { pop(i, '¡Coraza rota!', '#ffc94d', 30); snd('coraza_rota', .8, 'parry'); jolt(12); if (FX) FX.sparks(px(i), py(i), 130 * scale(), 34, [3, 3, 3.4], 1, 1.3) } else if (r.coraza) { pop(i, 'Coraza', '#cfd8f5', 24); snd('coraza', .6) } if (r.visto) pop(i, '¡Descubierta!', '#c58bff', 28); once(P[i], 'golpe', 1, 6, 65); P[i].hit = T; spark(i, 'delta', ok ? 1.35 : .85); pop(i, r.d, r.crit ? '#ff5d6c' : ok ? '#ffc94d' : '#fff', ok || r.crit ? 54 : 38); if (r.crit) pop(i, '¡Crítico!', '#ff5d6c', 28) };
    if (r) hurtFoe(c, r); if (a.todos) for (const o of vivos(S)) if (o !== c - 1) { S.cur = o; hurtFoe(o + 1, strike(S, k, ok, Math.random, 1)); S.cur = c - 1 }
    if (ok) { pop(0, i + 1 < h.of ? `${i + 1}` : h.of > 1 ? '¡Combo completo!' : '¡Perfecto!', '#ffc94d', i + 1 < h.of ? 40 : 32); jolt(i + 1 < h.of ? 8 : 18); if (i + 1 === h.of && h.of > 1) slow(.18, 110) } else { jolt(4); if (i + 1 < h.of) pop(0, 'Combo cortado', '#b4c2ec', 26) } if (r?.heal) pop(0, '+' + r.heal, '#7be08a', 28);
    fall(); snd(a.cut ? 'super_impacto' : ok ? 'golpe_fuerte' : 'golpe_ligero'); if (train) S.ehp = Math.max(S.ehp, 1); hud(); await wait(i + 1 < h.of && ok ? 40 : 170); alive(t);
  }
  if (full && a.hits.length > 1) for (const i of a.todos ? vivos(S) : [c - 1]) if (corta(S, i)) { pop(i + 1, '¡Conjuro cortado!', '#c58bff', 32); snd('conjuro_roto', .8, 'super_lista'); if (FX) FX.wave(px(i + 1), py(i + 1) - 130 * scale(), 1) }
  sigOn = 0; gainSoul(S, k, full); hud();
  { const an = lh.an || a.an; once(P[0], an, lh.f, an === 'filo' ? Math.min(12, lh.f + 1) : SPR.dr[an][2] - 1, 80, 1) } await wait(130); focus(null, 1); move(P[0], 'mx', 0, 280); move(P[0], 'my', 0, 280); await move(P[0], 'ox', 0, 280); alive(t); idle(P[0]);
}
// Tres festejos de Delta, sin repetir el anterior
let fest = '';
const festejo = () => { const L = ['victoria', 'victoria2', 'victoria3'].filter(a => a !== fest); return fest = L[Math.random() * L.length | 0] };
// Caen los rivales sin vida. El último cae con la escena de victoria
// Los soldados se deshacen en humo del color de su ropa, un segundo después de caer. d: cuánto tarda en empezar
const humo = (o, F, d, m) => { if (F.tipo) o.adios = { t: T + d, m, c: TELA[F.color] } };
const queda = o => o.adios ? Math.max(0, Math.min(1, 1 - (T - o.adios.t) / o.adios.m)) : 1;
function fall() { if (!vivos(S).length) return; S.foes.forEach((f, i) => { const o = P[i + 1]; if (f.ehp > 0 || o.down) return; o.down = 1; once(o, 'ko', 0, 8, f.F.tipo ? 70 : 80, 1); humo(o, f.F, 600, 380); snd('ko', .6); spark(i + 1, 'delta', 1) }) }
let seen = 0, turn = 0;
async function foeTurn(t) {
  const c = C(), group = S.foes.length > 1, b = burnTick(S); if (b) { pop(c, b, '#4dc3ff', 34); hud(); await wait(420); alive(t); if (S.ehp <= 0) return fall() }
  const m = S.next; front = 1; big(m.n, 'w f'); const esp = especial(S);
  if (esp) {
    focus(c, 1.18); await wait(160); alive(t); once(P[c], m.an, 1, SPR[S.F.k][m.an][2] - 1, 85, 1); await wait(430); alive(t);
    if (esp.t === 'cura') { const j = esp.i + 1; snd('cura', .8, 'super_lista'); pop(j, '+' + esp.n, '#7be08a', 42); if (FX) { FX.flash(px(j), py(j) + 10, 120 * scale(), [.4, 1.6, .7], 230, 500); for (let n = 0; n < 26; n++) FX.ember(px(j) + (Math.random() - .5) * 130 * scale(), py(j), Math.random() * 150 * scale(), [.6, 3, 1.2], { life: 900 }) } }
    else if (esp.t === 'sombra') { snd('sombra', .8, 'esquiva'); pop(c, 'Se escondió', '#c58bff', 30); if (FX) FX.smoke(px(c), py(c), 12) }
    else { snd('conjuro', .7, 'super_lista'); pop(c, 'Carga un conjuro', '#c58bff', 28); if (FX) FX.flash(px(c), py(c), 200 * scale(), KI().map(v => v * 1.6), 260, 500) }
    hud(); await wait(620); alive(t); idle(P[c]); return focus(null, 1);
  } if (m.hits.some(h => h.u)) buzz('aviso'); await wait(group ? 170 : 280); alive(t);
  if (m.hits.some(h => h.u) && !seen) { seen = 1; const o = show('ban', '¡Ataque imparable!<small>No se puede bloquear. Cuando la flecha roja grande llegue a la pequeña, desliza el dedo hacia donde apunta la flecha, o usa los botones o las flechas del teclado.</small>'); await wait(3600); o(); alive(t) }
  if (m.cut) { await cutin(S.F.k, m.n, S.F.ki); alive(t) }
  focus(0, m.far ? 1.08 : 1.34); if (!m.far) { snd('golpe_aire', .5); move(P[c], 'mx', -P[c].sx, 240); move(P[c], 'my', -P[c].sy, 240); await move(P[c], 'ox', dash(165), 240) } alive(t);
  let all = 1, lan = m.an, lf = 0;
  for (let i = 0; i < m.hits.length && S.hp > 0 && S.ehp > 0; i++) {
    const h = { ...m.hits[i], no: i + 1, of: m.hits.length }; orb = m.orb;
    const A = ARMA[S.F.arma] || {}; if (A.prep) snd(A.prep, .6); const espera = cue(0, c, m.an, h, h.s ?? (i ? Math.max(0, h.f - 1) : 0)); ring.son = A.lanza; ring.en = A.en; const ok = await espera; alive(t); ring = orb = null; const an = lan = h.an || m.an; if (!train) { R.all++; R.ok += ok }
    if (!ok) all = 0; buzz(ok ? h.u ? 'esquiva' : 'defensa' : h.u ? 'imparable' : 'dano'); const r = hurt(S, m, h, ok, train ? 0 : R.lv); P[c].a = { an, at: T, fr: () => h.f }; lf = h.f;
    if (ok && h.u) { pop(0, '¡Esquivado!', '#7be08a', 34) }
    else if (ok) { spark(0, 'parry', 1.1); if (r.total) { pop(0, 0, '#fff', 34); pop(0, '¡Bloqueo total!', '#ff8ad8', 34); snd('super_lista'); flash = .25; if (FX) FX.wave(px(0), py(0) - 130 * scale(), 1.3) } else { pop(0, r.d, '#4dc3ff', 34); pop(0, `¡Perfecto! −${Math.round((PERFECT_DEF + S.b.def) * 100)}%`, '#ffc94d', 28) } snd('parry'); jolt(5) }
    else { P[0].mx = P[0].my = 0; if (S.guardia) { once(P[0], 'parry', 1, 7, 55); pop(0, 'Cubierto', '#4dc3ff', 26) } else once(P[0], 'golpe', 1, 7, 62); P[0].hit = T; spark(0, S.F.fx || S.F.k, 1.1); pop(0, r.d, '#ff5d6c', 50); snd(A.da || 'golpe_fuerte', .75, 'golpe_fuerte'); jolt(14); if (r.golpeMarca) pop(0, '¡Marca! +50%', '#ff8a9c', 26); if (r.marca) pop(0, 'Quedaste marcado', '#ffb066', 26); if (r.robo) pop(0, '−1 de alma', '#4dc3ff', 26); if (r.sangra) pop(0, 'Sangrado', '#ff8a9c', 26) }
    if (r.counter) { P[c].hit = T; spark(c, 'delta', .8); pop(c, r.counter, '#ffc94d', 40) } if (r.heal) pop(0, '+' + r.heal, '#7be08a', 28); if (r.leech) pop(c, '+' + r.leech, '#c58bff', 30);
    if (train) { S.hp = S.max; S.ehp = Math.max(1, S.ehp) } hud(); await wait(h.u ? 300 : i + 1 < h.of ? 50 : 170); alive(t);
  }
  if (all) { guardSoul(S); hud(); if (m.hits.length > 1) { buzz('completa'); pop(0, '¡Defensa completa!', '#ffc94d', 28) } }
  if (S.ehp > 0) { once(P[c], lan, lf, SPR[S.F.k][lan][2] - 1, 60); await wait(140) } focus(null, 1); if (S.ehp <= 0) return fall(); move(P[c], 'mx', 0, 260); move(P[c], 'my', 0, 260); await move(P[c], 'ox', 0, 280); alive(t); idle(P[c]);
}
arena.pic = pic;
// Ficha de un rival con su dibujo en HD. L: rivales de la pelea, F: el que se ve
async function ficha(L, F = L[0]) {
  const D = $('ficha'), jefe = !F.tipo, un = m => m.hits.some(h => h.u), dano = m => m.cura ? 'Cura' : m.sombra ? 'Se esconde' : `${m.d}${m.hits.length > 1 ? ` × ${m.hits.length}` : ''}`;
  D.style.setProperty('--c', F.ki); D.innerHTML = `<div class="hd"></div><div class="fi"><h2>${F.n}</h2><p class="wo">${F.elite ? 'Élite. ' : ''}${F.who}</p><div class="nu"><span><b>${F.hp}</b> vida</span><span><b>${F.ag}</b> agilidad</span>${F.esc ? `<span><b>${F.esc}</b> coraza</span>` : ''}</div>
  <div class="mc"><b>${jefe ? 'Consejo' : F.mec[0]}</b><p>${jefe ? F.tip + (F.f2 ? ' A media vida se transforma.' : '') : F.mec[1]}</p>${jefe ? '' : `<p>Color ${F.color}: ${UNIDAD[F.color].x.toLowerCase()}.</p>`}</div><h3>Ataques</h3><ul>${[...F.moves, ...(F.sup ? [F.sup] : [])].map(m => `<li><span>${m.n}${un(m) ? '<em>Imparable</em>' : m.carga ? '<em class="cj">Tarda un turno</em>' : ''}</span><b>${dano(m)}</b></li>`).join('')}</ul>
  ${L.length > 1 ? `<div class="ot">${L.map((f, i) => `<button data-i="${i}" aria-label="${f.n}" aria-pressed="${f === F}" style="--c:${f.ki}"><img src="${cara(f.k)}" alt=""></button>`).join('')}</div>` : ''}<button class="go" data-x>Cerrar</button></div>`;
  D.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.i) { snd('ui_mover'); return ficha(L, L[b.dataset.i]) } snd('ui_aceptar'); D.close() };
  if (!D.open) { snd('ui_aceptar'); D.showModal() } D.scrollTop = 0; const h = D.querySelector('.hd');
  const i = await img(F.k + '_hd'); if (!i || !h.isConnected) return; h.replaceChildren(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); c.setAttribute('role', 'img'); c.setAttribute('aria-label', F.n); h.append(c);
}
// Un jefe a media vida cambia de forma: se detiene la pelea, sale su dibujo y vuelve con otros ataques
async function transforma(t) {
  const i = fase2(S) + 1; if (!i) return; const F = S.foes[i - 1].F, o = P[i]; S.cur = i - 1; hud(); mode(''); $('big').hidden = true; await carga2(F); alive(t);
  focus(i, 1.3); await wait(260); alive(t); snd(F.son, .9, 'super_activacion'); buzz('super');
  if (SPR[F.k].furia) { o.k = F.k; once(o, 'furia', 0, SPR[F.k].furia[2] - 1, 95, 1); for (let n = 0; n < 5; n++) { jolt(6 + n * 3); if (FX) { FX.flash(px(i), py(i), (120 + n * 30) * scale(), KI(i).map(v => v * 1.6), 200, 320); FX.sparks(px(i), py(i) - 60 * scale(), 90 * scale(), 14, KI(i).map(v => v * 3), n % 2 ? 1 : -1, 1.2) } await wait(170); alive(t) } }
  const off = show('cut', `<img src="img/${F.k}_cutin.webp" alt=""><b>${F.grito}</b>`, F.ki); $('cut').className = 'f2'; await wait(1500); off(); alive(t);
  cosOn = 1; compas(1.15); o.k = F.k; idle(o); flash = .8; slow(.3, 500); if (FX) FX.wave(px(i), py(i) - 90 * scale(), 1.6); jolt(18); hud(); focus(null, 1);
  const b = show('ban', `${F.n}: fase 2<small>${F.mec[1]}</small>`); await wait(1700); b(); alive(t); think(); hud();
}
// Contra quién toca pelear y dónde
const zona = () => FOES[R.at];
function rivales() {
  if (train) return [train === 'guia' ? { ...soldado('raso', 'azul'), hp: 110 } : FOES[0]];
  if (R.go === 'jefe') return [jefe(R.at)]; const n = R.map[R.fila + 1][R.go]; return tropa3(n.g, R.at, n.t === 'elite');
}
// Formación sobre la otra diagonal del piso
// [x, y] sobre el piso. En vertical se juntan hacia el centro para que nadie quede en la orilla
const FORMA = () => W > H ? { 1: [[0, 0]], 2: [[-66, -26], [52, 30]], 3: [[-108, -46], [0, -8], [78, 46]] } : { 1: [[-26, -8]], 2: [[-74, -40], [18, 26]], 3: [[-104, -62], [-26, -12], [36, 46]] };
const MOTE = { metro: ['#4dffb0', -.03], lago: ['#ffb7dc', .035], gotica: ['#c58bff', -.022], hadas: ['#ffb3ea', -.014] };
// En el entrenamiento los ataques salen en orden, para practicar todos
const think = () => train ? S.next = S.F.moves[turn++ % S.F.moves.length] : plan(S);
// ---- primera pelea guiada
const dice = (n, x) => { const g = $('guia'); g.hidden = !x; if (x) g.innerHTML = `<div><small>${n}</small><p>${x}</p></div><button>Saltar</button>` };
const LECCIONES = [
  { acts: ['pomo'], espera: 1, menu: 'Elige <b>Golpe de pomo</b>.', sel: 'Ahora pulsa <b>Atacar</b>.', cue: 'El rombo grande se cierra. <b>Toca la pantalla cuando llegue al pequeño.</b>' },
  { foe: 1, espera: 1, cue: 'Te atacan. <b>Toca igual, cuando se junten,</b> y recibes la mitad del daño.' },
  { acts: ['tajo'], espera: 1, menu: 'Elige <b>Tajo diagonal</b>: pega tres veces.', sel: 'Pulsa <b>Atacar</b>.', cue: 'Es un combo: <b>un toque por cada golpe.</b>' },
  { foe: 2, espera: 1, cue: 'Flecha roja: no se puede bloquear. <b>Desliza hacia donde apunta la flecha.</b>' },
  { acts: ['filo'], menu: 'Acertar te da alma, y ya tienes 6. Suelta el <b>Filo del Silencio</b>.', sel: 'Pulsa <b>Atacar</b>.', cue: 'Ahora tú solo: <b>el juego ya no te espera.</b>' },
];
async function guia(t) {
  seen = 1; for (const [i, l] of LECCIONES.entries()) {
    lec = { ...l, n: `Paso ${i + 1} de ${LECCIONES.length}` }; S.cur = 0; S.now = l.foe ? 0 : 'd'; S.next = S.F.moves[l.foe || 1]; if (l.acts?.[0] === 'filo') S.soul = SOUL;
    hud(); if (l.foe) { dice(lec.n, l.cue); await wait(1100); alive(t); await foeTurn(t) } else await myTurn(t); alive(t); await wait(380); alive(t);
  }
  lec = null; dice(); S.ehp = 0;
}
async function fight() {
  turn = 0; cos = cosOn = 0; ritmo = 1; sigOn = sigA = 0; rate = 1; rateT = 0; prev = []; FX?.clear(); const t = ++token, G = rivales(), F = G[0], nG = G.length; ring = orb = choose = target = null; aimA = 0; tgt = 1; mode(''); tweens.length = waits.length = 0; FXS = []; POP = []; cam = { z: 1, x: .5, y: .5 }; shake = flash = 0;
  S = newFight(train ? newRun(0) : R, G); S.st = (train ? FOES[0] : zona()).st; P = []; $('fx').replaceChildren(); $('bars').replaceChildren(); go('fight'); await preload(G); if (t !== token) return;
  const Z = nG > 2 ? W > H ? .9 : .84 : nG > 1 ? .92 : 1;
  P = [{ k: 'dr', sx: 0, sy: 0, ox: -260, mx: 0, my: 0, hit: -999, tr: [] }, ...G.map((f, i) => ({ k: f.k, sx: FORMA()[nG][i][0], sy: FORMA()[nG][i][1], z: Z * (f.elite ? 1.1 : 1), ox: -260, mx: 0, my: 0, hit: -999, tr: [] }))]; P.forEach(idle); const [c, v] = MOTE[S.st]; motes = calm ? [] : Array.from({ length: 26 }, () => ({ x: Math.random() * 100, y: Math.random() * 900, v: v * (.5 + Math.random()), p: Math.random() * 7, s: 2 + Math.random() * 4, c })); fit(); music(ESC[S.st].mus); for (const f of G) if (f.f2) carga2(f.f2);
  try {
    for (let i = nG; i--;) { S.cur = i; think() } hud(); big((train ? FOES[0] : zona()).place, 'w'); for (const o of P.slice(1)) move(o, 'ox', 0, 520); await move(P[0], 'ox', 0, 520); alive(t);
    const weak = F.weak || F.elite, names = [...new Set(G.map(f => f.n))];
    const off = show('ban', train === 'guia' ? 'Tu primera pelea<small>Aprende en cinco pasos. El juego te espera.</small>' : train ? 'Entrenamiento<small>Toca cuando el sello grande llegue al pequeño.</small>' : `${F.boss ? 'Jefa final: ' : F.jefe ? 'Jefe: ' : F.elite ? 'Élite: ' : ''}${nG > 1 && !F.elite ? nG + ' soldados' : F.n}<small>${nG > 1 ? names.join(', ') : F.tip}</small>`); if (!weak) snd('delta_inicio', 1); await wait(weak ? 850 : 1500); off(); alive(t);
    const nuevos = train ? [] : [...new Set(G.map(f => f.tipo))].filter(k => k && !(mem.vistos ??= []).includes(k));
    if (nuevos.length) { mem.vistos.push(...nuevos); save(); const o = show('ban', `${nuevos.length > 1 ? 'Rivales nuevos' : 'Rival nuevo'}${nuevos.map(k => `<small><b>${TROPA[k].n}.</b> ${TROPA[k].mec[1]}</small>`).join('')}`); $('ban').className = 'nv'; await wait(1300 + 1500 * nuevos.length); o(); alive(t) }
    let before = '';
    if (train === 'guia') await guia(t); else for (; ;) {
      const who = takeTurn(S); hud(); if (who === before && vivos(S).length < 2) { pop(who === 'd' ? 0 : C(), '¡Turno extra!', who === 'd' ? '#5ff0d8' : '#ff8a9c', 34); snd('super_lista', .6); await wait(420); alive(t) } before = who;
      if (who === 'd') { await myTurn(t); if (train && S.ehp < 30) S.ehp = S.emax; if (!vivos(S).length) break; await transforma(t); await wait(160); alive(t); continue }
      await foeTurn(t); alive(t); if (S.hp <= 0 || !vivos(S).length) break; if (S.ehp <= 0) { hud(); continue } if (S.F.f2) await transforma(t);
      think(); hud(); await wait(160); alive(t);
      if (S.F.sup && S.next === S.F.sup) { const o = show('ban', `${S.F.sup.n}<small>${S.F.sup.hits.length} golpes seguidos y el último es imparable. ¡Prepárate!</small>`); await wait(1300); o(); alive(t) }
    }
    const won = S.hp > 0, w = won ? C() : 0; hud(); ring = null; big(won ? '¡Victoria!' : 'Derrota', 'w'); if (won) callaMus(); snd('ko'); buzz('ko'); flash = .5; slow(.22, weak && won ? 500 : 900); if (FX) { FX.wave(px(w), py(w) - 90 * scale(), 1.5); FX.sparks(px(w), py(w), 110 * scale(), 60, won ? [.6, 1.6, 4.5] : [4, .7, .7], won ? 1 : -1, 1.5) }
    if (won) S.foes.forEach((f, i) => { const o = P[i + 1]; if (!o.down) { o.down = 1; once(o, 'ko', 0, SPR[o.k].ko[2] - 1, f.F.tipo ? 52 : 95, 1); humo(o, f.F, 400, 260) } }); else once(P[0], 'ko', 0, 8, 95, 1);
    focus(w, 1.2); await wait(900); alive(t); focus(null, 1); if (won) { fanfarria(weak ? 'fanfarria' : 'fanfarria_jefe'); once(P[0], festejo(), 0, 8, weak ? 90 : 130, 1); if (!weak) snd('delta_victoria', 1) } await wait(won && weak ? 950 : 1700); alive(t); if (won) { await finFanfarria(t); alive(t) }
    if (train) return trasGuia(); despues(won);
  } catch (e) { if (e !== 'fin') throw e }
}

// ---- campamento: armar el build
const ICO = { contra: '<path d="M12 2l9 3v7c0 5-4 8-9 10-5-2-9-5-9-10V5z"/>', critico: '<path d="M21 2l-1 5L9 18l-3-3L17 4zM3 15l6 6-2 1-2-2-2 2-1-1 2-2-2-2z"/>', alma: '<path d="M13 1c1 5 7 7 7 14a8 8 0 01-16 0c0-3 1-5 3-7 0 3 1 4 2 4 2 0 1-6 4-11z"/>', ritmo: '<path d="M14 1L4 14h6l-2 9 12-14h-7z"/>', suerte: '<path d="M12 1l3.2 7.2L23 9l-5.800 5.200L19 22l-7-4-7 4 1.800-7.800L1 9l7.800-.8z"/>', vida: '<path d="M12 21C5 15 2 12 2 8a5 5 0 0110-2 5 5 0 0110 2c0 4-3 7-10 13z"/>' };
const ico = p => `<svg viewBox="0 0 24 24" fill="currentColor">${ICO[p]}</svg>`, SLOT = { arma: 'Elige tu espada', armadura: 'Elige tu armadura', reliquia: 'Elige tu reliquia' }, DROP = [null, 'armadura', 'reliquia', null];
const dots = () => `<div id="dots">${FOES.map((f, i) => `<img src="${cara(f.k)}" alt="${f.n}" class="${i === R.at ? 'at' : i > R.at ? 'to' : ''}" style="--c:${f.ki}">`).join('')}${hearts()}</div>`;
// Íconos de PixelLab: posición de cada uno en img/iconos.webp (8 por fila)
const IX = { g: 'guardia veloz celeste placas viento forrada espejo colmillo cristal', u: 'respuesta muro guardia racha ojo filo remate ardiente reserva llama paso estrella cuero pulmon', s: 'fuerza guardia vida alma agilidad suerte dados funda orbes' };
{ let n = 0; for (const t in IX) IX[t] = Object.fromEntries(IX[t].split(' ').map(k => [k, n++])) }
const pi = (t, k, c = '') => `<i class="pi ${c}" style="--i:${IX[t][k] % 8};--j:${IX[t][k] >> 3}"></i>`;
const num = x => x.replace(/\d+%?/g, '<mark>$&</mark>'), SC = { fuerza: '#ff9a3d', guardia: '#ffc94d', vida: '#ff5d6c', alma: '#4dc3ff', agilidad: '#5ff0d8', suerte: '#ff8ad8' };
function ops(title, sub, list, pick) {
  $('ci').innerHTML = `${dots()}<div><h2>${title}</h2><p class="sub">${sub}</p></div><div class="ops">${list.map((u, i) => { const n = R.ups[u.k] || 0; return `<button data-i="${i}" style="--c:${PATHS[u.p].c};animation-delay:${i * 70}ms"><span class="art">${u.art || pi(u.max ? 'u' : 'g', u.k)}</span><b>${u.n}</b><em>${ico(u.p)}${u.tag || PATHS[u.p].n}</em><span class="x">${num(u.x)}</span>${u.max > 1 ? `<span class="lvl">${Array.from({ length: u.max }, (_, m) => `<i class="${m < n ? 'on' : m === n ? 'nx' : ''}"></i>`).join('')}&nbsp;Nivel ${n + 1} de ${u.max}</span>` : ''}</button>` }).join('')}</div>${pills()}`;
  bindInv(); const box = $('ci').querySelector('.ops'); box.onclick = e => { const b = e.target.closest('button'); if (!b) return; box.onclick = null; snd('super_lista'); buzz('toque'); b.classList.add('got'); setTimeout(() => { if (scr === 'camp' && box.isConnected) pick(list[b.dataset.i]) }, calm ? 0 : 320) };
}
// Equipo y mejoras en casillas; al tocar una se lee qué hace
const EMPTY = { arma: ['s', 'funda', 'Espada'], armadura: ['g', 'forrada', 'Armadura'], reliquia: ['g', 'espejo', 'Reliquia'] };
const slots = () => Object.keys(EMPTY).map(s => { const g = R.gear[s] && GEAR[s].find(g => g.k === R.gear[s]), [t, k, n] = EMPTY[s]; return g ? `<button class="tile" style="--c:${PATHS[g.p].c}" data-n="${g.n}" data-x="${g.x}" aria-label="${g.n}">${pi('g', g.k)}</button>` : `<button class="tile no" data-n="${n}" data-x="Todavía no tienes. La consigues al ganar peleas." aria-label="${n} vacía">${pi(t, k)}</button>` }).join('');
const upTiles = () => UPS.filter(u => R.ups[u.k]).map(u => `<button class="tile" style="--c:${PATHS[u.p].c}" data-n="${u.n}" data-x="${u.x}" aria-label="${u.n}, nivel ${R.ups[u.k]}">${pi('u', u.k)}${R.ups[u.k] > 1 ? `<u>×${R.ups[u.k]}</u>` : ''}</button>`).join('');
function pills(gear = 1) {
  const up = upTiles(); if (gear ? !up && !R.gear.arma : !up) return '';
  return `<div class="box tu"><h3>${gear ? 'Tu build' : 'Tus mejoras'}</h3><div class="inv">${gear ? slots() : ''}${up}</div><p class="tip">Toca una para ver qué hace.</p></div>`;
}
function bindInv() { for (const b of $('ci').querySelectorAll('.tile')) b.onclick = () => { const box = b.closest('.box'), tip = box.querySelector('.tip'); for (const o of $('ci').querySelectorAll('.tile.on')) o.classList.remove('on'); b.classList.add('on'); tip.innerHTML = `<b>${b.dataset.n}.</b> ${b.dataset.x}`; snd('ui_mover') } }
// ---- el recorrido: pelea, recompensas y de vuelta al mapa
const guarda = () => { if (R) { mem.run = JSON.parse(JSON.stringify(R)); save() } };
function despues(won) {
  const N = LEVELS[R.lv], mx = build(R).hp;
  if (!won) { if (!sinLimite() && --R.lives <= 0) return end(false); R.caidas = (R.caidas || 0) + 1; R.hp = mx; R.msg = `${sinLimite() ? 'Caíste, pero en Fácil las vidas no se acaban.' : 'Perdiste una vida.'} Vuelves con la vida llena${N.ayuda ? ` y con Aliento: recibes ${Math.round(Math.min(.45, N.ayuda * R.caidas) * 100)}% menos daño` : ' a intentarlo otra vez'}.`; return camp() }
  const cura = Math.min(mx - S.hp, Math.round(mx * N.cura)); R.hp = Math.max(1, S.hp + cura); const n = R.go === 'jefe' ? { t: 'jefe' } : R.map[R.fila + 1][R.go];
  if (n.t === 'jefe') {
    const F = zona(); if (R.at === FOES.length - 1) return end(true);
    R.at++; R.map = mapa(R.at); R.fila = -1; R.ruta = []; R.todo = [...(DROP[R.at] ? ['gear'] : []), 'up', 'pts']; R.give = POINTS; R.hp = build(R).hp; R.msg = `Venciste a ${F.n} y recuperaste toda la vida. Sigue: ${zona().place}.`; R.lleno = 1;
  } else { avanzaA(R.go); R.todo = n.t === 'elite' ? ['up', 'pts'] : ['up']; R.give = n.t === 'elite' ? 2 : 0; R.msg = n.t === 'elite' ? 'Venciste a la élite.' : 'Camino despejado.'; if (cura) R.msg += ` Recuperas ${cura} de vida.` }
  R.ofs = offer(R); if (!R.ofs.length) R.todo = R.todo.filter(x => x !== 'up'); camp();
}
const sigueTodo = () => { R.todo.shift(); R.msg = ''; if (R.lleno && !R.todo.length) { R.hp = build(R).hp; R.lleno = 0 } camp() };
function camp() {
  go('camp'); music('menu'); $('ci').scrollTop = 0; guarda(); const st = R.todo[0]; $('camp').classList.toggle('mp', !st); $('camp').style.backgroundImage = st ? '' : `url(img/${ESC[zona().st].pre}_fondo.webp)`;
  if (!st) return verMapa();
  if (st === 'arma' || st === 'gear') { const s = st === 'arma' ? 'arma' : DROP[R.at]; return ops(SLOT[s], st === 'arma' ? 'Marca el estilo con el que empieza Delta.' : R.msg, GEAR[s], g => { change(R, () => R.gear[s] = g.k); sigueTodo() }) }
  if (st === 'up') return ops('Elige una mejora', R.msg || 'Se queda contigo el resto de la partida.', R.ofs.map(k => UPS.find(u => u.k === k)), u => { change(R, () => R.ups[u.k] = (R.ups[u.k] || 0) + 1); sigueTodo() });
  if (st === 'fogata') { const mx = build(R).hp, h = Math.min(mx - R.hp, Math.round(mx * .5)); return ops('Fogata', `Tienes ${R.hp} de ${mx} de vida. Elige una.`, [{ k: 'f1', art: mi('pocion'), p: 'vida', tag: 'Vida', n: 'Descansar', x: h ? `Recuperas ${h} de vida.` : 'Ya tienes la vida llena.' }, { k: 'f2', art: mi('muneco'), p: 'critico', tag: 'Atributos', n: 'Entrenar', x: 'Ganas 2 puntos de atributo.' }], u => { if (u.k === 'f1') R.hp += h; else { R.give = 2; R.todo.splice(1, 0, 'pts') } sigueTodo() }) }
  if (st === 'pts' && !R.edit) { R.edit = 1; R.left = R.give; R.was = { ...R.pts }; R.hp0 = R.hp }
  hub();
}
// Íconos del mapa: img/mapa.webp, 8 por fila
const MX = 'pelea elite fogata cofre jefe pergamino bandera portal pocion muneco candado medalla casco roto oro runa'.split(' ');
const mi = (k, c = '') => { const n = MX.indexOf(k); return `<i class="pi pm ${c}" style="--i:${n % 8};--j:${n >> 3}"></i>` };
let sel = null;
function verMapa() {
  const Z = zona(), ok = salidas(R), land = innerWidth > innerHeight, N = FILAS + 1, f0 = R.fila + 1; if (!ok.includes(sel)) sel = ok[0];
  // Avance f (0 es el inicio) y carril l, en porcentaje. De pie sube; acostado va a la derecha
  const at = (f, l) => { const a = (f + .5) / N * 100, b = f === FILAS ? 50 : (l + .5) / CARRILES * 100 + ((f * 7 + l * 5) % 5 - 2) * 1.5; return land ? [a, b] : [b, 100 - a] };
  const ln = (f, l, g, m) => { const [a, b] = at(f, l), [c, d] = at(g, m), st = f < R.fila && R.ruta?.[f] === l && R.ruta?.[g] === m ? 'ya' : f === R.fila && l === R.col ? 'va' : ''; return `<line class="${st}" x1="${a}" y1="${b}" x2="${c}" y2="${d}" vector-effect="non-scaling-stroke"/>` };
  let L = '', B = ''; R.map.forEach((r, f) => r.forEach((n, l) => { if (!n) return; for (const x of n.to) L += ln(f, l, f + 1, x); if (f === FILAS - 1) L += ln(f, l, FILAS, 0);
    const [x, y] = at(f, l), can = f === f0 && ok.includes(l), ya = R.ruta?.[f] === l; B += `<button class="nd ${n.t} ${can ? 'can' : ''} ${ya ? 'ya' : ''} ${can && sel === l ? 'on' : ''}" ${can ? '' : 'disabled'} data-l="${l}" style="left:${x}%;top:${y}%" aria-label="${NODOS[n.t].n}">${mi(n.t)}${n.g && n.g.length > 1 ? `<u>×${n.g.length}</u>` : ''}</button>` }));
  { const [x, y] = at(FILAS, 0), can = ok[0] === 'jefe'; B += `<button class="nd jefe ${can ? 'can on' : ''}" ${can ? '' : 'disabled'} data-l="jefe" style="left:${x}%;top:${y}%;--c:${Z.ki}" aria-label="Jefe: ${Z.n}"><img src="img/${Z.k}_cara.webp" alt=""></button>` }
  const n = sel === 'jefe' ? { t: 'jefe' } : R.map[f0][sel], J = NODOS[n.t], who = n.g ? tropa3(n.g, R.at, n.t === 'elite') : n.t === 'jefe' ? [Z] : [], mx = build(R).hp;
  $('ci').innerHTML = `<div class="mh"><div><h2>${Z.place}</h2><p class="sub">${R.msg || `Zona ${R.at + 1} de ${FOES.length}. Elige tu camino.`}</p></div><div class="dv">${nivel()}${hearts()}</div></div><div id="map"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${L}</svg>${B}</div>
  <div class="mf"><div class="yo"><img src="img/delta_cara.webp" alt=""><div><div class="hpt"><span>Vida</span><span>${R.hp} de ${mx}</span></div><div class="hpb"><i style="transform:scaleX(${R.hp / mx})"></i></div></div><button id="bYo">Delta</button></div>
  <div class="ir" style="--c:${who[0]?.ki || '#ffc94d'}"><div class="wh">${who.length ? who.map(f => `<img src="${cara(f.k)}" alt="" style="--c:${f.ki}">`).join('') : mi(n.t)}${who.length ? '<button id="bVer">Detalle</button>' : ''}</div><div class="tx"><b>${n.t === 'jefe' ? Z.n : n.t === 'pelea' ? who.length > 1 ? `${who.length} soldados` : who[0].n : J.n}</b><p>${n.g && who.length > 1 ? who.map(f => f.n).join(', ') + '. ' : ''}${J.x}</p></div><button class="go" id="bIr">${{ fogata: 'Descansar', cofre: 'Abrir' }[n.t] || 'Pelear'}</button></div></div>`;
  $('ci').onclick = e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.l) { const l = b.dataset.l === 'jefe' ? 'jefe' : +b.dataset.l; if (l !== sel) { sel = l; snd('ui_mover'); buzz('toque'); verMapa() } return }
    if (b.id === 'bVer') return ficha(who.map(f => f.tipo ? f : jefe(R.at)));
    if (b.id === 'bYo') { snd('ui_aceptar'); $('camp').classList.remove('mp'); $('camp').style.backgroundImage = ''; $('ci').scrollTop = 0; return hub() }
    if (b.id === 'bIr') { $('ci').onclick = null; snd(n.t === 'cofre' || n.t === 'fogata' ? n.t : 'ui_aceptar', .8, 'ui_aceptar'); R.msg = ''; R.go = sel; if (n.t === 'cofre' || n.t === 'fogata') { avanzaA(sel); R.todo = [n.t === 'cofre' ? 'up' : 'fogata']; if (n.t === 'cofre') { R.ofs = offer(R); R.msg = 'Dentro del cofre hay una mejora.'; if (!R.ofs.length) R.todo = [] } return camp() } fight() }
  };
}
const avanzaA = l => { R.fila++; R.col = l; (R.ruta ??= [])[R.fila] = l };
addEventListener('resize', () => { if (scr === 'camp' && R && $('map')) verMapa() });
// Lo que suma cada atributo con sus puntos actuales
const GAIN = { fuerza: n => `+${n * 7}% de daño`, guardia: n => `−${n * 4}% daño recibido`, vida: n => `+${n * 10} de vida máxima`, alma: n => `+${n * 12}% en habilidades`, agilidad: n => `+${n} de agilidad`, suerte: n => `Crítico +${n * 4}%, bloqueo +${n * 6}%` };
const EACH = { fuerza: 'Más daño', guardia: 'Menos daño recibido', vida: 'Más vida máxima', alma: 'Mejores habilidades', agilidad: 'Turnos más seguidos', suerte: 'Críticos y bloqueos' };
function hub(hot) {
  const F = FOES[R.at], b = build(R), was = build({ ...R, pts: R.was || R.pts }), up = (v, w) => v > w ? 'up' : '', edit = R.edit; if (!edit) R.left = 0;
  const stats = Object.entries(STATS).map(([k, s]) => { const n = R.pts[k]; return `<div class="st ${k === hot ? 'pop' : ''}" style="--c:${SC[k]}">${pi('s', k)}<div><strong>${s.n}${edit || !n ? '' : ` ${n}`}</strong><p>${n ? `<em>${GAIN[k](n)}</em>` : EACH[k]}</p></div>${edit ? `<div class="ctl"><button data-k="${k}" data-d="-1" aria-label="Quitar ${s.n}" ${n > R.was[k] ? '' : 'disabled'}>−</button><span class="num">${n}</span><button class="pl" data-k="${k}" data-d="1" aria-label="Sumar ${s.n}" ${R.left ? '' : 'disabled'}>+</button></div>` : ''}</div>` }).join('');
  $('ci').innerHTML = `${dots()}<div class="cols"><div>
  <div class="box hero"><div class="d" style="animation-delay:-${performance.now() % 1120 | 0}ms" role="img" aria-label="Delta con su espada"></div><div class="r"><h3>Delta</h3><div><div class="hpt"><span>Vida</span><span class="${up(b.hp, was.hp)}">${R.hp} de ${b.hp}</span></div><div class="hpb"><i style="transform:scaleX(${R.hp / b.hp})"></i></div></div><div class="slots">${slots()}</div>
  <div class="der"><span>Daño <b class="${up(b.dmg, was.dmg)}">+${Math.round(b.dmg * 100)}%</b></span><span>Agilidad <b class="${up(b.ag, was.ag)}">${b.ag}</b></span><span>Crítico <b class="${up(b.crit, was.crit)}">${Math.round(b.crit * 100)}%</b></span><span>Bloqueo <b class="${up(b.zero, was.zero)}">${Math.round(b.zero * 100)}%</b></span></div></div><p class="tip" style="grid-column:1/3;margin:0;padding:0 0 0 14px" hidden></p></div>
  <div class="box foe" style="--c:${F.ki}"><img src="${cara(F.k)}" alt=""><div><h3 style="margin:0">${F.boss ? 'Jefa final: ' : 'Jefe de la zona: '}${F.n}</h3><p>${F.tip} Agilidad ${F.ag}.</p></div></div></div>
  <div><div class="box ${edit ? '' : 'ro'}">${edit ? `<div class="pts"><h3>${R.left ? `Reparte ${R.left} ${R.left === 1 ? 'punto' : 'puntos'}` : 'Puntos repartidos'}</h3><span class="orb">${Array.from({ length: R.give }, (_, i) => pi('s', 'orbes', i < R.left ? '' : 'off')).join('')}</span></div>` : `<h3>Atributos</h3>${edit ? '' : '<p class="tip" style="grid-column:1/3;margin:-6px 0 4px;min-height:0">Ganas puntos con las élites, los jefes y al entrenar en la fogata.</p>'}`}${stats}</div>${pills(0)}</div></div>
  <div class="stick"><button class="go" id="bGo" ${R.left ? 'disabled' : ''}>${R.left ? 'Reparte tus puntos' : edit ? 'Listo' : 'Volver al mapa'}</button></div>`;
  bindInv(); for (const x of $('ci').querySelectorAll('.hero .tile')) x.addEventListener('click', () => { $('ci').querySelector('.hero .tip').hidden = false });
  $('ci').onclick = e => {
    const x = e.target.closest('[data-d]'); if (x && !x.disabled) { const d = +x.dataset.d, k = x.dataset.k; R.pts[k] += d; R.left -= d; R.hp = Math.min(build(R).hp, R.hp0 + 10 * (R.pts.vida - R.was.vida)); snd(d > 0 ? 'ui_aceptar' : 'ui_mover'); buzz('toque'); const top = $('ci').scrollTop; hub(d > 0 ? k : ''); $('ci').scrollTop = top; $('ci').querySelector(`[data-k=${k}][data-d="${d}"]:not(:disabled)`)?.focus({ preventScroll: true }) }
    if (e.target.id === 'bGo' && !R.left) { $('ci').onclick = null; snd('ui_aceptar'); if (edit) { R.edit = 0; sigueTodo() } else camp() }
  };
}
function end(won) {
  const acc = R.all ? Math.round(R.ok / R.all * 100) : 0;
  if (won) { mem.best.push({ ms: Math.round(R.ms), lv: R.lv, acc }); mem.best.sort((a, b) => b.lv - a.lv || a.ms - b.ms); mem.best = mem.best.slice(0, 5) }
  delete mem.run; save(); $('camp').classList.remove('mp'); $('camp').style.backgroundImage = ''; const F = zona(); go('camp'); music('menu');
  $('ci').innerHTML = `<div id="end" style="display:grid;gap:14px;--c:${won ? '#3da9ff' : F.ki}">${won ? '<div class="pic"><img src="img/delta_vic.webp" alt=""></div>' : ''}<div><h2>${won ? `¡Venciste a ${F.n}!` : LEVELS[R.lv].vidas === 1 ? 'Fin del recorrido' : 'Te quedaste sin vidas'}</h2><p class="sub">${won ? 'Cruzaste las cuatro zonas. Prueba otro camino o sube la dificultad.' : `Llegaste a la zona ${R.at + 1} de ${FOES.length}, ${F.place}. ${R.lv && acc < 60 ? 'En Fácil tienes más tiempo para tocar.' : 'Prueba otra combinación de mejoras.'}`}</p></div><div class="sum"><div><b>${acc}%</b>a tiempo</div><div><b>${clockTxt(R.ms)}</b>en combate</div><div><b>${won ? R.caidas || 0 : LEVELS[R.lv].n}</b>${won ? R.caidas === 1 ? 'caída' : 'caídas' : 'dificultad'}</div></div>${pills()}<button class="go" id="bAgain">Jugar otra vez</button><button id="bMenu">Volver al menú</button></div>`;
  bindInv(); $('ci').scrollTop = 0; R.over = 1; $('bAgain').onclick = () => { snd('ui_aceptar'); start() }; $('bMenu').onclick = () => { snd('ui_aceptar'); R = null; go('title') };
}

// ---- menú y navegación
function go(s) { scr = s; lec = null; dice(); for (const k of ['title', 'fight', 'camp']) $(k).hidden = k !== s; $('ci').onclick = null; if (s === 'title') { token++; train = ''; music('menu'); menuTxt() } if (s === 'fight') fit() }
function menuTxt() { $('bCont').hidden = !mem.run; if (mem.run) $('bCont').textContent = `Continuar: zona ${mem.run.at + 1}, ${LEVELS[mem.run.lv].n}`; delete $('bPlay').dataset.ok; $('bPlay').textContent = mem.run ? 'Partida nueva' : 'Jugar'; document.querySelectorAll('[data-l]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.l === mem.lv)); const b = mem.best[0]; $('rec').innerHTML = `${LEVELS[mem.lv].x}${b ? `<br>Tu récord: ${clockTxt(b.ms)} en ${LEVELS[b.lv].n}, ${b.acc}% a tiempo` : ''}`; $('bSnd').textContent = mem.mute ? 'Activar sonido' : 'Quitar sonido' }
img('iconos'); img('delta_frente'); img('mapa');
function comenzar() { train = ''; R = newRun(mem.lv); camp() }
// La primera vez que se juega, antes va la pelea guiada
function start() { if (mem.guia) return comenzar(); tras = 'jugar'; train = 'guia'; R = null; fight() }
function trasGuia() { mem.guia = 1; save(); token++; if (tras === 'jugar') comenzar(); else { R = null; go('title') } }
$('guia').onclick = e => { if (e.target.closest('button')) { snd('ui_aceptar'); trasGuia() } };
$('bGuia').onclick = () => { snd('ui_aceptar'); $('help').close(); tras = ''; train = 'guia'; R = null; fight() };
document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { mem.lv = +b.dataset.l; save(); menuTxt(); snd('ui_mover') });
$('bPlay').onclick = e => { snd('ui_aceptar'); const b = e.currentTarget; if (mem.run && !b.dataset.ok) { b.dataset.ok = 1; b.textContent = '¿Borrar la guardada? Toca otra vez'; return } delete b.dataset.ok; start() }; $('bCont').onclick = () => { snd('ui_aceptar'); train = ''; R = JSON.parse(JSON.stringify(mem.run)); camp() }; $('bTrain').onclick = () => { snd('ui_aceptar'); train = 'libre'; R = null; fight() };
$('bHelp').onclick = $('bH2').onclick = () => { $('pause').close(); $('bGuia').hidden = scr !== 'title'; $('help').showModal(); $('help').scrollTop = 0 };
document.querySelectorAll('[data-x]').forEach(b => b.onclick = () => b.closest('dialog').close());
$('bPause').onclick = () => { menuTxt(); $('pause').querySelector('h2').innerHTML = `Pausa${nivel()}`; $('pause').showModal() }; $('bExit').onclick = () => { $('pause').close(); R = null; go('title') };
$('bSnd').onclick = () => { mem.mute = !mem.mute; save(); menuTxt(); music() };
document.addEventListener('visibilitychange', () => { if (document.hidden) { mus?.pause(); callaFan(.05) } else { ac?.resume?.().catch(() => { }); music() } });
let sw = null;
$('fight').addEventListener('pointerdown', e => {
  if (e.target.closest('.hud button,#acts,#sel,.aim,#guia')) return; const b = e.target.closest('[data-m]'); if (b) return dodge(b.dataset.m, e);
  sw = { x: e.clientX, y: e.clientY }; press(e);
});
addEventListener('pointermove', e => { if (!sw) return; const x = e.clientX - sw.x, y = e.clientY - sw.y; if (Math.hypot(x, y) < 24) return; sw = null; dodge(Math.abs(x) > Math.abs(y) ? x < 0 ? 'l' : 'r' : y < 0 ? 'u' : 'd', e) });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => sw = null);
const KEYS = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd' };
addEventListener('keydown', e => {
  if (e.repeat || scr !== 'fight' || document.querySelector('dialog[open]')) return;
  if (target) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); return document.activeElement?.matches('#sel .sw') ? swap() : pick(document.activeElement?.matches('#sel .bk') ? 0 : tgt) } if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); return pick(0) } if (/^Arrow/.test(e.key)) { e.preventDefault(); return swap(/Left|Up/.test(e.key) ? -1 : 1) } }
  if (choose && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); const L = [...$('acts').children], n = L.indexOf(document.activeElement), g = L[(n + 3) % 6]; if (n >= 0 && !g.disabled) { g.focus(); snd('ui_mover') } return }
  if (choose && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); const L = [...document.querySelectorAll('#acts button:not(:disabled)')], n = L.indexOf(document.activeElement); L[(n + (e.key === 'ArrowDown' ? 1 : n < 0 ? 0 : -1) + L.length) % L.length].focus(); return snd('ui_mover') }
  const m = KEYS[e.key.length > 1 ? e.key : e.key.toLowerCase()]; if (m) { e.preventDefault(); return dodge(m, e) }
  if (e.key === ' ' || e.key === 'Enter') { if (ring) { e.preventDefault(); press(e) } } else if (e.key === 'Escape') { e.preventDefault(); $('bPause').click() } else { const k = ORDER[+e.key - 1]; if (k) act(k) }
});
const vibTxt = () => { $('bVib').hidden = !canVib; $('bVib').textContent = mem.vib ? 'Quitar vibración' : 'Activar vibración' };
$('bVib').onclick = () => { mem.vib = !mem.vib; save(); vibTxt(); buzz('combo') }; vibTxt();
// Panel de luz: abajo y sin tapar la pelea, para ver el cambio al mover
const luzTxt = () => {
  $('bLuz').textContent = mem.luz && FX ? 'Quitar efectos de luz' : 'Activar efectos de luz'; $('bLuces').hidden = !FX;
  for (const k of ['osc', 'luc']) { $(k).value = mem[k]; $(k).disabled = !mem.luz; $(k + 'V').textContent = mem[k]; $(k).style.setProperty('--p', mem[k] + '%') }
};
for (const k of ['osc', 'luc']) { $(k).oninput = () => { mem[k] = +$(k).value; luzTxt() }; $(k).onchange = save }
$('bLuces').onclick = () => { $('pause').close(); luzTxt(); $('luces').showModal() };
$('bFab').onclick = () => { mem.osc = OSC; mem.luc = LUC; save(); luzTxt(); snd('ui_mover') };
$('luces').addEventListener('close', () => { save(); if (scr === 'fight') $('pause').showModal() });
$('bLuz').onclick = () => { mem.luz = !mem.luz; save(); luzTxt(); snd('ui_mover') }; luzTxt();
addEventListener('resize', fit); new ResizeObserver(fit).observe(cv);

const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ R: R && JSON.parse(JSON.stringify(R)), scr }));
const boot = d => { if (d?.R && d.scr !== 'title' && !d.R.over) { R = d.R; if (d.scr === 'fight') fight(); else camp() } else go('title'); requestAnimationFrame(ts => { last = ts; tick(ts) }) };
hot?.ready ? hot.ready(boot) : boot(hot?.data);
// Solo para pruebas automáticas: abre el juego con #prueba al final de la dirección
if (location.hash === '#prueba') window.__d = { camp, end, despues, get P() { return P }, get S() { return S }, get R() { return R }, get ring() { return ring }, get T() { return T }, get menu() { return !!choose }, get real() { return real }, get q() { return FX?.quality }, fx: !!FX, lock() { FX.lock = 1 }, soul: () => { S.soul = 6 }, press: () => press(), dodge: d => dodge(d), act, pick, get aim() { return !!target } };
}
