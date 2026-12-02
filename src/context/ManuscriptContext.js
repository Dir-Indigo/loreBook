import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useStory } from './StoryContext';
import { useAuth } from './AuthContext';
import { useLoading } from './LoadingContext';
import { useNotify } from './FeedbackContext';
import { useWorkspaceView } from './WorkspaceViewContext';
import { useContentFolders } from './ContentFoldersContext';
import { ApiService } from '../utils/ApiService';
import { toStoredFolderId } from '../utils/folderTree';
import { APP_CONFIG } from '../constants/constants';
import { useWritingPrefs } from '../hooks/useWritingPrefs';
import { countWords, computeLineDiff, computeWordDiff } from '../utils/diffUtils';
import { savePreference, onPreferencesSynced } from '../utils/preferences';
import { useLocale, useTranslations } from 'next-intl';

// Dos contextos: el texto del borrador cambia en cada pulsación y vive solo en el contexto "editor";
// todo lo demás (capítulos, estado de guardado, métricas y diffs con retardo, acciones estables) va en el "core",
// que no cambia mientras se escribe, así que sus consumidores no se re-renderizan por pulsación.
const ManuscriptContext = createContext(null);
const ManuscriptEditorContext = createContext(null);

// Las métricas y diffs se calculan al pausar la escritura, no en cada tecla
const METRICS_DEBOUNCE_MS = 400;
const EMPTY_WORD_DIFF = [];

