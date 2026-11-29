import React from 'react';
import { Box } from '@mui/material';
import { getLuminance, useTheme } from '@mui/material/styles';

/**
 * Illustration — figuras propias de la aplicación (SVG local, sin archivos ni librerías externas).
 * Toman los colores del tema activo. Son decorativas: el texto que las acompaña explica el estado.
 *
 * Escenas: 'loading', 'library', 'manuscript', 'characters', 'ideas', 'timeline', 'links', 'globe', 'search'
 */

const getColors = (theme) => {
  const { palette } = theme;
  // Sin tonos casi negros: si el color principal del tema es muy oscuro se usa su variante clara
  const primary = getLuminance(palette.primary.main) < 0.08 ? palette.primary.light : palette.primary.main;
  return {
    primary,
    secondary: palette.secondary.main,
    accent: palette.custom?.topbar?.accent || palette.secondary.light,
    paper: palette.mode === 'dark' ? '#f1e9dc' : palette.background.paper,
    paperLine: palette.mode === 'dark' ? '#b9ab98' : palette.divider,
    surface: palette.background.paper,
    wood: '#b8916b',
  };
};

// Animaciones definidas en globals.css. Van en un <g> propio para no pisar el atributo transform.
const motion = (animation, origin = 'center') => ({
  animation,
  transformBox: 'fill-box',
  transformOrigin: origin,
});

const float = (delay = 0, duration = 5) => motion(`illo-float ${duration}s ease-in-out ${delay}s infinite`);

function Halo({ c }) {
  return (
    <>
      <ellipse cx="120" cy="90" rx="104" ry="74" fill={c.primary} opacity="0.08" />
      <ellipse cx="120" cy="161" rx="78" ry="6" fill={c.primary} opacity="0.12" />
    </>
  );
}

function Spark({ x, y, size = 6, color, delay = 0 }) {
  const s = size;
  return (
    <g style={motion(`illo-pulse 2.8s ease-in-out ${delay}s infinite`)}>
      <path
        d={`M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z`}
        fill={color}
      />
    </g>
  );
}

function Avatar({ cx, cy, r = 12, color }) {
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill={color} />
      <path
        d={`M${cx - r * 1.7} ${cy + r * 2.9} C${cx - r * 1.6} ${cy + r * 0.9} ${cx + r * 1.6} ${cy + r * 0.9} ${cx + r * 1.7} ${cy + r * 2.9} Z`}
        fill={color}
      />
    </>
  );
}

// Formas por las que pasa una hoja al girar, de derecha a izquierda (comparten estructura para interpolarse)
const PAGE_TURN = [
  'M120 62 Q153 46 187 58 L187 127 Q153 115 120 131 Z',
  'M120 62 Q142 36 168 38 L168 107 Q142 105 120 131 Z',
  'M120 62 Q121 38 124 30 L124 99 Q121 107 120 131 Z',
  'M120 62 Q98 36 72 38 L72 107 Q98 105 120 131 Z',
  'M120 62 Q87 46 53 58 L53 127 Q87 115 120 131 Z',
];

// Libro abierto con las páginas pasando
function Loading({ c }) {
  return (
    <>
      <Halo c={c} />
      <g style={float(0, 4)}>
        <path d="M44 62 Q82 48 120 64 Q158 48 196 62 L196 136 Q158 124 120 140 Q82 124 44 136 Z" fill={c.primary} />
        <path d="M52 58 Q86 46 119 62 L119 130 Q86 116 52 128 Z" fill={c.paper} />
        <path d="M188 58 Q154 46 121 62 L121 130 Q154 116 188 128 Z" fill={c.paper} />
        <g stroke={c.paperLine} strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M64 72 Q86 66 106 74" />
          <path d="M64 86 Q86 80 106 88" />
          <path d="M64 100 Q86 94 106 102" />
          <path d="M134 74 Q154 66 176 72" />
          <path d="M134 88 Q154 80 176 86" />
          <path d="M134 102 Q154 94 176 100" />
        </g>
        {/* Dos hojas con desfase para que el paso de página sea continuo */}
        {['0s', '0.8s'].map((begin) => (
          <path key={begin} className="illo-page" d={PAGE_TURN[0]} opacity="0" fill={c.paper} stroke={c.paperLine} strokeWidth="1.5" strokeLinejoin="round">
            <animate attributeName="d" values={PAGE_TURN.join(';')} dur="1.6s" begin={begin} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.85;1" dur="1.6s" begin={begin} repeatCount="indefinite" />
          </path>
        ))}
        <path d="M112 134 L112 158 L120 151 L128 158 L128 134 Q120 138 112 134 Z" fill={c.secondary} />
      </g>
      <Spark x={44} y={38} size={7} color={c.primary} />
      <Spark x={198} y={34} size={5} color={c.secondary} delay={0.9} />
    </>
  );
}

