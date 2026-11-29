import { useEffect, useRef } from 'react';

/**
 * El navegador pide confirmación antes de cerrar o recargar si `hasUnsaved()` devuelve true.
 * Recibe una función para leer el estado en el momento, sin volver a suscribirse.
 */
export function useUnsavedWarning(hasUnsaved) {
  const checkRef = useRef(hasUnsaved);
  checkRef.current = hasUnsaved;

  useEffect(() => {
    const warn = (event) => {
      if (!checkRef.current()) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);
}
