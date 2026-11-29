/** Ctrl/⌘ + S o Ctrl/⌘ + Enter envían el formulario sin tener que buscar el botón. Va en `onKeyDown`. */
export const submitOnShortcut = (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
  if (event.key !== 'Enter' && event.key.toLowerCase() !== 's') return;
  event.preventDefault();
  event.currentTarget.requestSubmit?.();
};
