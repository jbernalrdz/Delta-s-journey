{
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const KEY = 'delta-heroe-v3';
let mem = { lv: 1, mute: false, best: [], luz: true, vib: true, osc: 50, luc: 50 };
try { mem = { ...mem, ...JSON.parse(localStorage.getItem(KEY)) } } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)) } catch { } };
let R = null, S = null, scr = 'title', token = 0, train = false;
const clockTxt = ms => `${ms / 60000 | 0}:${String((ms / 1000 | 0) % 60).padStart(2, '0')}`;

// ---- sonido
// Vibración: Android la permite después del primer toque; iPhone no la ofrece en el navegador
const VIB = { toque: 12, golpe: 28, combo: [35, 45, 35, 45, 90], defensa: 40, completa: [30, 40, 60], esquiva: [18, 30, 18], fallo: 15, dano: 150, imparable: 260, aviso: [25, 60, 25, 60, 25], super: [40, 40, 60, 40, 220], ko: [70, 50, 70, 50, 320] };
const canVib = typeof navigator.vibrate === 'function' && matchMedia('(pointer:coarse)').matches;
const buzz = k => { if (canVib && mem.vib) try { navigator.vibrate(VIB[k]) } catch { } };
let ac = null; const buf = {}; let mus = null, musN = '';
async function snd(n, vol = .8) {
  if (mem.mute || !ac) return;
  try {
    buf[n] ??= fetch(`snd/${n}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b));
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = await buf[n]; g.gain.value = vol; s.connect(g).connect(ac.destination); s.start();
  } catch { delete buf[n] }
}
function music(n) {
  if (n) musN = n;
  if (mus && (mem.mute || mus.dataset.n !== musN)) { mus.pause(); mus = null }
  if (mem.mute || !ac || mus || !musN) return;
  mus = new Audio(`snd/m_${musN}.mp3`); mus.dataset.n = musN; mus.loop = true; mus.volume = .32; mus.play().catch(() => { mus = null });
}
addEventListener('pointerdown', () => { try { if (!ac) { ac = new (window.AudioContext || webkitAudioContext)(); for (const k of ['golpe_fuerte', 'golpe_ligero', 'parry', 'golpe_aire']) buf[k] = fetch(`snd/${k}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)) } ac.resume(); music() } catch { } }, true);

// ---- imágenes
const IM = {};
const img = p => IM[p] ??= new Promise(ok => { const i = new Image(); i.onload = () => { IM['$' + p] = i; ok(i) }; i.onerror = () => { delete IM[p]; ok(null) }; i.src = `img/${p}.${p.startsWith('calle') ? 'png' : 'webp'}` });
const pic = p => IM['$' + p];
async function preload(F) {
  const need = ['idle', 'ligero', 'fuerte', 'esquiva', 'esp1', 'esp2', 'super', 'parry', 'golpe', 'ko', 'victoria', 'cutin', 'cara'].map(a => 'delta_' + a);
  need.push('fx_delta', 'fx_parry', 'fx_' + F.k, ...(F.st === 'calle' ? ['calle_a', 'calle_b', 'calle_d', 'calle_n'] : []), F.k + '_idle', F.k + '_golpe', F.k + '_ko', F.k + '_cara', ...F.moves.map(m => F.k + '_' + m.an));
  if (F.sup) need.push(F.k + '_super', F.k + '_cutin');
  let n = 0; const L = $('load'), done = need.every(pic); L.hidden = done; L.lastChild.style.setProperty('--v', '0%');
  await Promise.all(need.map(p => img(p).then(() => L.lastChild.style.setProperty('--v', ++n / need.length * 100 + '%'))));
  L.hidden = true;
}

// ---- reloj propio: se detiene en pausa
let T = 0, last = 0, W = 1, H = 1, dpr = 1; const waits = [], tweens = [];
const tuning = () => !$('dev').hidden;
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
const idle = o => { o.a = loop('idle') };
// Reproduce del cuadro a al b y vuelve a reposo, o se queda en el último
function once(o, an, a, b, ms = 70, stay = 0) { const at = T, me = o.a = { an, at, fr: t => Math.min(b, a + (t / ms | 0)) }; if (!stay) wait((b - a + 1) * ms).then(() => { if (o.a === me) idle(o) }) }
const TINT = { delta: [.35, .8, 2.4], gamma: [.3, 2, 1], zetta: [.4, 1.9, 2.1], alpha: [2.6, .3, .6], epsilon: [1.5, .4, 2.6], parry: [2.6, 1.7, .5] };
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
const ROOM = () => { const m = mid(), w = Math.ceil(W / PX), h = Math.ceil(H / PX); if (!BG || BG.st !== S.F.st || BG.w !== w || BG.h !== h) BG = { ...arena(S.F.st, w, h, Math.round(m.x / PX), Math.round(m.y / PX)), st: S.F.st, w, h }; return BG };
const base = i => mid().x + (i ? 1 : -1) * spread();
// ox: avance hacia el rival por la diagonal · mx, my: paso lateral sobre el piso
const px = i => base(i) + (P[i].ox * (i ? -1 : 1) + P[i].mx) * scale();
const py = (i, ox = P[i].ox) => mid().y + (i ? -.5 : .5) * spread() + (ox * (i ? .5 : -.5) + P[i].my) * scale();
const dash = reach => Math.max(20, spread() * 2 / scale() - reach);

function sprite(i, alpha = 1, ox = P[i].ox) {
  const o = P[i], im = pic(`${o.k}_${o.a.an}`), m = SPR[o.k][o.a.an]; if (!im || !m) return;
  const s = scale(), f = Math.min(m[2] - 1, o.a.fr(T - o.a.at));
  cx.save(); cx.translate(base(i) + (ox * (i ? -1 : 1) + o.mx) * s, py(i, ox)); cx.scale(i ? -s : s, s); cx.globalAlpha = alpha;
  if (T - o.hit < 90) cx.filter = 'brightness(2.2)';
  cx.drawImage(im, f * m[0], 0, m[0], m[1], -m[0] / 2, -m[1] + 5, m[0], m[1]); cx.restore();
}
const progress = q => { const e = T - q.t0, h = q.cue * .5; return e < h ? e / q.cue : e < h + q.hold ? .5 : (e - q.hold) / q.cue };

