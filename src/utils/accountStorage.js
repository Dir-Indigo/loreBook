/**
 * Cada cuenta tiene sus propios ajustes en este navegador: al entrar otra, se apartan los de la anterior
 * y se recuperan los suyos. Una cuenta nueva no tiene ninguno y empieza con los valores originales.
 */
import { SYNCED_PREFERENCES } from './preferences';

// Cuenta a la que pertenece lo que hay ahora en el navegador (la misma marca que usa UserSettingsContext)
const OWNER_KEY = 'lorebook_preferences_owner';
const backupKey = (userId) => `lorebook_account_settings_${userId}`;

// Ajustes que se guardan sin distinguir la cuenta. Lo que ya incluye el usuario en su clave no va aquí
const ACCOUNT_KEYS = [
  // El idioma se elige antes de entrar, así que acompaña a quien está usando el navegador
  ...Object.values(SYNCED_PREFERENCES).filter((key) => key !== SYNCED_PREFERENCES.language),
  'lorebook_active_story_id',
  'lorebook_sidebar_tab',
  'lorebook_sidebar_detail_pinned',
  'lorebook_sidebar_detail_expanded',
  'lorebook_char_drawer_open',
  'lorebook_char_drawer_pinned',
  'lorebook_notes_pinned',
  'lorebook_workspace_subbar',
  'lorebook_ideas_sent_today',
];

/** Deja en el navegador los ajustes de `userId`. Devuelve true si cambiaron y hay que volver a leerlos. */
export function adoptAccountStorage(userId) {
  try {
    const owner = localStorage.getItem(OWNER_KEY);
    if (owner === userId) return false;
    // Sin dueño conocido, lo que hay se queda con la cuenta que entra
    if (!owner) {
      localStorage.setItem(OWNER_KEY, userId);
      return false;
    }

    const leaving = {};
    ACCOUNT_KEYS.forEach((key) => {
      const value = localStorage.getItem(key);
      if (value !== null) leaving[key] = value;
    });
    const arriving = JSON.parse(localStorage.getItem(backupKey(userId)) || '{}');
    // Primero la copia: si no se puede guardar, no se borra nada
    localStorage.setItem(backupKey(owner), JSON.stringify(leaving));

    ACCOUNT_KEYS.forEach((key) => {
      if (typeof arriving[key] === 'string') localStorage.setItem(key, arriving[key]);
      else localStorage.removeItem(key);
    });
    localStorage.setItem(OWNER_KEY, userId);
    return true;
  } catch (e) {
    return false; // almacenamiento no disponible
  }
}
