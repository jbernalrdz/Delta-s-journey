// Escenarios pintados en PixelLab, vistos desde arriba. Cada uno tiene dos pinturas: acostada (h) y vertical (v).
// arena() pone el centro de la plaza bajo la pelea y devuelve { cv, raw, data, lights } en baja resolución.
const TW = 20;
const VERDE = [.2, 1, .5], FUEGO = [1, .5, .2], ROSA = [1, .3, .75], CIAN = [.2, .85, 1], ORO = [1, .72, .36], VIOL = [.62, .3, 1];
// c: centro de la plaza en la pintura · borde: puntos donde empieza el piso, de izquierda a derecha
// l: luces de la pintura [x, y, altura, color, fuerza, tipo]. horno y antorcha sueltan brasas; cristal solo alumbra
// amb: luz que reciben los personajes · wet: brillo del piso · sol: luz general que da sombra
const ESC = {
  metro: { pre: 'mt', mus: 'forja', amb: [.3, .32, .4], wet: .35, foco: [[1, .8, .55], [.5, 1, .8]],
    h: { c: [344, 250], borde: [0, 238, 150, 205, 215, 168, 300, 140, 390, 140, 470, 168, 540, 200, 688, 248], l: [[344, 75, 90, VERDE, 1.5, 'horno'], [311, 108, 40, FUEGO, 1.3, 'antorcha'], [377, 108, 40, FUEGO, 1.3, 'antorcha'], [216, 108, 60, FUEGO, .8, 'antorcha'], [472, 108, 60, FUEGO, .8, 'antorcha'], [180, 185, 18, VERDE, .8, 'cristal'], [530, 180, 18, VERDE, .8, 'cristal'], [77, 335, 18, VERDE, .7, 'cristal']] },
    v: { c: [192, 348], borde: [0, 300, 60, 262, 140, 238, 245, 238, 325, 262, 384, 300], l: [[191, 178, 90, VERDE, 1.5, 'horno'], [22, 280, 40, FUEGO, 1.3, 'antorcha'], [362, 280, 40, FUEGO, 1.3, 'antorcha'], [68, 210, 50, FUEGO, .7, 'antorcha'], [138, 176, 60, FUEGO, .6, 'antorcha'], [245, 176, 60, FUEGO, .6, 'antorcha'], [152, 225, 18, VERDE, .9, 'cristal'], [20, 478, 18, VERDE, .7, 'cristal'], [370, 470, 18, VERDE, .7, 'cristal']] } },
  hadas: { pre: 'hd', mus: 'concierto', amb: [.36, .32, .56], wet: .35, sol: [.5, .62, 1, .5], foco: [CIAN, ROSA],
    h: { c: [344, 246], borde: [0, 250, 120, 200, 230, 165, 320, 135, 370, 135, 460, 165, 560, 200, 688, 250], l: [[344, 60, 90, ROSA, 1.5, 'cristal'], [259, 104, 60, CIAN, 1, 'cristal'], [430, 104, 60, CIAN, 1, 'cristal'], [212, 190, 24, ROSA, .8, 'cristal'], [474, 190, 24, CIAN, .9, 'cristal'], [76, 335, 18, CIAN, .7, 'cristal']] },
    v: { c: [192, 352], borde: [0, 290, 90, 255, 190, 215, 290, 255, 384, 290], l: [[192, 130, 90, ROSA, 1.5, 'cristal'], [114, 185, 60, CIAN, 1, 'cristal'], [270, 185, 60, CIAN, 1, 'cristal'], [22, 255, 30, ORO, .7, 'cristal'], [310, 258, 22, CIAN, .8, 'cristal'], [15, 430, 20, CIAN, .7, 'cristal'], [368, 434, 20, CIAN, .7, 'cristal']] } },
  lago: { pre: 'lg', mus: 'parque', amb: [.5, .4, .46], wet: .08, sol: [1, .68, .44, .7], foco: [[1, .7, .5], [1, .6, .7]],
    h: { c: [343, 268], borde: [0, 225, 100, 180, 210, 190, 300, 150, 390, 150, 480, 190, 600, 200, 688, 235], l: [[344, 115, 60, ORO, 1.3, 'cristal'], [312, 152, 30, ORO, .9, 'antorcha'], [378, 152, 30, ORO, .9, 'antorcha'], [140, 190, 24, ORO, .6, 'cristal'], [62, 235, 24, ORO, .6, 'cristal']] },
    v: { c: [191, 354], borde: [0, 300, 70, 268, 150, 222, 235, 222, 315, 268, 384, 300], l: [[191, 180, 60, ORO, 1.4, 'cristal'], [20, 468, 30, ORO, .8, 'cristal'], [361, 468, 30, ORO, .8, 'cristal']] } },
  gotica: { pre: 'gt', mus: 'azotea', amb: [.36, .29, .52], wet: .6, sol: [.62, .46, 1, .8], foco: [[.8, .6, 1], [1, .5, .8]],
    h: { c: [344, 247], borde: [0, 235, 110, 180, 220, 165, 300, 135, 390, 135, 480, 165, 590, 180, 688, 235], l: [[316, 52, 100, VIOL, 1.8, 'cristal'], [250, 105, 60, [1, .3, .9], 1.2, 'cristal'], [442, 105, 60, [1, .3, .9], 1.2, 'cristal'], [304, 102, 44, ORO, .9, 'antorcha'], [382, 102, 44, ORO, .9, 'antorcha'], [28, 312, 18, VIOL, .7, 'cristal']] },
    v: { c: [191, 341], borde: [0, 300, 60, 262, 140, 215, 240, 215, 320, 262, 384, 300], l: [[191, 140, 100, VIOL, 1.8, 'cristal'], [107, 188, 60, [1, .3, .9], 1.2, 'cristal'], [279, 188, 60, [1, .3, .9], 1.2, 'cristal'], [157, 184, 40, ORO, .9, 'antorcha'], [236, 184, 40, ORO, .9, 'antorcha'], [16, 258, 40, ORO, .7, 'antorcha'], [368, 258, 40, ORO, .7, 'antorcha'], [16, 472, 18, VIOL, .7, 'cristal'], [366, 465, 18, VIOL, .7, 'cristal']] } },
};
// La pintura que toca según la forma de la pantalla
const escImg = (st, w, h) => `esc_${st}_${w > h ? 'h' : 'v'}`;
// k: tamaño de los personajes, para que la plaza crezca o se achique con ellos
function arena(theme, w, h, cx, cy, k0 = 1) {
  const K = ESC[theme], im = arena.pic(escImg(theme, w, h)), D = K[w > h ? 'h' : 'v'], lights = [];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#0a0a16'; g.fillRect(0, 0, w, h);
  const dm = g.createImageData(w, h), dp = new Uint32Array(dm.data.buffer); dp.fill(0xff00ff00);
  const luz = (x, y, z, rgb, k, kind, r) => { const a = (x - cx) / TW, b = (y + z - cy) / (TW / 2); lights.push({ x, y, z, r, u: (a + b) / 2, v: (b - a) / 2, c: rgb.map(c => c * 255 | 0).join(), rgb: rgb.map(c => c ** 1.6), k, kind, halo: 0 }) };
  let fondo = 0;
  if (!im) luz(cx, cy - 60, 60, [.5, .6, 1], 1.4, 'antorcha', 260); // sin la pintura queda un piso oscuro y la pelea sigue
  else {
    fondo = 1; const [ax, ay] = D.c, k = Math.max(k0, w / im.width, cy / ay), W = Math.ceil(im.width * k), H = Math.ceil(im.height * k), X = Math.round(cx - ax * k), Y = Math.round(cy - ay * k);
    g.imageSmoothingEnabled = k !== 1; g.imageSmoothingQuality = 'high';
    // Si la pantalla es más alta que la pintura, el piso de abajo se repite en espejo y se oscurece
    if (Y + H < h) { g.save(); g.translate(0, 2 * (Y + H)); g.scale(1, -1); g.drawImage(im, X, Y, W, H); g.restore(); const s = g.createLinearGradient(0, Y + H - 20, 0, h); s.addColorStop(0, 'rgba(5,5,16,0)'); s.addColorStop(1, 'rgba(5,5,16,.8)'); g.fillStyle = s; g.fillRect(0, Y + H - 20, w, h) }
    g.drawImage(im, X, Y, W, H);
    // Dónde es piso (recibe luces, sombras y brillo) y dónde es fondo
    const P = D.borde; for (let x = 0; x < w; x++) { const q = (x - X) / k; let i = 0; while (i < P.length - 4 && P[i + 2] < q) i += 2; const t = Math.max(0, Math.min(1, (q - P[i]) / (P[i + 2] - P[i]))), y1 = Math.min(h, Math.round(Y + (P[i + 1] + (P[i + 3] - P[i + 1]) * t) * k)); for (let y = Math.max(0, y1); y < h; y++) dp[y * w + x] = 0xff000000 }
    for (const [x, y, z, c, f, tipo] of D.l) luz(X + x * k, Y + y * k, z * k, c, f, tipo, tipo === 'horno' ? 250 : 170);
    if (K.sol) lights.push({ x: -400, y: -400, r: 1, c: '0,0,0', u: -5, v: 1.5, z: 300, kind: 'sol', rgb: K.sol.slice(0, 3), k: K.sol[3], halo: 0 });
    luz(cx - 7.2 * TW, cy - 108, 110, K.foco[0], .6, 'foco', 230); luz(cx + 7.2 * TW, cy - 108, 110, K.foco[1], .6, 'foco', 230);
  }
  const raw = document.createElement('canvas'); raw.width = w; raw.height = h; raw.getContext('2d').drawImage(cv, 0, 0);
  const q = g.createRadialGradient(cx, cy, Math.min(w, h) * .4, cx, cy, Math.max(w, h) * .8); q.addColorStop(0, 'rgba(8,8,30,0)'); q.addColorStop(1, 'rgba(8,8,30,.5)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  return { cv, lights, raw, data: dm, cx, cy, amb: K.amb, wet: K.wet, fondo };
}