// Color de poder del rival, para su aura y su arma
const KI = () => { const n = parseInt(S.F.ki.slice(1), 16), a = [n >> 16, n >> 8 & 255, n & 255].map(v => (v / 255) ** 1.7), m = Math.max(...a); return a.map(v => v / m) };
// Prepara luces, estelas y partículas, y le pasa la escena a la capa WebGL
function scene(dt, shk) {
  const s = scale(), rm = ROOM(), lights = [], q = ring, S1 = Math.min(1, dt / 16), rnd = (a, b) => a + Math.random() * (b - a);
  const chars = (py(0) >= py(1) ? [1, 0] : [0, 1]).map(i => {
    const o = P[i], m = SPR[o.k][o.a.an], im = pic(`${o.k}_${o.a.an}`); if (!im || !m) return null; const x = px(i), y = py(i), pv = prev[i], v = pv.x == null ? 0 : Math.hypot(x - pv.x, y - pv.y) / Math.max(1, dt) * 16;
    pv.h = [...(pv.h || []), { x, y }].slice(-9); pv.x = x; pv.y = y; if (v > 5 * s && Math.random() < .7 * S1) FX.smoke(x, y, 1);
    const sup = !i && o.a.an === 'super', atk = q && !q.done && (q.i ? 0 : 1) === i, aura = i ? KI() : [.15, .5, 1.6];
    return { im, f: Math.min(m[2] - 1, o.a.fr(T - o.a.at)), n: m[2], x, y, s, w: m[0] * s, h: m[1] * s, flip: i ? -1 : 1, hit: Math.max(0, 1 - (T - o.hit) / 110), aura, ghosts: v > 4 * s ? [0, 3, 6].map((k, n) => ({ ...pv.h[k], a: .04 + n * .05 })).filter(g => g.x != null) : [], glow: sup ? .32 : atk ? .22 * Math.max(0, progress(q) - .35) : 0 };
  }).filter(Boolean);
  const D = { x: px(0), y: py(0) }, E = { x: px(1), y: py(1) };
  // La espada de Delta se enciende al cargar y con la súper
  const an = P[0].a.an, sword = ['fuerte', 'esp1', 'esp2', 'super', 'ligero'].includes(an), ch = q && q.i && !q.done ? Math.min(1.1, progress(q)) : 0, sk = an === 'super' ? 2.4 : an === 'esp1' || an === 'esp2' ? 1.5 : .9;
  lights.push({ x: D.x + 42 * s, y: D.y + 6, z: 150 * s, col: [.3, .62, 1], k: .32 + (sword ? .5 + ch * sk : 0), r: sword ? 170 : 95, halo: sword ? 60 + 60 * ch * sk : 0 });
  if (sword && ch > .2 && Math.random() < sk * .5 * S1) FX.ember(D.x + rnd(-50, 70) * s, D.y, rnd(0, 170) * s, [.5, 1.5, 4]);
  // El arma del rival se carga en su color, o en rojo si es imparable
  if (q && !q.i && !q.done) { const p = Math.min(1.1, progress(q)), c = q.dir ? [1.1, .16, .2] : KI(); lights.push({ x: E.x - 50 * s, y: E.y + 6, z: 110 * s, col: c, k: .5 + p * 1.7, r: 170, halo: 40 + 80 * p }); if (Math.random() < p * .8 * S1) FX.ember(E.x + rnd(-80, 30) * s, E.y, rnd(20, 170) * s, c.map(v => v * 3)) }
  // Magia y dagas que cruzan hacia Delta
  if (orb && q && !q.done) { const p = Math.max(0, (progress(q) - .55) / .45); if (p > 0 && p < 1.05) { const x = E.x - 90 * s + (D.x + 110 * s - E.x) * p, y = E.y + (D.y - E.y) * p; lights.push({ x, y, z: 145 * s, col: q.dir ? [1.1, .2, .3] : KI(), k: 2.4, r: 170, halo: 90 * s, core: 26 * s }); for (let n = 0; n < 2; n++) FX.ember(x + rnd(-8, 8), y, 145 * s + rnd(-9, 9), KI().map(v => v * 3), { life: 420 }) } }
  if (S.burnT) { lights.push({ x: E.x, y: E.y + 8, z: 70 * s, col: [.25, .6, 1.2], k: 1.1 + Math.sin(T / 60) * .2, r: 130, halo: 90 * s }); if (Math.random() < .7 * S1) FX.ember(E.x + rnd(-50, 50) * s, E.y, rnd(0, 130) * s, [.4, 1.3, 4], { s: rnd(3, 7) * s, life: 620 }) }
  // Ambiente: brasas del horno y las antorchas, polvo en el aire
  if (!calm) for (const l of rm.lights) { const k = l.kind === 'horno' ? .16 : l.kind === 'antorcha' ? .05 : l.kind === 'cristal' && S.F.st !== 'parque' ? .022 : 0; if (Math.random() < k * S1) FX.ember(l.x * PX + rnd(-16, 16) * (l.kind === 'horno' ? 2.4 : .3), (l.y + l.z) * PX, l.z * PX + rnd(-8, 8), l.rgb.map(v => v * 3)) }
  sigA += (sigOn - sigA) * Math.min(1, dt / 130); if (sigA > .02) { lights.push({ x: D.x + 30 * s, y: D.y + 34 * s, z: 60 * s, col: [.35, .65, 1.2], k: sigA * 1.5, r: 190, halo: 0 }); if (Math.random() < sigA * .5 * S1) FX.ember(D.x + rnd(-95, 95) * s, D.y + rnd(-40, 40) * s, 0, [.4, 1.5, 4]) }
  if (!calm && S.F.st === 'parque' && Math.random() < .3 * S1) FX.ember(rnd(-40, W), rnd(H * .3, H), rnd(120, 260), [1.5, .62, 1], { vx: rnd(14, 46), vz: -rnd(26, 52), life: 4200, s: rnd(4, 7) });
  if (S.F.st === 'calle') {
    // Lluvia, y torretas de la patrulla que alternan rojo y azul
    if (!calm) { FX.rain(W, H, Math.random() < W / 520 * S1 ? 2 : 1); FX.drop(rnd(0, W), rnd(H * .3, H)) }
    const on = calm ? 0 : (T / 260 | 0) % 4, at = (u, v) => ({ x: (rm.cx + (u - v) * 20) * PX, y: (rm.cy + (u + v) * 10) * PX }); if (on < 2) { const p = at(11.8 + on * 1.2, -2.2); lights.push({ ...p, z: 190, col: on ? [.15, .3, 1.2] : [1.2, .12, .12], k: 2.6, r: 330, halo: 130 }) }
  }
  FXS = FXS.filter(f => T - f.t < 300); const fx = FXS.map(f => { const im = pic('fx_' + f.k); return im && { im, n: Math.min(3, (T - f.t) / 75 | 0), x: px(f.i), y: py(f.i) - 130 * s, z: 250 * s * f.big } }).filter(Boolean);
  dimK += ((q ? 1 : 0) - dimK) * Math.min(1, dt / 120);
  return FX.render({ W, H, dt, T, dpr, real, calm, room: rm, chars, lights, fx, sig: { im: SIG, x: D.x, y: D.y - 4 * s, r: 150 * s * (.7 + .3 * sigA), rot: T / 2600, a: sigA }, amb: rm.amb, dark: 2 ** ((50 - mem.osc) / (mem.osc > 50 ? 16 : 25)), light: (mem.luc / 50) ** 1.6, cam: [W * cam.x, H * cam.y, cam.z], shake: shk, dim: dimK * .55, flash: Math.max(0, flash) * .8, ca: .0012 + shake * .0009 });
}
let dimK = 0, sigOn = 0, sigA = 0;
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
  // Oscurece el fondo mientras se carga un golpe, para que resalte el anillo
  if (ring) { cx.fillStyle = 'rgba(10,18,48,.42)'; cx.fillRect(-W, -H, W * 3, H * 3) }
  for (const m of motes) { m.y += m.v * dt; m.x += Math.sin(T / 900 + m.p) * .012 * dt; if (m.y > H) m.y = -9; if (m.y < -10) m.y = H; cx.globalAlpha = .75; cx.fillStyle = m.c; cx.fillRect(m.x * W / 100, m.y, m.s, m.s) } cx.globalAlpha = 1;
  for (const i of [0, 1]) { cx.fillStyle = 'rgba(5,8,25,.5)'; cx.beginPath(); cx.ellipse(px(i), py(i) - 4 * s, 84 * s, 30 * s, 0, 0, 7); cx.fill() }
  for (const i of py(0) >= py(1) ? [1, 0] : [0, 1]) {
    const o = P[i]; o.tr.push(o.ox); if (o.tr.length > 7) o.tr.shift();
    if (Math.abs(o.tr[0] - o.ox) > 24) { sprite(i, .18, o.tr[0]); sprite(i, .32, o.tr[3] ?? o.ox) }
    sprite(i);
    if (i && S?.burnT) for (let n = 0; n < 5; n++) { const q = ((T / 700 + n * .37) % 1); cx.globalAlpha = 1 - q; cx.fillStyle = n % 2 ? '#7fe0ff' : '#2f8dff'; const z = (9 - q * 6) * s; cx.fillRect(px(1) + Math.sin(n * 2.4 + T / 300) * 46 * s, py(1) - (20 + q * 170) * s, z, z); cx.globalAlpha = 1 }
  }
  if (orb && ring) { const p = Math.max(0, (progress(ring) - .55) / .45), a = px(1) - 90 * s, b = px(0) + 20 * s, y = py(1) - 150 * s + (py(0) - py(1) + 20 * s) * Math.min(1, p); if (p > 0 && p < 1.05) { const x = a + (b - a) * p, r = (17 + Math.sin(T / 40) * 3) * s; cx.fillStyle = '#35c6cf66'; cx.beginPath(); cx.arc(x, y, r * 1.8, 0, 7); cx.fill(); cx.fillStyle = '#e9ffff'; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill() } }
  FXS = FXS.filter(f => T - f.t < 300); for (const f of FXS) { const im = pic('fx_' + f.k); if (!im) continue; const n = Math.min(3, (T - f.t) / 75 | 0), w = im.width / 4, z = 250 * s * f.big; cx.drawImage(im, n * w, 0, w, im.height, px(f.i) - z / 2, py(f.i) - 130 * s - z / 2, z, z) }
  }
  if (ring) drawRing(s);
  cx.restore();
  if (!nw && flash > 0) { cx.fillStyle = `rgba(255,255,255,${flash})`; cx.fillRect(0, 0, W, H); flash -= dt / 260 }
  POP = POP.filter(p => T - p.t < 950); cx.textAlign = 'center'; cx.lineJoin = 'round';
  for (const p of POP) { const e = T - p.t, z = Math.min(1, e / 90) * (e < 160 ? 1.25 - e / 640 : 1); cx.globalAlpha = Math.min(1, (950 - e) / 250); cx.font = `italic 400 ${p.size * z}px Anton,"Barlow Condensed",sans-serif`; const mw = cx.measureText(p.txt).width / 2 + 8, x = Math.max(mw, Math.min(W - mw, px(p.i))), y = Math.max(84, py(p.i) - 265 * s - e * .035 - p.n * 34); cx.lineWidth = 7; cx.strokeStyle = '#0a1230'; cx.strokeText(p.txt, x, y); cx.fillStyle = p.c; cx.fillText(p.txt, x, y) } cx.globalAlpha = 1;
}
function drawRing(s) {
  const q = ring, p = progress(q), x = px(q.i), y = py(q.i) - 125 * s, r0 = 33, c = q.dir ? '#ff4763' : q.i ? '#ffc94d' : '#4dc3ff', hot = T >= q.t1 - q.pre && !q.press;
  if (q.press) { cx.globalAlpha = .5 }
  cx.fillStyle = hot ? c + '99' : '#0a123066'; cx.beginPath(); cx.arc(x, y, r0, 0, 7); cx.fill();
  cx.lineWidth = 9; cx.strokeStyle = '#0a1230'; cx.beginPath(); cx.arc(x, y, r0, 0, 7); cx.stroke(); cx.lineWidth = 5; cx.strokeStyle = '#fff'; cx.stroke();
  const r = r0 + Math.max(0, 1 - p) * 95; cx.lineWidth = 11; cx.strokeStyle = '#0a1230'; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.stroke(); cx.lineWidth = 7; cx.strokeStyle = c; cx.stroke();
  if (q.dir) {
    cx.save(); cx.translate(x, y); cx.rotate({ r: 0, d: Math.PI / 2, l: Math.PI, u: -Math.PI / 2 }[q.dir]); cx.translate(Math.sin(T / 70) * 4, 0);
    cx.beginPath(); cx.moveTo(27, 0); cx.lineTo(2, -24); cx.lineTo(2, -9); cx.lineTo(-24, -9); cx.lineTo(-24, 9); cx.lineTo(2, 9); cx.lineTo(2, 24); cx.closePath(); cx.lineJoin = 'round'; cx.lineWidth = 8; cx.strokeStyle = '#0a1230'; cx.stroke(); cx.fillStyle = '#fff'; cx.fill(); cx.restore();
  }
  cx.globalAlpha = 1;
}

