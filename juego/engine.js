// Reglas y datos del juego. No toca la pantalla: así se puede simular y balancear.
const PERFECT_ATK = .5;   // golpe a tiempo: +50% de daño
const PERFECT_DEF = .5;   // defensa a tiempo: -50% de daño

// Ventana en milisegundos antes y después del impacto, daño del rival, velocidad del anillo (menos es más rápido),
// cuánto cambia el ritmo de cada golpe y probabilidad de un amague sorpresa
// vidas: cuántas por partida, 0 es sin límite
// ayuda: cada caída baja otro tanto el daño que recibes · cura: vida que recuperas al ganar una pelea
const LEVELS = [
  { n: 'Fácil', vidas: 0, pre: 160, post: 100, dmg: .68, speed: 1.08, vary: .04, feint: 0, ayuda: .15, cura: .15, x: 'Más tiempo para tocar y vidas sin límite.' },
  { n: 'Normal', vidas: 3, pre: 95, post: 62, dmg: .97, speed: .92, vary: .12, feint: .18, ayuda: .12, cura: .05, x: 'Tres vidas. Cada una que pierdes te hace más fuerte.' },
  { n: 'Difícil', vidas: 1, pre: 62, post: 42, dmg: 1.2, speed: .78, vary: .2, feint: .38, ayuda: 0, cura: 0, x: 'Una sola vida, rápido y con amagues.' },
];

// Acciones de Delta. Cada golpe pide un toque; fallar uno corta el combo.
// hits: { cue: ms hasta el impacto, f: cuadro del impacto, s: cuadro donde empieza a cargar, an: hoja distinta }
const ACTS = {
  pomo: { n: 'Golpe de pomo', an: 'pomo', d: 12, c: 0, hits: [{ cue: 600, f: 5 }] },
  tajo: { n: 'Tajo diagonal', an: 'tajo', d: 7, c: 0, hits: [{ cue: 640, f: 5 }, { cue: 420, f: 5, s: 2, an: 'tajo2' }, { cue: 500, f: 5, s: 1 }] },
  estocada: { n: 'Estocada Celeste', an: 'estocada', d: 8, c: 2, hits: [{ cue: 520, f: 3 }, { cue: 290, f: 3 }, { cue: 290, f: 3 }, { cue: 290, f: 3 }] },
  sablazo: { n: 'Sablazo cargado', an: 'sablazo', d: 24, c: 3, hits: [{ cue: 1050, f: 7 }, { cue: 640, f: 7, s: 1 }] },
  filo: { n: 'Filo del Silencio', an: 'filo', d: 14, c: 6, cut: 1, todos: 1, hits: [{ cue: 1000, f: 8 }, { cue: 430, f: 10 }, { cue: 430, f: 5, s: 2, an: 'tajo' }, { cue: 380, f: 8, s: 6 }, { cue: 340, f: 10 }, { cue: 640, f: 7, s: 1, an: 'sablazo' }] },
  aire: { n: 'Tomar aire', heal: 30, c: 0 },
  cubrir: { n: 'Cubrir', guard: .6, c: 0 }, // baja todo el daño hasta el siguiente turno de Delta
};

