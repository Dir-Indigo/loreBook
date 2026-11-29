// Botón «Volver»: recuerda desde dónde se entró a las dinámicas
const RETURN_KEY = 'lorebook_dynamics_return';
const DEFAULT_RETURN = '/dashboard';
const SECTION_NAMES = { ideas: 'Ideas', characters: 'Personajes', manuscript: 'Capítulos' };

export const rememberOrigin = () => {
  // La dirección visible incluye la sección abierta (?view=…), que el enrutador no siempre conoce
  const { pathname, search } = window.location;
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
  if (path === '/dashboard') return SECTION_NAMES[new URLSearchParams(query).get('view')] || 'Tramas';
  if (path.startsWith('/characters')) return 'Personajes';
  if (path.startsWith('/ideas')) return 'Ideas';
  if (path === '/help') return 'Ayuda';
  if (path.startsWith('/admin')) return 'Admin';
  return 'el estudio';
};
