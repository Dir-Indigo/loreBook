/**
 * Centralized Application Constants & Theme Palettes
 * Lorebook & Worldbuilding Platform
 */

export const APP_CONFIG = {
  NAME: 'Lorebook Studio',
  VERSION: 'v1.3.0',
  EVENT_TITLE_MAX_LENGTH: 55,
  ZOOM_COMPACT_THRESHOLD: 0.72,
  // Copias de seguridad que se conservan por capítulo; al crear una nueva se elimina la más antigua
  MAX_CHAPTER_VERSIONS: 3,
  // Copias de seguridad que se conservan por evento; al crear una nueva se eliminan las más antiguas
  MAX_EVENT_VERSIONS: 2,
};

export const USER_ROLES = {
  SUPERADMIN: 'superadmin',
  WRITER: 'writer',
};

export const CHARACTER_ARCHETYPES = [
  'Protagonista',
  'Secundario',
  'Terciario',
  'Antagonista',
  'Deuteragonista',
  'Esbirro',
  'Mentor',
  'Ambiental',
];

export const CHARACTER_GENDERS = [
  'Masculino',
  'Femenino',
  'No binario',
  'Andrógino',
  'Fluido',
  'Desconocido / No aplica',
];

export const CHARACTER_ALIGNMENTS = [
  'Legal Bueno',
  'Neutral Bueno',
  'Caótico Bueno',
  'Legal Neutral',
  'Neutral Verdadero',
  'Caótico Neutral',
  'Legal Malvado',
  'Neutral Malvado',
  'Caótico Malvado',
];

export const CHARACTER_LIFE_STAGES = [
  'Infante / Niño',
  'Adolescente',
  'Joven Adulto',
  'Adulto',
  'Veterano / Maduro',
  'Anciano',
  'Inmortal / Ancestral',
];

export const CHARACTER_VITAL_STATUSES = [
  'Vivo',
  'Fallecido',
  'Desaparecido',
  'No-muerto / Resucitado',
  'Sellado / En éxtasis',
];


export const RELATIONSHIP_TYPES = [
  'Aliado',
  'Rival',
  'Familia',
  'Romance',
  'Mentor / Aprendiz',
  'Enemigo',
  'Pacto / Juramento',
  'Subordinado',
  'Desconocido',
];

/** Niveles de relevancia de un evento. El primero (`medium`) es el valor por defecto. */
export const EVENT_IMPORTANCE = [
  { value: 'medium', label: 'Principal' },
  { value: 'low', label: 'Secundario' },
  { value: 'high', label: 'Clímax' },
];

/** `legendary` ya no se ofrece: lo guardado con ese valor se trata como Clímax. */
export const normalizeImportance = (value) => (value === 'legendary' ? 'high' : value || 'medium');

export const CHARACTER_COLOR_PALETTE = [
  // --- PRIMARIOS MATE (Posiciones 0 a 2) ---
  '#0284c7', // Azul Cerúleo Mate (Primario)
  '#eab308', // Amarillo Mostaza / Dorado Mate (Primario)
  '#be123c', // Rojo Carmesí Mate (Primario)

  // --- SECUNDARIOS MATE (Posiciones 3 a 5) ---
  '#16a34a', // Verde Hoja Mate (Secundario)
  '#ea580c', // Naranja Terracota Mate (Secundario)
  '#7c3aed', // Violeta / Púrpura Mate (Secundario)

  // --- NEUTROS Y COMPLEMENTARIOS MATE (Posiciones 6 a 10) ---
  '#0d9488', // Verde Azulado / Teal Mate
  '#be185d', // Rosa Magenta Mate
  '#854d0e', // Ocre / Tierra Mate
  '#64748b', // Gris Pizarra Medio Mate
  '#1e293b', // Azul Oscuro / Grafito Mate
];

/** Color por defecto de entidades con color de usuario (tableros, carpetas, eventos, personajes). */
export const DEFAULT_ENTITY_COLOR = '#8c6d53';

/**
 * Colores semánticos de estado por modo. Se exponen en el tema como `palette.custom.status` y
 * `palette.custom.diff`; los pares texto/fondo cumplen contraste >= 4.5:1 sobre el fondo de cada modo.
 */
export const STATUS_COLORS = {
  light: {
    success: '#1a7f37',
    warning: '#9a6700',
    danger: '#cf222e',
    info: '#0969da',
    diff: {
      added: '#1a7f37',
      addedBg: 'rgba(26, 127, 55, 0.12)',
      removed: '#cf222e',
      removedBg: 'rgba(207, 34, 46, 0.10)',
    },
  },
  dark: {
    success: '#3fb950',
    warning: '#d29922',
    danger: '#f85149',
    info: '#58a6ff',
    diff: {
      added: '#3fb950',
      addedBg: 'rgba(63, 185, 80, 0.15)',
      removed: '#f85149',
      removedBg: 'rgba(248, 81, 73, 0.15)',
    },
  },
};

