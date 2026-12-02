/** La Principal: la carpeta por defecto de la historia, que hace de raíz del árbol. null si no la hay. */
export const getMainFolder = (folders) => (
  folders.find((f) => !f.parent_folder_id && f.is_default)
  || folders.find((f) => !f.parent_folder_id && f.name?.toLowerCase() === 'principal')
  || null
);

/** Árbol con la Principal como raíz: las carpetas que estén a su lado se muestran dentro. No cambia lo guardado. */
export const nestUnderMainFolder = (folders) => {
  const main = getMainFolder(folders);
  if (!main) return folders;
  return folders.map((f) => (f.id !== main.id && !f.parent_folder_id ? { ...f, parent_folder_id: main.id } : f));
};

/** Ids de una carpeta y de todas las que cuelgan de ella, a cualquier profundidad. */
export const getFolderBranchIds = (folders, folderId) => {
  const ids = new Set([folderId]);
  // El conjunto crece mientras se recorre: así se visitan también las subcarpetas de las subcarpetas
  ids.forEach((id) => folders.forEach((folder) => {
    if (folder.parent_folder_id === id) ids.add(folder.id);
  }));
  return ids;
};

/** Sin carpeta, o con una que no es de esta historia: se muestra en la Principal. */
export const isLooseCharacter = (character, folders) => !folders.some((f) => f.id === character.folder_id);

/** Personajes de una carpeta contando sus subcarpetas. Los que están sueltos cuentan en la Principal. */
export const getCharactersInFolder = (characters, folders, folderId, mainFolderId) => {
  const ids = getFolderBranchIds(folders, folderId);
  const includesMain = ids.has(mainFolderId);
  return characters.filter((c) => ids.has(c.folder_id) || (includesMain && isLooseCharacter(c, folders)));
};
