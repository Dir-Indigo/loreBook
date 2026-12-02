import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { useContentFolders, FOLDER_KINDS } from '../context/ContentFoldersContext';
import { GENERAL_FOLDER_ID, getGeneralFolder } from '../utils/folderTree';

/** La carpeta General tal como se ve: con el nombre y el color que se le hayan puesto. */
export function useGeneralFolder(kind) {
  const defaultName = useTranslations('contentFolders')('general');
  const { storyId, chapterGeneral, ideaGeneral } = useContentFolders();
  const saved = kind === FOLDER_KINDS.CHAPTERS ? chapterGeneral : ideaGeneral;
  // Sin nombre propio sigue llamándose «General» en el idioma elegido
  const name = saved?.name || defaultName;
  const color = saved?.color;
  return useMemo(() => getGeneralFolder(name, storyId, color), [name, storyId, color]);
}

/** La carpeta que corresponde a la elección guardada, General incluida; null si no se está filtrando. */
export function useSelectedFolder(kind, folderId) {
  const { chapterFolders, ideaFolders } = useContentFolders();
  const folders = kind === FOLDER_KINDS.CHAPTERS ? chapterFolders : ideaFolders;
  const general = useGeneralFolder(kind);
  return useMemo(() => {
    // Sin otras carpetas, General lo es todo: no hay nada que filtrar
    if (folderId === GENERAL_FOLDER_ID) return folders.length ? general : null;
    return folders.find((folder) => folder.id === folderId) || null;
  }, [folders, folderId, general]);
}