/**
 * 3 Curated Anti-Fatigue Matte Color Themes (RNF-3, RF-5.3, RF-5.4, RF-5.5)
 * Non-glossy, soft on the eyes, balanced contrast for long writing sessions with harmonious secondary accents.
 */
export const MATTE_THEMES = {
  // Tema por defecto. La clave se mantiene porque es la que queda guardada en las preferencias.
  warm_sand: {
    id: 'warm_sand',
    name: 'Sepia Escritor',
    description: 'Tonalidades crema y tierra suave con un contraste verde salvia mate armonioso.',
    mode: 'light',
    palette: {
      primary: {
        main: '#9c4f24', // Cobre
        light: '#ecc6aa',
        dark: '#76391a',
        contrastText: '#ffffff',
      },
      secondary: {
        main: '#2f6157', // Verde Salvia Profundo
        light: '#78a89f',
        dark: '#21463f',
        contrastText: '#ffffff',
      },
      background: {
        default: '#f6f2ea',
        paper: '#fffdf9',
        canvas: '#f1ebe0',
        sidebar: '#ebe2d3',
        subtle: '#f4eee4',
      },
      text: {
        primary: '#241d18',
        secondary: '#5c5047',
        disabled: '#9a8d81',
      },
      divider: '#ddd0bd',
      node: {
        bg: '#fffdf9',
        border: '#cdbfab',
        borderActive: '#9c4f24',
        compactBg: '#f1ebe0',
      },
      // Barra superior "tinta": ancla el contraste. Los temas sin `topbar` conservan su barra actual.
      topbar: {
        bg: '#2b221c',
        text: '#f6efe4',
        border: '#55473b',
        hover: 'rgba(246, 239, 228, 0.10)',
        accent: '#eaa876',
        accentText: '#241a13',
        secondary: '#9fd0c3',
      },
      tagColors: ['#8c6d53', '#4a7c72', '#b26a45', '#5d6d7e', '#827717', '#9c6b6b'],
    },
  },

  muted_dark: {
    id: 'muted_dark',
    name: 'Noche Atenuada',
    description: 'Modo carbón suave no reflectante con acento ámbar/albaricoque cálido mate.',
    mode: 'dark',
    palette: {
      primary: {
        main: '#9fa8da', // Índigo / Lavanda atenuado
        light: '#c5cae9',
        dark: '#5c6bc0',
        contrastText: '#12161f',
      },
      secondary: {
        main: '#e09f67', // Ámbar Albaricoque Cálido Mate
        light: '#f0bc8e',
        dark: '#b2743e',
        contrastText: '#12161f',
      },
      background: {
        default: '#1a1d24',
        paper: '#222731',
        canvas: '#16181f',
        sidebar: '#1e222b',
        subtle: '#2a303d',
      },
      text: {
        primary: '#e3e8f0',
        secondary: '#9ea8b6',
        disabled: '#5a6473',
      },
      divider: '#2d3442',
      node: {
        bg: '#222731',
        border: '#333b4d',
        borderActive: '#9fa8da',
        compactBg: '#2a303d',
      },
      tagColors: ['#9fa8da', '#e09f67', '#80cbc4', '#ce93d8', '#ffab91', '#81c784'],
    },
  },

  slate_executive: {
    id: 'slate_executive',
    name: 'Gris Ejecutivo',
    description: 'Paleta pizarra moderna y limpia con acento cobre/ocre mate de alto impacto.',
    mode: 'light',
    palette: {
      primary: {
        main: '#334155', // Pizarra grafito profundo
        light: '#64748b',
        dark: '#1e293b',
        contrastText: '#f8fafc',
      },
      secondary: {
        main: '#c26a27', // Ocre / Cobre Mate Ejecutivo
        light: '#df8d4f',
        dark: '#914a14',
        contrastText: '#ffffff',
      },
      background: {
        default: '#f1f5f9',
        paper: '#ffffff',
        canvas: '#e2e8f0',
        sidebar: '#e8edf3',
        subtle: '#cbd5e1',
      },
      text: {
        primary: '#0f172a',
        secondary: '#475569',
        disabled: '#94a3b8',
      },
      divider: '#cbd5e1',
      node: {
        bg: '#ffffff',
        border: '#cbd5e1',
        borderActive: '#334155',
        compactBg: '#e2e8f0',
      },
      tagColors: ['#334155', '#c26a27', '#0d9488', '#2563eb', '#7c3aed', '#dc2626'],
    },
  },
};
