import { stripLocale } from '../../i18n/config';

// Botón «Volver»: recuerda desde dónde se entró a las dinámicas
const RETURN_KEY = 'lorebook_dynamics_return';
const DEFAULT_RETURN = '/dashboard';
// Cada nombre es una clave de `dynamics.origin` en los mensajes
const SECTION_NAMES = { ideas: 'ideas', characters: 'characters', manuscript: 'chapters' };

export const rememberOrigin = () => {
  // La dirección visible incluye la sección abierta (?view=…), que el enrutador no siempre conoce
  const { search } = window.location;
  const pathname = stripLocale(window.location.pathname);
  if (pathname.startsWith('/dinamicas')) return;
  try {
    sessionStorage.setItem(RETURN_KEY, `${pathname}${search}`);
  } catch (e) { /* almacenamiento no disponible */ }
};

export const readOrigin = () => {
  try {
    const saved = sessionStorage.getItem(RETURN_KEY);
    // Solo direcciones de la propia aplicación
    if (saved && /^\/(?![/\\])/.test(saved) && !saved.startsWith('/dinamicas')) return saved;
  } catch (e) { /* almacenamiento no disponible */ }
  return DEFAULT_RETURN;
};

export const originName = (url) => {
  const [path, query = ''] = url.split('?');
  if (path === '/dashboard') return SECTION_NAMES[new URLSearchParams(query).get('view')] || 'plots';
  if (path.startsWith('/characters')) return 'characters';
  if (path.startsWith('/ideas')) return 'ideas';
  if (path === '/help') return 'help';
  if (path.startsWith('/admin')) return 'admin';
  return 'studio';
};
