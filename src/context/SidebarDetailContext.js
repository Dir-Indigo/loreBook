import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useCharacterDrawer } from './CharacterDrawerContext';
import { useQuickNotes } from './QuickNotesContext';
import { useConfirm } from './FeedbackContext';
import { useUnsavedWarning } from '../hooks/useUnsavedWarning';
import { useTranslations } from 'next-intl';

const SidebarDetailContext = createContext(null);

export const DETAIL_VIEWS = {
  CHARACTERS: 'characters',
  NOTES: 'notes',
  PLOTS: 'plots', // Preparado para la gestión de capítulos, partes y tramas a futuro
  PROGRESS: 'progress', // Apartado propio: se abre desde el Taller, fuera del conmutador de secciones
};

/**
 * SidebarDetailProvider — Coordina el SidebarDetail unificado (el hijo único que nace de SidebarLore).
 * Permite que cualquier componente del sistema abra, cierre, expanda o conmute
 * entre las vistas de detalle sin conflictos de espacio ni sidebars superpuestos.
 */
export function SidebarDetailProvider({ children }) {
  const {
    open: charDrawerOpen,
    openDrawer: openCharacterDrawer,
    closeDrawer: closeCharacterDrawer,
    setFocusedCharacterId,
  } = useCharacterDrawer();

  const {
    isOpen: isNotesOpen,
    setIsOpen: setNotesOpen,
    setStatusFilter,
    setSearchQuery,
  } = useQuickNotes();

  // Active detail view: 'characters' | 'notes' | 'plots' | 'progress' | null
  const [activeView, setActiveViewState] = useState(null);

  // Growth / Expansion state (360px <-> 560px)
  const [isExpanded, setIsExpandedState] = useState(false);

  // Dock / Pin state
  const [isPinned, setIsPinnedState] = useState(false);

  // Initialize persisted preferences from localStorage safely
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // El ancho ampliado ya no se restaura: sin su botón, quien lo dejó así no podría volver
      const savedPinned = localStorage.getItem('lorebook_sidebar_detail_pinned');
      if (savedPinned === 'true') {
        setIsPinnedState(true);
      }
    }
  }, []);

  const toggleExpand = useCallback(() => {
    setIsExpandedState((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('lorebook_sidebar_detail_expanded', next ? 'true' : 'false');
      }
      return next;
    });
  }, []);

  const togglePinned = useCallback(() => {
    setIsPinnedState((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('lorebook_sidebar_detail_pinned', next ? 'true' : 'false');
      }
      return next;
    });
  }, []);

  // Sync with existing context flags
  useEffect(() => {
    if (charDrawerOpen && !isNotesOpen) {
      setActiveViewState(DETAIL_VIEWS.CHARACTERS);
    } else if (isNotesOpen && !charDrawerOpen) {
      setActiveViewState(DETAIL_VIEWS.NOTES);
    } else if (!charDrawerOpen && !isNotesOpen) {
      // Tramas y Progreso no dependen de estas banderas: al pasar a ellas desde Notas o Personajes deben quedarse abiertas
      setActiveViewState((current) => (current === DETAIL_VIEWS.PLOTS || current === DETAIL_VIEWS.PROGRESS ? current : null));
    }
  }, [charDrawerOpen, isNotesOpen]);

  /**
   * Abre una vista específica en el SidebarDetail
   */
  const openDetail = useCallback((view, payload = {}) => {
    if (view === DETAIL_VIEWS.CHARACTERS) {
      setNotesOpen(false);
      if (payload?.characterId && setFocusedCharacterId) {
        setFocusedCharacterId(payload.characterId);
      }
      openCharacterDrawer(payload?.characterId || null);
      setActiveViewState(DETAIL_VIEWS.CHARACTERS);
    } else if (view === DETAIL_VIEWS.NOTES) {
      closeCharacterDrawer();
      if (payload?.statusFilter && setStatusFilter) {
        setStatusFilter(payload.statusFilter);
      }
      if (payload?.searchQuery !== undefined && setSearchQuery) {
        setSearchQuery(payload.searchQuery);
      }
      setNotesOpen(true);
      setActiveViewState(DETAIL_VIEWS.NOTES);
    } else if (view === DETAIL_VIEWS.PLOTS || view === DETAIL_VIEWS.PROGRESS) {
      closeCharacterDrawer();
      setNotesOpen(false);
      setActiveViewState(view);
    }
  }, [closeCharacterDrawer, openCharacterDrawer, setFocusedCharacterId, setNotesOpen, setSearchQuery, setStatusFilter]);

  /**
   * Cierra el SidebarDetail
   */
  const closeDetail = useCallback(() => {
    closeCharacterDrawer();
    setNotesOpen(false);
    setActiveViewState(null);
  }, [closeCharacterDrawer, setNotesOpen]);

  /**
   * Conmuta la vista activa del SidebarDetail sin cerrar el panel
   */
  const setDetailView = useCallback((newView) => {
    if (newView === activeView) return;
    openDetail(newView);
  }, [activeView, openDetail]);

  // ─── Catálogos de personajes (arquetipos y etiquetas): pestañas fijas del panel ──
  const [activeCatalog, selectCatalog] = useState(null); // catálogo a la vista; null = lista o ficha

  const openCatalog = useCallback((catalog) => {
    selectCatalog(catalog);
    openDetail(DETAIL_VIEWS.CHARACTERS);
  }, [openDetail]);

  // ─── Ficha de personaje dentro del panel ─────────────────────────────────
  // La dibuja quien la pide (con un portal sobre `characterSlot`); solo hay una a la vez.
  // La clave es "origen:modo:personaje", p. ej. "section:edit:123" o "global:create:new".
  const confirm = useConfirm();
  const tSheet = useTranslations('sheetGuard');
  const [characterPanelKey, setCharacterPanelKey] = useState(null);
  const [characterSlot, setCharacterSlot] = useState(null);
  const characterPanelRef = useRef({ key: null, dirty: false, returnView: null });
  const activeViewRef = useRef(activeView);
  activeViewRef.current = activeView;

  // Última sección consultada, para volver a ella al reabrir el panel desde la cabecera de la historia
  const lastViewRef = useRef(DETAIL_VIEWS.NOTES);
  // Progreso no cuenta: ese botón abre el panel de la historia
  if (activeView && activeView !== DETAIL_VIEWS.PROGRESS) lastViewRef.current = activeView;

  const toggleDetail = useCallback(() => {
    if (activeViewRef.current) closeDetail();
    else openDetail(lastViewRef.current);
  }, [closeDetail, openDetail]);

  const setCharacterPanelDirty = useCallback((dirty) => {
    characterPanelRef.current.dirty = dirty;
  }, []);

  // Recargar o cerrar la pestaña con una ficha a medias pide confirmación
  useUnsavedWarning(() => Boolean(characterPanelRef.current.dirty));

  /**
   * Pide el panel para una ficha. Devuelve 'same' si esa ficha ya estaba abierta (se conserva el borrador),
   * 'open' si quien llama debe abrirla, o false si se decidió seguir con la ficha anterior.
   */
  const requestCharacterPanel = useCallback(async (key) => {
    const panel = characterPanelRef.current;
    selectCatalog(null); // la ficha pedida pasa al frente
    if (panel.key === key) {
      openDetail(DETAIL_VIEWS.CHARACTERS);
      return 'same';
    }
    if (panel.dirty) {
      const accepted = await confirm({
        title: tSheet('title'),
        description: tSheet('text'),
        confirmText: tSheet('discard'),
        cancelText: tSheet('keepEditing'),
        tone: 'danger',
      });
      if (!accepted) {
        openDetail(DETAIL_VIEWS.CHARACTERS);
        return false;
      }
    }
    // Se recuerda cómo estaba el panel para dejarlo igual al terminar
    if (!panel.key) panel.returnView = activeViewRef.current;
    panel.key = key;
    panel.dirty = false;
    setCharacterPanelKey(key);
    openDetail(DETAIL_VIEWS.CHARACTERS);
    return 'open';
  }, [confirm, openDetail, tSheet]);

  const releaseCharacterPanel = useCallback((owner) => {
    const panel = characterPanelRef.current;
    if (!panel.key?.startsWith(`${owner}:`)) return;
    const { returnView } = panel;
    panel.key = null;
    panel.dirty = false;
    panel.returnView = null;
    setCharacterPanelKey(null);
    if (activeViewRef.current !== DETAIL_VIEWS.CHARACTERS) return;
    if (!returnView) closeDetail();
    else if (returnView !== DETAIL_VIEWS.CHARACTERS) openDetail(returnView);
  }, [closeDetail, openDetail]);

  // ─── Escena (evento) dentro del panel ────────────────────────────────────
  // La dibuja la vista de tramas con un portal sobre `eventSlot`; ella controla los cambios sin guardar.
  const [eventPanelActive, setEventPanelActive] = useState(false);
  const [eventSlot, setEventSlot] = useState(null);
  const eventPanelRef = useRef({ active: false, returnView: null });

  const openEventPanel = useCallback(() => {
    const panel = eventPanelRef.current;
    // Se recuerda cómo estaba el panel para dejarlo igual al terminar
    if (!panel.active) panel.returnView = activeViewRef.current;
    panel.active = true;
    setEventPanelActive(true);
    openDetail(DETAIL_VIEWS.PLOTS);
  }, [openDetail]);

  const closeEventPanel = useCallback(() => {
    const panel = eventPanelRef.current;
    if (!panel.active) return;
    const { returnView } = panel;
    panel.active = false;
    panel.returnView = null;
    setEventPanelActive(false);
    if (activeViewRef.current !== DETAIL_VIEWS.PLOTS) return;
    if (!returnView) closeDetail();
    else if (returnView !== DETAIL_VIEWS.PLOTS) openDetail(returnView);
  }, [closeDetail, openDetail]);

  const isOpen = activeView !== null;

  const value = useMemo(() => ({
    activeView,
    isOpen,
    isExpanded,
    isPinned,
    toggleExpand,
    togglePinned,
    openDetail,
    closeDetail,
    toggleDetail,
    setDetailView,
    characterPanelKey,
    characterSlot,
    setCharacterSlot,
    setCharacterPanelDirty,
    requestCharacterPanel,
    releaseCharacterPanel,
    eventPanelActive,
    eventSlot,
    setEventSlot,
    openEventPanel,
    closeEventPanel,
    activeCatalog,
    selectCatalog,
    openCatalog,
  }), [
    activeView, isOpen, isExpanded, isPinned, toggleExpand, togglePinned, openDetail, closeDetail, toggleDetail, setDetailView,
    characterPanelKey, characterSlot, setCharacterPanelDirty, requestCharacterPanel, releaseCharacterPanel,
    eventPanelActive, eventSlot, openEventPanel, closeEventPanel,
    activeCatalog, openCatalog,
  ]);

  return (
    <SidebarDetailContext.Provider value={value}>
      {children}
    </SidebarDetailContext.Provider>
  );
}

export function useSidebarDetail() {
  const context = useContext(SidebarDetailContext);
  if (!context) {
    // Graceful fallback if called outside provider
    return {
      activeView: null,
      isOpen: false,
      isExpanded: false,
      isPinned: false,
      toggleExpand: () => {},
      togglePinned: () => {},
      openDetail: () => {},
      closeDetail: () => {},
      toggleDetail: () => {},
      setDetailView: () => {},
      characterPanelKey: null,
      characterSlot: null,
      setCharacterSlot: () => {},
      setCharacterPanelDirty: () => {},
      requestCharacterPanel: async () => false,
      releaseCharacterPanel: () => {},
      eventPanelActive: false,
      eventSlot: null,
      setEventSlot: () => {},
      openEventPanel: () => {},
      closeEventPanel: () => {},
      activeCatalog: null,
      selectCatalog: () => {},
      openCatalog: () => {},
    };
  }
  return context;
}
