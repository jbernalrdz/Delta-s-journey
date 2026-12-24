// Reglas y datos del juego. No toca la pantalla: así se puede simular y balancear.
const PERFECT_ATK = .5;   // golpe a tiempo: +50% de daño
const PERFECT_DEF = .5;   // defensa a tiempo: -50% de daño

// Ventana en milisegundos antes y después del impacto, daño del rival, velocidad del anillo (menos es más rápido),
// cuánto cambia el ritmo de cada golpe y probabilidad de un amague sorpresa
const LEVELS = [
  { n: 'Fácil', pre: 130, post: 85, dmg: .85, speed: 1, vary: .06, feint: 0 },
  { n: 'Normal', pre: 88, post: 58, dmg: 1, speed: .88, vary: .14, feint: .22 },
  { n: 'Difícil', pre: 62, post: 42, dmg: 1.2, speed: .78, vary: .2, feint: .38 },
];

// Acciones de Delta. Cada golpe pide un toque; fallar uno corta el combo.
// hits: { cue: ms hasta el impacto, f: cuadro del impacto, an: hoja distinta }
const ACTS = {
  pomo: { n: 'Golpe de pomo', an: 'ligero', d: 12, c: 0, hits: [{ cue: 600, f: 3 }] },
  tajo: { n: 'Tajo diagonal', an: 'fuerte', d: 7, c: 0, hits: [{ cue: 640, f: 4 }, { cue: 420, f: 3, an: 'ligero' }, { cue: 500, f: 4 }] },
  estocada: { n: 'Estocada Celeste', an: 'esp1', d: 8, c: 2, hits: [{ cue: 520, f: 4 }, { cue: 290, f: 4 }, { cue: 290, f: 4 }, { cue: 290, f: 4 }] },
  sablazo: { n: 'Sablazo cargado', an: 'esp2', d: 24, c: 3, hits: [{ cue: 1050, f: 5 }, { cue: 640, f: 6 }] },
  filo: { n: 'Filo del Silencio', an: 'super', d: 14, c: 6, cut: 1, hits: [{ cue: 1000, f: 3 }, { cue: 430, f: 4 }, { cue: 430, f: 5 }, { cue: 380, f: 3 }, { cue: 340, f: 4 }, { cue: 640, f: 5 }] },
  aire: { n: 'Tomar aire', heal: 30, c: 0 },
};