// Rivales en orden. En cada golpe:
// hold: amague, el anillo se detiene esos ms · u: imparable, con las direcciones posibles (l r u d) · d: daño propio
const FOES = [
  {
    k: 'bjorn', n: 'Björn', arma: 'espadon', ag: 7, who: 'Enano, el Rompemontañas', st: 'metro', place: 'La forja bajo el metro', ki: '#ff8a3d', hp: 205,
    tip: 'Pega lento y muy fuerte. Espera el golpe.',
    moves: [
      { n: 'Martillazo corto', an: 'ligero', d: 13, w: 3, hits: [{ cue: 800, f: 3 }, { cue: 600, f: 7, s: 5 }] },
      { n: 'Mazazo', an: 'fuerte', d: 31, w: 2, hits: [{ cue: 1150, f: 4 }] },
      { n: 'Remolino de acero', an: 'esp2', d: 10, w: 2, hits: [{ cue: 950, f: 5 }, { cue: 520, f: 9, s: 6 }, { cue: 520, f: 12, s: 10 }] },
      { n: 'Rompemontañas', an: 'super', d: 34, w: 2, hits: [{ cue: 1350, f: 5, u: 'lr' }] },
    ],
    f2: {
      k: 'bjorn2', arma: 'rayo', who: 'Enano, el Rompetormentas', ki: '#7fe3ff', fx: 'delta', son: 'fase_bjorn', grito: '¡Despierta el trueno!', roba: 1,
      mec: ['Fase 2: trueno', 'Cada golpe que no bloqueas te quita 1 de alma.'],
      moves: [
        { n: 'Golpe de trueno', an: 'ligero', d: 13, w: 3, hits: [{ cue: 760, f: 3 }, { cue: 540, f: 8, s: 5 }] },
        { n: 'Mazazo eléctrico', an: 'fuerte', d: 31, w: 2, hits: [{ cue: 1100, f: 5, hold: 220 }] },
        { n: 'Remolino de rayos', an: 'esp2', d: 10, w: 2, hits: [{ cue: 900, f: 5 }, { cue: 470, f: 9, s: 6 }, { cue: 470, f: 12, s: 10 }] },
        { n: 'Rompetormentas', an: 'esp1', d: 34, w: 2, hits: [{ cue: 1250, f: 5, u: 'lr' }] },
      ],
      sup: { n: 'Ira del Trueno', an: 'super', d: 11, cut: 1, en: .25, hits: [{ cue: 1000, f: 3 }, { cue: 480, f: 5, s: 4 }, { cue: 480, f: 8, s: 6 }, { cue: 1050, f: 12, s: 9, u: 'lr', d: 24 }] },
    },
  },
  {
    k: 'vespera', n: 'Vespera', arma: 'magia', ag: 10, who: 'Reina de las Hadas Oscuras', st: 'hadas', place: 'El claro de las hadas', ki: '#b25cff', hp: 255,
    tip: 'Ataca de lejos y encadena magia con ritmo.',
    moves: [
      { n: 'Pétalos negros', an: 'ligero', d: 14, w: 2, orb: 1, far: 1, hits: [{ cue: 820, f: 2 }, { cue: 460, f: 7, s: 5 }] },
      { n: 'Estallido amatista', an: 'fuerte', d: 35, w: 2, orb: 1, far: 1, hits: [{ cue: 1200, f: 8, hold: 260 }] },
      { n: 'Danza oscura', an: 'esp1', d: 10, w: 2, orb: 1, far: 1, hits: [{ cue: 900, f: 2 }, { cue: 430, f: 5, s: 3 }, { cue: 430, f: 8, s: 6 }, { cue: 640, f: 10, s: 9 }] },
      { n: 'Vórtice nocturno', an: 'esp2', d: 21, w: 2, orb: 1, far: 1, hits: [{ cue: 1250, f: 6, u: 'lr' }, { cue: 900, f: 11, s: 7, u: 'ud' }] },
    ],
    f2: {
      k: 'vespera2', who: 'Emperatriz de las Hadas Oscuras', ki: '#d58bff', fx: 'vespera', son: 'fase_vespera', grito: '¡Inclínate ante mí!',
      mec: ['Fase 2: estrella negra', 'Carga un turno una estrella enorme. Un combo completo se la corta.'],
      moves: [
        { n: 'Espinas gemelas', an: 'ligero', d: 14, w: 2, orb: 1, far: 1, hits: [{ cue: 780, f: 2 }, { cue: 440, f: 7, s: 5 }] },
        { n: 'Vals de espinas', an: 'ligero', d: 10, w: 2, orb: 1, far: 1, hits: [{ cue: 860, f: 2 }, { cue: 420, f: 7, s: 5 }, { cue: 420, f: 2, s: 1 }, { cue: 600, f: 7, s: 5 }] },
        { n: 'Vórtice de espinas', an: 'esp2', d: 21, w: 2, orb: 1, far: 1, hits: [{ cue: 1200, f: 6, u: 'lr' }, { cue: 860, f: 11, s: 7, u: 'ud' }] },
        { n: 'Estrella negra', an: 'fuerte', d: 42, w: 2, orb: 1, far: 1, carga: 1, hits: [{ cue: 1300, f: 8 }] },
      ],
      sup: { n: 'Réquiem de las Hadas', an: 'super', d: 11, cut: 1, en: .25, orb: 1, far: 1, hits: [{ cue: 1000, f: 4 }, { cue: 460, f: 6, s: 5 }, { cue: 460, f: 8, s: 7 }, { cue: 1050, f: 12, s: 9, u: 'lr', d: 28 }] },
    },
  },
  {
    k: 'nyxara', n: 'Nyxara', arma: 'daga', ag: 15, who: 'Elfa, la Víbora Nocturna', st: 'lago', place: 'El parque del lago', ki: '#ffc02e', hp: 320,
    tip: 'Rápida, encadena golpes y amaga.',
    moves: [
      { n: 'Tajo ligero', an: 'ligero', d: 12, w: 2, hits: [{ cue: 560, f: 3 }, { cue: 340, f: 5, s: 4 }, { cue: 340, f: 6 }] },
      { n: 'Doble colmillo', an: 'fuerte', d: 20, w: 2, hits: [{ cue: 700, f: 5 }, { cue: 380, f: 7, s: 6 }] },
      { n: 'Ataque de víbora', an: 'esp2', d: 21, w: 2, hits: [{ cue: 980, f: 7, hold: 320 }, { cue: 420, f: 8 }] },
      { n: 'Daga nocturna', an: 'esp1', d: 36, w: 2, orb: 1, far: 1, hits: [{ cue: 1050, f: 6, u: 'ud' }] },
    ],
    sup: { n: 'Danza de la Víbora', an: 'super', d: 12, cut: 1, en: .75, hits: [{ cue: 950, f: 2 }, { cue: 420, f: 5, s: 3 }, { cue: 420, f: 6 }, { cue: 1000, f: 10, s: 8, u: 'lr', d: 26 }] },
    f2: {
      k: 'nyxara2', who: 'Elfa, la Víbora de Fuego', ki: '#a95bff', fx: 'vespera', son: 'fase_nyxara', grito: '¡Siente mi veneno!',
      mec: ['Fase 2: sombra', 'Se esconde y su siguiente ataque pega 60% más. Golpéala a tiempo para descubrirla.'],
      moves: [
        { n: 'Tajo de sombra', an: 'ligero', d: 12, w: 2, hits: [{ cue: 540, f: 3 }, { cue: 340, f: 6, s: 5 }, { cue: 340, f: 9, s: 8 }] },
        { n: 'Colmillos violeta', an: 'fuerte', d: 20, w: 2, hits: [{ cue: 680, f: 3 }, { cue: 380, f: 7, s: 5 }] },
        { n: 'Víbora de fuego', an: 'esp2', d: 21, w: 2, hits: [{ cue: 960, f: 6, hold: 320 }, { cue: 420, f: 8 }] },
        { n: 'Daga fantasma', an: 'esp1', d: 36, w: 2, orb: 1, far: 1, hits: [{ cue: 1020, f: 7, u: 'ud' }] },
        { n: 'Entre sombras', an: 'sombra', d: 0, w: 0, far: 1, sombra: 1, hits: [] },
      ],
      sup: { n: 'Mil Colmillos', an: 'super', d: 12, cut: 1, en: .25, hits: [{ cue: 940, f: 2 }, { cue: 420, f: 7, s: 4 }, { cue: 400, f: 8 }, { cue: 1000, f: 11, s: 9, u: 'lr', d: 27 }] },
    },
  },
  {
    k: 'lilith', n: 'Lilith', ag: 13, who: 'Vampira, la Condesa Carmesí', st: 'gotica', place: 'La azotea del eclipse', ki: '#ff2f5e', hp: 420, boss: 1,
    tip: 'Desata el Eclipse Carmesí cuando la hieres.',
    moves: [
      { n: 'Corte de esgrima', an: 'ligero', d: 13, w: 2, hits: [{ cue: 580, f: 4 }, { cue: 330, f: 6, s: 5 }, { cue: 560, f: 10, s: 7 }] },
      { n: 'Estocada carmesí', an: 'fuerte', d: 23, w: 2, hits: [{ cue: 1000, f: 4, hold: 300 }, { cue: 420, f: 8, s: 6 }] },
      { n: 'Paso de sombra', an: 'esp1', d: 39, w: 2, hits: [{ cue: 1150, f: 6, u: 'lrud' }] },
      { n: 'Beso de la noche', an: 'esp2', d: 22, w: 1, leech: .5, hits: [{ cue: 800, f: 3 }, { cue: 950, f: 7, s: 5, u: 'lr' }] },
    ],
    sup: { n: 'Eclipse Carmesí', an: 'super', d: 13, cut: 1, en: .75, hits: [{ cue: 1000, f: 3 }, { cue: 430, f: 4 }, { cue: 430, f: 6, s: 5 }, { cue: 560, f: 8, s: 7 }, { cue: 1000, f: 10, s: 9, u: 'lrud', d: 31 }] },
    f2: {
      k: 'lilith2', who: 'Vampira, la Reina de Sangre', ki: '#ff3b4f', fx: 'lilith', son: 'fase_lilith', grito: '¡Tu sangre es mía!', sangra: 4,
      mec: ['Fase 2: sed de sangre', 'Cada golpe que no bloqueas te hace sangrar 3 turnos y le devuelve vida.'],
      moves: [
        { n: 'Corte carmesí', an: 'ligero', d: 13, w: 2, leech: .2, hits: [{ cue: 600, f: 3 }, { cue: 340, f: 5, s: 4 }, { cue: 520, f: 8, s: 6 }] },
        { n: 'Sentencia', an: 'fuerte', d: 23, w: 2, leech: .2, hits: [{ cue: 1000, f: 4, hold: 300 }, { cue: 440, f: 8, s: 6 }] },
        { n: 'Paso de sombra', an: 'esp1', d: 39, w: 2, leech: .2, hits: [{ cue: 1150, f: 7, u: 'lrud' }] },
        { n: 'Beso de la noche', an: 'esp2', d: 22, w: 1, leech: .5, hits: [{ cue: 800, f: 2 }, { cue: 950, f: 8, s: 6, u: 'lr' }] },
      ],
      sup: { n: 'Luna de Sangre', an: 'super', d: 13, cut: 1, en: .25, leech: .2, hits: [{ cue: 1000, f: 2 }, { cue: 430, f: 5, s: 3 }, { cue: 430, f: 7, s: 6 }, { cue: 520, f: 8 }, { cue: 1000, f: 12, s: 9, u: 'lrud', d: 31 }] },
    },
  },
];

