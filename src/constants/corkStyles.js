/**
 * Fondo de los tableros (ideas, personajes, tramas y panel de detalles):
 * corcho en los temas claros y, en el modo oscuro, un fondo liso con pocas estrellas.
 */

// Grano generado con SVG: da textura de papel y corcho sin imágenes externas
export const grain = (frequency, opacity) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${frequency}' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='160' height='160' filter='url(#n)' opacity='${opacity}'/></svg>`
  )}")`;

const isNight = (t) => t.palette.mode === 'dark';

// Color de base del tablero; también lo usa la esquina doblada de las hojas
export const corkColor = (t) => (isNight(t) ? '#19191c' : '#d6c0a0');

// Líneas punteadas dibujadas directamente sobre el tablero
export const boardLineColor = (t) => (isNight(t) ? 'rgba(255,255,255,0.16)' : 'rgba(60,35,10,0.35)');

// Corcho suave: poco ruido para que destaquen las notas y las cartas
const CORK_TEXTURE = [
  'radial-gradient(circle at 22% 30%, rgba(84,50,22,0.18) 0 1px, transparent 1.6px)',
  'radial-gradient(circle at 70% 70%, rgba(255,240,215,0.35) 0 1px, transparent 1.6px)',
  grain(0.6, 0.16),
].join(', ');

// Modo oscuro: unos pocos puntos de luz, colocados a mano para que no se amontonen
// [x, y, radio, opacidad] dentro de un mosaico de 520 px
const STARS = [
  [36, 58, 1, 0.5], [188, 24, 0.6, 0.28], [322, 96, 0.8, 0.36], [468, 44, 0.6, 0.24],
  [104, 168, 0.7, 0.3], [258, 196, 1.1, 0.48], [430, 214, 0.7, 0.28], [44, 290, 0.6, 0.22],
  [176, 322, 0.8, 0.34], [352, 308, 0.6, 0.26], [494, 352, 0.9, 0.4], [110, 442, 0.9, 0.42],
  [288, 418, 0.6, 0.24], [402, 478, 0.7, 0.32], [226, 502, 0.6, 0.22],
];
const STAR_FIELD = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='520' height='520' fill='#fff'>${STARS.map(
    ([x, y, radius, opacity]) => `<circle cx='${x}' cy='${y}' r='${radius}' opacity='${opacity}'/>`
  ).join('')}</svg>`
)}")`;

export const corkBoardSx = {
  bgcolor: corkColor,
  backgroundImage: (t) => (isNight(t) ? STAR_FIELD : CORK_TEXTURE),
  backgroundSize: (t) => (isNight(t) ? '520px 520px' : '23px 19px, 31px 29px, 160px 160px'),
  backgroundBlendMode: (t) => (isNight(t) ? 'normal' : 'multiply, normal, multiply'),
  backgroundAttachment: 'local', // el fondo se desplaza junto con el contenido
};

// Fondo de papel para los textos sueltos, que sobre el corcho no se leerían bien
export const boardLabelSx = {
  width: 'fit-content',
  maxWidth: '100%',
  mx: 'auto',
  px: 3,
  bgcolor: 'background.paper',
  borderRadius: '4px',
  boxShadow: '0 3px 8px rgba(0,0,0,0.28)',
};