// Rivales en orden. En cada golpe:
// hold: amague, el anillo se detiene esos ms · u: imparable, con las direcciones posibles (l r u d) · d: daño propio
const FOES = [
  {
    k: 'gamma', n: 'Gamma', ag: 7, who: 'Enano del martillo rúnico', st: 'forja', place: 'La forja bajo el metro', ki: '#12b98f', hp: 205,
    tip: 'Pega lento y muy fuerte. Espera el golpe.',
    moves: [
      { n: 'Martillazo corto', an: 'ligero', d: 13, w: 3, hits: [{ cue: 800, f: 3 }, { cue: 600, f: 4 }] },
      { n: 'Mazazo', an: 'fuerte', d: 31, w: 2, hits: [{ cue: 1150, f: 4 }] },
      { n: 'Remolino', an: 'esp2', d: 10, w: 2, hits: [{ cue: 950, f: 2 }, { cue: 520, f: 6 }, { cue: 520, f: 7 }] },
      { n: 'Martillo Ascendente', an: 'super', d: 34, w: 2, hits: [{ cue: 1350, f: 5, u: 'lr' }] },
    ],
  },
  {
    k: 'zetta', n: 'Zetta', ag: 10, who: 'Hada maga y estrella idol', st: 'concierto', place: 'Concierto de hadas', ki: '#35c6cf', hp: 255,
    tip: 'Ataca de lejos y encadena magia con ritmo.',
    moves: [
      { n: 'Brisa floral', an: 'ligero', d: 14, w: 2, orb: 1, far: 1, hits: [{ cue: 820, f: 3 }, { cue: 460, f: 4 }] },
      { n: 'Estallido perlado', an: 'fuerte', d: 35, w: 2, orb: 1, far: 1, hits: [{ cue: 1200, f: 4, hold: 260 }] },
      { n: 'Danza de las hadas', an: 'esp1', d: 10, w: 2, orb: 1, far: 1, hits: [{ cue: 900, f: 4 }, { cue: 430, f: 5 }, { cue: 430, f: 6 }, { cue: 640, f: 5 }] },
      { n: 'Vórtice turquesa', an: 'esp2', d: 21, w: 2, orb: 1, far: 1, hits: [{ cue: 1250, f: 5, u: 'lr' }, { cue: 900, f: 6, u: 'ud' }] },
    ],
  },
  {
    k: 'alpha', n: 'Alpha', ag: 15, who: 'Elfa de las dagas carmesí', st: 'parque', place: 'El parque del lago', ki: '#ff3b5f', hp: 320,
    tip: 'Rápida, encadena golpes y amaga.',
    moves: [
      { n: 'Tajo ligero', an: 'ligero', d: 12, w: 2, hits: [{ cue: 560, f: 3 }, { cue: 340, f: 4 }, { cue: 340, f: 3 }] },
      { n: 'Doble tajo', an: 'fuerte', d: 20, w: 2, hits: [{ cue: 700, f: 4 }, { cue: 380, f: 5 }] },
      { n: 'Corte Relámpago', an: 'esp2', d: 21, w: 2, hits: [{ cue: 980, f: 4, hold: 320 }, { cue: 420, f: 5 }] },
      { n: 'Daga Fantasma', an: 'esp1', d: 36, w: 2, orb: 1, far: 1, hits: [{ cue: 1050, f: 3, u: 'ud' }] },
    ],
    sup: { n: 'Danza Carmesí', an: 'super', d: 12, cut: 1, hits: [{ cue: 950, f: 2 }, { cue: 420, f: 3 }, { cue: 420, f: 4 }, { cue: 1000, f: 5, u: 'lr', d: 26 }] },
  },
  {
    k: 'epsilon', n: 'Epsilon', ag: 13, who: 'Vampira de cinco siglos', st: 'azotea', place: 'La azotea', ki: '#b25cff', hp: 420, boss: 1,
    tip: 'A media vida desata el Eclipse Violeta.',
    moves: [
      { n: 'Corte de esgrima', an: 'ligero', d: 13, w: 2, hits: [{ cue: 580, f: 3 }, { cue: 330, f: 4 }, { cue: 560, f: 5 }] },
      { n: 'Estocada sombría', an: 'fuerte', d: 23, w: 2, hits: [{ cue: 1000, f: 3, hold: 300 }, { cue: 420, f: 4 }] },
      { n: 'Paso de sombra', an: 'esp1', d: 39, w: 2, hits: [{ cue: 1150, f: 5, u: 'lrud' }] },
      { n: 'Beso de la noche', an: 'esp2', d: 22, w: 1, leech: .5, hits: [{ cue: 800, f: 3 }, { cue: 950, f: 4, u: 'lr' }] },
    ],
    sup: { n: 'Eclipse Violeta', an: 'super', d: 13, cut: 1, hits: [{ cue: 1000, f: 2 }, { cue: 430, f: 3 }, { cue: 430, f: 4 }, { cue: 560, f: 5 }, { cue: 1000, f: 6, u: 'lrud', d: 31 }] },
  },
];
const LIVES = 3;

// Los tres caminos del build
const PATHS = { contra: { n: 'Contraataque', c: '#ffc94d' }, critico: { n: 'Crítico', c: '#ff5d6c' }, alma: { n: 'Alma', c: '#4dc3ff' }, vida: { n: 'Resistencia', c: '#7be08a' }, ritmo: { n: 'Agilidad', c: '#5ff0d8' }, suerte: { n: 'Suerte', c: '#ff8ad8' } };

