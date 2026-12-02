import { getFolderBranchIds } from './characterFolders';
import { DEFAULT_ENTITY_COLOR } from '../constants/constants';

export { getFolderBranchIds };

/** La carpeta que existe siempre: reúne lo que no está en ninguna otra. */
export const GENERAL_FOLDER_ID = 'general';

/**
 * El nombre y el color propios de General se guardan en un registro con esta posición. Ese registro solo es
 * su apariencia: no se muestra como una carpeta más y nada se archiva en él.
 */
export const GENERAL_RECORD_POSITION = -1;

export const getGeneralFolder = (name, storyId, color = DEFAULT_ENTITY_COLOR) => ({
  id: GENERAL_FOLDER_ID, name, color: color || DEFAULT_ENTITY_COLOR, story_id: storyId,
});

/** Lo que se guarda al archivar en una carpeta: estar en General es no tener ninguna. */
export const toStoredFolderId = (folderId) => (folderId && folderId !== GENERAL_FOLDER_ID ? folderId : null);

/** Carpetas en el orden en que se ven en el árbol, cada una con su nivel de sangría. */
export const getFoldersInTreeOrder = (folders, parentId = null, level = 0) => folders
  .filter((folder) => (folder.parent_folder_id || null) === parentId)
  .flatMap((folder) => [{ folder, level }, ...getFoldersInTreeOrder(folders, folder.id, level + 1)]);

/** Sin carpeta, o con una que ya no existe: está en General. */
export const isUnfiled = (item, folders) => !folders.some((folder) => folder.id === item.folder_id);

/** Lo que hay en una carpeta contando sus subcarpetas. */
export const getItemsInBranch = (items, folders, folderId) => {
  if (folderId === GENERAL_FOLDER_ID) return items.filter((item) => isUnfiled(item, folders));
  const ids = getFolderBranchIds(folders, folderId);
  return items.filter((item) => ids.has(item.folder_id));
};