function tick(ts) {
  requestAnimationFrame(tick); let dt = Math.min(50, ts - last); real += (ts - last - real) * .1; last = ts; if (stopped()) return;
  if (tuning()) return draw(dt); // el combate espera mientras se ajustan las luces
  if (rateT > 0) { rateT -= dt; dt *= rate } else rate = 1;
  T += dt; if (R && !train) R.ms += dt;
  for (let i = tweens.length; i--;) { const w = tweens[i], k = Math.min(1, (T - w.t) / w.ms); w.o[w.p] = w.a + (w.b - w.a) * (1 - (1 - k) ** 3); if (k >= 1) tweens.splice(i, 1) }
  for (let i = waits.length; i--;) if (T >= waits[i].t) waits.splice(i, 1)[0].ok();
  if (ring && !ring.done) { const q = ring; if (T >= q.t1 && (q.press || T >= q.t1 + q.post)) { q.done = 1; q.ok(q.press && q.good ? 1 : 0) } }
  draw(dt);
}

// ---- el toque a tiempo
const stamp = e => T + Math.max(0, Math.min(40, (e?.timeStamp || last) - last));
function press(e) {
  if (stopped() || tuning() || !ring || ring.dir || ring.press || ring.done) return;
  const t = stamp(e), q = ring; if (t < q.t0 + q.dead) return;
  q.press = t; q.good = t >= q.t1 - q.pre; $('big').classList.add('p');
  if (!q.i) once(P[0], 'parry', 1, 5, 70);
  if (!q.good) { pop(q.i, 'Temprano', '#b4c2ec', 26); snd('golpe_aire', .5) }
}
// Esquiva: hacia dónde se mueve Delta
function dodge(d, e) {
  if (stopped() || tuning() || !ring || !ring.dir || ring.press || ring.done) return;
  const t = stamp(e), q = ring, o = P[0]; if (t < q.t0 + q.dead) return;
  q.press = t; q.good = t >= q.t1 - q.pre && d === q.dir; snd('esquiva');
  const ax = d === 'l' || d === 'r' ? 'mx' : 'my', far = d === 'l' ? -Math.max(45, Math.min(150, (base(0) - 50 * scale()) / scale())) : d === 'r' ? 150 : d === 'u' ? -115 : 95;
  once(o, 'esquiva', 1, 6, 62); move(o, ax, far, 200).then(() => wait(130)).then(() => move(o, ax, 0, 200));
  document.querySelector(`#pad [data-m=${d}]`)?.classList.add('on');
  if (!q.good) pop(0, d !== q.dir ? 'Lado equivocado' : 'Temprano', '#b4c2ec', 26);
}
// i: sobre quién se dibuja el anillo. who: quién ataca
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
    if (h.u) pad(q.dir); else big(i ? '¡Ataca!' : '¡Defiende!', i ? 'a' : 'd', h.no, h.of);
  });
}

