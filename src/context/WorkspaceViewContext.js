import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/router';
import { useTranslations } from 'next-intl';
import { DEFAULT_LOCALE, stripLocale } from '../i18n/config';
import { useStory } from './StoryContext';
import { savePreference, onPreferencesSynced } from '../utils/preferences';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';

const WorkspaceViewContext = createContext(null);

export const WORKSPACE_VIEW_KEYS = {
  EVENTS: 'events',
  CHARACTERS: 'characters',
  IDEAS: 'ideas',
  MANUSCRIPT: 'manuscript', // Preparado para la gestión de capítulos y redacción a futuro
};

/**
 * Metadata extensible para vistas del espacio de trabajo
 */
export const WORKSPACE_VIEWS_CONFIG = [
  {
    id: WORKSPACE_VIEW_KEYS.IDEAS,
    label: 'Pizarra de Ideas',
    shortLabel: 'Ideas',
    navLabel: 'Ideas',
    navShortLabel: 'Ideas',
    icon: LightbulbOutlinedIcon,
    description: 'Pizarra centralizada de ideas, notas rápidas y brainstorming',
  },
  {
    id: WORKSPACE_VIEW_KEYS.CHARACTERS,
    label: 'Personajes',
    shortLabel: 'Personajes',
    navLabel: 'Personajes',
    navShortLabel: 'Personajes',
    icon: PeopleOutlineIcon,
    description: 'Fichas completas, relaciones, carpetas y etiquetas',
  },
  {
    id: WORKSPACE_VIEW_KEYS.EVENTS,
    label: 'Eventos & Tramas',
    shortLabel: 'Tramas',
    navLabel: 'Estructura Narrativa',
    navShortLabel: 'Estructura',
    icon: AccountTreeOutlinedIcon,
    description: 'Lienzo visual de líneas narrativas, tableros y eventos',
  },
  {
    id: WORKSPACE_VIEW_KEYS.MANUSCRIPT,
    label: 'Capítulos & Manuscrito',
    shortLabel: 'Manuscrito',
    navLabel: 'Capítulos',
    navShortLabel: 'Capítulos',
    icon: AutoStoriesIcon,
    description: 'Redacción continua por capítulos con historial de versiones y diffs estilo Git',
  },
];

const START_VIEW_KEY = 'lorebook_start_view';

// Sección elegida para abrir una historia; null si no se eligió ninguna
const readStartView = () => {
  try {
    const saved = localStorage.getItem(START_VIEW_KEY);
    return Object.values(WORKSPACE_VIEW_KEYS).includes(saved) ? saved : null;
  } catch (e) {
    return null;
  }
};

