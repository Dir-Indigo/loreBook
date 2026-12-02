import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { ApiService } from '../utils/ApiService';
import { useAuth } from './AuthContext';
import { useStory } from './StoryContext';
import { useNotify } from './FeedbackContext';
import { useWorkspaceView } from './WorkspaceViewContext';
import { useContentFolders } from './ContentFoldersContext';
import { savePreference, onPreferencesSynced } from '../utils/preferences';
import { getLuminance } from '@mui/material/styles';
import { useTranslations } from 'next-intl';

const QuickNotesContext = createContext(null);

export const NOTE_COLORS = [
  '#f5e6c8', // sand (default)
  '#fde8d8', // peach
  '#fce4ec', // rose
  '#e8f5e9', // mint
  '#e3f2fd', // sky
  '#ede7f6', // lavender
  '#fff9c4', // lemon
  '#f3e5f5', // lilac
  '#e0f2f1', // teal
  '#263238', // dark slate (dark mode note)
];

// Con un fondo oscuro (el gris pizarra o un color propio) la nota se escribe en tinta clara
export const isDarkNoteColor = (color) => /^#[0-9a-f]{6}$/i.test(color || '') && getLuminance(color) < 0.22;

export const NOTE_STATUSES = [
  { value: 'idea',      label: 'Idea',       color: '#8c6d53' },
  { value: 'pending',   label: 'Pendiente',  color: '#ed6c02' },
  { value: 'done',      label: 'Hecha',      color: '#2e7d32' },
  { value: 'discarded', label: 'Descartada', color: '#9e9e9e' },
];

// `field` es la columna por la que el servidor puede paginar; sin ella el orden exige cargar todas
export const NOTE_SORT_OPTIONS = [
  { value: 'created_desc', label: 'Creación: más recientes', field: 'created_at', ascending: false },
  { value: 'created_asc',  label: 'Creación: más antiguas',  field: 'created_at', ascending: true },
  { value: 'updated_desc', label: 'Edición: más recientes',  field: 'updated_at', ascending: false },
  { value: 'updated_asc',  label: 'Edición: más antiguas',   field: 'updated_at', ascending: true },
  { value: 'alpha_asc',    label: 'Texto: A → Z',            field: null },
  { value: 'alpha_desc',   label: 'Texto: Z → A',            field: null },
  { value: 'status',       label: 'Por estado',              field: null },
  { value: 'story',        label: 'Por historia',            field: null },
];

const DEFAULT_NOTE_SORT = 'created_desc';
const SORT_STORAGE_KEY = 'lorebook_ideas_sort';
const SHOW_ALL_STORAGE_KEY = 'lorebook_ideas_show_all';
const ALL_NOTES_BATCH = 1000; // máximo de filas por consulta en Supabase (valor por defecto)

const getSortOption = (value) => NOTE_SORT_OPTIONS.find((o) => o.value === value) || NOTE_SORT_OPTIONS[0];

const toTime = (value) => new Date(value || 0).getTime();
const byCreated = (a, b) => toTime(a.created_at) - toTime(b.created_at);
const byUpdated = (a, b) => toTime(a.updated_at || a.created_at) - toTime(b.updated_at || b.created_at);
const byText = (a, b) =>
  (a.content || '').trim().localeCompare((b.content || '').trim(), 'es', { sensitivity: 'base', numeric: true });
const statusPosition = (note) => Math.max(0, NOTE_STATUSES.findIndex((s) => s.value === note.status));

// Comparador único de ideas: fijadas primero; los empates se resuelven por creación (más recientes antes)
export const compareNotes = (sortBy = DEFAULT_NOTE_SORT, stories = []) => {
  const storyName = (note) => String(stories.find((s) => s.id === note.story_id)?.title || note.story_id || '');
  const comparators = {
    created_desc: (a, b) => byCreated(b, a),
    created_asc: byCreated,
    updated_desc: (a, b) => byUpdated(b, a),
    updated_asc: byUpdated,
    alpha_asc: byText,
    alpha_desc: (a, b) => byText(b, a),
    status: (a, b) => statusPosition(a) - statusPosition(b),
    // Las ideas globales (sin historia) van al final
    story: (a, b) => (Number(!a.story_id) - Number(!b.story_id)) || storyName(a).localeCompare(storyName(b), 'es'),
  };
  const primary = comparators[sortBy] || comparators[DEFAULT_NOTE_SORT];

  return (a, b) => {
    if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
    return primary(a, b) || byCreated(b, a);
  };
};

