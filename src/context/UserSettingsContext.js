import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAuth } from './AuthContext';
import { userSettingsRepository } from '../repositories/userSettingsRepository';
import { SYNCED_PREFERENCES, setPreferenceUploader, announcePreferencesSynced } from '../utils/preferences';

const SAVE_DELAY_MS = 800;
// Cuenta a la que pertenecen las preferencias guardadas en este navegador
const OWNER_KEY = 'lorebook_preferences_owner';

const NAME_BY_STORAGE_KEY = Object.fromEntries(
  Object.entries(SYNCED_PREFERENCES).map(([name, storageKey]) => [storageKey, name])
);

// En la cuenta se guardan como JSON; en localStorage, como texto
const toAccountValue = (text) => {
  try {
    return JSON.parse(text);
  } catch (e) {
    return text;
  }
};
const toLocalValue = (value) => (typeof value === 'string' ? value : JSON.stringify(value));

const readLocal = (key) => {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    return null;
  }
};
const writeLocal = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    /* almacenamiento no disponible */
  }
};

const EMPTY_STATE = { ready: false, available: false, onboarding: {} };

const UserSettingsContext = createContext({
  ready: false,
  available: false,
  onboarding: {},
  markOnboarding: () => {},
});

/**
 * UserSettingsProvider — Configuración de la cuenta (tabla user_settings).
 * Si la tabla no existe o no se puede leer, la aplicación sigue funcionando solo con este navegador.
 */
export function UserSettingsProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id || null;
  const [state, setState] = useState(EMPTY_STATE);
  const availableRef = useRef(false);
  const pendingRef = useRef({}); // preferencias cambiadas y aún sin guardar en la cuenta
  const timerRef = useRef(null);

  const flush = useCallback(async () => {
    clearTimeout(timerRef.current);
    const batch = pendingRef.current;
    if (!availableRef.current || !Object.keys(batch).length) return;
    pendingRef.current = {};
    const { error } = await userSettingsRepository.merge(batch);
    if (error) {
      console.warn('[UserSettings] No se pudieron guardar las preferencias:', error.message);
      // Se reintentan con el próximo cambio; lo más reciente tiene prioridad
      pendingRef.current = { ...batch, ...pendingRef.current };
    }
  }, []);

  const queue = useCallback((storageKey, value) => {
    const name = NAME_BY_STORAGE_KEY[storageKey];
    if (!name) return;
    pendingRef.current[name] = toAccountValue(value);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(flush, SAVE_DELAY_MS);
  }, [flush]);

  useEffect(() => {
    availableRef.current = false;
    pendingRef.current = {};
    setState(EMPTY_STATE);
    if (!userId) return undefined;

    let cancelled = false;
    setPreferenceUploader(queue);

    (async () => {
      const { data, error } = await userSettingsRepository.get(userId);
      if (cancelled) return;
      if (error) {
        console.warn('[UserSettings] No se pudo leer user_settings; se usa solo este navegador:', error.message);
        setPreferenceUploader(null);
        setState({ ready: true, available: false, onboarding: {} });
        return;
      }

      const remote = data?.preferences || {};
      const owner = readLocal(OWNER_KEY);
      const localIsOurs = !owner || owner === userId; // no copiar a esta cuenta lo que dejó otra

      Object.entries(SYNCED_PREFERENCES).forEach(([name, storageKey]) => {
        if (name in pendingRef.current) return; // cambiada mientras cargaba: gana el cambio nuevo
        if (name in remote) {
          writeLocal(storageKey, toLocalValue(remote[name]));
          return;
        }
        const local = readLocal(storageKey);
        if (localIsOurs && local !== null) pendingRef.current[name] = toAccountValue(local); // primera subida
      });

      writeLocal(OWNER_KEY, userId);
      availableRef.current = true;
      announcePreferencesSynced();
      setState({ ready: true, available: true, onboarding: data?.onboarding || {} });
      flush();
    })();

    return () => {
      cancelled = true;
      clearTimeout(timerRef.current);
      setPreferenceUploader(null);
    };
  }, [userId, queue, flush]);

  // Al ocultar o cerrar la pestaña se guarda lo que esté en cola
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [flush]);

  /** Marca una guía o novedad como vista, con su fecha. */
  const markOnboarding = useCallback(async (key) => {
    const seenAt = new Date().toISOString();
    setState((current) => ({ ...current, onboarding: { ...current.onboarding, [key]: seenAt } }));
    if (!availableRef.current) return;
    const { error } = await userSettingsRepository.merge({}, { [key]: seenAt });
    if (error) console.warn('[UserSettings] No se pudo guardar la guía vista:', error.message);
  }, []);

  const value = useMemo(() => ({ ...state, markOnboarding }), [state, markOnboarding]);

  return <UserSettingsContext.Provider value={value}>{children}</UserSettingsContext.Provider>;
}

export const useUserSettings = () => useContext(UserSettingsContext);