// Pila de libros: elegir o crear una historia
function Library({ c }) {
  return (
    <>
      <Halo c={c} />
      <rect x="46" y="136" width="116" height="20" rx="4" fill={c.primary} />
      <rect x="58" y="136" width="8" height="20" fill={c.accent} />
      <rect x="56" y="116" width="102" height="20" rx="4" fill={c.secondary} />
      <rect x="136" y="116" width="8" height="20" fill={c.paper} opacity="0.7" />
      <rect x="50" y="97" width="108" height="19" rx="4" fill={c.accent} />
      <rect x="62" y="103" width="46" height="6" rx="3" fill={c.paper} opacity="0.75" />
      {/* Libro inclinado */}
      <g transform="rotate(14 178 156)">
        <rect x="166" y="82" width="26" height="74" rx="4" fill={c.wood} />
        <rect x="171" y="94" width="16" height="5" rx="2.5" fill={c.paper} opacity="0.75" />
        <rect x="171" y="136" width="16" height="5" rx="2.5" fill={c.paper} opacity="0.75" />
      </g>
      {/* Libro flotando */}
      <g style={float(0.2)}>
        <g transform="rotate(-8 104 54)">
          <rect x="72" y="30" width="62" height="48" rx="5" fill={c.primary} />
          <rect x="77" y="34" width="53" height="40" rx="3" fill={c.paper} />
          <path d="M103.5 34 L103.5 74" stroke={c.paperLine} strokeWidth="2" />
          <g stroke={c.paperLine} strokeWidth="3" strokeLinecap="round">
            <path d="M83 44 L97 44 M83 53 L97 53 M110 44 L123 44 M110 53 L123 53 M110 62 L119 62" />
          </g>
          <path d="M84 74 L84 90 L89 85 L94 90 L94 74 Z" fill={c.secondary} />
        </g>
      </g>
      <Spark x={52} y={48} size={7} color={c.primary} />
      <Spark x={166} y={36} size={9} color={c.accent} delay={0.7} />
      <Spark x={198} y={68} size={5} color={c.secondary} delay={1.4} />
    </>
  );
}

// Libro abierto con pluma escribiendo
function Manuscript({ c }) {
  return (
    <>
      <Halo c={c} />
      <path d="M38 78 Q78 62 120 80 Q162 62 202 78 L202 150 Q162 138 120 156 Q78 138 38 150 Z" fill={c.primary} />
      <path d="M46 73 Q82 60 119 78 L119 146 Q82 130 46 142 Z" fill={c.paper} />
      <path d="M194 73 Q158 60 121 78 L121 146 Q158 130 194 142 Z" fill={c.paper} />
      <g stroke={c.paperLine} strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M60 88 Q84 82 106 91" />
        <path d="M60 101 Q84 95 106 104" />
        <path d="M60 114 Q84 108 106 117" />
        <path d="M60 127 Q74 123 86 127" />
        <path d="M134 91 Q156 82 180 88" />
      </g>
      {/* Línea que se va escribiendo */}
      <path d="M134 106 Q146 98 156 104 T180 102" stroke={c.primary} strokeWidth="3" strokeLinecap="round" fill="none" strokeDasharray="8 6" style={{ animation: 'illo-dash 1.8s linear infinite' }} />
      <path d="M72 144 L72 168 L80 161 L88 168 L88 140 Q80 140 72 144 Z" fill={c.secondary} />
      {/* Pluma */}
      <g style={motion('illo-sway 4s ease-in-out infinite', 'left bottom')}>
        <path d="M157 101 C160 70 178 38 212 22 C214 52 196 80 164 94 Z" fill={c.accent} />
        <path d="M156 106 C170 80 188 52 208 28" stroke={c.primary} strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <path d="M156 106 L160 94 L166 97 Z" fill={c.primary} />
      </g>
      <Spark x={50} y={40} size={8} color={c.accent} />
      <Spark x={92} y={28} size={5} color={c.secondary} delay={1.1} />
    </>
  );
}