// Fuerza de cada jefe según la zona, para seguirle el paso al build
const JEFE = [[1.15, 1.65, 2.25, 2.9], [1.1, 1.5, 1.85, 2.25]];
function jefe(z) { const f = FOES[z], g = m => ({ ...m, d: Math.round(m.d * JEFE[1][z]), hits: m.hits.map(h => h.d ? { ...h, d: Math.round(h.d * JEFE[1][z]) } : h) }), o = { ...f, hp: Math.round(f.hp * JEFE[0][z]), jefe: 1, moves: f.moves.map(g) }; if (f.sup) o.sup = g(f.sup);
  // La fase 2 hereda lo demás del jefe y cambia sprites, ataques y mecánica
  if (f.f2) o.f2 = { ...o, f2: null, sup: null, ...f.f2, fase: 2, moves: f.f2.moves.map(g), ...(f.f2.sup ? { sup: g(f.f2.sup) } : {}) }; return o }

// Soldados: enemigos débiles de las zonas. El color cambia la tela y da una ventaja.
// Para agregar otro tipo basta con sumarlo aquí, con sus hojas en SPR, su retrato y su imagen HD
// des: zona desde la que aparece · solo: máximo uno por grupo · lejos: pega a distancia · mec: su mecánica, en palabras
// elude, esc, marca, roba, sangra y los ataques con carga, cura o sombra son las mecánicas (ver strike, hurt y especial)
const TROPA = {
  raso: { n: 'Raso', who: 'Soldado de a pie', ag: 7, hp: 28, w: 2, mec: ['Tropa básica', 'Sin trucos. Pega poco y cae rápido.'], moves: [
    { n: 'Tajo doble', an: 'tajo', d: 4, w: 3, hits: [{ cue: 700, f: 5 }, { cue: 460, f: 5, s: 2 }] },
    { n: 'Estocada', an: 'estoc', d: 8, w: 2, hits: [{ cue: 860, f: 4 }] },
    { n: 'Salto cortante', an: 'salto', d: 10, w: 1, hits: [{ cue: 1250, f: 7, u: 'lr' }] },
  ] },
  pesado: { n: 'Pesado', arma: 'espadon', who: 'Caballero del espadón', ag: 5, hp: 54, w: 1.2, grande: 1, mec: ['Golpe pesado', 'Lento, pero cada golpe duele y a veces amaga.'], moves: [
    { n: 'Barrido', an: 'barrido', d: 11, w: 3, hits: [{ cue: 1100, f: 6 }] },
    { n: 'Carga y barrido', an: 'carga', d: 6, w: 2, hits: [{ cue: 760, f: 2 }, { cue: 720, f: 6, s: 2, an: 'barrido' }] },
    { n: 'Partetierra', an: 'mazo', d: 15, w: 2, hits: [{ cue: 1250, f: 5, hold: 280 }] },
    { n: 'Sentencia', an: 'mazo', d: 15, w: 1, hits: [{ cue: 1400, f: 5, u: 'lru' }] },
  ] },
  ligera: { n: 'Ligera', who: 'Soldado veloz', ag: 10, hp: 24, w: 2, elude: 1, mec: ['Escurridiza', 'Esquiva los golpes que no das a tiempo.'], moves: [
    { n: 'Corte veloz', an: 'corte', d: 7, w: 2, hits: [{ cue: 640, f: 4 }] },
    { n: 'Doble corte', an: 'corte', d: 4, w: 2, hits: [{ cue: 640, f: 4 }, { cue: 400, f: 4, s: 2 }] },
    { n: 'Giro', an: 'giro', d: 9, w: 1, hits: [{ cue: 1200, f: 7, u: 'lr' }] },
  ] },
  pesada: { n: 'Pesada', arma: 'espadon', who: 'Caballera de la trenza', ag: 5, hp: 42, w: 1.4, grande: 1, des: 1, esc: 3, mec: ['Coraza', 'Recibe la mitad del daño hasta que le das 3 golpes a tiempo.'], moves: [
    { n: 'Barrido', an: 'barrido', d: 10, w: 3, hits: [{ cue: 1000, f: 3 }] },
    { n: 'Embate y barrido', an: 'embate', d: 6, w: 2, hits: [{ cue: 900, f: 7 }, { cue: 700, f: 3, s: 1, an: 'barrido' }] },
    { n: 'Rompesuelos', an: 'mazo', d: 14, w: 2, hits: [{ cue: 1250, f: 6, hold: 260 }] },
  ] },
  mago: { n: 'Mago', arma: 'magia', who: 'Hechicero sin rostro', ag: 6, hp: 24, w: 1.6, solo: 1, lejos: 1, mec: ['Conjuro', 'Carga un turno y luego lanza una magia muy fuerte. Un combo completo se la corta.'], moves: [
    { n: 'Rayo arcano', an: 'rayo', d: 7, w: 2, orb: 1, far: 1, hits: [{ cue: 950, f: 5 }] },
    { n: 'Ráfaga arcana', an: 'mano', d: 4, w: 1, orb: 1, far: 1, hits: [{ cue: 820, f: 2 }, { cue: 520, f: 2, s: 1 }] },
    { n: 'Estrella arcana', an: 'conjuro', d: 18, w: 3, orb: 1, far: 1, carga: 1, hits: [{ cue: 1300, f: 5, an: 'rayo' }] },
  ] },
  maga: { n: 'Maga', arma: 'magia', who: 'Sanadora de la tropa', ag: 7, hp: 24, w: 1.4, solo: 1, lejos: 1, des: 1, apoyo: 1, mec: ['Sanación', 'Cura al compañero más herido, hasta 2 veces. Conviene tumbarla primero.'], moves: [
    { n: 'Chispa', an: 'rayo', d: 7, w: 1, orb: 1, far: 1, hits: [{ cue: 900, f: 5 }] },
    { n: 'Sanación', an: 'cura', d: 0, w: 0, far: 1, cura: .4, hits: [] },
  ] },
  arquero: { n: 'Arquero', arma: 'arco', who: 'Tirador de la guardia', ag: 8, hp: 24, w: 1.6, lejos: 1, marca: 1, mec: ['Marca', 'Si te da, quedas marcado: el siguiente golpe que recibas pega 50% más.'], moves: [
    { n: 'Flecha', an: 'flecha', d: 6, w: 3, orb: 2, far: 1, hits: [{ cue: 880, f: 8 }] },
    { n: 'Tiro de rodilla', an: 'carga', d: 10, w: 2, orb: 2, far: 1, hits: [{ cue: 1250, f: 7, hold: 220 }] },
  ] },
  arquera: { n: 'Arquera', arma: 'arco', who: 'Tiradora ágil', ag: 9, hp: 22, w: 1.6, lejos: 1, des: 1, roba: 1, mec: ['Flecha ladrona', 'Cada flecha que te da te quita 1 de alma.'], moves: [
    { n: 'Doble flecha', an: 'flecha', d: 4, w: 3, orb: 2, far: 1, hits: [{ cue: 840, f: 8 }, { cue: 520, f: 8, s: 4 }] },
    { n: 'Tiro en salto', an: 'salto', d: 8, w: 1, orb: 2, far: 1, hits: [{ cue: 1200, f: 5, u: 'lr' }] },
  ] },
  asesino: { n: 'Asesino', arma: 'daga', who: 'Dagas gemelas', ag: 10, hp: 25, w: 1.6, des: 2, sangra: 2, mec: ['Sangrado', 'Si te hiere, pierdes vida al empezar tus 3 turnos siguientes. Tomar aire lo quita.'], moves: [
    { n: 'Dagas cruzadas', an: 'tajo', d: 4, w: 3, hits: [{ cue: 640, f: 2 }, { cue: 480, f: 7, s: 4 }] },
    { n: 'Caída mortal', an: 'salto', d: 9, w: 1, hits: [{ cue: 1200, f: 5, u: 'lr' }] },
  ] },
  asesina: { n: 'Asesina', arma: 'daga', who: 'Sombra de la tropa', ag: 10, hp: 22, w: 1.6, des: 2, mec: ['Sombra', 'Se esconde: no la puedes elegir y su siguiente ataque pega 60% más. El Filo del Silencio la descubre.'], moves: [
    { n: 'Dos cortes', an: 'tajo', d: 4, w: 2, hits: [{ cue: 600, f: 1 }, { cue: 460, f: 4, s: 2 }] },
    { n: 'Estocada baja', an: 'estoc', d: 8, w: 2, hits: [{ cue: 900, f: 5 }] },
    { n: 'Esconderse', an: 'sombra', d: 0, w: 0, far: 1, sombra: 1, hits: [] },
  ] },
};
// hp y d multiplican · ag suma · leech: parte del daño que se cura
const UNIDAD = {
  azul: { n: 'azul', ki: '#4d8dff', x: 'Equilibrado' },
  rojo: { n: 'rojo', ki: '#ff4d5a', x: 'Pega 30% más', d: 1.3, hp: .9 },
  verde: { n: 'verde', ki: '#3fd07a', x: '45% más vida', hp: 1.45 },
  morado: { n: 'morado', ki: '#b56cff', x: 'Se cura al herirte', leech: .6 },
  dorado: { n: 'dorado', ki: '#ffc23d', x: 'Más vida, daño y agilidad', d: 1.2, hp: 1.3, ag: 2 },
  negro: { n: 'negro', ki: '#a9b2cc', x: 'Más turnos seguidos', ag: 3, hp: .85 },
};
// Nombre propio de cada soldado, sin repetir. En orden: azul, rojo, verde, morado, dorado, negro
const NOMBRES = {
  raso: ['Yayo', 'Beto', 'Nacho', 'Chema', 'Lalo', 'Tito'],
  pesado: ['Bruno', 'Rocco', 'Goyo', 'Tano', 'Magno', 'Oso'],
  ligera: ['Pili', 'Rubí', 'Mía', 'Yola', 'Dori', 'Nina'],
  pesada: ['Berta', 'Greta', 'Olga', 'Magda', 'Reina', 'Roma'],
  mago: ['Merlo', 'Fausto', 'Silvio', 'Zoilo', 'Midas', 'Ciro'],
  maga: ['Celia', 'Ágata', 'Selva', 'Iris', 'Alba', 'Luna'],
  arquero: ['Memo', 'Paco', 'Robin', 'Teo', 'Gil', 'Nico'],
  arquera: ['Diana', 'Carmen', 'Flora', 'Dalia', 'Sol', 'Noa'],
  asesino: ['Kiko', 'Dante', 'Vico', 'Rufo', 'Caín', 'Nero'],
  asesina: ['Zaira', 'Roxy', 'Hiedra', 'Malva', 'Kora', 'Ónix'],
};
const nombre = (tipo, color) => `${NOMBRES[tipo][Object.keys(UNIDAD).indexOf(color)]} - ${TROPA[tipo].n}`, MUJER = ['Ligera', 'Pesada', 'Maga', 'Arquera', 'Asesina'];
// Color de cabello de las soldados, al azar
const PELOS = ['negro', 'rojo', 'rubio', 'castano'], conPelo = t => MUJER.includes(TROPA[t].n), pelo_ = (t, rnd = Math.random) => conPelo(t) ? PELOS[rnd() * 4 | 0] : '';
// z: zona (0 a 3) · n: cuántos pelean juntos, en grupo pegan un poco menos · elite: más vida y daño
function soldado(tipo, color, z = 0, n = 1, elite = 0, pelo = pelo_(tipo)) {
  const T = TROPA[tipo], U = UNIDAD[color], hp = T.hp * (U.hp || 1) * (1 + z * .6) * (elite ? 2.2 : 1), d = (U.d || 1) * (1 + z * .5) * (elite ? 1.35 : 1) * [1, 1, .9, .8][n];
  return { k: `${tipo}_${color}${pelo && pelo !== 'rojo' ? '-' + pelo : ''}`, tipo, color, pelo, arma: T.arma, mec: T.mec, elude: T.elude, esc: T.esc || 0, marca: T.marca, roba: T.roba, sangra: T.sangra ? Math.max(1, Math.round(T.sangra * d)) : 0, n: nombre(tipo, color), corto: nombre(tipo, color).split(' - ')[0], who: T.who, tip: T.mec[1], ag: T.ag + (U.ag || 0) + (elite ? 2 : 0), hp: Math.round(hp), ki: U.ki, weak: !elite, elite, fx: { rojo: 'lilith', verde: 'verde', morado: 'vespera', dorado: 'parry', negro: 'delta', azul: 'delta' }[color], moves: T.moves.map(m => ({ ...m, d: m.d && Math.max(1, Math.round(m.d * d)), ...(U.leech ? { leech: U.leech } : {}) })) };
}

