import { useLayoutEffect, useRef } from 'react';

const BLOCK = '[data-entrance-block]';
const KEYFRAMES = [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }];

/**
 * Repite la entrada de un listado cuando cambia un filtro, sin volver a montar sus tarjetas.
 *
 * - Cambia `filterKey` (carpeta, etiqueta, orden…): entra en cascada todo lo que queda a la vista.
 * - Cambia solo `searchKey` (cada tecla): entra únicamente lo que reaparece, para que no parpadee.
 *
 * `data-entrance-block` marca un contenedor que ya trae su propia animación al montarse: si es nuevo,
 * sus tarjetas no se animan además por separado.
 */
export default function useFilterEntrance(containerRef, itemSelector, filterKey, searchKey) {
  const lastRef = useRef(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const items = Array.from(container.querySelectorAll(itemSelector));
    const last = lastRef.current;
    lastRef.current = { filterKey, searchKey, items: new Set(items), blocks: new Set(container.querySelectorAll(BLOCK)) };

    if (!last) return; // al abrir la vista ya la animan sus propios estilos
    const refiltered = last.filterKey !== filterKey;
    if (!refiltered && last.searchKey === searchKey) return;
    // La animación es por código: la regla CSS de movimiento reducido no la alcanza
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    items
      .filter((item) => refiltered || !last.items.has(item))
      .filter((item) => {
        const block = item.parentElement.closest(BLOCK);
        return !block || last.blocks.has(block);
      })
      .forEach((item, index) => {
        item.animate?.(KEYFRAMES, {
          duration: 440,
          delay: Math.min(index, 12) * 40, // el tope evita esperas largas en listados grandes
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'backwards',
        });
      });
  });
}