function PortraitCard({ x, y, c, color, featured = false }) {
  return (
    <>
      <rect x={x} y={y} width="66" height="92" rx="9" fill={c.paper} stroke={featured ? c.primary : c.paperLine} strokeWidth={featured ? 2.5 : 1.5} />
      <rect x={x + 6} y={y + 6} width="54" height="52" rx="6" fill={color} opacity="0.2" />
      <Avatar cx={x + 33} cy={y + 26} r={10} color={color} />
      <rect x={x + 13} y={y + 66} width="40" height="6" rx="3" fill={color} opacity="0.8" />
      <rect x={x + 19} y={y + 77} width="28" height="5" rx="2.5" fill={c.paperLine} />
    </>
  );
}

function Characters({ c }) {
  return (
    <>
      <Halo c={c} />
      <g transform="rotate(-12 68 104)">
        <g style={float(0.6)}>
          <PortraitCard x={35} y={58} c={c} color={c.secondary} />
        </g>
      </g>
      <g transform="rotate(12 172 104)">
        <g style={float(1.2)}>
          <PortraitCard x={139} y={58} c={c} color={c.wood} />
        </g>
      </g>
      <g style={float(0)}>
        <PortraitCard x={87} y={42} c={c} color={c.primary} featured />
        <circle cx="153" cy="44" r="11" fill={c.accent} />
        <path d="M153 37 L155 42 L160 42.5 L156 46 L157.5 51 L153 48 L148.5 51 L150 46 L146 42.5 L151 42 Z" fill={c.paper} />
      </g>
      <Spark x={44} y={36} size={7} color={c.primary} delay={0.3} />
      <Spark x={202} y={44} size={5} color={c.secondary} delay={1.2} />
    </>
  );
}

function StickyNote({ x, y, fill, rotate, c, delay }) {
  return (
    <g transform={`rotate(${rotate} ${x + 25} ${y + 22})`}>
      <g style={motion(`illo-sway 6s ease-in-out ${delay}s infinite`, 'center top')}>
        <rect x={x} y={y} width="50" height="46" rx="3" fill={fill} />
        <g stroke={c.wood} strokeWidth="2.5" strokeLinecap="round" opacity="0.7">
          <path d={`M${x + 9} ${y + 17} L${x + 41} ${y + 17} M${x + 9} ${y + 26} L${x + 36} ${y + 26} M${x + 9} ${y + 35} L${x + 29} ${y + 35}`} />
        </g>
        <circle cx={x + 25} cy={y + 5} r="4.5" fill={c.primary} />
        <circle cx={x + 23.5} cy={y + 3.5} r="1.5" fill="#ffffff" opacity="0.7" />
      </g>
    </g>
  );
}

