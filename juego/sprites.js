// Medidas de cada hoja: ancho y alto del cuadro, cuántos cuadros y escala
const SPR = {};
SPR.bjorn = {"idle": [295, 250, 8, 1.3], "golpe": [295, 250, 8, 1.3], "ko": [295, 250, 9, 1.3], "ligero": [295, 250, 11, 1.3], "fuerte": [295, 250, 9, 1.3], "esp2": [295, 250, 13, 1.3], "super": [295, 250, 9, 1.3]};
SPR.bjorn2 = {"idle": [296, 250, 8, 1.3], "golpe": [296, 250, 8, 1.3], "ko": [296, 250, 9, 1.3], "ligero": [296, 250, 11, 1.3], "fuerte": [296, 250, 9, 1.3], "esp2": [296, 250, 13, 1.3], "esp1": [296, 250, 9, 1.3], "super": [296, 250, 13, 1.3], "furia": [296, 250, 9, 1.3]};
SPR.vespera = {"idle": [257, 250, 8, 1.3], "golpe": [257, 250, 8, 1.3], "ko": [257, 250, 7, 1.3], "ligero": [257, 250, 11, 1.3], "fuerte": [257, 250, 11, 1.3], "esp1": [257, 250, 13, 1.3], "esp2": [257, 250, 13, 1.3]};
SPR.vespera2 = {"idle": [265, 250, 8, 1.25], "golpe": [265, 250, 8, 1.25], "ko": [265, 250, 8, 1.25], "ligero": [265, 250, 10, 1.25], "fuerte": [265, 250, 11, 1.25], "esp2": [265, 250, 13, 1.25], "super": [265, 250, 13, 1.25], "furia": [265, 250, 9, 1.25]};
SPR.nyxara = {"idle": [281, 250, 8, 1.25], "golpe": [281, 250, 8, 1.25], "ko": [281, 250, 9, 1.25], "ligero": [281, 250, 9, 1.25], "fuerte": [281, 250, 9, 1.25], "esp1": [281, 250, 9, 1.25], "esp2": [281, 250, 11, 1.25], "super": [281, 250, 13, 1.25]};
SPR.nyxara2 = {"idle": [286, 250, 8, 1.35], "golpe": [286, 250, 8, 1.35], "ko": [286, 250, 9, 1.35], "ligero": [286, 250, 12, 1.35], "fuerte": [286, 250, 10, 1.35], "esp1": [286, 250, 9, 1.35], "esp2": [286, 250, 10, 1.35], "sombra": [286, 250, 9, 1.35], "super": [286, 250, 13, 1.35], "furia": [286, 250, 9, 1.35]};
SPR.lilith = {"idle": [283, 250, 8, 1.15], "golpe": [283, 250, 8, 1.15], "ko": [283, 250, 9, 1.15], "ligero": [283, 250, 12, 1.15], "fuerte": [283, 250, 11, 1.15], "esp1": [283, 250, 9, 1.15], "esp2": [283, 250, 10, 1.15], "super": [283, 250, 13, 1.15]};
SPR.lilith2 = {"idle": [308, 250, 8, 1.5], "golpe": [308, 250, 8, 1.5], "ko": [308, 250, 9, 1.5], "ligero": [308, 250, 11, 1.5], "fuerte": [308, 250, 10, 1.5], "esp1": [308, 250, 10, 1.5], "esp2": [308, 250, 10, 1.5], "super": [308, 250, 13, 1.5], "furia": [308, 250, 9, 1.5]};
// Delta de espaldas (PixelLab). El cuarto número agranda el cuadro para igualar la altura de los demás
SPR.dr = {"idle": [256, 246, 8, 1.22], "pomo": [256, 246, 9, 1.22], "tajo": [256, 246, 9, 1.22], "tajo2": [256, 246, 9, 1.22], "estocada": [256, 246, 9, 1.22], "sablazo": [256, 246, 9, 1.22], "filo": [256, 246, 13, 1.22], "parry": [256, 246, 9, 1.22], "esquiva": [256, 246, 9, 1.22], "golpe": [256, 246, 9, 1.22], "ko": [256, 246, 9, 1.22], "victoria": [256, 246, 9, 1.22], "victoria2": [256, 246, 9, 1.22], "victoria3": [256, 246, 9, 1.22]};
// Soldados (PixelLab). Las hojas son azules; el juego cambia el color de la tela al cargarlas
SPR.raso = {"idle": [282, 250, 8, 1.1], "tajo": [282, 250, 9, 1.1], "estoc": [282, 250, 9, 1.1], "salto": [282, 250, 9, 1.1], "golpe": [282, 250, 9, 1.1], "ko": [282, 250, 9, 1.1]};
SPR.pesado = {"idle": [326, 250, 8, 1.35], "barrido": [326, 250, 9, 1.35], "mazo": [326, 250, 9, 1.35], "carga": [326, 250, 9, 1.35], "golpe": [326, 250, 9, 1.35], "ko": [326, 250, 9, 1.35]};
SPR.ligera = {"idle": [312, 250, 8, 1.05], "corte": [312, 250, 9, 1.05], "giro": [312, 250, 9, 1.05], "golpe": [312, 250, 9, 1.05], "ko": [312, 250, 9, 1.05]};
SPR.pesada = {"idle": [325, 250, 8, 1.2], "barrido": [325, 250, 9, 1.2], "mazo": [325, 250, 9, 1.2], "embate": [325, 250, 9, 1.2], "golpe": [325, 250, 9, 1.2], "ko": [325, 250, 9, 1.2]};
SPR.mago = {"idle": [336, 250, 8, 1.2], "rayo": [336, 250, 9, 1.2], "conjuro": [336, 250, 9, 1.2], "mano": [336, 250, 9, 1.2], "golpe": [336, 250, 9, 1.2], "ko": [336, 250, 9, 1.2]};
SPR.maga = {"idle": [344, 250, 8, 1.17], "rayo": [344, 250, 9, 1.17], "cura": [344, 250, 9, 1.17], "golpe": [344, 250, 9, 1.17], "ko": [344, 250, 9, 1.17]};
SPR.arquero = {"idle": [324, 250, 8, 1.1], "flecha": [324, 250, 9, 1.1], "carga": [324, 250, 9, 1.1], "golpe": [324, 250, 9, 1.1], "ko": [324, 250, 9, 1.1]};
SPR.arquera = {"idle": [328, 250, 8, 1.08], "flecha": [328, 250, 9, 1.08], "salto": [328, 250, 9, 1.08], "golpe": [328, 250, 9, 1.08], "ko": [328, 250, 9, 1.08]};
SPR.asesino = {"idle": [310, 250, 8, 1.17], "tajo": [310, 250, 9, 1.17], "salto": [310, 250, 9, 1.17], "golpe": [310, 250, 9, 1.17], "ko": [310, 250, 9, 1.17]};
SPR.asesina = {"idle": [307, 250, 8, 1.15], "tajo": [307, 250, 9, 1.15], "estoc": [307, 250, 9, 1.15], "sombra": [307, 250, 9, 1.15], "golpe": [307, 250, 9, 1.15], "ko": [307, 250, 9, 1.15]};
const TELA = {"azul": [40, 76, 184], "rojo": [190, 34, 44], "verde": [34, 140, 62], "morado": [128, 48, 176], "dorado": [204, 146, 30], "negro": [52, 52, 64]};
const TIPOS = ['raso', 'pesado', 'ligera', 'pesada', 'mago', 'maga', 'arquero', 'arquera', 'asesino', 'asesina'];
for (const t of TIPOS) for (const c in TELA) SPR[t + '_' + c] = SPR[t];
// Cabello de las soldados: las hojas lo traen rojo y el juego lo cambia al cargarlas. Va en el nombre: maga_azul-rubio
const PELO = { negro: [52, 50, 66], rojo: null, rubio: [232, 184, 88], castano: [136, 82, 46] };
const FEM = ['ligera', 'pesada', 'maga', 'arquera', 'asesina'];
for (const t of FEM) for (const c in TELA) for (const p in PELO) if (PELO[p]) SPR[`${t}_${c}-${p}`] = SPR[t];