// ---- Zonas: un mapa con caminos y el jefe al final
const COLORES = [['azul', 'azul', 'rojo'], ['azul', 'verde', 'morado'], ['rojo', 'negro', 'verde'], ['morado', 'negro', 'rojo', 'verde']];
const NODOS = { pelea: { n: 'Pelea', x: 'Ganas una mejora.' }, elite: { n: 'Élite', x: 'Más difícil. Ganas una mejora y 2 puntos.' }, fogata: { n: 'Fogata', x: 'Recupera vida o entrena.' }, cofre: { n: 'Cofre', x: 'Una mejora sin pelear.' }, jefe: { n: 'Jefe', x: 'Al vencerlo recuperas toda la vida y pasas de zona.' } };
const FILAS = 5, CARRILES = 4;
const sortea = (L, w, rnd) => { let q = rnd() * L.reduce((s, x) => s + w(x), 0); for (const x of L) if ((q -= w(x)) < 0) return x; return L[0] };
// De 1 a 3 soldados al azar entre los tipos de la zona. En grupos de 3 entra un grande como mucho y dos a distancia
const tipos = z => Object.keys(TROPA).filter(t => (TROPA[t].des || 0) <= z);
function grupo(z, fila, rnd = Math.random) {
  const n = Math.min(z || fila ? 3 : 2, 1 + (rnd() * 3 | 0)), out = [], hay = f => out.filter(([t]) => f(TROPA[t], t)).length;
  for (let i = 0; i < n; i++) { const libres = t => COLORES[z].filter(c => !out.some(g => g[0] === t && g[1] === c)), L = tipos(z).filter(t => { const T = TROPA[t]; return libres(t).length && !(T.grande && hay(o => o.grande)) && !(T.solo && hay((o, k) => k === t)) && !(T.lejos && hay(o => o.lejos) > 1) && !(T.apoyo && n < 2) }); const t = sortea(L, k => TROPA[k].w * (z && TROPA[k].des === z ? 1.6 : 1) / (1 + 2 * hay((o, t) => t === k)), rnd), C = libres(t); out.push([t, C[rnd() * C.length | 0]]) }
  // En un mismo grupo no se repite el color de cabello
  const P = [...PELOS].sort(() => rnd() - .5); out.forEach(g => { if (conPelo(g[0])) g.push(P.pop()) });
  return out;
}
const tropa3 = (g, z, elite = 0) => g.map(([t, c, p], i) => soldado(t, c, z, g.length, elite && !i, p ?? (conPelo(t) ? PELOS[(i * 7 + t.length + c.length) % 4] : '')));
function mapa(z, rnd = Math.random) {
  const rows = Array.from({ length: FILAS }, () => Array(CARRILES).fill(null)), ed = Array.from({ length: FILAS }, () => []);
  const ini = [0, 1, 2, 3].sort(() => rnd() - .5).slice(0, 3);
  for (const s of ini) { let c = s; for (let f = 0; f < FILAS; f++) { rows[f][c] ??= { l: c, to: [] }; if (f === FILAS - 1) break; let L = [-1, 0, 1].map(d => c + d).filter(x => x >= 0 && x < CARRILES && !ed[f].some(([a, b]) => (a < c && b > x) || (a > c && b < x))); const x = L[rnd() * L.length | 0] ?? c; ed[f].push([c, x]); if (!rows[f][c].to.includes(x)) rows[f][c].to.push(x); c = x } }
  rows.forEach((r, f) => r.forEach(n => { if (!n) return; n.t = f === 0 ? 'pelea' : f === FILAS - 1 ? 'fogata' : sortea(['pelea', 'elite', 'cofre'], t => ({ pelea: 6, elite: f > 1 ? 2.4 : 0, cofre: 1.6 })[t], rnd); if (n.t === 'pelea') n.g = grupo(z, f, rnd); if (n.t === 'elite') n.g = [[sortea(tipos(z).filter(t => !TROPA[t].apoyo), t => TROPA[t].grande ? 2.5 : 1, rnd), 'dorado'], ...(z && rnd() < .6 ? [[sortea(tipos(z).filter(t => !TROPA[t].grande), t => TROPA[t].apoyo ? 2 : 1, rnd), COLORES[z][0]]] : [])]; for (const g of n.g || []) if (!g[2] && conPelo(g[0])) g.push(pelo_(g[0], rnd)) }));
  return rows;
}
// Casillas a las que se puede ir desde donde vas
const salidas = R => R.fila + 1 >= FILAS ? ['jefe'] : R.fila < 0 ? R.map[0].flatMap((n, i) => n ? [i] : []) : R.map[R.fila][R.col].to;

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

