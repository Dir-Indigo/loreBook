// Campo de captura de la pizarra de ideas
export const IDEA_CAPTURE_ID = 'idea-capture-input';
// Campo de captura de ideas del panel de detalles
export const IDEA_PANEL_CAPTURE_ID = 'idea-panel-capture-input';

/** Pone el cursor en un campo; si su sección aún se está cargando, lo reintenta unos instantes. */
export const focusWhenReady = (id, attempts = 12) => {
  const field = document.getElementById(id);
  if (field && field.offsetParent !== null) {
    field.focus();
    return;
  }
  if (attempts > 0) setTimeout(() => focusWhenReady(id, attempts - 1), 150);
};
