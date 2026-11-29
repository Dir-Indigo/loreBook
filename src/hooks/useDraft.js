import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

/**
 * Texto de un campo de captura que no se pierde al recargar. Se guarda solo en esta pestaña
 * (sessionStorage) y por cuenta. Se usa como useState.
 */
export function useDraft(name) {
  const { user } = useAuth();
  const key = user ? `lorebook_draft_${name}_${user.id}` : null;
  const [text, setText] = useState('');

  useEffect(() => {
    if (!key) return;
    try {
      const saved = sessionStorage.getItem(key);
      // Si ya se empezó a escribir, manda lo que está en pantalla
      if (saved) setText((current) => current || saved);
    } catch (e) {
      /* almacenamiento no disponible */
    }
  }, [key]);

  const update = useCallback((next) => {
    setText((current) => {
      const value = typeof next === 'function' ? next(current) : next;
      try {
        if (key) {
          if (value) sessionStorage.setItem(key, value);
          else sessionStorage.removeItem(key);
        }
      } catch (e) {
        /* almacenamiento no disponible */
      }
      return value;
    });
  }, [key]);

  return [text, update];
}