// todo: pantallas pendientes antes de volver al mapa
const newRun = lv => ({ lv, at: 0, hp: 100, ups: {}, gear: {}, pts: { fuerza: 0, guardia: 0, vida: 0, alma: 0, agilidad: 0, suerte: 0 }, ms: 0, ok: 0, all: 0, todo: ['arma'], lives: LEVELS[lv].vidas, caidas: 0, map: mapa(0), fila: -1, col: 0, give: 0 });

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

// foe: un rival o una lista. s.F, s.ehp, s.next... hablan siempre del rival en turno (s.cur)
function newFight(run, foe) {
  const b = build(run), L = (Array.isArray(foe) ? foe : [typeof foe === 'object' ? foe : FOES[foe]]);
  const s = { b, hp: Math.min(run.hp, b.hp), max: b.hp, soul: Math.min(SOUL, 1 + b.start), uses: 2 + b.uses, streak: 0, cur: 0, now: null, ayuda: Math.min(.45, LEVELS[run.lv].ayuda * (run.caidas || 0)), marca: 0, sangre: 0, sangreD: 0, guardia: 0, d: 100 / b.ag, foes: L.map((F, i) => ({ F, ehp: F.hp, emax: F.hp, burn: 0, burnT: 0, supUsed: 0, next: null, esc: F.esc || 0, conj: 0, oculto: 0, curas: 0, e: 100 / F.ag + i * 1.5 })) };
  for (const k of ['F', 'ehp', 'emax', 'burn', 'burnT', 'supUsed', 'next']) Object.defineProperty(s, k, { get() { return this.foes[this.cur][k] }, set(v) { this.foes[this.cur][k] = v } });
  return s;
}
const vivos = s => s.foes.flatMap((f, i) => f.ehp > 0 ? [i] : []);
// Turnos por agilidad: cada quien espera 100 / agilidad entre turnos. Devuelve 'd' o el número de rival
function sigue(s, c) { let w = 'd', t = c.d; for (const i of vivos(s)) if (c.e[i] < t) { t = c.e[i]; w = i } return w }
const avanza = (s, c, w) => { if (w === 'd') c.d += 100 / s.b.ag; else c.e[w] += 100 / s.foes[w].F.ag };
function takeTurn(s) { const c = { d: s.d, e: s.foes.map(f => f.e) }, w = sigue(s, c); avanza(s, c, w); s.d = c.d; s.foes.forEach((f, i) => f.e = c.e[i]); if (w !== 'd') s.cur = w; else s.guardia = 0; return s.now = w }
function queue(s, n) { const c = { d: s.d, e: s.foes.map(f => f.e) }, out = []; while (out.length < n) { const w = sigue(s, c); out.push(w); avanza(s, c, w) } return out }
const canUse = (s, k) => k === 'aire' ? s.uses > 0 && s.hp < s.max : s.soul >= ACTS[k].c;