// ---- pantalla de pelea
const hearts = () => `<span class="lv" role="img" aria-label="${R.lives} vidas">${Array.from({ length: LIVES }, (_, i) => `<svg viewBox="0 0 24 24" class="${i < R.lives ? 'on' : ''}"><path d="M12 21C5 15 2 12 2 8a5 5 0 0110-2 5 5 0 0110 2c0 4-3 7-10 13z"/></svg>`).join('')}</span>`;
const barH = (el, k, n, hp, max, c, x) => {
  const e = $(el); e.style.setProperty('--c', c);
  if (!e.firstChild || e.dataset.k !== k) { e.dataset.k = k; e.innerHTML = `<div class="n"><img src="img/${k}_cara.webp" alt="">${n}<span class="num"></span></div><div class="hp"><i class="lag"></i><i class="now"></i></div><div class="x"></div>` }
  e.querySelector('.num').textContent = hp; for (const i of e.querySelectorAll('.hp i')) i.style.transform = `scaleX(${hp / max})`; const t = e.querySelector('.x'); if (t.dataset.h !== x) { t.dataset.h = x; t.innerHTML = x }
};
function hud() {
  barH('h0', 'delta', 'Delta', S.hp, S.max, '#3da9ff', `<div id="mods">${train || R.solo ? '' : hearts()}${S.b.streak && S.streak > 1 ? `<span>Racha +${Math.min(50, (S.streak - 1) * 5)}%</span>` : ''}</div>`);
  barH('h1', S.F.k, S.F.n, S.ehp, S.emax, S.F.ki, S.next ? `<div id="next" class="${S.next.hits.some(h => h.u) ? 'un' : ''}">${S.next.n}${S.next.hits.length > 1 ? ` ×${S.next.hits.length}` : ''}${S.next.hits.some(h => h.u) ? '<b>¡Imparable!</b>' : ''}</div>` : '');
  // Línea de turnos: el primero es el actual
  const q = [...(S.now ? [S.now] : []), ...queue(S, 8)].slice(0, 8), un = S.next?.hits.some(h => h.u); let fe = 0;
  const key = q.join('') + (S.now || '') + un, tl = $('turns'); if (tl.dataset.k !== key + S.clock.d + S.clock.e) { tl.dataset.k = key + S.clock.d + S.clock.e; tl.innerHTML = q.map((w, n) => { const e = w === 'e', red = e && un && !fe++; return `<span class="${e ? 'e' : ''}${n ? '' : ' at'}${red ? ' un' : ''}" style="--c:${e ? S.F.ki : '#16b4ff'}"><img src="img/${e ? S.F.k : 'delta'}_cara.webp" alt=""></span>` }).join(''); tl.setAttribute('aria-label', 'Siguientes turnos: ' + q.map(w => w === 'e' ? S.F.n : 'Delta').join(', ')) }
  const so = $('soul'); so.className = S.soul === SOUL ? 'full' : ''; so.innerHTML = Array.from({ length: SOUL }, (_, i) => `<b class="${i < S.soul ? 'on' : ''}"></b>`).join(''); so.setAttribute('role', 'img'); so.setAttribute('aria-label', `Alma ${S.soul} de ${SOUL}`);
}
const ARW = { l: 'M20 12H5m6-7l-7 7 7 7', r: 'M4 12h15m-6-7l7 7-7 7', u: 'M12 20V5M5 11l7-7 7 7', d: 'M12 4v15m-7-6l7 7 7-7' }, DN = { l: 'Izquierda', u: 'Arriba', d: 'Abajo', r: 'Derecha' };
// Qué muestra el panel de abajo: 'acts' ataques, 'sel' elegir rival, '' nada
const mode = m => { if (m) $('fight').dataset.m = m; else delete $('fight').dataset.m; $('acts').hidden = m !== 'acts'; $('sel').hidden = m !== 'sel'; if (m !== 'sel') $('aims').replaceChildren(); if (m) $('big').hidden = $('pad').hidden = true };
const pad = dir => { mode(''); $('big').hidden = true; const p = $('pad'); p.hidden = false; p.innerHTML = Object.keys(DN).map(k => `<button data-m="${k}" aria-label="${DN[k]}" class="${train && k === dir ? 'tip' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="${ARW[k]}"/></svg></button>`).join('') };
const big = (t, c, no = 0, of = 0) => { mode(''); $('pad').hidden = true; const b = $('big'); b.hidden = false; b.className = c; b.innerHTML = t + (of > 1 ? `<i>${Array.from({ length: of }, (_, n) => `<u class="${n + 1 < no ? 'on' : n + 1 === no ? 'at' : ''}"></u>`).join('')}</i>` : ''); b.setAttribute('aria-label', of > 1 ? `${t} ${no} de ${of}` : t) };
let choose = null, target = null;
// Izquierda: golpes que dan alma y Tomar aire. Derecha: las tres especiales
const ORDER = ['pomo', 'tajo', 'aire', 'estocada', 'sablazo', 'filo'];
// Rivales en pie que se pueden elegir. Por ahora es uno; con más, cada uno recibe su propia mira
const foes = () => [1];
function aimAt(a) {
  mode('sel'); $('sel').innerHTML = `<h3>${a.n}</h3><p>${foes().length > 1 ? 'Toca al rival que quieres atacar' : `Toca a ${S.F.n} para atacar`}</p><button>Volver</button>`;
  $('aims').innerHTML = foes().map(i => `<button class="aim" data-i="${i}" aria-label="Atacar a ${S.F.n}"><i></i><b></b></button>`).join(''); place();
  return new Promise(ok => target = ok);
}
const pick = i => { if (target && !stopped() && !tuning()) { buzz('toque'); snd(i ? 'ui_aceptar' : 'ui_mover'); const f = target; target = null; f(i) } };
$('aims').onclick = e => { const b = e.target.closest('.aim'); if (b) pick(+b.dataset.i) };
$('sel').onclick = e => { if (e.target.closest('button')) pick(0) };
// Pone la barra del rival a sus pies y las miras encima, siguiendo a la cámara
function place() {
  const s = scale() * cam.z, X = x => (x - W * cam.x) * cam.z + W * cam.x, Y = y => (y - H * cam.y) * cam.z + H * cam.y, h = $('h1'), w = h.offsetWidth, hh = h.offsetHeight, land = W > H;
  const hx = X(base(1)), hy = Y(mid().y - .5 * spread()), low = land ? H - 8 : $('me').offsetTop - 8;
  h.style.transform = `translate(${Math.round(Math.max(6, Math.min(W - w - 6, hx - w / 2)))}px,${Math.round(Math.max(64, Math.min(low - hh, hy + 8)))}px)`;
  for (const b of $('aims').children) { const i = +b.dataset.i, aw = Math.max(110, 170 * s), ah = 222 * s, x0 = Math.max(12, X(px(i)) - aw / 2), x1 = Math.min(W - 12, X(px(i)) + aw / 2), y1 = Y(py(i)), y0 = Math.max(70, y1 - ah); b.style.cssText = `width:${x1 - x0}px;height:${y1 - y0}px;transform:translate(${x0}px,${y0}px)` }
}
function menu() {
  mode('acts'); const A = $('acts'), b = S.b;
  A.innerHTML = ORDER.map((k, i) => {
    const a = ACTS[k];
    const n = a.hits?.length, d = a.heal ? `Cura ${a.heal + b.heal}` : `${n > 1 ? n + ' × ' : ''}${Math.round(a.d * (1 + b.dmg) * (a.c ? 1 + b.skill : 1))}<span class="dn"> daño</span>`, cls = k === 'filo' && S.soul >= a.c ? 's' : a.heal ? 'h' : a.c ? 'k' : '';
    return `<button data-k="${k}" class="${cls}" style="--x:${i < 3 ? -60 : 60}px;animation-delay:${i % 3 * 45}ms" ${canUse(S, k) ? '' : 'disabled'}><span>${a.n}</span><small>${d} ${n ? `<span aria-label="${n} toques">${'<u></u>'.repeat(n)}</span>` : ''}</small><span class="co">${a.heal ? S.uses : a.c ? '−' + a.c : '+' + (n > 1 ? 2 : 1)}<em>${a.heal ? 'usos' : 'alma'}</em></span></button>`
  }).join('');
  return new Promise(ok => choose = ok);
}
const act = k => { if (choose && !stopped() && !tuning() && canUse(S, k)) { buzz('toque'); snd('golpe_aire', .7); snd('ui_aceptar', .5); const c = choose; choose = null; c(k) } };
$('acts').onclick = e => { const b = e.target.closest('button'); if (b) act(b.dataset.k) };
function show(id, html, c) { const d = document.createElement('div'); d.id = id; if (c) d.style.setProperty('--c', c); d.innerHTML = html; $('fx').replaceChildren(d); return () => d.remove() }
async function cutin(k, n, c) { snd('super_activacion'); buzz('super'); if (k === 'delta') snd('delta_super', 1); const off = show('cut', `<img src="img/${k}_cutin.webp" alt=""><b>${n}</b>`, c); await wait(1050); off(); flash = .7 }
// Acerca la cámara dejando el pecho del personaje en el punto (tx, ty) de la pantalla
const aim = (i, z, tx, ty, ms = 260) => { if (calm) return; const x = px(i) / W, y = (py(i) - 130 * scale()) / H, f = (p, t) => Math.max(0, Math.min(1, (t - p * z) / (1 - z))); move(cam, 'z', z, ms); move(cam, 'x', f(x, tx), ms); move(cam, 'y', f(y, ty), ms) };
const focus = (i, z = 1.14) => { if (calm) return; if (i == null || z <= 1) { move(cam, 'z', 1, 260); return } const x = px(i) / W, y = (py(i) - 130 * scale()) / H; aim(i, z, x + (.5 - x) * .25, y + (.48 - y) * .2) };
const heroCam = () => W > H ? aim(0, 1.45, .6, .54, 340) : aim(0, 1.28, .27, .43, 340);
const foeCam = i => W > H ? aim(i, 1.4, .72, .46, 260) : aim(i, 1.35, .62, H < 700 ? .31 : .36, 260);
const splash = (n, heal) => { show('spl', n).c = 0; const d = $('spl'); if (heal) d.className = 'h' };

