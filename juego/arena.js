// Escenarios vistos desde arriba, dibujados pixel por pixel. Devuelve { cv, lights } en baja resolución.
// (u, v) son casillas del piso: u crece hacia abajo a la derecha, v hacia abajo a la izquierda. z es altura en pixeles.
const TW = 20;
// Calle: escena 3D ya convertida a pixel art. Trae color, altura, orientación y sombra de luna por pixel
function calle(w, h, cx, cy, pic) {
  const cut = n => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(pic('calle_' + n), cx - 720, cy - 460); return c }, lights = [];
  const L = (u, v, z, kind, rgb, k, r, halo) => lights.push({ u, v, z, x: cx + (u - v) * TW, y: cy + (u + v) * TW / 2 - z, kind, rgb, k, r, halo, c: rgb.map(q => q * 255 | 0).join() });
  L(18, 33, 1130, 'sol', [.5, .64, 1], .95, 6500, 0);
  const lamp = [1, .7, .36], pink = [1, .16, .6], cyan = [.16, .75, 1];
  L(-2.7, 4, 150, 'antorcha', lamp, 1.55, 290, 56); L(4.2, -2.7, 150, 'antorcha', lamp, 1.55, 290, 56); L(-2.6, -2.6, 150, 'antorcha', lamp, .9, 260, 46);
  L(-4.2, -1.4, 104, 'cristal', pink, 1.15, 210, 70); L(-1.4, -4.2, 104, 'cristal', cyan, 1.05, 210, 70); L(-4.6, -4.8, 26, 'cristal', [.2, .7, 1], 1, 130, 46);
  L(-4.3, .2, 40, 'cristal', [1, .66, .3], .5, 160, 0); L(.6, -4.3, 40, 'cristal', [1, .7, .36], .45, 160, 0); L(6.9, -4.6, 24, 'cristal', [.2, .7, 1], .9, 130, 40);
  return { cv: cut('b'), raw: cut('a'), data: cut('d'), nm: cut('n'), lights, cx, cy, amb: [.13, .15, .34], wet: 1.7, pre: 1 };
}
function arena(theme, w, h, cx, cy) {
  if (theme === 'calle') return calle(w, h, cx, cy, arena.pic);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
  const im = g.createImageData(w, h), px = new Uint32Array(im.data.buffer), lights = [];
  // Datos para la iluminación: altura, orientación de la cara (0 piso, 1 izquierda, 2 derecha, 3 objeto) y brillo propio
  const dm = g.createImageData(w, h), dp = new Uint32Array(dm.data.buffer); dp.fill(0xff00ff00); let foot = 0, flat = false; // flat: fondo lejano, no recibe luz
  const GLOW = new Map([[0x43e89a, 1], [0x1f8a5c, .5], [0xd9ff8a, 1], [0x4be36a, .9], [0x35c45c, .8], [0xffe9b0, 1], [0xffb347, 1], [0xf0702c, .9], [0x9dffc9, .5], [0x26b877, .35], [0xff6fd8, 1], [0x2fe6f2, 1], [0xff5fd0, 1], [0x35e0ee, .8], [0x9df6ff, .9], [0x2bc3e8, .55], [0x4a7df0, .55], [0xffc94d, .8], [0xff4fae, 1], [0x37d8ff, 1], [0xfff6c8, 1], [0xffd86e, .6], [0xf0a83c, .5]]);
  const abgr = c => 0xff000000 | (c & 255) << 16 | c & 0xff00 | c >> 16 & 255;
  const put = (x, y, c, z, n = 3) => { x |= 0; y |= 0; if (c >= 0 && x >= 0 && y >= 0 && x < w && y < h) { const k = y * w + x; px[k] = abgr(c); dp[k] = (0xff000000 | (GLOW.get(c) || 0) * 255 << 16 | Math.round((flat ? 4 : n) * 63.75) << 8 | Math.max(0, Math.min(255, z ?? foot - y))) >>> 0 } };
  const mix = (a, b, t) => { const f = s => Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s; return f(16) | f(8) | f(0) };
  const lit = (c, t) => t < 0 ? mix(c, 0x080a1c, -t) : mix(c, 0xffffff, t);
  const rnd = (a, b = 0) => { let n = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296 };
  const sx = (u, v) => cx + (u - v) * TW, sy = (u, v, z = 0) => cy + (u + v) * TW / 2 - z;
  const call = (f, a, b) => typeof f === 'function' ? f(a, b) : f;
  // Cara que mira abajo a la derecha (u fijo) y abajo a la izquierda (v fijo)
  const faceR = (u, v, len, z, hh, f) => { const X = sx(u, v), Y = sy(u, v, z); for (let i = 0; i < len * TW; i++) for (let k = 0; k < hh; k++) put(X - i - 1, Y + (i >> 1) - k, call(f, i, k), z + k, 2) };
  const faceL = (u, v, len, z, hh, f) => { const X = sx(u, v), Y = sy(u, v, z); for (let i = 0; i < len * TW; i++) for (let k = 0; k < hh; k++) put(X + i, Y + (i >> 1) - k, call(f, i, k), z + k, 1) };
  const top = (u, v, du, dv, z, f) => {
    const y0 = Math.max(0, sy(u, v, z) | 0), y1 = Math.min(h, sy(u + du, v + dv, z) + 1), x0 = Math.max(0, sx(u, v + dv) | 0), x1 = Math.min(w, sx(u + du, v) + 1);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const a = (x + .5 - cx) / TW, b = (y + .5 + z - cy) / (TW / 2), U = (a + b) / 2, V = (b - a) / 2; if (U >= u && U < u + du && V >= v && V < v + dv) put(x, y, call(f, U, V), z, 0) }
  };
  const box = (u, v, du, dv, z, hh, c, l = lit(c, -.3), r = lit(c, -.5)) => { top(u, v, du, dv, z + hh, c); faceL(u, v + dv, du, z, hh, l); faceR(u + du, v, dv, z, hh, r) };
  const blob = (x, y, r, cs, seed = 1) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j * 1.15) + rnd(i >> 1, (j >> 1) + seed * 31) * r * .28; if (d < r) put(x + i, y + j, cs[Math.max(0, Math.min(cs.length - 1, ((j + i * .5) / r + 1) / 2 * cs.length + rnd(i, j + seed) * .9 - .4 | 0))]) } };
  const shade = (u, v, r) => { const X = sx(u, v), Y = sy(u, v); for (let j = -r / 2 | 0; j <= r / 2; j++) for (let i = -r; i <= r; i++) if (i * i + 4 * j * j < r * r) { const x = X + i | 0, y = Y + j | 0; if (x >= 0 && y >= 0 && x < w && y < h) { const p = px[y * w + x]; px[y * w + x] = abgr(lit((p & 255) << 16 | p & 0xff00 | p >> 16 & 255, -.45)) } } };
  const light = (u, v, z, r, c, o) => { const q = c.split(',').map(Number), m = Math.max(...q); lights.push({ x: sx(u, v), y: sy(u, v, z), r, c, u, v, z, kind: 'cristal', rgb: q.map(x => (x / m) ** 1.6), k: 1.2, halo: r, ...o }) };
  let amb = [.2, .18, .36], wet = 1;
  // Baldosas con junta, tono propio por pieza y desgaste
  const slabs = (n, c, joint, wear = .1) => (U, V) => { const a = Math.floor(U * n), b = Math.floor(V * n), e = Math.min(U * n - a, V * n - b); return e < .07 * n ? joint : lit(c, (rnd(a, b) - .5) * wear * 2 + (rnd(U * 40, V * 40) > .94 ? -.12 : 0) + (e < .13 * n ? .09 : 0)) };
  const brick = (c, joint) => (i, k) => { const r = k / 8 | 0, j = i + (r % 2) * 8; return k % 8 === 0 || j % 16 === 0 ? joint : lit(c, (rnd(j / 16, r) - .5) * .22 + (k % 8 === 7 ? .1 : 0)) };
  const R = Math.max(4, Math.min(8, Math.round((cy - 58) / TW))), E = -R, F = 18; // borde del fondo
  const span = (a, b, st, f) => { for (let i = a; i < b; i += st) f(i) };
  const ring = (U, V) => { const d = Math.hypot(U, V); return d < 2.6 && d > 2.38 || d < 1.95 && d > 1.85 };

  if (theme === 'forja') {
    px.fill(abgr(0x0b0a17));
    const st = slabs(1, 0x51476b, 0x2a2440, .14);
    top(E, E, F - E, F - E, 0, (U, V) => { if (ring(U, V)) return 0x43e89a; const a = Math.floor(U), b = Math.floor(V), eu = U - a, ev = V - b; if (eu < .09 && rnd(a, b * 5) > .8 || ev < .09 && rnd(a * 7, b) > .8) return rnd(U * 20, V * 20) > .3 ? 0x43e89a : 0x1f8a5c; return st(U, V) });
    const H = 58, wr = brick(0x4a3c58, 0x241c33), wl = brick(0x5d4c6c, 0x2b213c);
    const arch = (base, n) => (i, k) => { const m = i % n - n / 2, a = Math.abs(m); if (k > H - 5) return 0x7c6a8d; if (a < 17 && (k < 28 || a * a + (k - 28) ** 2 < 289)) { const r = Math.abs(m) < 2 && k > 10 && k < 32 || a < 7 && Math.abs(k - 22 - a) < 1.5 || a < 7 && Math.abs(k - 22 + a) < 1.5; return r ? 0x43e89a : k < 5 ? 0x16382f : 0x14202b } if (a < 21 && (k < 28 || a * a + (k - 28) ** 2 < 441)) return 0x87779a; return base(i, k) };
    faceR(E, E, F, 0, H, arch(wr, 80)); faceL(E, E, F, 0, H, arch(wl, 80)); top(E - .5, E - .5, .5, F, H, 0x8d7b9e); top(E - .5, E - .5, F, .5, H, 0x9b89ab);
    // Horno en la esquina
    box(E, E, 2, 2, 0, 46, 0x6d6480); box(E + .3, E + .3, 1.4, 1.4, 46, 34, 0x5a5170);
    faceL(E + .5, E + 2, 1, 4, 22, (i, k) => k + Math.abs(i - 10) * 1.1 > 23 ? -1 : k < 6 + rnd(i, 3) * 9 ? 0xd9ff8a : 0x4be36a); faceR(E + 2, E + .5, 1, 4, 22, (i, k) => k + Math.abs(i - 10) * 1.1 > 23 ? -1 : k < 6 + rnd(i, 5) * 9 ? 0xd9ff8a : 0x35c45c);
    light(E + 2.7, E + 2.7, 17, 250, '90,255,130', { kind: 'horno', rgb: [.32, 1, .42], k: 2.9, halo: 120 });
    span(E + 3.2, 6, 4, i => { for (const [u, v] of [[E + .1, i], [i, E + .1]]) { const f = (a, b) => rnd(a, b) > .4 ? 0xc8ffb0 : 0x57e07a; box(u, v, .3, .3, 30, 5, 0x8a6a3a); foot = sy(u + .15, v + .15); blob(sx(u + .15, v + .15), sy(u + .15, v + .15, 40), 5, [0xffe9b0, 0xffb347, 0xf0702c]); const wl = u < v; light(u + (wl ? .8 : 0), v + (wl ? 0 : .8), 42, 175, '255,170,80', { kind: 'antorcha', rgb: [1, .5, .2], k: 2.3, halo: 60 }) } });
    // Yunque, cajas y cristales
    const crys = (u, v, n) => { shade(u, v, 13); foot = sy(u, v) + 3; for (let i = 0; i < n; i++) { const x = sx(u, v) + (i - n / 2) * 6 + 2, hh = 10 + rnd(i, u * 9 + v) * 14; for (let k = 0; k < hh; k++) { const t = Math.min(4, (hh - k) / 2); for (let a = -t; a < t; a++) put(x + a + k * (i - n / 2) * .1, sy(u, v) - k + (i % 2) * 3, a < 0 ? 0x9dffc9 : 0x26b877) } } light(u + .3, v + .3, 14, 95, '70,255,160', { kind: 'cristal', rgb: [.2, 1, .6], k: .8, halo: 44 }) };
    shade(E + 2.6, -1, 18); box(E + 1.4, -1.6, 1, 1, 0, 12, 0x6b4a32); box(E + 1.2, -1.8, 1.4, 1.2, 12, 9, 0xa9a6bd);
    box(3.4, E + .4, 1.2, 1, 0, 16, 0x8a5c38); box(3.7, E + .6, .7, .7, 16, 11, 0x9d6c43);
    crys(E + 1, 3.4, 3); crys(E + 3.4, E + 1, 3); crys(-4.2, 6.2, 4); crys(6.6, -2.6, 4);
  } else if (theme === 'concierto') {
    amb = [.2, .15, .42]; wet = 1.25; flat = true; px.fill(abgr(0x0d0826)); for (let i = 0; i < w * h / 90; i++) put(rnd(i, 1) * w, rnd(i, 2) * h * .6, [0xffffff, 0x9a6bff, 0x5fd8ff][i % 3]); flat = false;
    const st = slabs(1, 0x2b2358, 0x171038, .1);
    top(E, E, F - E, F - E, 0, (U, V) => { const a = Math.floor(U), b = Math.floor(V), t = rnd(a * 3, b * 7), e = Math.min(U - a, V - b, 1 + a - U, 1 + b - V); return ring(U, V) ? 0xff6fd8 : t > .86 && e > .12 ? mix(t > .93 ? 0xff4fc4 : 0x2fd6e6, 0x2b2358, .35 + e * .5) : st(U, V) });
    faceR(E + .25, E, F, 0, 5, (i, k) => (i / 12 | 0) % 3 ? 0x2fe6f2 : 0xff5fd0); faceL(E, E + .25, F, 0, 5, (i, k) => (i / 12 | 0) % 3 ? 0xff5fd0 : 0x2fe6f2);
    const H = 62, scr = s => (i, k) => { const X = i - 40, Y = k - 34; if (k < 10 || k > 58 || i < 3 || i > 77) return 0x3a3358; const p = Math.atan2(Y, X), d = Math.hypot(X, Y); if (d < 5) return 0xffd75e; if (d < 12 + 5 * Math.cos(p * 5)) return 0xffffff; return ((X + Y * s) / 9 | 0) % 2 ? 0x2bc3e8 : 0x4a7df0 };
    faceR(E, E + 1.6, 4, 0, H, scr(1)); faceL(E + 1.6, E, 4, 0, H, scr(-1)); light(E + 1.2, E + 3.6, 34, 170, '70,190,255', { kind: 'antorcha', k: 2, halo: 70 }); light(E + 3.6, E + 1.2, 34, 170, '255,70,190', { kind: 'antorcha', k: 2, halo: 70 }); light(-3.2, 3.6, 95, 210, '255,90,200', { kind: 'foco', k: 2, halo: 0 }); light(3.8, -3, 95, 210, '80,200,255', { kind: 'foco', k: 2, halo: 0 });
    const spk = (u, v, n = 3) => { shade(u + .6, v + .6, 20); for (let j = 0; j < n; j++) { const cone = c => (i, k) => { const d = Math.hypot(i - 11, k - 10); return d < 2 ? 0x9df6ff : d < 4 ? 0x2a1c48 : d < 7.5 ? c : d < 9 ? 0x35e0ee : i < 1 || k < 1 ? 0x120b26 : 0x33294f }; box(u, v, 1.1, 1.1, j * 21, 21, 0x5b4d86, cone(0x57407f), cone(0x452f6b)) } light(u + 1.4, v + 1.4, 24, 90, '60,220,255', { k: .7, halo: 30 }) };
    spk(E + .2, E + .2, 4); spk(E + .2, E + 6, 3); spk(E + 6, E + .2, 3); spk(E + .2, 5, 2); spk(5, E + .2, 2);
    const flor = (u, v) => { shade(u, v, 13); for (let i = 0; i < 6; i++) { const x = sx(u, v) + (rnd(i, u) - .5) * 24, y = sy(u, v) - rnd(i, v) * 10; foot = sy(u, v) + 4; blob(x, y + 3, 4, [0x5fae6b, 0x2f7a55], i); blob(x, y - 2, 3, [0xffffff, 0xf3d6ff], i); put(x, y - 2, 0xffc94d) } };
    flor(-4.4, 6); flor(6.4, -3); flor(E + 1.6, 3); flor(3, E + 1.6);
  } else if (theme === 'parque') {
    amb = [.3, .32, .46]; wet = .3; flat = true; px.fill(abgr(0x2f86c9)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = Math.sin(x * .09 + y * .5) + Math.sin(y * .33 - x * .05); if (n > 1.5) put(x, y, 0x7cc9ee); else if (n < -1.4) put(x, y, 0x256fb0) } flat = false; lights.push({ x: -400, y: -400, r: 1, c: '255,240,200', u: -5, v: 1.5, z: 300, kind: 'sol', rgb: [1, .84, .6], k: 1.25, halo: 0 }); lights[0].r = 1000;
    const st = slabs(1, 0xc99a8e, 0x9a6d6a, .1);
    faceR(E, E, F, -14, 14, 0x7d6f86); top(E, E, F - E, F - E, 0, (U, V) => { const d = Math.hypot(U, V), p = Math.atan2(V, U); if (d < 2.6) return d > 2.42 ? 0x7c4a3c : d > 1.95 && d < 2.05 ? 0x7c4a3c : d > 1.95 ? 0xe9cf9f : d < 1.05 + .75 * Math.abs(Math.cos(p * 4)) ? (Math.floor(p * 8 / Math.PI + 16) % 2 ? 0xb8694f : 0xf3e2bd) : 0xe3bd8c; const q = rnd(U * 14, V * 14); return q > .985 ? 0xffb3d6 : st(U, V) });
    const hed = (i, k) => k < 3 ? 0x2f6b3a : rnd(i / 3, k / 3) > .82 ? [0xff9fce, 0xffffff, 0xb48cff][i % 3] : lit(0x4f9f4a, (rnd(i, k) - .6) * .3 + k * .01);
    faceR(E + .7, E, F, 0, 13, hed); faceL(E, E + .7, F, 0, 13, (i, k) => { const c = hed(i, k); return lit(c, .08) }); top(E, E, .7, F, 13, (U, V) => hed(V * 30 & 1023, U * 30 + 60)); top(E, E, F, .7, 13, (U, V) => hed(U * 30 & 1023, V * 30 + 60));
    const tree = (u, v, k = 1) => { shade(u, v, 26 * k); const x = sx(u, v), y = sy(u, v); foot = y; for (let j = 0; j < 34 * k; j++) for (let i = -4; i < 4; i++) put(x + i + (j > 20 ? (j - 20) * .2 * Math.sign(i) : 0), y - j, i < -1 ? 0x8a5a45 : 0x5d3a35); const cs = [0xffe3f1, 0xffc0de, 0xff9ac9, 0xe678b0, 0xb85590]; for (const [a, b, r] of [[-15, 40, 15], [15, 42, 15], [0, 34, 14], [-7, 56, 15], [9, 57, 14], [0, 46, 15]]) blob(x + a * k, y - b * k, r * k, cs, a + u * 3) };
    const lamp = (u, v) => { shade(u, v, 8); const x = sx(u, v), y = sy(u, v); foot = y; for (let j = 0; j < 46; j++) for (let i = -1; i < 2; i++) put(x + i, y - j, i < 0 ? 0x5a6088 : 0x2c3154); blob(x, y - 50, 6, [0xfff6c8, 0xffd86e, 0xf0a83c]); for (let i = -6; i < 7; i++) { put(x + i, y - 57, 0x2c3154); put(x + i / 1.6, y - 58, 0x2c3154) } light(u + .4, v + .4, 50, 90, '255,215,120', { k: .5, halo: 34 }) };
    const bench = (u, v, d) => { shade(u + .4, v + .4, 20); d ? (box(u, v, .25, 1.8, 6, 14, 0xb56b3f), box(u, v, .7, 1.8, 5, 3, 0xcf8250)) : (box(u, v, 1.8, .25, 6, 14, 0xb56b3f), box(u, v, 1.8, .7, 5, 3, 0xcf8250)) };
    const pot = (u, v) => { shade(u + .5, v + .5, 18); box(u, v, 1, 1, 0, 12, 0xd9cdb8); foot = sy(u + .5, v + .5); for (let i = 0; i < 5; i++) blob(sx(u + .5, v + .5) + (i - 2) * 6, sy(u + .5, v + .5, 18) + (i % 2) * 4, 7, [0xd9d0ff, 0xa58cf0, 0x6f5cc9], i) };
    lamp(E + 1.2, E + 1.2); bench(E + .9, -2.4, 1); bench(-2.4, E + .9, 0); tree(E + .5, E + 5.1); tree(E + 5.1, E + .5); pot(E + 1, E + 2.2); pot(E + 2.2, E + 1); lamp(E + 1, 3.6); lamp(4, E + 1); tree(-4.6, 7, 1.1); tree(7.4, -3.4, 1.1);
  } else {
    // Azotea: la ciudad queda abajo
    amb = [.36, .24, .42]; wet = 1.3; flat = true; for (let y = 0; y < h; y++) { const t = y / h; for (let x = 0; x < w; x++) put(x, y, mix(0x5b2a6e, 0xff8a4a, Math.max(0, Math.min(1, t * 2.2 + (((x + y) % 2) - .5) * .06)))) }
    for (let i = 0; i < 34; i++) { const s = -9 - (i / 4 | 0) * -.6, side = i % 2, a = E - 5.6 + (i / 34) * 4, b = E - 4 + rnd(i, 4) * 17, u = side ? a : b, v = side ? b : a, hh = 60 + rnd(i, 8) * 78, c = [0x3b2a63, 0x4a3172, 0x2e2354][i % 3], win = (q, k) => q % 6 < 3 && k % 8 < 4 && k < hh - 5 && rnd((q / 6 | 0) + i * 9, k / 8 | 0) > .5 ? [0xffd27a, 0xff9ad8, 0x7fd8ff][rnd(q / 6 | 0, i) * 3 | 0] : lit(c, -.12); box(u, v, 1.8, 1.8, -100, hh, lit(c, .16), win, win) } flat = false; lights.push({ x: -400, y: -400, r: 760, c: '255,150,80', u: -9, v: -4, z: 120, kind: 'sol', rgb: [1, .5, .26], k: 3, halo: 0 });
    faceR(E, E, F, -30, 30, 0x2a2140);
    const st = slabs(1, 0x4a4463, 0x272138, .12);
    top(E, E, F - E, F - E, 0, (U, V) => { const n = Math.sin(U * 1.1 + V * .4) + Math.sin(V * 1.3 - U * .5), c = st(U, V); return ring(U, V) ? 0xffc94d : n + rnd(U * 9, V * 9) * .16 > 1.42 ? mix(c, 0xe0785e, .26 + (rnd(V * 26, 5) > .6 ? .16 : 0)) : c });
    const rail = (i, k) => i % 40 < 4 ? ((k / 5 | 0) % 2 ? 0xffc23d : 0x2a2230) : k > 19 || k === 10 ? 0x8b86a3 : (i + k) % 6 === 0 || (i - k + 60) % 6 === 0 ? 0x5d5878 : -1;
    faceR(E + .2, E, F, 0, 22, rail); faceL(E, E + .2, F, 0, 22, rail);
    const ac = (u, v) => { shade(u + .8, v + .8, 24); const fan = (i, k) => { const d = Math.hypot(i - 15, k - 13); return d < 10 ? (Math.floor(Math.atan2(k - 13, i - 15) * 2.6 + 9) % 2 ? 0x33304a : 0x4c4968) : (k % 4 ? 0x9693ad : 0x77748f) }; box(u, v, 1.5, 1.5, 0, 25, 0xc3c0d6, fan, (i, k) => k % 4 ? 0x716e8a : 0x5a5774) };
    // Tanque de agua en la esquina
    const X = sx(E + 1.4, E + 1.4), Y = sy(E + 1.4, E + 1.4); foot = Y + 6; shade(E + 1.4, E + 1.4, 34); for (const [a, b] of [[-16, -2], [16, -2], [0, 7]]) for (let j = 0; j < 34; j++) for (let i = -1; i < 2; i++) put(X + a + i, Y + b - j, i < 0 ? 0x8d88a5 : 0x4d4866);
    for (let j = 0; j < 38; j++) for (let i = -20; i <= 20; i++) { const yy = Y - 30 - j + Math.sqrt(Math.max(0, 400 - i * i)) * .4; put(X + i, yy, j % 12 === 0 ? 0x55405a : lit(0xa87a72, -.08 - (i + 20) / 60 + (i % 5 === 0 ? -.1 : 0))) } for (let j = 0; j < 12; j++) for (let i = -20 + j * 1.7; i <= 20 - j * 1.7; i++) put(X + i, Y - 68 - j + Math.sqrt(Math.max(0, 400 - i * i)) * .25, i < 0 ? 0xc79a86 : 0x8a5f62);
    ac(E + .8, 1); ac(1.4, E + .8); box(-2.2, E + .8, 1, 1, 0, 14, 0x7c5a80); box(E + .8, -2.4, 1, 1, 0, 14, 0x7c5a80); box(E + .9, -2.3, .7, .7, 14, 10, 0x9a6f95);
    const neon = (u, v, a, c, rgb) => { (a ? faceR : faceL)(u, v, 1.8, 26, 18, (i, k) => i < 2 || i > 33 || k < 2 || k > 15 ? c : (i % 7 < 4 && k > 5 && k < 12) ? 0xffffff : 0x1b1230); light(u + (a ? .8 : 0), v + (a ? 0 : .8), 36, 170, rgb, { kind: 'antorcha', k: 2, halo: 60 }) }; neon(E + .2, 3.4, 1, 0xff4fae, '255,80,180'); neon(3.8, E + .2, 0, 0x37d8ff, '60,215,255');
    ac(-5, 6.4); box(6.4, -3.2, 1.2, 1.2, 0, 16, 0x7c5a80);
  }
  const layer = d => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(d, 0, 0); return c };
  const raw = layer(im), data = dm;
  g.putImageData(im, 0, 0);
  // Luz ambiente y esquinas oscuras
  g.globalCompositeOperation = 'lighter'; for (const l of lights) { const R0 = l.r; l.r = Math.min(85, l.r); const q = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r); q.addColorStop(0, `rgba(${l.c},.34)`); q.addColorStop(1, `rgba(${l.c},0)`); g.fillStyle = q; g.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2); l.r = R0 }
  g.globalCompositeOperation = 'source-over'; const q = g.createRadialGradient(cx, cy, Math.min(w, h) * .35, cx, cy, Math.max(w, h) * .75); q.addColorStop(0, 'rgba(8,8,30,0)'); q.addColorStop(1, 'rgba(8,8,30,.62)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  return { cv, lights, raw, data, cx, cy, amb, wet };
}