// fx: efectos que se suman al build
const UPS = [
  { k: 'respuesta', p: 'contra', n: 'Respuesta', x: 'Cada defensa a tiempo devuelve 6 de daño.', fx: { counter: 6 }, max: 3 },
  { k: 'muro', p: 'contra', n: 'Muro de acero', x: 'La defensa a tiempo reduce 65% del daño en vez de 50%.', fx: { def: .15 }, max: 1 },
  { k: 'guardia', p: 'contra', n: 'Guardia viva', x: 'Cada defensa a tiempo te cura 2 de vida.', fx: { defheal: 2 }, max: 2 },
  { k: 'racha', p: 'critico', n: 'Racha', x: 'Cada golpe a tiempo seguido suma 5% de daño, hasta 50%.', fx: { streak: .05 }, max: 1 },
  { k: 'ojo', p: 'critico', n: 'Ojo del espadachín', x: '15% de probabilidad de crítico, que pega el doble.', fx: { crit: .15 }, max: 3 },
  { k: 'filo', p: 'critico', n: 'Filo sincronizado', x: 'El ataque a tiempo suma 75% de daño en vez de 50%.', fx: { atk: .25 }, max: 1 },
  { k: 'remate', p: 'critico', n: 'Remate', x: 'Pegas 40% más a rivales con menos de un tercio de vida.', fx: { exec: .4 }, max: 1 },
  { k: 'ardiente', p: 'alma', n: 'Alma ardiente', x: 'Tus habilidades pegan 35% más, pero pierdes 15 de vida máxima.', fx: { skill: .35, hp: -15 }, max: 2 },
  { k: 'reserva', p: 'alma', n: 'Reserva', x: 'Empiezas cada pelea con 2 de alma extra.', fx: { start: 2 }, max: 2 },
  { k: 'llama', p: 'alma', n: 'Llama azul', x: 'Tus habilidades queman: 6 de daño por turno, 3 turnos.', fx: { burn: 6 }, max: 2 },
  { k: 'paso', p: 'ritmo', n: 'Paso ligero', x: '2 de agilidad extra: tus turnos llegan antes.', fx: { ag: 2 }, max: 3 },
  { k: 'estrella', p: 'suerte', n: 'Buena estrella', x: '3 de suerte extra: más críticos y más bloqueos totales.', fx: { luck: 3 }, max: 2 },
  { k: 'cuero', p: 'vida', n: 'Piel dura', x: '25 de vida máxima extra.', fx: { hp: 25 }, max: 3 },
  { k: 'pulmon', p: 'vida', n: 'Buen aire', x: 'Tomar aire cura 15 más y lo usas una vez más por pelea.', fx: { heal: 15, uses: 1 }, max: 2 },
];

const GEAR = {
  arma: [
    { k: 'guardia', p: 'contra', n: 'Espada del guardián', x: 'Cada defensa a tiempo devuelve 6 de daño.', fx: { counter: 6 } },
    { k: 'veloz', p: 'critico', n: 'Hoja del relámpago', x: '20% de probabilidad de crítico, que pega el doble.', fx: { crit: .2 } },
    { k: 'celeste', p: 'alma', n: 'Filo celeste', x: 'Tus habilidades pegan 20% más y empiezas con 1 de alma extra.', fx: { skill: .2, start: 1 } },
  ],
  armadura: [
    { k: 'placas', p: 'contra', n: 'Placas rúnicas', x: 'Recibes 12% menos daño siempre.', fx: { armor: .12 } },
    { k: 'viento', p: 'critico', n: 'Chamarra del viento', x: 'Más margen para tocar a tiempo y 1 de agilidad extra.', fx: { win: .2, ag: 1 } },
    { k: 'forrada', p: 'vida', n: 'Chamarra forrada', x: '35 de vida máxima extra.', fx: { hp: 35 } },
  ],
  reliquia: [
    { k: 'espejo', p: 'contra', n: 'Espejo del lago', x: 'Tus contraataques pegan el doble.', fx: { countermul: 1 } },
    { k: 'colmillo', p: 'critico', n: 'Colmillo carmesí', x: 'Te curas 12% del daño que haces.', fx: { leech: .12 } },
    { k: 'cristal', p: 'alma', n: 'Cristal de alma', x: 'Los combos gratis completos dan 1 de alma extra.', fx: { gain: 1 } },
  ],
};