async function myTurn(t) {
  hud(); sigOn = 1; let k;
  for (; ;) { heroCam(); k = await menu(); alive(t); if (ACTS[k].heal) break; foeCam(1); const i = await aimAt(ACTS[k]); alive(t); if (i) break }
  const a = ACTS[k]; front = 0;
  // Al elegir, la cámara entra a Delta y cruza el nombre del ataque
  mode(''); if (!a.cut) { splash(a.n, a.heal); W > H ? aim(0, 2.3, .4, .5, 200) : aim(0, 2.25, .42, .5, 200); if (FX) FX.flash(px(0), py(0) + 12, 150 * scale(), [.4, .8, 1.6], 200, 420); await wait(480); alive(t); $('fx').replaceChildren() } sigOn = 0;
  if (a.heal) { focus(0, 1.3); sigOn = 1; const h = breathe(S); once(P[0], 'victoria', 3, 5, 150); pop(0, '+' + h, '#7be08a'); snd('super_lista'); hud(); await wait(750); alive(t); sigOn = 0; focus(null); return }
  S.soul -= a.c; hud(); if (a.cut) { sigOn = 1; await cutin('delta', a.n, '#3da9ff'); alive(t) }
  sigOn = a.cut ? 1 : 0; focus(1, 1.32); snd('golpe_aire', .5); await move(P[0], 'ox', dash(k === 'estocada' ? 215 : k === 'pomo' ? 125 : 150), 240); alive(t);
  let full = 1;
  for (let i = 0; i < a.hits.length && S.ehp > 0 && full; i++) {
    const h = { ...a.hits[i], no: i + 1, of: a.hits.length }, ok = await cue(1, 0, a.an, h, i ? Math.max(0, h.f - 1) : 0); alive(t); ring = null; if (!train) { R.all++; R.ok += ok }
    buzz(!ok ? 'fallo' : i + 1 === h.of && h.of > 1 ? 'combo' : 'golpe'); const r = strike(S, k, ok); if (!ok) full = 0; P[0].a = { an: h.an || a.an, at: T, fr: () => h.f };
    once(P[1], 'golpe', 1, 6, 65); P[1].hit = T; spark(1, 'delta', ok ? 1.35 : .85); pop(1, r.d, r.crit ? '#ff5d6c' : ok ? '#ffc94d' : '#fff', ok || r.crit ? 54 : 38);
    if (r.crit) pop(1, '¡Crítico!', '#ff5d6c', 28); if (ok) { pop(0, i + 1 < h.of ? `${i + 1}` : h.of > 1 ? '¡Combo completo!' : '¡Perfecto!', '#ffc94d', i + 1 < h.of ? 40 : 32); jolt(i + 1 < h.of ? 8 : 18); if (i + 1 === h.of && h.of > 1) slow(.18, 110) } else { jolt(4); if (i + 1 < h.of) pop(0, 'Combo cortado', '#b4c2ec', 26) } if (r.heal) pop(0, '+' + r.heal, '#7be08a', 28);
    snd(a.cut ? 'super_impacto' : ok ? 'golpe_fuerte' : 'golpe_ligero'); if (train) S.ehp = Math.max(S.ehp, 1); hud(); await wait(i + 1 < h.of && ok ? 40 : 170); alive(t);
  }
  sigOn = 0; gainSoul(S, k, full); hud();
  once(P[0], a.an, a.hits.at(-1).f, 7, 65); await wait(130); focus(null, 1); await move(P[0], 'ox', 0, 280); alive(t); idle(P[0]);
}
let seen = 0, turn = 0;
async function foeTurn(t) {
  const b = burnTick(S); if (b) { pop(1, b, '#4dc3ff', 34); hud(); await wait(420); alive(t); if (S.ehp <= 0) return }
  const m = S.next; front = 1; big(m.n, 'w f'); if (m.hits.some(h => h.u)) buzz('aviso'); await wait(280); alive(t);
  if (m.hits.some(h => h.u) && !seen) { seen = 1; const o = show('ban', '¡Ataque imparable!<small>No se puede cubrir. Cuando el anillo rojo se cierre, desliza el dedo hacia donde apunta la flecha, o usa los botones o las flechas del teclado.</small>'); await wait(3600); o(); alive(t) }
  if (m.cut) { await cutin(S.F.k, m.n, S.F.ki); alive(t) }
  focus(0, m.far ? 1.08 : 1.34); if (!m.far) { snd('golpe_aire', .5); await move(P[1], 'ox', dash(165), 240) } alive(t);
  let all = 1;
  for (let i = 0; i < m.hits.length && S.hp > 0 && S.ehp > 0; i++) {
    const h = { ...m.hits[i], no: i + 1, of: m.hits.length }; orb = m.orb;
    const ok = await cue(0, 1, m.an, h, i ? Math.max(0, h.f - 1) : 0); alive(t); ring = orb = null; if (!train) { R.all++; R.ok += ok }
    if (!ok) all = 0; buzz(ok ? h.u ? 'esquiva' : 'defensa' : h.u ? 'imparable' : 'dano'); const r = hurt(S, m, h, ok, train ? 0 : R.lv); P[1].a = { an: m.an, at: T, fr: () => h.f };
    if (ok && h.u) { pop(0, '¡Esquivado!', '#7be08a', 34) }
    else if (ok) { spark(0, 'parry', 1.1); if (r.total) { pop(0, 0, '#fff', 34); pop(0, '¡Bloqueo total!', '#ff8ad8', 34); snd('super_lista'); flash = .25; if (FX) FX.wave(px(0), py(0) - 130 * scale(), 1.3) } else { pop(0, r.d, '#4dc3ff', 34); pop(0, `¡Perfecto! −${Math.round((PERFECT_DEF + S.b.def) * 100)}%`, '#ffc94d', 28) } snd('parry'); jolt(5) }
    else { P[0].mx = P[0].my = 0; once(P[0], 'golpe', 1, 6, 70); P[0].hit = T; spark(0, S.F.k, 1.1); pop(0, r.d, '#ff5d6c', 50); snd('golpe_fuerte', .7); jolt(14) }
    if (r.counter) { P[1].hit = T; spark(1, 'delta', .8); pop(1, r.counter, '#ffc94d', 40) } if (r.heal) pop(0, '+' + r.heal, '#7be08a', 28); if (r.leech) pop(1, '+' + r.leech, '#c58bff', 30);
    if (train) { S.hp = S.max; S.ehp = Math.max(1, S.ehp) } hud(); await wait(h.u ? 300 : i + 1 < h.of ? 50 : 170); alive(t);
  }
  if (all) { guardSoul(S); hud(); if (m.hits.length > 1) { buzz('completa'); pop(0, '¡Defensa completa!', '#ffc94d', 28) } }
  if (S.ehp > 0) { once(P[1], m.an, m.hits.at(-1).f, SPR[S.F.k][m.an][2] - 1, 60); await wait(140) } focus(null, 1); await move(P[1], 'ox', 0, 280); alive(t); if (S.ehp > 0) idle(P[1]);
}
arena.pic = pic;
// Pelea suelta en el escenario nuevo
const CALLE = { ...FOES[2], st: 'calle', place: 'La esquina de Zero', hp: 220, tip: 'Pelea de prueba en el escenario nuevo.' };
const rival = () => train ? FOES[0] : R.solo ? CALLE : FOES[R.at];
const MOTE = { calle: ['#8fb4ff', .2], forja: ['#4dffb0', -.03], concierto: ['#ff9be8', -.018], parque: ['#ffb7dc', .035], azotea: ['#ffb066', -.025] };
// En el entrenamiento los ataques salen en orden, para practicar todos
const think = () => train ? S.next = S.F.moves[turn++ % S.F.moves.length] : plan(S);
async function fight() {
  turn = 0; sigOn = sigA = 0; rate = 1; rateT = 0; prev = [{}, {}]; FX?.clear(); const t = ++token, F = rival(); ring = orb = choose = target = null; mode(''); tweens.length = waits.length = 0; FXS = []; POP = []; cam = { z: 1, x: .5, y: .5 }; shake = flash = 0;
  S = newFight(train ? newRun(0) : R, F); P = []; $('fx').replaceChildren(); go('fight'); await preload(F); if (t !== token) return;
  P = [{ k: 'delta', ox: -260, mx: 0, my: 0, hit: -999, tr: [] }, { k: F.k, ox: -260, mx: 0, my: 0, hit: -999, tr: [] }]; P.forEach(idle); const [c, v] = MOTE[F.st]; motes = calm ? [] : Array.from({ length: 26 }, () => ({ x: Math.random() * 100, y: Math.random() * 900, v: v * (.5 + Math.random()), p: Math.random() * 7, s: 2 + Math.random() * 4, c })); fit(); music(F.st === 'calle' ? 'azotea' : F.st);
  try {
    think(); hud(); big(F.place, 'w'); move(P[0], 'ox', 0, 520); await move(P[1], 'ox', 0, 520); alive(t);
    const off = show('ban', train ? 'Entrenamiento<small>Toca cuando el anillo grande llegue al pequeño.</small>' : `${F.boss ? 'Jefa final: ' : ''}${F.n}<small>${F.tip}</small>`); snd('delta_inicio', 1); await wait(1500); off(); alive(t);
    let before = '';
    for (; ;) {
      const who = takeTurn(S); hud(); if (who === before) { pop(who === 'd' ? 0 : 1, '¡Turno extra!', who === 'd' ? '#5ff0d8' : '#ff8a9c', 34); snd('super_lista', .6); await wait(420); alive(t) } before = who;
      if (who === 'd') { await myTurn(t); if (train && S.ehp < 30) S.ehp = S.emax; if (S.ehp <= 0) break; await wait(160); alive(t); continue }
      await foeTurn(t); if (S.hp <= 0 || S.ehp <= 0) break;
      think(); hud(); await wait(160); alive(t);
      if (S.next === F.sup) { const o = show('ban', `${F.sup.n}<small>${F.sup.hits.length} golpes seguidos y el último es imparable. ¡Prepárate!</small>`); await wait(1300); o(); alive(t) }
    }
    const won = S.ehp <= 0; ring = null; big(won ? '¡Victoria!' : 'Derrota', 'w'); snd('ko'); buzz('ko'); flash = .5; slow(.22, 900); if (FX) { FX.wave(px(won ? 1 : 0), py(won ? 1 : 0) - 90 * scale(), 1.5); FX.sparks(px(won ? 1 : 0), py(won ? 1 : 0), 110 * scale(), 60, won ? [.6, 1.6, 4.5] : [4, .7, .7], won ? 1 : -1, 1.5) } once(P[won ? 1 : 0], 'ko', 0, 7, 95, 1); focus(won ? 1 : 0, 1.2); await wait(900); alive(t);
    focus(null, 1); if (won) { once(P[0], 'victoria', 0, 7, 130, 1); snd('delta_victoria', 1) } await wait(1700); alive(t);
    if (R.solo) return end(won);
    if (!won) { if (--R.lives <= 0) return end(false); R.hp = build(R).hp; toHub(); R.left = 0; R.retry = 1; return camp() }
    rest(R, S); if (R.at === FOES.length - 1) return end(true);
    R.at++; R.step = 'up'; R.ofs = offer(R); camp();
  } catch (e) { if (e !== 'fin') throw e }
}

