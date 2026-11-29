import CasinoOutlinedIcon from '@mui/icons-material/CasinoOutlined';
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

/**
 * Registro del módulo de dinámicas. Para añadir una nueva:
 * 1. Crear su componente en `games/`. Recibe `cast` (ver useCast), `saveIdea(título, líneas)`,
 *    `preset` (datos que le pasa otra dinámica, p. ej. { ids }) y `onOpen(id, datos)`.
 * 2. Añadir aquí una entrada. La portada, la dirección y los requisitos salen de ella.
 *    `tone` elige el color de acento entre los del tema y `scene` la figura (ver common/Illustration).
 */
export const DYNAMIC_GROUPS = [
  { id: 'inspire', title: 'Para inspirarte' },
  { id: 'know', title: 'Para conocer a tu elenco' },
  { id: 'discover', title: 'Para descubrir' },
];

const needsCharacters = (count) => (cast) => (
  cast.characters.length >= count ? null : `Necesita al menos ${count} ${count === 1 ? 'personaje' : 'personajes'}.`
);
const needsEvents = (count) => (cast) => (
  cast.events.length >= count ? null : `Necesita al menos ${count} ${count === 1 ? 'evento' : 'eventos'} en Tramas.`
);

export const DYNAMICS = [
  {
    id: 'encuentro',
    group: 'inspire',
    title: 'Encuentro inesperado',
    description: 'Junta personajes en un lugar, añade un giro y mira qué salta.',
    meta: '2 o 3 personajes',
    Icon: CasinoOutlinedIcon,
    tone: 2,
    scene: 'characters',
    missing: needsCharacters(2),
    Component: UnexpectedEncounter,
  },
  {
    id: 'y-si',
    group: 'inspire',
    title: '¿Y si…?',
    description: 'Tuerce un evento de tu trama: quita, cambia o traiciona.',
    meta: 'Con tus eventos',
    Icon: AltRouteOutlinedIcon,
    tone: 3,
    scene: 'timeline',
    missing: needsEvents(1),
    Component: WhatIf,
  },
  {
    id: 'entrevista',
    group: 'know',
    title: 'Entrevista',
    description: 'Preguntas incómodas hechas a medida de cada ficha.',
    meta: 'Un personaje a la vez',
    Icon: MicNoneOutlinedIcon,
    tone: 1,
    scene: 'manuscript',
    missing: needsCharacters(1),
    Component: Interview,
  },
  {
    id: 'quien-es',
    group: 'know',
    title: '¿Quién es?',
    description: 'Adivina el personaje con las menos pistas posibles.',
    meta: 'Puntos y rachas',
    Icon: QuizOutlinedIcon,
    tone: 5,
    scene: 'search',
    missing: needsCharacters(3),
    Component: GuessWho,
  },
  {
    id: 'hilos',
    group: 'discover',
    title: 'Hilos que unen',
    description: '¿A cuántos pasos están dos personajes? Sigue la cadena.',
    meta: 'Vínculos y eventos',
    Icon: HubOutlinedIcon,
    tone: 0,
    scene: 'links',
    missing: needsCharacters(2),
    Component: Connections,
  },
  {
    id: 'radar',
    group: 'discover',
    title: 'Radar del elenco',
    description: 'Olvidos, inseparables y huecos que no habías visto.',
    meta: 'Tu reparto de un vistazo',
    Icon: RadarOutlinedIcon,
    tone: 4,
    scene: 'globe',
    missing: needsCharacters(1),
    Component: CastRadar,
  },
];