export function ManuscriptProvider({ children }) {
  // Con referencias, los textos no obligan a rehacer las acciones de capítulos
  const t = useTranslations('manuscript');
  const translateRef = useRef(t);
  translateRef.current = t;
  const locale = useLocale();
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const { activeStoryId } = useStory();
  const { user } = useAuth();
  const { setLoading } = useLoading();

  const [chapters, setChapters] = useState([]);
  const [loading, setChaptersLoading] = useState(false);
  const [activeChapterId, setActiveChapterIdState] = useState(null);

  // Draft local buffer (Working copy)
  const [workingTitle, setWorkingTitle] = useState('');
  const [workingDraft, setWorkingDraft] = useState('');
  const [workingSummary, setWorkingSummary] = useState('');
  const [workingStatus, setWorkingStatus] = useState('draft');

  // Baseline content from the last commit
  const [lastCommittedContent, setLastCommittedContent] = useState('');

  // Version history states
  const [versions, setVersions] = useState([]);
  const [versionsLoading, setVersionsLoading] = useState(false);

  // Modals & Drawers
  const [isCommitModalOpen, setIsCommitModalOpen] = useState(false);
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);
  const [isDiffModalOpen, setIsDiffModalOpen] = useState(false);
  const [reviewMode, setReviewMode] = useState(false);

  // Estado del autoguardado: 'idle' | 'saving' | 'saved' | 'error'
  const [saveStatus, setSaveStatus] = useState('idle');

  // Último estado renderizado, para vaciar el borrador pendiente (flush) sin cierres obsoletos
  const latestDraftRef = useRef({ chapterId: null, patch: null, unsaved: false });
  // Capítulo cuyo contenido ya está volcado en el buffer local (evita guardar con el buffer del capítulo anterior)
  const hydratedChapterIdRef = useRef(null);
  // Preferencias de escritura y acceso al editor: los usa la barra del navbar y la vista del manuscrito
  const { prefs: writingPrefs, updatePrefs: updateWritingPrefs, resetPrefs: resetWritingPrefs } = useWritingPrefs();
  const editorApiRef = useRef(null);
  // Si está activa, crear una copia que reemplaza a otra no pide confirmación
  const [skipCopyConfirm, setSkipCopyConfirmState] = useState(false);
  useEffect(() => {
    const readSavedChoice = () => {
      try {
        setSkipCopyConfirmState(localStorage.getItem('lorebook_skip_copy_confirm') === 'true');
      } catch (e) { /* almacenamiento no disponible */ }
    };
    readSavedChoice();
    return onPreferencesSynced(readSavedChoice);
  }, []);
  const setSkipCopyConfirm = useCallback((value) => {
    setSkipCopyConfirmState(value);
    savePreference('lorebook_skip_copy_confirm', String(value));
  }, []);
  const notify = useNotify();
  const notifyRef = useRef(notify);
  notifyRef.current = notify;
  // Capítulos creados de forma optimista: hasta que el servidor confirma, las demás acciones esperan el id real
  const pendingChaptersRef = useRef(new Map()); // tempId -> Promise<realId | null>
  const chapterIdMapRef = useRef(new Map());
  const isTempChapter = (id) => typeof id === 'string' && id.startsWith('temp-chapter-');
  const resolveChapterId = async (id) => {
    if (!isTempChapter(id)) return id;
    if (chapterIdMapRef.current.has(id)) return chapterIdMapRef.current.get(id);
    return pendingChaptersRef.current.get(id) || null;
  };
  const activeChapterRef = useRef(null);
  // Con una carpeta de capítulos elegida, los capítulos nuevos nacen en ella
  const { chaptersFolder } = useWorkspaceView();
  const { chapterFolders } = useContentFolders();
  const selectedFolderRef = useRef(null);
  selectedFolderRef.current = chapterFolders.some((f) => f.id === chaptersFolder) ? chaptersFolder : null;
  const tFolders = useTranslations('contentFolders');
  const foldersTextRef = useRef(tFolders);
  foldersTextRef.current = tFolders;

  // 1. Cargar capítulos cuando cambia la historia activa
  const loadChapters = useCallback(async (storyIdToLoad) => {
    const sId = storyIdToLoad || activeStoryId;
    if (!sId) {
      setChapters([]);
      setActiveChapterIdState(null);
      return;
    }

    setChaptersLoading(true);
    try {
      const res = await ApiService.chapters.getAll(sId, setLoading);
      if (res.data) {
        setChapters(res.data);
        if (res.data.length > 0) {
          // Si el capítulo activo actual no está en la lista o no hay ninguno, seleccionar el primero
          setActiveChapterIdState((prev) => {
            if (prev && res.data.some((c) => c.id === prev)) return prev;
            return res.data[0].id;
          });
        } else {
          setActiveChapterIdState(null);
        }
      }
    } catch (err) {
      console.error('[ManuscriptContext] Error loading chapters:', err);
    } finally {
      setChaptersLoading(false);
    }
  }, [activeStoryId, setLoading]);

  useEffect(() => {
    loadChapters();
  }, [loadChapters]);

  // Active chapter object
  const activeChapter = useMemo(() => {
    return chapters.find((c) => c.id === activeChapterId) || null;
  }, [chapters, activeChapterId]);

  // 2. Cargar versiones del capítulo activo y sincronizar buffer local
  const loadVersions = useCallback(async (chapterId) => {
    if (!chapterId || (typeof chapterId === 'string' && chapterId.startsWith('temp-chapter-'))) {
      setVersions([]);
      setLastCommittedContent('');
      return;
    }
    setVersionsLoading(true);
    try {
      const res = await ApiService.chapters.getVersions(chapterId);
      if (res.data) {
        setVersions(res.data);
        if (res.data.length > 0) {
          setLastCommittedContent(res.data[0].content_snapshot || '');
        } else {
          setLastCommittedContent('');
        }
      }
    } catch (err) {
      console.error('[ManuscriptContext] Error loading versions:', err);
    } finally {
      setVersionsLoading(false);
    }
  }, []);

  activeChapterRef.current = activeChapter;
  const activeChapterKey = activeChapter?.id || null;

  // Al cambiar de capítulo (no en cada guardado), hidratar el borrador local.
  // Depender del objeto completo sobrescribiría lo escrito mientras una petición de guardado estaba en vuelo.
  useEffect(() => {
    const activeChapter = activeChapterRef.current;
    hydratedChapterIdRef.current = activeChapter?.id || null;
    setSaveStatus('idle');
    if (activeChapter) {
      setWorkingTitle(activeChapter.title || '');
      setWorkingDraft(activeChapter.content || '');
      setWorkingSummary(activeChapter.summary || '');
      setWorkingStatus(activeChapter.status || 'draft');
      loadVersions(activeChapter.id);
    } else {
      setWorkingTitle('');
      setWorkingDraft('');
      setWorkingSummary('');
      setWorkingStatus('draft');
      setLastCommittedContent('');
      setVersions([]);
    }
  }, [activeChapterKey, loadVersions]);

  const setActiveChapterId = useCallback((id) => {
    setActiveChapterIdState(id);
  }, []);

  // 3. Métricas y Diffs Git-like, calculados sobre una copia del borrador con retardo.
  // El LCS del diff es O(líneas²) y O(tokens²): hacerlo en cada pulsación bloqueaba la escritura.
  const [diffSource, setDiffSource] = useState({ chapterId: null, text: '' });

  useEffect(() => {
    const timer = setTimeout(
      () => setDiffSource({ chapterId: activeChapterId, text: workingDraft }),
      METRICS_DEBOUNCE_MS
    );
    return () => clearTimeout(timer);
  }, [workingDraft, activeChapterId]);

  // Si cambia la referencia del último commit, recalcular ya (sin esperar al retardo)
  useEffect(() => {
    const { chapterId, patch } = latestDraftRef.current;
    if (patch) setDiffSource({ chapterId, text: patch.content });
  }, [lastCommittedContent]);

  // Mientras la copia retardada pertenece a otro capítulo, se usa el borrador en vivo
  const metricsDraft = diffSource.chapterId === activeChapterId ? diffSource.text : workingDraft;

  const wordCount = useMemo(() => countWords(metricsDraft), [metricsDraft]);

  const totalManuscriptWords = useMemo(() => {
    return chapters.reduce((acc, c) => {
      if (c.id === activeChapterId) return acc + wordCount;
      return acc + (c.word_count || 0);
    }, 0);
  }, [chapters, activeChapterId, wordCount]);

  // Comparación Diff con el último commit
  const diffSummary = useMemo(() => {
    return computeLineDiff(lastCommittedContent, metricsDraft);
  }, [lastCommittedContent, metricsDraft]);

  // Diff a nivel de palabras: solo cuando el Modo Revisión está activo
  const wordDiff = useMemo(() => {
    if (!reviewMode) return EMPTY_WORD_DIFF;
    return computeWordDiff(lastCommittedContent, metricsDraft);
  }, [reviewMode, lastCommittedContent, metricsDraft]);

  const isDirty = useMemo(() => {
    if (!activeChapter) return false;
    const contentChanged = workingDraft !== lastCommittedContent;
    const titleChanged = workingTitle !== activeChapter.title;
    const summaryChanged = workingSummary !== (activeChapter.summary || '');
    const statusChanged = workingStatus !== (activeChapter.status || 'draft');
    return contentChanged || titleChanged || summaryChanged || statusChanged;
  }, [activeChapter, workingDraft, lastCommittedContent, workingTitle, workingSummary, workingStatus]);

  // 4. Guardar borrador (Draft auto-save silencioso)
  // El borrador está "sin guardar" cuando el buffer difiere de lo ya persistido en el capítulo
  // (distinto de isDirty, que compara contra el último commit).
  const hasUnsavedDraft = Boolean(
    activeChapter &&
    hydratedChapterIdRef.current === activeChapter.id &&
    (
      workingDraft !== (activeChapter.content || '') ||
      workingTitle !== (activeChapter.title || '') ||
      workingSummary !== (activeChapter.summary || '') ||
      workingStatus !== (activeChapter.status || 'draft')
    )
  );

  // Los guardados se encadenan: así una petición lenta nunca pisa a una más reciente
  const saveQueueRef = useRef(Promise.resolve());

  const persistDraft = useCallback((chapterId, patch, silent = true) => {
    if (!chapterId || !patch) return Promise.resolve();
    const run = async () => {
      setSaveStatus('saving');
      try {
        const realId = await resolveChapterId(chapterId); // si el capítulo aún se está creando, espera su id real
        if (!realId) {
          setSaveStatus('idle');
          return;
        }
        const res = await ApiService.chapters.updateDraft(realId, patch, silent ? undefined : setLoading);
        if (res.error || !res.data) {
          setSaveStatus('error');
          return;
        }
        setChapters((prev) => prev.map((c) => (c.id === realId || c.id === chapterId ? { ...c, ...res.data } : c)));
        setSaveStatus('saved');
      } catch (err) {
        console.error('[ManuscriptContext] Error saving draft:', err);
        setSaveStatus('error');
      }
    };
    saveQueueRef.current = saveQueueRef.current.then(run);
    return saveQueueRef.current;
  }, [setLoading]);

  const saveDraft = useCallback((silent = true) => {
    const { chapterId, patch } = latestDraftRef.current;
    return persistDraft(chapterId, patch, silent);
  }, [persistDraft]);

  // Guarda de inmediato lo pendiente (cambio de capítulo, pestaña oculta, cierre)
  const flushDraft = useCallback(() => {
    const { chapterId, patch, unsaved } = latestDraftRef.current;
    if (unsaved) persistDraft(chapterId, patch, true);
  }, [persistDraft]);

  // Se actualiza en un efecto (no en el render): los cleanups del siguiente commit
  // todavía ven el estado del capítulo anterior y pueden vaciarlo.
  useEffect(() => {
    latestDraftRef.current = {
      chapterId: activeChapterId,
      patch: { title: workingTitle, content: workingDraft, summary: workingSummary, status: workingStatus },
      unsaved: hasUnsavedDraft,
    };
  });

  // Auto-guardado diferido: solo si hay cambios sin guardar
  useEffect(() => {
    if (!hasUnsavedDraft) return undefined;
    const timer = setTimeout(flushDraft, 2500);
    return () => clearTimeout(timer);
  }, [hasUnsavedDraft, workingDraft, workingTitle, workingSummary, workingStatus, activeChapterId, flushDraft]);

  // Al cambiar de capítulo o desmontar, no perder lo pendiente del capítulo que se abandona
  useEffect(() => flushDraft, [activeChapterId, flushDraft]);

  // Pestaña oculta o cierre: guardar y, si no se pudo, avisar al navegador
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushDraft();
    };
    const onBeforeUnload = (event) => {
      if (!latestDraftRef.current.unsaved) return;
      flushDraft();
      event.preventDefault();
      event.returnValue = '';
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [flushDraft]);

  // 5. Copia de seguridad (snapshot). Sin mensaje: se nombra sola. Solo se conservan las más recientes.
  const maxVersions = APP_CONFIG.MAX_CHAPTER_VERSIONS;

  const commitVersion = useCallback(async (commitMessage) => {
    if (!activeChapterId) return { success: false, error: translateRef.current('noChapter') };
    if (isTempChapter(activeChapterId)) return { success: false, error: translateRef.current('stillSaving') };
    const { chapterId: draftChapterId, patch: draft } = latestDraftRef.current;
    if (!draft || draftChapterId !== activeChapterId) return { success: false, error: translateRef.current('draftNotReady') };
    const msg = (commitMessage || '').trim()
      || translateRef.current('copyName', { date: new Date().toLocaleString(localeRef.current, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) });

    try {
      const res = await ApiService.chapters.createCommit(
        activeChapterId,
        msg,
        draft.title,
        draft.content,
        user?.id || null,
        setLoading
      );

      if (res.data) {
        const { chapter, version } = res.data;
        // Actualiza el baseline de la copia
        setLastCommittedContent(version.content_snapshot);
        // Actualiza capítulos y versiones (solo las más recientes, igual que en el servidor)
        setChapters((prev) =>
          prev.map((c) => (c.id === activeChapterId ? { ...c, ...chapter } : c))
        );
        setVersions((prev) => [version, ...prev].slice(0, maxVersions));
        setIsCommitModalOpen(false);
        notifyRef.current?.success?.(translateRef.current('copyCreated'));
        return { success: true, version };
      }
      return { success: false, error: res.error };
    } catch (err) {
      console.error('[ManuscriptContext] Error committing version:', err);
      return { success: false, error: err.message };
    }
  }, [activeChapterId, user?.id, setLoading, maxVersions]);

  // Cuántas copias se eliminarían al crear una nueva (0 si todavía hay cupo)
  const copiesToReplace = Math.max(0, versions.length - (maxVersions - 1));

  // Punto de entrada único para "Guardar copia": si hay cupo se guarda directo; si no, pide confirmar el reemplazo
  const requestSaveCopy = useCallback(() => {
    if (copiesToReplace > 0 && !skipCopyConfirm) {
      setIsCommitModalOpen(true);
      return Promise.resolve(null);
    }
    return commitVersion('');
  }, [copiesToReplace, skipCopyConfirm, commitVersion]);

  // 6. Restaurar a versión anterior
  const restoreVersion = useCallback(async (version) => {
    if (!activeChapterId || !version) return;
    try {
      const res = await ApiService.chapters.restoreVersion(activeChapterId, version, setLoading);
      if (res.data) {
        setWorkingTitle(res.data.title || '');
        setWorkingDraft(res.data.content || '');
        setLastCommittedContent(res.data.content || '');
        setChapters((prev) =>
          prev.map((c) => (c.id === activeChapterId ? { ...c, ...res.data } : c))
        );
        // Recargar historial
        await loadVersions(activeChapterId);
        setIsHistoryDrawerOpen(false);
      }
    } catch (err) {
      console.error('[ManuscriptContext] Error restoring version:', err);
    }
  }, [activeChapterId, loadVersions, setLoading]);

  // 7. Crear nuevo capítulo
  const createChapter = useCallback(async (customTitle, folderId) => {
    if (!activeStoryId) return null;
    const targetFolderId = toStoredFolderId(folderId || selectedFolderRef.current);
    // La columna de carpeta solo se envía cuando hay una elegida
    const inFolder = targetFolderId ? { folder_id: targetFolderId } : {};
    const nextOrder = chapters.length + 1;
    const defaultTitle = customTitle || translateRef.current('chapterName', { number: nextOrder });
    const tempId = `temp-chapter-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date().toISOString();
    const previousActiveId = activeChapterId;
    const optimistic = {
      id: tempId,
      story_id: activeStoryId,
      title: defaultTitle,
      content: '',
      summary: '',
      order_index: nextOrder,
      status: 'draft',
      word_count: 0,
      created_at: now,
      updated_at: now,
      ...inFolder,
    };

    // El capítulo aparece y se abre al instante; el servidor confirma en segundo plano
    setChapters((prev) => [...prev, optimistic]);
    setActiveChapterIdState(tempId);

    const persist = (async () => {
      try {
        const res = await ApiService.chapters.create({
          story_id: activeStoryId,
          title: defaultTitle,
          content: '',
          order_index: nextOrder,
          status: 'draft',
          ...inFolder,
        }, null);
        if (!res.data) throw res.error || new Error('Sin datos');

        chapterIdMapRef.current.set(tempId, res.data.id);
        // Conserva lo que ya se escribió mientras se creaba el capítulo
        const typed = latestDraftRef.current.chapterId === tempId ? latestDraftRef.current.patch : null;
        setChapters((prev) => prev.map((c) => (c.id === tempId ? { ...c, ...res.data, ...(typed || {}) } : c)));
        setActiveChapterIdState((current) => (current === tempId ? res.data.id : current));
        if (typed && (typed.content || typed.title !== defaultTitle || typed.summary)) {
          persistDraft(res.data.id, typed, true);
        }
        return res.data.id;
      } catch (err) {
        console.error('[ManuscriptContext] Error creating chapter:', err);
        setChapters((prev) => prev.filter((c) => c.id !== tempId));
        setActiveChapterIdState((current) => (current === tempId ? previousActiveId : current));
        notifyRef.current?.error?.(translateRef.current('createFailed'));
        return null;
      }
    })();
    pendingChaptersRef.current.set(tempId, persist);
    persist.finally(() => pendingChaptersRef.current.delete(tempId));

    return optimistic;
  }, [activeStoryId, activeChapterId, chapters.length, persistDraft]);

  // 8. Eliminar capítulo (desaparece al instante; si el servidor falla se restaura)
  const deleteChapter = useCallback(async (chapterId) => {
    if (!chapterId) return;
    const previousChapters = chapters;
    const previousActiveId = activeChapterId;
    const filtered = chapters.filter((c) => c.id !== chapterId);
    setChapters(filtered);
    if (activeChapterId === chapterId) setActiveChapterIdState(filtered[0]?.id || null);

    try {
      const realId = await resolveChapterId(chapterId);
      if (!realId) return; // nunca llegó a crearse
      const res = await ApiService.chapters.delete(realId, null);
      if (res.error) throw res.error;
    } catch (err) {
      console.error('[ManuscriptContext] Error deleting chapter:', err);
      setChapters(previousChapters);
      setActiveChapterIdState(previousActiveId);
      notifyRef.current?.error?.(translateRef.current('deleteFailed'));
    }
  }, [chapters, activeChapterId]);

  // 9. Mover un capítulo a una carpeta (null: sin carpeta)
  const chaptersRef = useRef(chapters);
  chaptersRef.current = chapters;
  const moveChapterToFolder = useCallback((chapterId, folderId) => {
    const chapter = chaptersRef.current.find((c) => c.id === chapterId);
    if (!chapter || (chapter.folder_id || null) === folderId) return;
    const previous = chapter.folder_id || null;
    const apply = (id, value) => setChapters((prev) => prev.map((c) => (c.id === chapterId || c.id === id ? { ...c, folder_id: value } : c)));
    apply(chapterId, folderId);
    // En la misma cola que el autoguardado, para que una respuesta anterior no deshaga el cambio
    saveQueueRef.current = saveQueueRef.current.then(async () => {
      let realId = chapterId;
      let failed = false;
      try {
        realId = await resolveChapterId(chapterId);
        if (!realId) return;
        const res = await ApiService.chapters.updateDraft(realId, { folder_id: folderId }, undefined);
        failed = Boolean(res.error);
      } catch (err) {
        console.error('[ManuscriptContext] Error moving chapter:', err);
        failed = true; // la cola de guardado tiene que seguir viva
      }
      apply(realId, failed ? previous : folderId);
      if (failed) notifyRef.current?.error?.(foldersTextRef.current('moveFailed'));
    });
  }, []);

  const editorValue = useMemo(() => ({ workingDraft, setWorkingDraft }), [workingDraft]);

  const coreValue = useMemo(() => ({
    chapters,
    loading,
    activeChapterId,
    activeChapter,
    setActiveChapterId,
    // Working buffer (el texto del borrador va en el contexto editor)
    workingTitle,
    setWorkingTitle,
    workingSummary,
    setWorkingSummary,
    workingStatus,
    setWorkingStatus,
    // Git-like change tracking
    lastCommittedContent,
    diffSummary,
    wordDiff,
    isDirty,
    wordCount,
    totalManuscriptWords,
    // Version control
    versions,
    versionsLoading,
    loadVersions,
    saveDraft,
    saveStatus,
    hasUnsavedDraft,
    commitVersion,
    restoreVersion,
    requestSaveCopy,
    copiesToReplace,
    maxVersions,
    writingPrefs,
    updateWritingPrefs,
    resetWritingPrefs,
    editorApiRef,
    skipCopyConfirm,
    setSkipCopyConfirm,
    createChapter,
    deleteChapter,
    moveChapterToFolder,
    loadChapters,
    // Modal states
    isCommitModalOpen,
    setIsCommitModalOpen,
    isHistoryDrawerOpen,
    setIsHistoryDrawerOpen,
    isDiffModalOpen,
    setIsDiffModalOpen,
    reviewMode,
    setReviewMode,
  }), [
    chapters,
    loading,
    activeChapterId,
    activeChapter,
    setActiveChapterId,
    workingTitle,
    workingSummary,
    workingStatus,
    lastCommittedContent,
    diffSummary,
    wordDiff,
    isDirty,
    wordCount,
    totalManuscriptWords,
    versions,
    versionsLoading,
    loadVersions,
    saveDraft,
    saveStatus,
    hasUnsavedDraft,
    commitVersion,
    restoreVersion,
    requestSaveCopy,
    copiesToReplace,
    maxVersions,
    writingPrefs,
    updateWritingPrefs,
    resetWritingPrefs,
    skipCopyConfirm,
    setSkipCopyConfirm,
    createChapter,
    deleteChapter,
    moveChapterToFolder,
    loadChapters,
    isCommitModalOpen,
    isHistoryDrawerOpen,
    isDiffModalOpen,
    reviewMode,
  ]);

  return (
    <ManuscriptContext.Provider value={coreValue}>
      <ManuscriptEditorContext.Provider value={editorValue}>
        {children}
      </ManuscriptEditorContext.Provider>
    </ManuscriptContext.Provider>
  );
}

const noop = () => {};

const DEFAULT_CORE = {
  chapters: [],
  loading: false,
  activeChapterId: null,
  activeChapter: null,
  setActiveChapterId: noop,
  workingTitle: '',
  setWorkingTitle: noop,
  workingSummary: '',
  setWorkingSummary: noop,
  workingStatus: 'draft',
  setWorkingStatus: noop,
  lastCommittedContent: '',
  diffSummary: { isClean: true, addedLines: 0, removedLines: 0, diffChunks: [] },
  wordDiff: [],
  isDirty: false,
  wordCount: 0,
  totalManuscriptWords: 0,
  versions: [],
  versionsLoading: false,
  loadVersions: noop,
  saveDraft: noop,
  saveStatus: 'idle',
  hasUnsavedDraft: false,
  commitVersion: async () => {},
  restoreVersion: noop,
  createChapter: async () => {},
  deleteChapter: noop,
  moveChapterToFolder: noop,
  loadChapters: noop,
  isCommitModalOpen: false,
  setIsCommitModalOpen: noop,
  isHistoryDrawerOpen: false,
  setIsHistoryDrawerOpen: noop,
  isDiffModalOpen: false,
  setIsDiffModalOpen: noop,
  reviewMode: false,
  setReviewMode: noop,
};

const DEFAULT_EDITOR = { workingDraft: '', setWorkingDraft: noop };

/**
 * Todo el estado del manuscrito excepto el texto del borrador. No se re-renderiza al escribir:
 * usarlo en cualquier componente que no necesite `workingDraft`.
 */
export function useManuscriptCore() {
  return useContext(ManuscriptContext) || DEFAULT_CORE;
}

/** Estado completo, incluido el texto del borrador (se re-renderiza en cada pulsación). */
export function useManuscript() {
  const core = useManuscriptCore();
  const editor = useContext(ManuscriptEditorContext) || DEFAULT_EDITOR;
  return useMemo(() => ({ ...core, ...editor }), [core, editor]);
}