// Corcho con notas y una idea encendida
function Ideas({ c }) {
  return (
    <>
      <Halo c={c} />
      <rect x="34" y="50" width="150" height="106" rx="9" fill={c.wood} />
      <rect x="40" y="56" width="138" height="94" rx="5" fill="#d6c0a0" />
      <g fill={c.wood} opacity="0.6">
        <circle cx="54" cy="70" r="1.6" />
        <circle cx="108" cy="66" r="1.2" />
        <circle cx="164" cy="132" r="1.6" />
        <circle cx="70" cy="136" r="1.2" />
        <circle cx="120" cy="140" r="1.6" />
        <circle cx="100" cy="104" r="1.2" />
      </g>
      <StickyNote x={50} y={66} fill="#f9eed4" rotate={-6} c={c} delay={0} />
      <StickyNote x={113} y={72} fill="#e8f5e9" rotate={5} c={c} delay={0.8} />
      <StickyNote x={78} y={98} fill="#fde8d8" rotate={-2} c={c} delay={1.6} />
      {/* Bombilla */}
      <g style={float(0.3, 4.5)}>
        <g stroke={c.primary} strokeWidth="3.5" strokeLinecap="round" style={motion('illo-pulse 2.2s ease-in-out infinite')}>
          <path d="M190 8 L190 15 M164 20 L169 25 M216 20 L211 25 M156 44 L163 44 M224 44 L217 44" />
        </g>
        <path d="M190 22 C176 22 169 33 169 43 C169 52 175 56 178 62 C179 64 180 66 180 68 L200 68 C200 66 201 64 202 62 C205 56 211 52 211 43 C211 33 204 22 190 22 Z" fill={c.accent} stroke={c.primary} strokeWidth="2.5" />
        <path d="M184 48 L190 56 L196 48" stroke={c.primary} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <rect x="181" y="70" width="18" height="5" rx="2.5" fill={c.primary} />
        <rect x="184" y="77" width="12" height="5" rx="2.5" fill={c.primary} />
      </g>
    </>
  );
}

function SceneNode({ x, y, c, color, delay }) {
  return (
    <g style={float(delay)}>
      <rect x={x} y={y} width="58" height="40" rx="8" fill={c.paper} stroke={c.paperLine} strokeWidth="1.5" />
      <path d={`M${x} ${y + 12} L${x} ${y + 8} Q${x} ${y} ${x + 8} ${y} L${x + 50} ${y} Q${x + 58} ${y} ${x + 58} ${y + 8} L${x + 58} ${y + 12} Z`} fill={color} />
      <rect x={x + 9} y={y + 19} width="38" height="5" rx="2.5" fill={color} opacity="0.65" />
      <rect x={x + 9} y={y + 29} width="26" height="4" rx="2" fill={c.paperLine} />
      <circle cx={x} cy={y + 24} r="4" fill={color} stroke={c.paper} strokeWidth="1.5" />
      <circle cx={x + 58} cy={y + 24} r="4" fill={color} stroke={c.paper} strokeWidth="1.5" />
    </g>
  );
}

// Escenas conectadas por cables
function Timeline({ c }) {
  return (
    <>
      <Halo c={c} />
      <g fill="none" strokeWidth="3" strokeLinecap="round" strokeDasharray="8 6" style={{ animation: 'illo-dash 1.4s linear infinite' }}>
        <path d="M82 76 C106 76 92 126 115 126" stroke={c.primary} />
        <path d="M82 76 C120 76 122 42 158 42" stroke={c.secondary} />
        <path d="M173 126 C200 126 202 100 190 92" stroke={c.wood} />
      </g>
      <SceneNode x={24} y={52} c={c} color={c.primary} delay={0} />
      <SceneNode x={158} y={18} c={c} color={c.secondary} delay={0.7} />
      <SceneNode x={115} y={102} c={c} color={c.wood} delay={1.4} />
      <g style={motion('illo-pulse 2.4s ease-in-out infinite')}>
        <circle cx="190" cy="82" r="11" fill={c.accent} />
        <path d="M190 76 L190 88 M184 82 L196 82" stroke={c.paper} strokeWidth="3" strokeLinecap="round" />
      </g>
      <Spark x={58} y={136} size={6} color={c.secondary} delay={0.5} />
    </>
  );
}

// Dos personajes unidos por un vínculo
function Links({ c }) {
  return (
    <>
      <Halo c={c} />
      <path d="M80 82 C100 46 140 46 160 82" fill="none" stroke={c.primary} strokeWidth="3" strokeLinecap="round" strokeDasharray="8 6" style={{ animation: 'illo-dash 1.6s linear infinite' }} />
      <path d="M80 108 C100 142 140 142 160 108" fill="none" stroke={c.secondary} strokeWidth="3" strokeLinecap="round" strokeDasharray="8 6" style={{ animation: 'illo-dash 2.2s linear infinite' }} />
      {[{ cx: 62, color: c.primary, delay: 0 }, { cx: 178, color: c.secondary, delay: 0.9 }].map(({ cx, color, delay }) => (
        <g key={cx} style={float(delay)}>
          <circle cx={cx} cy="95" r="32" fill={c.paper} stroke={color} strokeWidth="3" />
          <Avatar cx={cx} cy={87} r={9} color={color} />
        </g>
      ))}
      <g style={motion('illo-pulse 2.4s ease-in-out infinite')}>
        <circle cx="120" cy="95" r="17" fill={c.accent} />
        <path d="M120 104 C112 99 109 95 109 91 C109 85 117 84 120 89 C123 84 131 85 131 91 C131 95 128 99 120 104 Z" fill={c.primary} />
      </g>
      <Spark x={120} y={30} size={6} color={c.primary} delay={0.6} />
    </>
  );
}

