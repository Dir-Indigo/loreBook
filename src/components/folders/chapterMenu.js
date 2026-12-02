import React from 'react';
import { Box, MenuItem, Typography } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import FolderIcon from '@mui/icons-material/Folder';
import { useTranslations } from 'next-intl';
import { useContentFolders, FOLDER_KINDS } from '../../context/ContentFoldersContext';
import { useWorkspaceView } from '../../context/WorkspaceViewContext';
import { useGeneralFolder, useSelectedFolder } from '../../hooks/useSelectedFolder';
import { getFoldersInTreeOrder, getItemsInBranch, isUnfiled } from '../../utils/folderTree';
import { DEFAULT_ENTITY_COLOR } from '../../constants/constants';

function FolderHeading({ folder }) {
  return (
    <Box component="li" sx={{ display: 'flex', alignItems: 'center', gap: 0.8, px: 2, pt: 1.2, pb: 0.4, listStyle: 'none' }}>
      <FolderIcon sx={{ fontSize: 16, color: folder.color || DEFAULT_ENTITY_COLOR }} />
      <Typography variant="caption" noWrap sx={{ fontWeight: 800, color: 'text.secondary' }}>
        {folder.name}
      </Typography>
    </Box>
  );
}
// El menú no intenta poner el foco en un rótulo
FolderHeading.muiSkipListHighlight = true;

/**
 * Capítulos tal como los lista un selector: los de la carpeta elegida o, sin ella, agrupados por carpeta.
 * Cada uno conserva su número en la obra. Lo que no está en una carpeta creada está en General.
 */
export function useChapterMenu(chapters) {
  const t = useTranslations('contentFolders');
  const { chapterFolders } = useContentFolders();
  const { chaptersFolder } = useWorkspaceView();
  const general = useGeneralFolder(FOLDER_KINDS.CHAPTERS);
  const activeFolder = useSelectedFolder(FOLDER_KINDS.CHAPTERS, chaptersFolder);

  // Un grupo con `folder` sin definir no lleva rótulo
  const getGroups = () => {
    const numbered = chapters.map((chapter, index) => ({ ...chapter, number: index + 1 }));
    if (activeFolder) return [{ folder: undefined, chapters: getItemsInBranch(numbered, chapterFolders, activeFolder.id) }];
    return [
      ...getFoldersInTreeOrder(chapterFolders).map(({ folder }) => ({ folder, chapters: numbered.filter((c) => c.folder_id === folder.id) })),
      { folder: general, chapters: numbered.filter((c) => isUnfiled(c, chapterFolders)) },
    ].filter((group) => group.chapters.length);
  };

  /** Filas del menú de un selector, en una lista plana: los menús no admiten fragmentos. */
  const renderEntries = ({ activeChapterId, onPick, itemSx }) => {
    const groups = getGroups();
    const entries = [];
    groups.forEach((group) => {
      if (group.folder) {
        entries.push(<FolderHeading key={`folder-${group.folder.id}`} folder={group.folder} />);
      }
      group.chapters.forEach((chapter) => {
        const isCurrent = chapter.id === activeChapterId;
        entries.push(
          <MenuItem key={chapter.id} selected={isCurrent} onClick={() => onPick(chapter.id)} sx={{ gap: 1.2, ...itemSx }}>
            <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', width: 16 }}>
              {chapter.number}
            </Typography>
            <Typography variant="body2" noWrap sx={{ fontWeight: isCurrent ? 800 : 500, flexGrow: 1 }}>
              {chapter.title}
            </Typography>
            {isCurrent && <CheckIcon fontSize="small" color="primary" />}
          </MenuItem>
        );
      });
    });
    if (activeFolder && !groups[0].chapters.length) {
      entries.push(
        <MenuItem key="empty-folder" disabled sx={{ fontSize: '0.8rem', whiteSpace: 'normal', maxWidth: 280 }}>
          {t('emptyFolderChapters')}
        </MenuItem>
      );
    }
    return entries;
  };

  return { activeFolder, renderEntries };
}