// ---- campamento: armar el build
const ICO = { contra: '<path d="M12 2l9 3v7c0 5-4 8-9 10-5-2-9-5-9-10V5z"/>', critico: '<path d="M21 2l-1 5L9 18l-3-3L17 4zM3 15l6 6-2 1-2-2-2 2-1-1 2-2-2-2z"/>', alma: '<path d="M13 1c1 5 7 7 7 14a8 8 0 01-16 0c0-3 1-5 3-7 0 3 1 4 2 4 2 0 1-6 4-11z"/>', ritmo: '<path d="M14 1L4 14h6l-2 9 12-14h-7z"/>', suerte: '<path d="M12 1l3.2 7.2L23 9l-5.800 5.200L19 22l-7-4-7 4 1.800-7.800L1 9l7.800-.8z"/>', vida: '<path d="M12 21C5 15 2 12 2 8a5 5 0 0110-2 5 5 0 0110 2c0 4-3 7-10 13z"/>' };
const ico = p => `<svg viewBox="0 0 24 24" fill="currentColor">${ICO[p]}</svg>`, SLOT = { arma: 'Elige tu espada', armadura: 'Elige tu armadura', reliquia: 'Elige tu reliquia' }, DROP = [null, 'armadura', 'reliquia', null];
const dots = () => `<div id="dots">${FOES.map((f, i) => `<img src="img/${f.k}_cara.webp" alt="${f.n}" class="${i === R.at ? 'at' : i > R.at ? 'to' : ''}" style="--c:${f.ki}">`).join('')}${hearts()}</div>`;
function ops(title, sub, list, pick) {
  $('ci').innerHTML = `${dots()}<div><h2>${title}</h2><p class="sub">${sub}</p></div><div class="ops">${list.map((u, i) => `<button data-i="${i}" style="--c:${PATHS[u.p].c};animation-delay:${i * 70}ms"><i class="ic">${ico(u.p)}</i><b>${u.n}</b><em>${PATHS[u.p].n}${R.ups[u.k] && u.max ? `, nivel ${R.ups[u.k] + 1}` : ''}</em><span>${u.x}</span></button>`).join('')}</div>${pills()}`;
  $('ci').querySelector('.ops').onclick = e => { const b = e.target.closest('button'); if (!b) return; snd('super_lista'); pick(list[b.dataset.i]) };
}
function pills() {
  const all = [...Object.entries(R.gear).map(([s, k]) => GEAR[s].find(g => g.k === k)), ...UPS.filter(u => R.ups[u.k])]; if (!all.length) return '';
  return `<div class="box"><h3>Tu build</h3><div class="pills">${all.map(u => `<span class="pill" style="--c:${PATHS[u.p].c}"><i>${ico(u.p)}</i>${u.n}${R.ups[u.k] > 1 && u.max ? ' ×' + R.ups[u.k] : ''}</span>`).join('')}</div></div>`;
}
function camp() {
  go('camp'); music('menu'); $('ci').scrollTop = 0; const st = R.step;
  if (st === 'arma' || st === 'gear') { const s = st === 'arma' ? 'arma' : DROP[R.at]; return ops(SLOT[s], st === 'arma' ? 'Marca el estilo con el que empieza Delta.' : 'La llevas puesta el resto de la partida.', GEAR[s], g => { change(R, () => R.gear[s] = g.k); toHub(); camp() }) }
  if (st === 'up') return ops('Elige una mejora', `Venciste a ${FOES[R.at - 1].n} y recuperaste parte de tu vida.`, R.ofs.map(k => UPS.find(u => u.k === k)), u => { change(R, () => R.ups[u.k] = (R.ups[u.k] || 0) + 1); if (DROP[R.at]) R.step = 'gear'; else toHub(); camp() });
  hub();
}
const toHub = () => { R.step = 'hub'; R.retry = 0; R.left = R.at ? POINTS : 0; R.was = { ...R.pts }; R.hp0 = R.hp };
function hub() {
  const F = FOES[R.at], b = build(R);
  $('ci').innerHTML = `${dots()}${R.retry ? `<div><h2>${F.n} te venció</h2><p class="sub">Pierdes una vida, pero conservas tu build y vuelves con la vida llena.</p></div>` : ''}<div class="cols"><div class="box"><h3>${R.at && !R.retry ? `Puntos por repartir: ${R.left}` : 'Delta'}</h3>${Object.entries(STATS).map(([k, s]) => `<div class="st"><p><strong>${s.n}</strong>${s.x}${R.at ? ' por punto' : ''}</p><span class="num">${R.pts[k]}</span><button data-k="${k}" data-d="-1" aria-label="Quitar ${s.n}" ${R.pts[k] > R.was[k] ? '' : 'disabled'}>−</button><button data-k="${k}" data-d="1" aria-label="Sumar ${s.n}" ${R.left ? '' : 'disabled'}>+</button></div>`).join('')}<p style="margin-top:8px">Vida ${R.hp} de ${b.hp} · Agilidad ${b.ag} contra ${F.ag} de ${F.n}<br>Crítico ${Math.round(b.crit * 100)}% · Bloqueo total ${Math.round(b.zero * 100)}%</p></div>
  <div style="display:grid;gap:14px"><div class="box foe" style="--c:${F.ki}"><img src="img/${F.k}_cara.webp" alt=""><div><h3 style="margin:0">${F.boss ? 'Jefa final: ' : 'Sigue: '}${F.n}</h3><p>${F.who}. ${F.tip}</p></div></div>${pills()}<button class="go" id="bGo" ${R.left ? 'disabled' : ''}>${R.left ? 'Reparte tus puntos' : R.retry ? 'Revancha' : 'Pelear'}</button></div></div>`;
  $('ci').onclick = e => {
    const x = e.target.closest('[data-d]'); if (x && !x.disabled) { const d = +x.dataset.d; R.pts[x.dataset.k] += d; R.left -= d; R.hp = Math.min(build(R).hp, R.hp0 + 10 * (R.pts.vida - R.was.vida)); snd('ui_mover'); const top = $('ci').scrollTop; hub(); $('ci').scrollTop = top }
    if (e.target.id === 'bGo' && !R.left) { $('ci').onclick = null; snd('ui_aceptar'); fight() }
  };
}
function end(won) {
  const acc = R.all ? Math.round(R.ok / R.all * 100) : 0;
  if (won && !R.solo) { mem.best.push({ ms: Math.round(R.ms), lv: R.lv, acc }); mem.best.sort((a, b) => b.lv - a.lv || a.ms - b.ms); mem.best = mem.best.slice(0, 5); save() }
  const F = rival(), k = won ? 'delta_vic' : 'delta_cara'; go('camp'); music('menu');
  $('ci').innerHTML = `<div id="end" style="display:grid;gap:14px;--c:${won ? '#3da9ff' : F.ki}">${won ? `<div class="pic"><img src="img/${k}.webp" alt=""></div>` : ''}<div><h2>${won ? `¡Venciste a ${F.n}!` : R.solo ? `${F.n} te venció` : `${F.n} te quitó la última vida`}</h2><p class="sub">${R.solo ? 'Esta fue la pelea de prueba en La esquina de Zero.' : won ? 'Terminaste el demo. Prueba otro camino o sube la dificultad.' : `Llegaste a la pelea ${R.at + 1} de ${FOES.length}. ${acc < 50 ? 'Prueba Entrenar para agarrar el ritmo.' : 'Prueba otra combinación de mejoras.'}`}</p></div><div class="sum"><div><b>${acc}%</b>a tiempo</div><div><b>${clockTxt(R.ms)}</b>en combate</div><div><b>${won && !R.solo ? R.lives : LEVELS[R.lv].n}</b>${won && !R.solo ? R.lives === 1 ? 'vida restante' : 'vidas restantes' : 'dificultad'}</div></div>${pills()}<button class="go" id="bAgain">${R.solo ? 'Pelear otra vez' : 'Jugar otra vez'}</button><button id="bMenu">Volver al menú</button></div>`;
  $('ci').scrollTop = 0; R.step = 'end'; { const again = R.solo ? solo : start; $('bAgain').onclick = () => { snd('ui_aceptar'); again() } }; $('bMenu').onclick = () => { snd('ui_aceptar'); R = null; go('title') };
}