export const QuickNotesProvider = ({ children }) => {
  const { user } = useAuth();
  const notify = useNotify();
  const tNotes = useTranslations('notes');
  const [notes, setNotes] = useState([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);

  const { activeStoryId, storiesLoading } = useStory();
  const { ideasStoryFilter } = useWorkspaceView();
  // Hasta saber qué historia está seleccionada no se pide nada filtrado por historia
  const storyReady = Boolean(activeStoryId) || !storiesLoading;
  // El muro con otro filtro (otra historia, globales o todas) necesita el workspace completo
  const wholeWorkspace = Boolean(activeStoryId) && ideasStoryFilter !== activeStoryId;

  // Pagination & Filter States
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [scopeFilter, setScopeFilter] = useState('story'); // 'story' | 'global' | 'all'
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Orden y modo de carga ("todas" o por páginas); el ref permite que loadNotes lea el valor vigente
  const [noteSort, setNoteSortState] = useState(DEFAULT_NOTE_SORT);
  const [showAll, setShowAllState] = useState(false);
  const viewPrefsRef = useRef({ sort: DEFAULT_NOTE_SORT, showAll: false });
  const loadRequestRef = useRef(0);

  // Panel open and pinned (docked) state
  const [isOpen, setIsOpen] = useState(false);
  const [isPinned, setIsPinnedState] = useState(false);

  // Initialize pinned state from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('lorebook_notes_pinned');
      if (saved === 'true') {
        setIsPinnedState(true);
        setIsOpen(true);
      }
    }
  }, []);

  const setIsPinned = useCallback((pinned) => {
    setIsPinnedState(pinned);
    if (typeof window !== 'undefined') {
      localStorage.setItem('lorebook_notes_pinned', pinned ? 'true' : 'false');
    }
    if (pinned) {
      setIsOpen(true);
    }
  }, []);

  const togglePinned = useCallback(() => {
    setIsPinnedState((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('lorebook_notes_pinned', next ? 'true' : 'false');
      }
      if (next) setIsOpen(true);
      return next;
    });
  }, []);

  const toggleOpen = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  // Centralized, optimized note fetcher with pagination & filtering
  const loadNotes = useCallback(async (optionsArg = null) => {
    if (!user?.id) return;

    let opts = {};
    let targetStoryId = null;

    if (typeof optionsArg === 'string') {
      targetStoryId = optionsArg;
    } else if (optionsArg && typeof optionsArg === 'object') {
      targetStoryId = optionsArg.storyId || null;
      opts = { ...optionsArg };
    }

    const currentPage = opts.page ?? page;
    const currentPageSize = opts.pageSize ?? pageSize;
    const currentScope = opts.scope ?? scopeFilter;
    const currentStatus = opts.status ?? statusFilter;
    const currentSearch = opts.search ?? searchQuery;

    // El ámbito 'story' se refiere a la historia seleccionada
    if (currentScope === 'story') {
      if (!storyReady) return;
      targetStoryId = targetStoryId || activeStoryId;
    }

    const requestId = ++loadRequestRef.current;
    setNotesLoading(true);

    const sortOption = getSortOption(viewPrefsRef.current.sort);
    const loadAll =
      viewPrefsRef.current.showAll ||
      !sortOption.field ||
      (currentScope === 'all' && viewPrefsRef.current.wholeWorkspace);

    const fetchPage = (pageNumber, size) =>
      ApiService.quickNotes.getAll(user.id, targetStoryId, {
        page: pageNumber,
        pageSize: size,
        scope: currentScope,
        status: currentStatus,
        search: currentSearch,
        orderBy: sortOption.field || 'created_at',
        ascending: Boolean(sortOption.ascending),
      });

    try {
      const result = await fetchPage(
        loadAll ? 1 : currentPage,
        loadAll ? ALL_NOTES_BATCH : currentPageSize
      );
      let data = result?.data;

      // "Cargar todas": se piden los lotes restantes hasta completar el total
      if (loadAll && data) {
        for (let batch = 2; data.length < result.count; batch += 1) {
          const next = await fetchPage(batch, ALL_NOTES_BATCH);
          if (!next?.data?.length) break;
          data = data.concat(next.data);
        }
      }

      // Si mientras tanto se lanzó otra carga, esta respuesta ya no vale
      if (requestId !== loadRequestRef.current) return;

      if (data) {
        setNotes(data);
        if (typeof result.count === 'number') {
          setTotalCount(result.count);
        } else {
          setTotalCount(data.length);
        }
      }
    } catch (err) {
      console.error('[QuickNotesContext] Error loading notes:', err);
    } finally {
      if (requestId === loadRequestRef.current) setNotesLoading(false);
    }
  }, [user?.id, page, pageSize, scopeFilter, statusFilter, searchQuery, activeStoryId, storyReady]);

  // Preferencias guardadas: este efecto debe ir antes del de la carga inicial
  const [syncedPrefsVersion, setSyncedPrefsVersion] = useState(0);
  useEffect(() => {
    // Devuelve true si cambió algo respecto a lo que ya se estaba usando
    const readSavedPrefs = () => {
      try {
        const sort = getSortOption(localStorage.getItem(SORT_STORAGE_KEY)).value;
        const all = localStorage.getItem(SHOW_ALL_STORAGE_KEY) === 'true';
        const changed = sort !== viewPrefsRef.current.sort || all !== viewPrefsRef.current.showAll;
        viewPrefsRef.current = { ...viewPrefsRef.current, sort, showAll: all };
        setNoteSortState(sort);
        setShowAllState(all);
        return changed;
      } catch (e) {
        return false; // almacenamiento no disponible
      }
    };
    readSavedPrefs();
    // Si la cuenta trae otro orden o "cargar todas", la lista se vuelve a pedir
    return onPreferencesSynced(() => {
      if (readSavedPrefs()) setSyncedPrefsVersion((version) => version + 1);
    });
  }, []);

  // Carga inicial y recarga al cambiar de historia o de filtro: por defecto, la historia seleccionada
  useEffect(() => {
    if (!user?.id) {
      setNotes([]);
      setTotalCount(0);
      return;
    }
    if (!storyReady) return;
    const scope = wholeWorkspace ? 'all' : 'story';
    viewPrefsRef.current = { ...viewPrefsRef.current, wholeWorkspace };
    setScopeFilter(scope);
    setPage(1);
    loadNotes({ scope, page: 1 });
  }, [user?.id, storyReady, activeStoryId, wholeWorkspace, syncedPrefsVersion]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pagination Actions
  const handleSetPage = useCallback((newPage) => {
    setPage(newPage);
    loadNotes({ page: newPage });
  }, [loadNotes]);

  const nextPage = useCallback(() => {
    const totalPages = Math.ceil(totalCount / pageSize) || 1;
    if (page < totalPages) {
      handleSetPage(page + 1);
    }
  }, [page, pageSize, totalCount, handleSetPage]);

  const prevPage = useCallback(() => {
    if (page > 1) {
      handleSetPage(page - 1);
    }
  }, [page, handleSetPage]);

  const handleSetScopeFilter = useCallback((scope) => {
    setScopeFilter(scope);
    setPage(1);
    loadNotes({ scope, page: 1 });
  }, [loadNotes]);

  const handleSetStatusFilter = useCallback((status) => {
    setStatusFilter(status);
    setPage(1);
    loadNotes({ status, page: 1 });
  }, [loadNotes]);

  const handleSetSearchQuery = useCallback((search) => {
    setSearchQuery(search);
    setPage(1);
    loadNotes({ search, page: 1 });
  }, [loadNotes]);

  const setNoteSort = useCallback((sort) => {
    viewPrefsRef.current = { ...viewPrefsRef.current, sort };
    setNoteSortState(sort);
    savePreference(SORT_STORAGE_KEY, sort);
    setPage(1);
    loadNotes({ page: 1 });
  }, [loadNotes]);

  const setShowAll = useCallback((value) => {
    viewPrefsRef.current = { ...viewPrefsRef.current, showAll: value };
    setShowAllState(value);
    savePreference(SHOW_ALL_STORAGE_KEY, String(value));
    setPage(1);
    loadNotes({ page: 1 });
  }, [loadNotes]);

  // Carpetas de ideas: para mostrarlas, contarlas y filtrarlas hacen falta todas las de la historia, y la lista de arriba va paginada
  const { ideaFolders } = useContentFolders();
  const needsIndex = Boolean(user?.id && activeStoryId);
  const [index, setIndex] = useState({ storyId: null, notes: [] });
  const [indexVersion, setIndexVersion] = useState(0);
  // La idea elegida en la barra lateral se muestra aparte en el panel
  const [openedNoteId, setOpenedNoteId] = useState(null);

  useEffect(() => {
    if (!needsIndex) return undefined;
    let cancelled = false;
    const loadIndex = async () => {
      let data = [];
      for (let batch = 1; ; batch += 1) {
        const result = await ApiService.quickNotes.getAll(user.id, activeStoryId, {
          scope: 'story', page: batch, pageSize: ALL_NOTES_BATCH, orderBy: 'created_at',
        });
        if (cancelled) return;
        if (result.error || !result.data) {
          setIndex((current) => (current.storyId === activeStoryId ? current : { storyId: activeStoryId, notes: [] }));
          return;
        }
        data = data.concat(result.data);
        if (!result.data.length || data.length >= (result.count ?? data.length)) break;
      }
      setIndex({ storyId: activeStoryId, notes: data });
    };
    loadIndex();
    return () => { cancelled = true; };
  }, [needsIndex, user?.id, activeStoryId, indexVersion]);

  // Los cambios solo tocan el índice cuando es de la misma historia que la idea
  const changeIndex = useCallback((storyId, update) => {
    setIndex((current) => (current.storyId && current.storyId === storyId ? { ...current, notes: update(current.notes) } : current));
  }, []);

  const createNote = useCallback(async({ content = '', color = '#f5e6c8', storyId = null, story_id = null, status = 'idea', folder_id = null }) => {
    if (!user?.id) return { data: null, error: new Error('Not authenticated') };

    const targetStoryId = storyId || story_id || null;
    // La columna de carpeta solo se envía cuando hay una elegida
    const inFolder = folder_id ? { folder_id } : {};

    // Optimistic insert with temp id
    const tempId = `temp-${Date.now()}`;
    const optimistic = {
      id: tempId,
      user_id: user.id,
      story_id: targetStoryId,
      content,
      color,
      status,
      tags: [],
      is_pinned: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...inFolder,
    };

    setNotes((prev) => [optimistic, ...prev]);
    setTotalCount((c) => c + 1);
    changeIndex(targetStoryId, (list) => [optimistic, ...list]);

    const result = await ApiService.quickNotes.create(
      { user_id: user.id, story_id: targetStoryId, content, color, status, ...inFolder },
      null
    );

    if (result.error || !result.data) {
      // Rollback
      setNotes((prev) => prev.filter((n) => n.id !== tempId));
      setTotalCount((c) => Math.max(0, c - 1));
      changeIndex(targetStoryId, (list) => list.filter((n) => n.id !== tempId));
      return result;
    }

    // Replace optimistic with real record
    setNotes((prev) => prev.map((n) => (n.id === tempId ? result.data : n)));
    changeIndex(targetStoryId, (list) => list.map((n) => (n.id === tempId ? result.data : n)));
    return result;
  }, [user?.id, changeIndex]);

  const tFolders = useTranslations('contentFolders');
  const updateNote = useCallback(async (id, patch) => {
    // Optimistic local patch
    const apply = (n) => (n.id === id ? { ...n, ...patch, updated_at: new Date().toISOString() } : n);
    setNotes((prev) => prev.map(apply));
    // Una idea que cambia de historia sale del índice
    setIndex((current) => ({ ...current, notes: current.notes.map(apply).filter((n) => n.story_id === current.storyId) }));

    const result = await ApiService.quickNotes.update(id, patch, null);
    if (result.error) {
      // Re-fetch on error to ensure sync
      loadNotes();
      setIndexVersion((version) => version + 1);
      if ('folder_id' in patch && !('story_id' in patch)) notify.error(tFolders('moveFailed'));
    } else if ('story_id' in patch) {
      setIndexVersion((version) => version + 1);
    }
    return result;
  }, [loadNotes, notify, tFolders]);

  // «Deshacer» vuelve a crear la idea con su texto, color, estado, historia, carpeta y chincheta
  const restoreNote = useCallback(async (note) => {
    const folderId = ideaFolders.some((folder) => folder.id === note.folder_id) ? note.folder_id : null;
    const result = await createNote({ content: note.content, color: note.color, story_id: note.story_id, status: note.status, folder_id: folderId });
    if (result.error || !result.data) {
      notify.error(tNotes('restoreFailed'));
      return;
    }
    if (note.is_pinned) updateNote(result.data.id, { is_pinned: true });
  }, [createNote, updateNote, notify, tNotes, ideaFolders]);
  // El aviso conserva el botón unos segundos: se usa la versión vigente de la función
  const restoreNoteRef = useRef(restoreNote);
  restoreNoteRef.current = restoreNote;

  const deleteNote = useCallback(async (id) => {
    // Optimistic delete
    const previous = notes;
    const indexed = index.notes.find((n) => n.id === id);
    const removed = notes.find((n) => n.id === id) || indexed;
    setNotes((prev) => prev.filter((n) => n.id !== id));
    setTotalCount((c) => Math.max(0, c - 1));
    changeIndex(indexed?.story_id, (list) => list.filter((n) => n.id !== id));

    const result = await ApiService.quickNotes.delete(id, null);
    if (result.error) {
      setNotes(previous);
      setTotalCount((c) => c + 1);
      changeIndex(indexed?.story_id, (list) => [...list, indexed]);
      notify.error(tNotes('deleteFailed'));
    } else if (removed?.content?.trim()) {
      notify.info(tNotes('deleted'), { actionLabel: tNotes('undo'), onAction: () => restoreNoteRef.current(removed) });
    }
    return result;
  }, [notes, index, changeIndex, notify, tNotes]);

  const togglePin = useCallback((id) => {
    const note = notes.find((n) => n.id === id) || index.notes.find((n) => n.id === id);
    if (note) updateNote(id, { is_pinned: !note.is_pinned });
  }, [notes, index, updateNote]);

  // Orden: fijadas primero y luego según el criterio elegido (por defecto, fecha de creación)
  const sortedNotes = useMemo(() => [...notes].sort(compareNotes(noteSort)), [notes, noteSort]);
  const indexReady = needsIndex && index.storyId === activeStoryId;
  const storyIdeas = useMemo(
    () => (indexReady ? [...index.notes].sort(compareNotes(noteSort)) : []),
    [indexReady, index, noteSort]
  );
  const storyIdeasLoading = needsIndex && !indexReady;

  // Al cargar todas hay una sola "página", así los paginadores existentes quedan coherentes
  const sortRequiresAll = !getSortOption(noteSort).field;
  const loadsAllForced = sortRequiresAll || (wholeWorkspace && scopeFilter === 'all');
  const loadsAll = showAll || loadsAllForced;
  const effectivePage = loadsAll ? 1 : page;
  const effectivePageSize = loadsAll ? Math.max(ALL_NOTES_BATCH, totalCount) : pageSize;

  const totalPages = Math.max(1, Math.ceil(totalCount / effectivePageSize));
  const hasMore = effectivePage < totalPages;

  const value = useMemo(() => ({
    notes: sortedNotes,
    storyIdeas,
    storyIdeasLoading,
    openedNoteId,
    setOpenedNoteId,
    notesLoading,
    totalCount,
    page: effectivePage,
    pageSize: effectivePageSize,
    totalPages,
    noteSort,
    setNoteSort,
    setShowAll,
    loadsAll,
    loadsAllForced,
    sortRequiresAll,
    hasMore,
    setPage: handleSetPage,
    nextPage,
    prevPage,
    scopeFilter,
    setScopeFilter: handleSetScopeFilter,
    statusFilter,
    setStatusFilter: handleSetStatusFilter,
    searchQuery,
    setSearchQuery: handleSetSearchQuery,
    isOpen,
    setIsOpen,
    toggleOpen,
    isPinned,
    setIsPinned,
    togglePinned,
    loadNotes,
    createNote,
    updateNote,
    deleteNote,
    togglePin,
  }), [
    sortedNotes,
    storyIdeas,
    storyIdeasLoading,
    openedNoteId,
    notesLoading,
    totalCount,
    effectivePage,
    effectivePageSize,
    totalPages,
    noteSort,
    setNoteSort,
    setShowAll,
    loadsAll,
    loadsAllForced,
    sortRequiresAll,
    hasMore,
    handleSetPage,
    nextPage,
    prevPage,
    scopeFilter,
    handleSetScopeFilter,
    statusFilter,
    handleSetStatusFilter,
    searchQuery,
    handleSetSearchQuery,
    isOpen,
    setIsOpen,
    toggleOpen,
    isPinned,
    setIsPinned,
    togglePinned,
    loadNotes,
    createNote,
    updateNote,
    deleteNote,
    togglePin,
  ]);

  return (
    <QuickNotesContext.Provider value={value}>
      {children}
    </QuickNotesContext.Provider>
  );
};

export const useQuickNotes = () => {
  const ctx = useContext(QuickNotesContext);
  if (!ctx) throw new Error('useQuickNotes must be used inside QuickNotesProvider');
  return ctx;
};