// Color por defecto elegido en un selector del panel (personajes e ideas); null = sin elegir
function useDefaultColor(storageKey) {
  const [color, setColorState] = useState(null);
  useEffect(() => {
    const readSavedChoice = () => {
      try {
        const saved = localStorage.getItem(storageKey);
        // Vacío = se volvió al automático
        if (saved !== null) setColorState(/^#[0-9a-f]{6}$/i.test(saved) ? saved : null);
      } catch (e) { /* almacenamiento no disponible */ }
    };
    readSavedChoice();
    return onPreferencesSynced(readSavedChoice);
  }, [storageKey]);
  const setColor = useCallback((value) => {
    setColorState(value);
    savePreference(storageKey, value || '');
  }, [storageKey]);
  return [color, setColor];
}

// Opciones válidas de cada elección de vista
const ON_OFF = [true, false];
const CHARACTER_VIEW_MODES = ['gallery', 'compact', 'medium', 'detailed'];
const IDEA_VIEW_MODES = ['grid', 'kanban'];
const NOTES_PANEL_VIEWS = ['cards', 'dense'];

// Elección de vista que se mantiene al recargar y acompaña a la cuenta. `options` debe ser una lista fija
function useSavedChoice(storageKey, fallback, options) {
  const [choice, setChoiceState] = useState(fallback);
  useEffect(() => {
    const readSavedChoice = () => {
      try {
        const saved = localStorage.getItem(storageKey);
        const match = options.find((option) => String(option) === saved);
        if (match !== undefined) setChoiceState(match);
      } catch (e) { /* almacenamiento no disponible */ }
    };
    readSavedChoice();
    return onPreferencesSynced(readSavedChoice);
  }, [storageKey, options]);
  const setChoice = useCallback((value) => {
    setChoiceState(value);
    savePreference(storageKey, String(value));
  }, [storageKey]);
  return [choice, setChoice];
}

export function WorkspaceViewProvider({ children }) {
  const router = useRouter();
  const tViews = useTranslations('views');
  // Los nombres de las secciones salen de aquí ya en el idioma elegido, para todas las pantallas
  const views = useMemo(() => WORKSPACE_VIEWS_CONFIG.map((view) => ({
    ...view,
    label: tViews(`${view.id}.label`),
    shortLabel: tViews(`${view.id}.shortLabel`),
    navLabel: tViews(`${view.id}.navLabel`),
    navShortLabel: tViews(`${view.id}.navShortLabel`),
    description: tViews(`${view.id}.description`),
  })), [tViews]);

  // Deduce initial view based on route or query param
  const getInitialView = () => {
    if (typeof window === 'undefined') return WORKSPACE_VIEW_KEYS.EVENTS;
    const path = stripLocale(window.location.pathname);
    const search = new URLSearchParams(window.location.search);
    const viewParam = search.get('view');

    if (viewParam && Object.values(WORKSPACE_VIEW_KEYS).includes(viewParam)) {
      return viewParam;
    }
    if (path.startsWith('/characters')) return WORKSPACE_VIEW_KEYS.CHARACTERS;
    if (path.startsWith('/ideas')) return WORKSPACE_VIEW_KEYS.IDEAS;
    return WORKSPACE_VIEW_KEYS.EVENTS;
  };

  const [activeView, setActiveViewState] = useState(getInitialView);

  // Subbar (Floor 2) visibility state (persisted)
  const [isSubbarOpen, setIsSubbarOpen] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('lorebook_workspace_subbar');
      if (saved !== null) {
        setIsSubbarOpen(saved === 'true');
      }
    }
  }, []);

  const toggleSubbar = useCallback(() => {
    setIsSubbarOpen((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('lorebook_workspace_subbar', next.toString());
      }
      return next;
    });
  }, []);

  // Shared contextual filter states between WorkspaceNavbar and Views
  const [charactersSearch, setCharactersSearch] = useState('');
  const [charactersRoleFilter, setCharactersRoleFilter] = useState('all');
  const [charactersScope, setCharactersScope] = useState(0); // 0=Locales, 1=Globales, 2=Todos
  const [charactersTag, setCharactersTag] = useState('all'); // 'all' | tag.id
  const [charactersFolder, setCharactersFolder] = useState('all'); // 'all' | folder.id; se elige en la barra lateral
  const [charactersSort, setCharactersSort] = useState('name-asc');
  // Cómo se ven las fichas; la vista media es la inicial
  const [charactersViewMode, setCharactersViewMode] = useSavedChoice('lorebook_characters_view_mode', 'medium', CHARACTER_VIEW_MODES);
  const [charactersShowDescriptions, setCharactersShowDescriptions] = useSavedChoice('lorebook_characters_show_descriptions', true, ON_OFF);
  const [charactersGroupByRole, setCharactersGroupByRole] = useSavedChoice('lorebook_characters_group_by_role', true, ON_OFF);
  // Tarjetas de personaje con color de fondo (true) o neutras con acento lateral (false); se recuerda
  const [charactersColorCards, setCharactersColorCardsState] = useState(true);
  useEffect(() => {
    const readSavedChoice = () => {
      try {
        const saved = localStorage.getItem('lorebook_characters_color_cards');
        if (saved !== null) setCharactersColorCardsState(saved === 'true');
      } catch (e) { /* almacenamiento no disponible */ }
    };
    readSavedChoice();
    return onPreferencesSynced(readSavedChoice);
  }, []);
  const setCharactersColorCards = useCallback((value) => {
    setCharactersColorCardsState(value);
    savePreference('lorebook_characters_color_cards', String(value));
  }, []);
  // Si está activo, cambiar la pestaña del sidebar cambia la vista de trabajo y viceversa
  const [tabsLinked, setTabsLinkedState] = useState(false);
  useEffect(() => {
    const readSavedChoice = () => {
      try {
        setTabsLinkedState(localStorage.getItem('lorebook_tabs_linked') === 'true');
      } catch (e) { /* almacenamiento no disponible */ }
    };
    readSavedChoice();
    return onPreferencesSynced(readSavedChoice);
  }, []);
  const setTabsLinked = useCallback((value) => {
    setTabsLinkedState(value);
    savePreference('lorebook_tabs_linked', String(value));
  }, []);
  // Si está activo (por defecto), abrir un evento estando en Tramas centra su carta en el lienzo
  const [followEventsInCanvas, setFollowEventsInCanvasState] = useState(true);
  useEffect(() => {
    const readSavedChoice = () => {
      try {
        setFollowEventsInCanvasState(localStorage.getItem('lorebook_events_follow_canvas') !== 'false');
      } catch (e) { /* almacenamiento no disponible */ }
    };
    readSavedChoice();
    return onPreferencesSynced(readSavedChoice);
  }, []);
  const setFollowEventsInCanvas = useCallback((value) => {
    setFollowEventsInCanvasState(value);
    savePreference('lorebook_events_follow_canvas', String(value));
  }, []);
  // Color con el que nacen los eventos nuevos; null = sin elegir (se mantiene el comportamiento de siempre)
  const [defaultEventColor, setDefaultEventColorState] = useState(null);
  useEffect(() => {
    const readSavedChoice = () => {
      try {
        const saved = localStorage.getItem('lorebook_event_default_color');
        // Vacío = se volvió al automático
        if (saved !== null) setDefaultEventColorState(/^#[0-9a-f]{6}$/i.test(saved) ? saved : null);
      } catch (e) { /* almacenamiento no disponible */ }
    };
    readSavedChoice();
    return onPreferencesSynced(readSavedChoice);
  }, []);
  const setDefaultEventColor = useCallback((value) => {
    setDefaultEventColorState(value);
    savePreference('lorebook_event_default_color', value || '');
  }, []);
  const [defaultCharacterColor, setDefaultCharacterColor] = useDefaultColor('lorebook_character_default_color');
  const [defaultNoteColor, setDefaultNoteColor] = useDefaultColor('lorebook_note_default_color');
  // Datos y acciones que la vista de personajes registra para que el navbar los muestre (tags, roles, conteos, modales)
  const [charactersToolbar, setCharactersToolbar] = useState(null);
  const [ideasSearch, setIdeasSearch] = useState('');
  const [ideasStatus, setIdeasStatus] = useState('all');
  const [ideasFolder, setIdeasFolder] = useState('all'); // 'all' | folder.id; se elige en la barra lateral y los filtros
  const [chaptersFolder, setChaptersFolder] = useState('all'); // 'all' | folder.id; ahí nacen los capítulos nuevos
  // El filtro de ideas sigue a la historia seleccionada (null) hasta que se elige otro
  const { activeStoryId } = useStory();
  const [storyFilterChoice, setIdeasStoryFilter] = useState(null);
  const ideasStoryFilter = storyFilterChoice ?? activeStoryId ?? 'all'; // 'all' | 'global' | story_id
  const previousStoryRef = useRef(activeStoryId);
  useEffect(() => {
    // Solo al cambiar de historia (no en la primera carga, que respeta ?story_id=)
    if (previousStoryRef.current && previousStoryRef.current !== activeStoryId) {
      setIdeasStoryFilter(null);
      setCharactersFolder('all'); // cada historia tiene sus carpetas
      setIdeasFolder('all');
      setChaptersFolder('all');
    }
    previousStoryRef.current = activeStoryId;
  }, [activeStoryId]);
  const [ideasViewMode, setIdeasViewMode] = useSavedChoice('lorebook_ideas_view_mode', 'grid', IDEA_VIEW_MODES);
  // Notas del panel de detalles: tarjetas o lista compacta
  const [notesPanelView, setNotesPanelView] = useSavedChoice('lorebook_notes_panel_view', 'cards', NOTES_PANEL_VIEWS);
  const [eventsCompact, setEventsCompact] = useSavedChoice('lorebook_events_summary', false, ON_OFF);
  // El lienzo avisa cuando el zoom está tan alejado que muestra el resumen por sí solo
  const [eventsAutoCompact, setEventsAutoCompact] = useState(false);
  // Indica si el WorkspaceNavbar está montado (si no, las vistas muestran su propia barra)
  const [hasWorkspaceNavbar, setHasWorkspaceNavbar] = useState(false);
  // Nodo del navbar donde la vista de Ideas monta su captura rápida
  const [ideasCaptureSlot, setIdeasCaptureSlot] = useState(null);

  // Sync state if user navigates via browser back/forward or route
  useEffect(() => {
    if (!router.isReady) return;
    const queryView = router.query.view;
    if (queryView && Object.values(WORKSPACE_VIEW_KEYS).includes(queryView)) {
      setActiveViewState(queryView);
    } else if (router.pathname.startsWith('/characters')) {
      setActiveViewState(WORKSPACE_VIEW_KEYS.CHARACTERS);
    } else if (router.pathname.startsWith('/ideas')) {
      setActiveViewState(WORKSPACE_VIEW_KEYS.IDEAS);
    } else if (router.pathname === '/dashboard') {
      setActiveViewState(WORKSPACE_VIEW_KEYS.EVENTS);
    }
  }, [router.isReady, router.pathname, router.query.view]);

  // Preferencia «sección al abrir una historia»; null = automático (el comportamiento de siempre)
  const [startView, setStartViewState] = useState(null);
  useEffect(() => {
    const readSavedChoice = () => setStartViewState(readStartView());
    readSavedChoice();
    return onPreferencesSynced(readSavedChoice);
  }, []);
  const setStartView = useCallback((value) => {
    setStartViewState(value);
    savePreference(START_VIEW_KEY, value || '');
  }, []);

  /**
   * Cambia la vista del lienzo SIN recargar la página
   */
  const setActiveView = useCallback((viewKey) => {
    if (!Object.values(WORKSPACE_VIEW_KEYS).includes(viewKey)) return;
    setActiveViewState(viewKey);

    // Actualiza la URL de forma sutil (shallow) para permitir compartir enlaces sin recargar
    if (typeof window !== 'undefined' && router.isReady) {
      const url = new URL(window.location.href);
      // Se conserva el prefijo del idioma en la dirección
      url.pathname = router.locale && router.locale !== DEFAULT_LOCALE ? `/${router.locale}/dashboard` : '/dashboard';
      if (viewKey === WORKSPACE_VIEW_KEYS.EVENTS) {
        url.searchParams.delete('view');
      } else {
        url.searchParams.set('view', viewKey);
      }
      window.history.replaceState({}, '', url.toString());
    }
  }, [router.isReady, router.locale]);

  // Se aplica al abrir el estudio y al cambiar de historia. Va después de la sincronía con la ruta
  // para prevalecer sobre su vista por defecto
  const openedStoryRef = useRef(null);
  useEffect(() => {
    if (!router.isReady || router.pathname !== '/dashboard' || !activeStoryId) return;
    if (openedStoryRef.current === activeStoryId) return;
    const isFirstOpen = openedStoryRef.current === null;
    openedStoryRef.current = activeStoryId;
    if (isFirstOpen && router.query.view) return; // un enlace a una vista concreta manda
    const preferred = readStartView();
    if (preferred) setActiveView(preferred);
    // Solo al abrir una historia: cambiar de vista después no debe volver a aplicarla
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, router.pathname, activeStoryId]);

  const value = useMemo(() => ({
    activeView,
    setActiveView,
    views,
    isEventsView: activeView === WORKSPACE_VIEW_KEYS.EVENTS,
    isCharactersView: activeView === WORKSPACE_VIEW_KEYS.CHARACTERS,
    isIdeasView: activeView === WORKSPACE_VIEW_KEYS.IDEAS,
    isManuscriptView: activeView === WORKSPACE_VIEW_KEYS.MANUSCRIPT,
    // Subbar Floor 2 controls
    isSubbarOpen,
    setIsSubbarOpen,
    toggleSubbar,
    // Shared contextual filters
    charactersSearch,
    setCharactersSearch,
    charactersRoleFilter,
    setCharactersRoleFilter,
    charactersScope,
    setCharactersScope,
    charactersTag,
    setCharactersTag,
    charactersFolder,
    setCharactersFolder,
    charactersSort,
    setCharactersSort,
    charactersViewMode,
    setCharactersViewMode,
    charactersShowDescriptions,
    setCharactersShowDescriptions,
    charactersGroupByRole,
    setCharactersGroupByRole,
    charactersColorCards,
    setCharactersColorCards,
    charactersToolbar,
    setCharactersToolbar,
    ideasSearch,
    setIdeasSearch,
    ideasStatus,
    setIdeasStatus,
    ideasStoryFilter,
    setIdeasStoryFilter,
    ideasViewMode,
    setIdeasViewMode,
    ideasFolder,
    setIdeasFolder,
    chaptersFolder,
    setChaptersFolder,
    notesPanelView,
    setNotesPanelView,
    eventsCompact,
    setEventsCompact,
    eventsAutoCompact,
    setEventsAutoCompact,
    hasWorkspaceNavbar,
    setHasWorkspaceNavbar,
    ideasCaptureSlot,
    setIdeasCaptureSlot,
    tabsLinked,
    setTabsLinked,
    followEventsInCanvas,
    setFollowEventsInCanvas,
    defaultEventColor,
    setDefaultEventColor,
    defaultCharacterColor,
    setDefaultCharacterColor,
    defaultNoteColor,
    setDefaultNoteColor,
    startView,
    setStartView,
  }), [
    views,
    activeView,
    setActiveView,
    isSubbarOpen,
    toggleSubbar,
    charactersSearch,
    charactersRoleFilter,
    charactersScope,
    charactersTag,
    charactersFolder,
    charactersSort,
    charactersViewMode,
    charactersShowDescriptions,
    charactersGroupByRole,
    charactersColorCards,
    setCharactersColorCards,
    charactersToolbar,
    ideasSearch,
    ideasStatus,
    ideasStoryFilter,
    ideasViewMode,
    ideasFolder,
    chaptersFolder,
    notesPanelView,
    eventsCompact,
    eventsAutoCompact,
    hasWorkspaceNavbar,
    ideasCaptureSlot,
    tabsLinked,
    setTabsLinked,
    followEventsInCanvas,
    setFollowEventsInCanvas,
    defaultEventColor,
    setDefaultEventColor,
    defaultCharacterColor,
    setDefaultCharacterColor,
    defaultNoteColor,
    setDefaultNoteColor,
    startView,
    setStartView,
  ]);

  return (
    <WorkspaceViewContext.Provider value={value}>
      {children}
    </WorkspaceViewContext.Provider>
  );
}