const STATS = {
  fuerza: { n: 'Fuerza', x: '7% de daño', fx: { dmg: .07 } },
  guardia: { n: 'Guardia', x: '4% menos daño recibido', fx: { armor: .04 } },
  vida: { n: 'Vida', x: '10 de vida máxima', fx: { hp: 10 } },
  alma: { n: 'Alma', x: '12% en habilidades', fx: { skill: .12 } },
  agilidad: { n: 'Agilidad', x: 'Tus turnos llegan antes', fx: { ag: 1 } },
  suerte: { n: 'Suerte', x: '4% crítico y 6% bloqueo total', fx: { luck: 1 } },
};
const POINTS = 4, SOUL = 6;

const newRun = lv => ({ lv, at: 0, hp: 100, ups: {}, gear: {}, pts: { fuerza: 0, guardia: 0, vida: 0, alma: 0, agilidad: 0, suerte: 0 }, ms: 0, ok: 0, all: 0, step: 'arma', lives: LIVES });

// Suma todo el build en un solo objeto
function build(run) {
  const b = { dmg: 0, skill: 0, armor: 0, hp: 100, counter: 0, countermul: 0, def: 0, defheal: 0, streak: 0, crit: 0, atk: 0, exec: 0, start: 0, burn: 0, heal: 0, uses: 0, win: 0, leech: 0, gain: 0, ag: 10, luck: 2 };
  const add = (fx, n = 1) => { for (const k in fx) b[k] += fx[k] * n };
  for (const u of UPS) if (run.ups[u.k]) add(u.fx, run.ups[u.k]);
  for (const s in run.gear) add(GEAR[s].find(g => g.k === run.gear[s]).fx);
  for (const s in run.pts) add(STATS[s].fx, run.pts[s]);
  b.armor = Math.min(.6, b.armor);
  // La suerte decide los críticos y si un bloqueo a tiempo deja el daño en cero
  b.crit = Math.min(.8, b.crit + b.luck * .04); b.zero = Math.min(.6, b.luck * .06);
  return b;
}

function newFight(run, foe) {
  const b = build(run), F = typeof foe === 'object' ? foe : FOES[foe];
  return { F, b, hp: Math.min(run.hp, b.hp), max: b.hp, soul: Math.min(SOUL, 1 + b.start), uses: 2 + b.uses, streak: 0, ehp: F.hp, emax: F.hp, burn: 0, burnT: 0, supUsed: 0, next: null, clock: { d: 100 / b.ag, e: 100 / F.ag }, now: null };
}
// Turnos por agilidad: cada quien espera 100 / agilidad entre turnos, así que el más ágil puede repetir
const nextUp = c => c.d <= c.e ? 'd' : 'e';
const wait1 = (s, w) => 100 / (w === 'd' ? s.b.ag : s.F.ag);
function takeTurn(s) { const w = nextUp(s.clock); s.clock[w] += wait1(s, w); return s.now = w }
function queue(s, n) { const c = { ...s.clock }, out = []; while (out.length < n) { const w = nextUp(c); out.push(w); c[w] += wait1(s, w) } return out }
const canUse = (s, k) => k === 'aire' ? s.uses > 0 && s.hp < s.max : s.soul >= ACTS[k].c;