// ---- menú y navegación
function go(s) { scr = s; $('dev').hidden = true; for (const k of ['title', 'fight', 'camp']) $(k).hidden = k !== s; $('ci').onclick = null; if (s === 'title') { token++; train = false; music('menu'); menuTxt() } if (s === 'fight') fit() }
function menuTxt() { document.querySelectorAll('[data-l]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.l === mem.lv)); const b = mem.best[0]; $('rec').textContent = b ? `Tu récord: ${clockTxt(b.ms)} en ${LEVELS[b.lv].n}, ${b.acc}% a tiempo` : 'Toca justo al impacto: pegas más y te pegan menos.'; $('bSnd').textContent = mem.mute ? 'Activar sonido' : 'Quitar sonido' }
function solo() { train = false; R = newRun(mem.lv); R.solo = 1; R.lives = 1; R.gear = { arma: 'celeste', armadura: 'forrada' }; R.ups = { reserva: 1, llama: 1 }; R.hp = build(R).hp; R.step = 'hub'; fight() }
function start() { train = false; R = newRun(mem.lv); camp() }
document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { mem.lv = +b.dataset.l; save(); menuTxt(); snd('ui_mover') });
$('bPlay').onclick = () => { snd('ui_aceptar'); start() }; $('bCalle').onclick = () => { snd('ui_aceptar'); solo() }; $('bTrain').onclick = () => { snd('ui_aceptar'); train = true; R = null; fight() };
$('bHelp').onclick = $('bH2').onclick = () => { $('pause').close(); $('help').showModal() };
document.querySelectorAll('[data-x]').forEach(b => b.onclick = () => b.closest('dialog').close());
$('bPause').onclick = () => { menuTxt(); $('pause').showModal() }; $('bExit').onclick = () => { $('pause').close(); R = null; go('title') };
$('bSnd').onclick = () => { mem.mute = !mem.mute; save(); menuTxt(); music() };
document.addEventListener('visibilitychange', () => { if (document.hidden) mus?.pause(); else mus?.play().catch(() => { }) });
let sw = null;
$('fight').addEventListener('pointerdown', e => {
  if (e.target.closest('.hud button,#acts,#sel,.aim,#dev')) return; const b = e.target.closest('[data-m]'); if (b) return dodge(b.dataset.m, e);
  sw = { x: e.clientX, y: e.clientY }; press(e);
});
addEventListener('pointermove', e => { if (!sw) return; const x = e.clientX - sw.x, y = e.clientY - sw.y; if (Math.hypot(x, y) < 24) return; sw = null; dodge(Math.abs(x) > Math.abs(y) ? x < 0 ? 'l' : 'r' : y < 0 ? 'u' : 'd', e) });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => sw = null);
const KEYS = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd' };
addEventListener('keydown', e => {
  if (e.repeat || scr !== 'fight' || document.querySelector('dialog[open]')) return;
  if (target) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); return pick(document.activeElement?.closest('#sel') ? 0 : +(document.activeElement?.dataset?.i || foes()[0])) } if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); return pick(0) } if (/^Arrow/.test(e.key)) { e.preventDefault(); const L = [...$('aims').children], n = L.indexOf(document.activeElement); return L[(n + 1) % L.length].focus() } }
  if (choose && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); const L = [...$('acts').children], n = L.indexOf(document.activeElement), g = L[(n + 3) % 6]; if (n >= 0 && !g.disabled) { g.focus(); snd('ui_mover') } return }
  if (choose && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); const L = [...document.querySelectorAll('#acts button:not(:disabled)')], n = L.indexOf(document.activeElement); L[(n + (e.key === 'ArrowDown' ? 1 : n < 0 ? 0 : -1) + L.length) % L.length].focus(); return snd('ui_mover') }
  if (e.key.toLowerCase() === 'l') return $('bLuz').click();
  const m = KEYS[e.key.length > 1 ? e.key : e.key.toLowerCase()]; if (m) { e.preventDefault(); return dodge(m, e) }
  if (e.key === ' ' || e.key === 'Enter') { if (ring) { e.preventDefault(); press(e) } } else if (e.key === 'Escape') { e.preventDefault(); $('bPause').click() } else { const k = ORDER[+e.key - 1]; if (k) act(k) }
});
// Panel de desarrollo: oscuridad del ambiente y fuerza de las luces
const devTxt = () => { for (const k of ['osc', 'luc']) { $(k).value = mem[k]; $(k + 'V').textContent = mem[k] } };
for (const k of ['osc', 'luc']) $(k).oninput = () => { mem[k] = +$(k).value; $(k + 'V').textContent = mem[k]; save() };
$('bDev').onclick = () => { $('dev').hidden = !$('dev').hidden; if (!mem.luz && FX) { mem.luz = true; save(); luzTxt() } devTxt() };
$('devX').onclick = () => { $('dev').hidden = true }; $('devR').onclick = () => { mem.osc = mem.luc = 50; save(); devTxt() }; devTxt(); $('bDev').hidden = !FX;
const vibTxt = () => { $('bVib').hidden = !canVib; $('bVib').textContent = mem.vib ? 'Quitar vibración' : 'Activar vibración' };
$('bVib').onclick = () => { mem.vib = !mem.vib; save(); vibTxt(); buzz('combo') }; vibTxt();
const luzTxt = () => { $('bLuz').textContent = mem.luz && FX ? 'Luces: nuevas' : 'Luces: anteriores'; $('bLuz').hidden = !FX };
$('bLuz').onclick = () => { mem.luz = !mem.luz; save(); luzTxt(); snd('ui_mover') }; luzTxt();
addEventListener('resize', fit); new ResizeObserver(fit).observe(cv);

const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ R: R && JSON.parse(JSON.stringify(R)), scr }));
const boot = d => { if (d?.R && d.scr !== 'title' && d.R.step !== 'end') { R = d.R; if (d.scr === 'fight') fight(); else camp() } else go('title'); requestAnimationFrame(ts => { last = ts; tick(ts) }) };
hot?.ready ? hot.ready(boot) : boot(hot?.data);
window.__d = { get S() { return S }, get R() { return R }, get ring() { return ring }, get T() { return T }, get menu() { return !!choose }, get real() { return real }, get q() { return FX?.quality }, fx: !!FX, lock() { FX.lock = 1 }, soul: () => { S.soul = 6 }, press: () => press(), dodge: d => dodge(d), act, pick, get aim() { return !!target } };
}