export function useWorkspaceView() {
  const context = useContext(WorkspaceViewContext);
  if (!context) {
    return {
      activeView: WORKSPACE_VIEW_KEYS.EVENTS,
      setActiveView: () => {},
      views: WORKSPACE_VIEWS_CONFIG,
      isEventsView: true,
      isCharactersView: false,
      isIdeasView: false,
      isManuscriptView: false,
      isSubbarOpen: true,
      setIsSubbarOpen: () => {},
      toggleSubbar: () => {},
      charactersSearch: '',
      setCharactersSearch: () => {},
      charactersRoleFilter: 'all',
      setCharactersRoleFilter: () => {},
      charactersScope: 0,
      setCharactersScope: () => {},
      charactersTag: 'all',
      setCharactersTag: () => {},
      charactersFolder: 'all',
      setCharactersFolder: () => {},
      charactersSort: 'name-asc',
      setCharactersSort: () => {},
      charactersViewMode: 'medium',
      setCharactersViewMode: () => {},
      charactersShowDescriptions: true,
      setCharactersShowDescriptions: () => {},
      charactersGroupByRole: true,
      setCharactersGroupByRole: () => {},
      charactersColorCards: true,
      setCharactersColorCards: () => {},
      charactersToolbar: null,
      setCharactersToolbar: () => {},
      ideasSearch: '',
      setIdeasSearch: () => {},
      ideasStatus: 'all',
      setIdeasStatus: () => {},
      ideasStoryFilter: 'all',
      setIdeasStoryFilter: () => {},
      ideasViewMode: 'grid',
      setIdeasViewMode: () => {},
      ideasFolder: 'all',
      setIdeasFolder: () => {},
      chaptersFolder: 'all',
      setChaptersFolder: () => {},
      notesPanelView: 'cards',
      setNotesPanelView: () => {},
      eventsCompact: false,
      setEventsCompact: () => {},
      eventsAutoCompact: false,
      setEventsAutoCompact: () => {},
      hasWorkspaceNavbar: false,
      setHasWorkspaceNavbar: () => {},
      ideasCaptureSlot: null,
      setIdeasCaptureSlot: () => {},
      tabsLinked: false,
      setTabsLinked: () => {},
      followEventsInCanvas: true,
      setFollowEventsInCanvas: () => {},
      defaultEventColor: null,
      setDefaultEventColor: () => {},
      defaultCharacterColor: null,
      setDefaultCharacterColor: () => {},
      defaultNoteColor: null,
      setDefaultNoteColor: () => {},
      startView: null,
      setStartView: () => {},
    };
  }
  return context;
}