// Un jefe con fase 2 nunca cae sin transformarse: su primera fase no baja del 30% de vida
const PISO = .3, FASE = .5;
function baja(s, d) { const f = s.foes[s.cur], v = Math.max(f.F.f2 ? Math.ceil(f.emax * PISO) : 0, f.ehp - d); f.ehp = Math.min(f.ehp, v) }
// A media vida cambia de forma y conserva la vida que le queda. Devuelve su lugar en la pelea, o -1
function fase2(s) { const i = s.foes.findIndex(f => f.F.f2 && f.ehp > 0 && f.ehp <= f.emax * FASE); if (i >= 0) { const f = s.foes[i]; f.F = f.F.f2; f.next = null; f.supUsed = f.conj = f.oculto = f.burnT = 0; f.esc = f.F.esc || 0 } return i }

// Daño de un golpe de Delta. perfect: tocó a tiempo
// extra: golpe que alcanza a otro rival, no cuenta para la racha
function strike(s, k, perfect, rnd = Math.random, extra = 0) {
  const a = ACTS[k], b = s.b, f = s.foes[s.cur], o = {};
  if (f.F.elude && !perfect) { if (!extra) s.streak = 0; return { d: 0, miss: 1, heal: 0, crit: false } }
  let m = 1 + b.dmg;
  if (a.c) m *= 1 + b.skill;
  if (perfect) { if (!extra) s.streak++; m *= 1 + PERFECT_ATK + b.atk; m *= 1 + Math.min(.5, b.streak * (s.streak - 1)) } else if (!extra) s.streak = 0;
  if (b.exec && s.ehp < s.emax / 3) m *= 1 + b.exec;
  const crit = rnd() < b.crit; if (crit) m *= 2;
  if (f.esc) { m *= .5; o.coraza = 1; if (perfect && !--f.esc) o.rota = 1 }
  if (f.oculto && (perfect || !f.F.fase)) { f.oculto = 0; o.visto = 1; if (f.next?.base) f.next = f.next.base }
  const d = Math.max(1, Math.round(a.d * m));
  baja(s, d);
  const heal = b.leech ? Math.min(s.max - s.hp, Math.round(d * b.leech)) : 0; s.hp += heal;
  if (a.c && b.burn) { s.burn = b.burn; s.burnT = 3 }
  return { d, crit, heal, ...o };
}
function breathe(s) { const h = Math.min(s.max - s.hp, ACTS.aire.heal + s.b.heal); s.hp += h; s.uses--; s.sangre = s.marca = 0; return h }

