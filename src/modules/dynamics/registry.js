import CasinoOutlinedIcon from '@mui/icons-material/CasinoOutlined';
import BrushOutlinedIcon from '@mui/icons-material/BrushOutlined';
import AltRouteOutlinedIcon from '@mui/icons-material/AltRouteOutlined';
import MicNoneOutlinedIcon from '@mui/icons-material/MicNoneOutlined';
import QuizOutlinedIcon from '@mui/icons-material/QuizOutlined';
import HubOutlinedIcon from '@mui/icons-material/HubOutlined';
import RadarOutlinedIcon from '@mui/icons-material/RadarOutlined';
import UnexpectedEncounter from './games/UnexpectedEncounter';
import WhatIf from './games/WhatIf';
import Interview from './games/Interview';
import GuessWho from './games/GuessWho';
import Connections from './games/Connections';
import CastRadar from './games/CastRadar';
import DrawingChallenge from './games/DrawingChallenge';

/**
 * Registro del módulo de dinámicas. Para añadir una nueva:
 * 1. Crear su componente en `games/`. Recibe `cast` (ver useCast), `saveIdea(título, líneas)`,
 *    `preset` (datos que le pasa otra dinámica, p. ej. { ids }) y `onOpen(id, datos)`.
 * 2. Añadir aquí una entrada. La portada, la dirección y los requisitos salen de ella.
 *    `tone` elige el color de acento entre los del tema y `scene` la figura (ver common/Illustration).
 * Sus textos (título, descripción y detalle) van en `dynamics.list.<id>` de los mensajes.
 */
export const DYNAMIC_GROUPS = [
  { id: 'inspire' },
  { id: 'know' },
  { id: 'discover' },
];

// Devuelven null si se puede jugar o, si no, la clave del aviso que lo impide
const needsCharacters = (count) => (cast) => (
  cast.characters.length >= count ? null : { key: 'needsCharacters', count }
);
const needsEvents = (count) => (cast) => (
  cast.events.length >= count ? null : { key: 'needsEvents', count }
);

export const DYNAMICS = [
  {
    id: 'encuentro',
    group: 'inspire',
    Icon: CasinoOutlinedIcon,
    tone: 2,
    scene: 'characters',
    missing: needsCharacters(2),
    Component: UnexpectedEncounter,
  },
  {
    id: 'y-si',
    group: 'inspire',
    Icon: AltRouteOutlinedIcon,
    tone: 3,
    scene: 'timeline',
    missing: needsEvents(1),
    Component: WhatIf,
  },
  {
    id: 'reto',
    group: 'inspire',
    Icon: BrushOutlinedIcon,
    tone: 4,
    scene: 'ideas',
    missing: needsCharacters(1),
    Component: DrawingChallenge,
  },
  {
    id: 'entrevista',
    group: 'know',
    Icon: MicNoneOutlinedIcon,
    tone: 1,
    scene: 'manuscript',
    missing: needsCharacters(1),
    Component: Interview,
  },
  {
    id: 'quien-es',
    group: 'know',
    Icon: QuizOutlinedIcon,
    tone: 5,
    scene: 'search',
    missing: needsCharacters(3),
    Component: GuessWho,
  },
  {
    id: 'hilos',
    group: 'discover',
    Icon: HubOutlinedIcon,
    tone: 0,
    scene: 'links',
    missing: needsCharacters(2),
    Component: Connections,
  },
  {
    id: 'radar',
    group: 'discover',
    Icon: RadarOutlinedIcon,
    tone: 4,
    scene: 'globe',
    missing: needsCharacters(1),
    Component: CastRadar,
  },
];
