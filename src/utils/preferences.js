/**
 * Preferencias que acompañan a la cuenta. Cada una sigue leyéndose de localStorage (respuesta inmediata)
 * y UserSettingsContext la copia hacia y desde la tabla user_settings.
 * Para sincronizar una preferencia nueva: añadirla aquí, guardarla con savePreference y
 * volver a leerla con onPreferencesSynced.
 * Lo que depende del tamaño de pantalla (paneles abiertos, barras visibles…) no se sincroniza.
 */
export const SYNCED_PREFERENCES = {
  // nombre en la cuenta: clave en localStorage
  theme: 'lorebook_theme_key',
  language: 'lorebook_language',
  font: 'lorebook_app_font',
  writing: 'lorebook_writing_prefs',
  ideas_sort: 'lorebook_ideas_sort',
  ideas_show_all: 'lorebook_ideas_show_all',
  characters_color_cards: 'lorebook_characters_color_cards',
  tabs_linked: 'lorebook_tabs_linked',
  start_view: 'lorebook_start_view',
  skip_copy_confirm: 'lorebook_skip_copy_confirm',
  events_follow_canvas: 'lorebook_events_follow_canvas',
  event_default_color: 'lorebook_event_default_color',
  character_default_color: 'lorebook_character_default_color',
  note_default_color: 'lorebook_note_default_color',
  characters_view_mode: 'lorebook_characters_view_mode',
  characters_show_descriptions: 'lorebook_characters_show_descriptions',
  characters_group_by_role: 'lorebook_characters_group_by_role',
  ideas_view_mode: 'lorebook_ideas_view_mode',
  notes_panel_view: 'lorebook_notes_panel_view',
  events_summary: 'lorebook_events_summary',
  progress_daily_goal: 'lorebook_progress_daily_goal',
  active_story: 'lorebook_active_story_id', // última historia abierta, también desde otro dispositivo
};

const SYNCED_EVENT = 'lorebook:preferences-synced';

// Lo asigna UserSettingsContext mientras hay una sesión
let uploader = null;

export const setPreferenceUploader = (fn) => {
  uploader = fn;
};

/** Guarda en el navegador y, si hay sesión, deja la preferencia en cola para la cuenta. */
export const savePreference = (storageKey, value) => {
  try {
    localStorage.setItem(storageKey, value);
  } catch (e) {
    /* almacenamiento no disponible */
  }
  uploader?.(storageKey, value);
};

/** Avisa cuando llegan las preferencias de la cuenta, para volver a leerlas. Devuelve la baja. */
export const onPreferencesSynced = (listener) => {
  window.addEventListener(SYNCED_EVENT, listener);
  return () => window.removeEventListener(SYNCED_EVENT, listener);
};

export const announcePreferencesSynced = () => {
  window.dispatchEvent(new CustomEvent(SYNCED_EVENT));
};
