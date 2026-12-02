import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useStory } from './StoryContext';
import { useNotify } from './FeedbackContext';
import { ApiService } from '../utils/ApiService';
import { GENERAL_RECORD_POSITION, getFolderBranchIds } from '../utils/folderTree';
import { DEFAULT_ENTITY_COLOR } from '../constants/constants';

export const FOLDER_KINDS = { CHAPTERS: 'chapter', IDEAS: 'idea' };

const EMPTY = [];
const ContentFoldersContext = createContext(null);

/** Carpetas de capítulos y de ideas de la historia activa. */
export function ContentFoldersProvider({ children }) {
  const { activeStoryId } = useStory();
  const notify = useNotify();
  const t = useTranslations('contentFolders');
  const storyId = activeStoryId || null;
  const [loaded, setLoaded] = useState({ storyId: null, folders: EMPTY });

  useEffect(() => {
    if (!storyId) return undefined;
    let cancelled = false;
    ApiService.contentFolders.getAll(storyId).then((result) => {
      if (!cancelled) setLoaded({ storyId, folders: result.data || EMPTY });
    });
    return () => { cancelled = true; };
  }, [storyId]);

  const folders = loaded.storyId === storyId ? loaded.folders : EMPTY;
  const foldersRef = useRef(folders);
  foldersRef.current = folders;

  // Los cambios van a la lista de su historia: una respuesta que llega tarde no se mezcla con otra
  const change = useCallback((owner, update) => {
    setLoaded((current) => (current.storyId === owner ? { ...current, folders: update(current.folders) } : current));
  }, []);

  const createFolder = useCallback(async (kind, name, parentId = null, extra = {}) => {
    if (!storyId) return null;
    const result = await ApiService.contentFolders.create({
      story_id: storyId,
      kind,
      name,
      parent_folder_id: parentId,
      color: DEFAULT_ENTITY_COLOR,
      position: foldersRef.current.length,
      ...extra,
    });
    if (result.error || !result.data) {
      notify.error(t('saveFailed'));
      return null;
    }
    change(storyId, (list) => [...list, result.data]);
    return result.data;
  }, [storyId, change, notify, t]);

  const updateFolder = useCallback(async (id, patch) => {
    const previous = foldersRef.current.find((folder) => folder.id === id);
    if (!previous) return;
    const apply = (values) => change(previous.story_id, (list) => list.map((f) => (f.id === id ? { ...f, ...values } : f)));
    apply(patch);
    const result = await ApiService.contentFolders.update(id, patch);
    if (result.error) {
      apply(Object.fromEntries(Object.keys(patch).map((key) => [key, previous[key]])));
      notify.error(t('saveFailed'));
    }
  }, [change, notify, t]);

  const deleteFolder = useCallback(async (id) => {
    const list = foldersRef.current;
    const target = list.find((folder) => folder.id === id);
    if (!target) return;
    const removedIds = getFolderBranchIds(list, id);
    const branch = list.filter((folder) => removedIds.has(folder.id));
    change(target.story_id, (current) => current.filter((folder) => !removedIds.has(folder.id)));
    const result = await ApiService.contentFolders.delete(id);
    if (result.error) {
      change(target.story_id, (current) => [...current, ...branch]);
      notify.error(t('saveFailed'));
    }
  }, [change, notify, t]);

  // La primera vez que se cambia General se crea su registro; después se actualiza
  const saveGeneralFolder = useCallback((kind, patch) => {
    const saved = foldersRef.current.find((f) => f.kind === kind && f.position === GENERAL_RECORD_POSITION);
    if (saved) return updateFolder(saved.id, patch);
    return createFolder(kind, '', null, { ...patch, position: GENERAL_RECORD_POSITION });
  }, [createFolder, updateFolder]);

  const value = useMemo(() => {
    const own = folders.filter((folder) => folder.position !== GENERAL_RECORD_POSITION);
    const general = (kind) => folders.find((f) => f.kind === kind && f.position === GENERAL_RECORD_POSITION) || null;
    return {
      storyId,
      chapterFolders: own.filter((folder) => folder.kind === FOLDER_KINDS.CHAPTERS),
      ideaFolders: own.filter((folder) => folder.kind === FOLDER_KINDS.IDEAS),
      chapterGeneral: general(FOLDER_KINDS.CHAPTERS),
      ideaGeneral: general(FOLDER_KINDS.IDEAS),
      createFolder,
      updateFolder,
      deleteFolder,
      saveGeneralFolder,
    };
  }, [storyId, folders, createFolder, updateFolder, deleteFolder, saveGeneralFolder]);

  return <ContentFoldersContext.Provider value={value}>{children}</ContentFoldersContext.Provider>;
}

const FALLBACK = {
  storyId: null,
  chapterFolders: EMPTY,
  ideaFolders: EMPTY,
  chapterGeneral: null,
  ideaGeneral: null,
  saveGeneralFolder: async () => null,
  createFolder: async () => null,
  updateFolder: async () => {},
  deleteFolder: async () => {},
};

export function useContentFolders() {
  return useContext(ContentFoldersContext) || FALLBACK;
}
