import { useEffect, useState } from 'react';

const CHECK_EVERY_MS = 250;

const isVisible = (element) => {
  const rect = element.getBoundingClientRect();
  if (!rect.width || !rect.height) return false;
  if (rect.right <= 0 || rect.left >= window.innerWidth) return false;
  return window.getComputedStyle(element).visibility !== 'hidden';
};

// Diálogo o panel emergente abierto encima de la página (en el teléfono, también la barra lateral y el panel de detalles)
const findOverlay = () => Array.from(document.querySelectorAll('.MuiDialog-root, .MuiDrawer-modal, .swipe-sidebar'))
  .filter((element) => window.getComputedStyle(element).visibility !== 'hidden')
  .pop() || null;

const sameRect = (a, b) => (
  a === b || Boolean(a && b && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height)
);

/**
 * Posición del elemento que el recorrido señala. La interfaz cambia mientras se usa (paneles, vistas,
 * animaciones), así que se vuelve a medir cada poco. `rect` es null si no está a la vista.
 */
export function useTargetRect(selector, active) {
  const [state, setState] = useState({ rect: null, hasOverlay: false });

  useEffect(() => {
    if (!active) return undefined;

    const measure = () => {
      const overlay = findOverlay();
      const element = selector ? Array.from(document.querySelectorAll(selector)).find(isVisible) : null;
      // Tapado por un diálogo: señalarlo confundiría
      const reachable = element && (!overlay || overlay.contains(element));
      const box = reachable ? element.getBoundingClientRect() : null;
      const rect = box
        ? { top: Math.round(box.top), left: Math.round(box.left), width: Math.round(box.width), height: Math.round(box.height) }
        : null;
      setState((current) => (
        sameRect(current.rect, rect) && current.hasOverlay === Boolean(overlay)
          ? current
          : { rect, hasOverlay: Boolean(overlay) }
      ));
    };

    measure();
    const timer = setInterval(measure, CHECK_EVERY_MS);
    window.addEventListener('resize', measure);
    return () => {
      clearInterval(timer);
      window.removeEventListener('resize', measure);
    };
  }, [selector, active]);

  return state;
}