// Mundo compartido entre historias
function Globe({ c }) {
  return (
    <>
      <Halo c={c} />
      <circle cx="116" cy="90" r="52" fill={c.secondary} />
      <g fill="none" stroke={c.paper} strokeWidth="2" opacity="0.55">
        <ellipse cx="116" cy="90" rx="22" ry="52" />
        <path d="M64 90 L168 90 M73 62 Q116 76 159 62 M73 118 Q116 104 159 118" />
      </g>
      <ellipse cx="116" cy="90" rx="80" ry="26" fill="none" stroke={c.primary} strokeWidth="2.5" strokeDasharray="8 6" transform="rotate(-18 116 90)" style={{ animation: 'illo-dash 2.4s linear infinite' }} />
      <g style={float(0)}>
        <circle cx="188" cy="58" r="20" fill={c.paper} stroke={c.primary} strokeWidth="2.5" />
        <Avatar cx={188} cy={53} r={6} color={c.primary} />
      </g>
      <g style={float(1.1)}>
        <circle cx="48" cy="124" r="17" fill={c.paper} stroke={c.accent} strokeWidth="2.5" />
        <Avatar cx={48} cy={120} r={5} color={c.wood} />
      </g>
      <Spark x={52} y={42} size={7} color={c.accent} delay={0.4} />
      <Spark x={192} y={130} size={5} color={c.secondary} delay={1.3} />
    </>
  );
}

// Lupa sobre fichas: la búsqueda o el filtro no devolvió nada
function Search({ c }) {
  return (
    <>
      <Halo c={c} />
      <g transform="rotate(-8 86 96)">
        <rect x="46" y="52" width="80" height="94" rx="8" fill={c.paper} stroke={c.paperLine} strokeWidth="1.5" />
        <g stroke={c.paperLine} strokeWidth="4" strokeLinecap="round">
          <path d="M60 72 L112 72 M60 88 L102 88 M60 104 L108 104 M60 120 L90 120" />
        </g>
      </g>
      <g style={float(0, 4)}>
        <circle cx="140" cy="82" r="34" fill={c.surface} fillOpacity="0.75" stroke={c.primary} strokeWidth="7" />
        <path d="M165 108 L188 134" stroke={c.wood} strokeWidth="11" strokeLinecap="round" />
        <path d="M131 74 C131 63 150 63 150 74 C150 82 140 81 140 90" stroke={c.secondary} strokeWidth="5" strokeLinecap="round" fill="none" />
        <circle cx="140" cy="101" r="3.5" fill={c.secondary} />
      </g>
      <Spark x={196} y={50} size={7} color={c.accent} />
      <Spark x={48} y={34} size={5} color={c.secondary} delay={1} />
    </>
  );
}

const SCENES = {
  loading: Loading,
  library: Library,
  manuscript: Manuscript,
  characters: Characters,
  ideas: Ideas,
  timeline: Timeline,
  links: Links,
  globe: Globe,
  search: Search,
};

export default function Illustration({ name = 'library', width = 220, sx }) {
  const theme = useTheme();
  const Scene = SCENES[name] || SCENES.library;

  return (
    <Box
      component="svg"
      viewBox="0 0 240 180"
      aria-hidden="true"
      focusable="false"
      // maxHeight: en pantallas bajas la figura se reduce en lugar de empujar el texto y los botones
      sx={{ display: 'block', width, maxWidth: '100%', height: 'auto', maxHeight: '30vh', flexShrink: 0, mx: 'auto', ...sx }}
    >
      <Scene c={getColors(theme)} />
    </Box>
  );
}