// Daño de un golpe de Delta. perfect: tocó a tiempo
function strike(s, k, perfect, rnd = Math.random) {
  const a = ACTS[k], b = s.b;
  let m = 1 + b.dmg;
  if (a.c) m *= 1 + b.skill;
  if (perfect) { s.streak++; m *= 1 + PERFECT_ATK + b.atk; m *= 1 + Math.min(.5, b.streak * (s.streak - 1)) } else s.streak = 0;
  if (b.exec && s.ehp < s.emax / 3) m *= 1 + b.exec;
  const crit = rnd() < b.crit; if (crit) m *= 2;
  const d = Math.round(a.d * m);
  s.ehp = Math.max(0, s.ehp - d);
  const heal = b.leech ? Math.min(s.max - s.hp, Math.round(d * b.leech)) : 0; s.hp += heal;
  if (a.c && b.burn) { s.burn = b.burn; s.burnT = 3 }
  return { d, crit, heal };
}
function breathe(s) { const h = Math.min(s.max - s.hp, ACTS.aire.heal + s.b.heal); s.hp += h; s.uses--; return h }

// Alma que dejan los ataques gratis. full: completó el combo
function gainSoul(s, k, full) { if (!ACTS[k].c) s.soul = Math.min(SOUL, s.soul + 1 + (full ? (ACTS[k].hits.length > 1 ? 1 : 0) + s.b.gain : 0)) }

// Daño de un golpe del rival. Si es imparable (h.u), ok quiere decir que lo esquivó
function hurt(s, mv, h, ok, lv, rnd = Math.random) {
  const b = s.b, raw = (h.d || mv.d) * LEVELS[lv].dmg * (1 - b.armor);
  const total = ok && !h.u && rnd() < b.zero;
  const d = total ? 0 : h.u ? (ok ? 0 : Math.round(raw)) : Math.max(1, Math.round(raw * (ok ? 1 - PERFECT_DEF - b.def : 1)));
  s.hp = Math.max(0, s.hp - d);
  let counter = 0, heal = 0, leech = 0;
  if (ok && s.hp > 0) {
    if (b.counter) { counter = Math.round(b.counter * (1 + b.countermul) * (1 + b.dmg)); s.ehp = Math.max(0, s.ehp - counter) }
    if (b.defheal) { heal = Math.min(s.max - s.hp, b.defheal); s.hp += heal }
  }
  if (mv.leech && !ok) { leech = Math.min(s.emax - s.ehp, Math.round(d * mv.leech)); if (s.ehp > 0) s.ehp += leech }
  return { d, total, counter, heal, leech };
}
// Defender todos los golpes de un turno da 1 de alma
const guardSoul = s => { s.soul = Math.min(SOUL, s.soul + 1) };
function burnTick(s) { if (!s.burnT) return 0; s.burnT--; const d = Math.min(s.ehp, s.burn); s.ehp -= d; return d }

function plan(s, rnd = Math.random) {
  if (s.F.sup && !s.supUsed && s.ehp <= s.emax / 2) { s.supUsed = 1; return s.next = s.F.sup }
  const ms = s.F.moves; let r = rnd() * ms.reduce((t, m) => t + m.w, 0);
  for (const m of ms) if ((r -= m.w) < 0) return s.next = m;
  return s.next = ms[0];
}
// Después de ganar recuperas la mitad de la vida que te falta
function rest(run, s) { run.hp = Math.round(s.hp + (s.max - s.hp) * .5) }

function offer(run, n = 3, rnd = Math.random) {
  const pool = UPS.filter(u => (run.ups[u.k] || 0) < u.max), out = [];
  while (out.length < n && pool.length) out.push(pool.splice(rnd() * pool.length | 0, 1)[0].k);
  return out;
}
// Sube la vida máxima sin perder la vida ganada
function change(run, fn) { const a = build(run).hp; fn(); const b = build(run).hp; run.hp = Math.max(1, Math.min(b, run.hp + Math.max(0, b - a))) }
if (typeof module !== 'undefined') module.exports = { LEVELS, ACTS, FOES, UPS, GEAR, STATS, POINTS, SOUL, newRun, build, newFight, canUse, strike, takeTurn, queue, gainSoul, guardSoul, LIVES, breathe, hurt, burnTick, plan, rest, offer, change };