// Cubrirse: menos daño, también de los imparables, y sin efectos hasta el siguiente turno. Da 1 de alma
function cubre(s) { s.guardia = 1; guardSoul(s) }

// Alma que dejan los ataques gratis. full: completó el combo
function gainSoul(s, k, full) { if (!ACTS[k].c) s.soul = Math.min(SOUL, s.soul + 1 + (full ? (ACTS[k].hits.length > 1 ? 1 : 0) + s.b.gain : 0)) }

// Daño de un golpe del rival. Si es imparable (h.u), ok quiere decir que lo esquivó
function hurt(s, mv, h, ok, lv, rnd = Math.random) {
  const b = s.b, F = s.F, mk = s.marca && !ok, raw = (h.d || mv.d) * LEVELS[lv].dmg * (1 - s.ayuda) * (1 - b.armor) * (mk ? 1.5 : 1) * (s.guardia ? 1 - ACTS.cubrir.guard : 1);
  const total = ok && !h.u && rnd() < b.zero;
  const d = total ? 0 : h.u ? (ok ? 0 : Math.round(raw)) : Math.max(1, Math.round(raw * (ok ? 1 - PERFECT_DEF - b.def : 1)));
  s.hp = Math.max(0, s.hp - d);
  let counter = 0, heal = 0, leech = 0;
  if (ok && s.hp > 0) {
    if (b.counter) { counter = Math.round(b.counter * (1 + b.countermul) * (1 + b.dmg)); baja(s, counter) }
    if (b.defheal) { heal = Math.min(s.max - s.hp, b.defheal); s.hp += heal }
  }
  if (mv.leech && !ok) { leech = Math.min(s.emax - s.ehp, Math.round(d * mv.leech)); if (s.ehp > 0) s.ehp += leech }
  // Efectos de la tropa cuando no te cubres
  const o = {}; if (mk) { s.marca = 0; o.golpeMarca = 1 }
  if (!ok && s.hp > 0 && !s.guardia) { if (F.marca && !mk) o.marca = s.marca = 1; if (F.roba && s.soul) { s.soul--; o.robo = 1 } if (F.sangra) { s.sangre = 3; s.sangreD = F.sangra; o.sangra = 1 } }
  return { d, total, counter, heal, leech, ...o };
}
// Defender todos los golpes de un turno da 1 de alma
const guardSoul = s => { s.soul = Math.min(SOUL, s.soul + 1) };
function burnTick(s) { if (!s.burnT) return 0; s.burnT--; const d = Math.min(s.ehp, s.burn); baja(s, d); return d }

// El sangrado quita vida al empezar el turno de Delta, pero no lo tumba
function sangraTick(s) { if (!s.sangre) return 0; s.sangre--; const d = Math.min(s.hp - 1, s.sangreD); s.hp -= d; return d }
// Turnos que no atacan: curar, esconderse o cargar un conjuro. Devuelve qué pasó, o nada si el rival ataca
const esEspecial = (s, m = s.next) => !!(m.cura || m.sombra || (m.carga && !s.foes[s.cur].conj));
function especial(s) {
  const m = s.next, f = s.foes[s.cur]; if (!esEspecial(s)) { f.conj = f.oculto = 0; return null }
  if (m.sombra) { f.oculto = 1; return { t: 'sombra' } } if (m.carga) { f.conj = 1; return { t: 'conjuro' } }
  const i = vivos(s).sort((a, b) => s.foes[a].ehp / s.foes[a].emax - s.foes[b].ehp / s.foes[b].emax)[0], o = s.foes[i], n = Math.min(o.emax - o.ehp, Math.round(o.emax * m.cura)); o.ehp += n; f.curas++; return { t: 'cura', i, n };
}
// Un combo completo corta el conjuro que se está cargando
function corta(s, i) { const f = s.foes[i]; if (!f.conj || f.ehp <= 0) return 0; const c = s.cur; f.conj = 0; s.cur = i; plan(s, Math.random, 1); s.cur = c; return 1 }

function plan(s, rnd = Math.random, sinCarga = 0) {
  const f = s.foes[s.cur], M = s.F.moves; if (f.conj) return s.next;
  const cu = M.find(m => m.cura), so = M.find(m => m.sombra);
  if (cu && f.curas < 2 && vivos(s).some(i => s.foes[i].ehp < s.foes[i].emax * .65) && rnd() < .7) return s.next = cu;
  if (so && !f.oculto && rnd() < .45) return s.next = so;
  if (s.F.sup && !s.supUsed && s.ehp <= s.emax * (s.F.sup.en || .5)) { s.supUsed = 1; return s.next = s.F.sup }
  const ms = sinCarga ? M.filter(m => !m.carga) : M, fin = m => s.next = f.oculto ? { ...m, d: Math.round(m.d * 1.6), base: m } : m; let r = rnd() * ms.reduce((t, m) => t + m.w, 0);
  for (const m of ms) if ((r -= m.w) < 0) return fin(m);
  return fin(ms[0]);
}
function offer(run, n = 3, rnd = Math.random) {
  const pool = UPS.filter(u => (run.ups[u.k] || 0) < u.max), out = [];
  while (out.length < n && pool.length) out.push(pool.splice(rnd() * pool.length | 0, 1)[0].k);
  return out;
}
// Sube la vida máxima sin perder la vida ganada
function change(run, fn) { const a = build(run).hp; fn(); const b = build(run).hp; run.hp = Math.max(1, Math.min(b, run.hp + Math.max(0, b - a))) }
if (typeof module !== 'undefined') module.exports = { LEVELS, ACTS, FOES, UPS, GEAR, STATS, POINTS, SOUL, newRun, build, newFight, canUse, strike, takeTurn, queue, gainSoul, guardSoul, breathe, cubre, fase2, hurt, burnTick, plan, offer, change, vivos, mapa, salidas, tropa3, soldado, jefe, FILAS, grupo, sangraTick, especial, corta, TROPA, COLORES };
