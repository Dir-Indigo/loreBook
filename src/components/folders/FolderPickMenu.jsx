import React from 'react';
import { Menu, MenuItem, ListItemIcon, ListItemText, ListSubheader } from '@mui/material';
import FolderIcon from '@mui/icons-material/Folder';
import { useTranslations } from 'next-intl';
import { useGeneralFolder } from '../../hooks/useSelectedFolder';
import { getFoldersInTreeOrder } from '../../utils/folderTree';
import { DEFAULT_ENTITY_COLOR } from '../../constants/constants';

/**
 * Menú «Mover a carpeta». Va fuera de las filas clicables: los clics de un menú también llegan a quien lo contiene.
 */
export default function FolderPickMenu({ kind, anchorEl, onClose, folders, value, onPick }) {
  const t = useTranslations('contentFolders');
  const general = useGeneralFolder(kind);
  const current = folders.some((folder) => folder.id === value) ? value : null;

  const choose = (folderId) => {
    onClose();
    if (folderId !== current) onPick(folderId);
  };

  return (
    <Menu
      anchorEl={anchorEl}
      open={Boolean(anchorEl)}
      onClose={onClose}
      PaperProps={{ sx: { borderRadius: 2, minWidth: 210, maxWidth: 300, maxHeight: 360 } }}
    >
      <ListSubheader sx={{ lineHeight: 2.4, fontSize: '0.72rem', fontWeight: 800, bgcolor: 'inherit' }}>
        {t('moveToFolder')}
      </ListSubheader>
      <MenuItem dense selected={!current} onClick={() => choose(null)}>
        <ListItemIcon><FolderIcon fontSize="small" sx={{ color: general.color }} /></ListItemIcon>
        <ListItemText primary={general.name} primaryTypographyProps={{ noWrap: true }} />
      </MenuItem>
      {getFoldersInTreeOrder(folders).map(({ folder, level }) => (
        <MenuItem key={folder.id} dense selected={current === folder.id} onClick={() => choose(folder.id)} sx={{ pl: 2 + level * 2 }}>
          <ListItemIcon><FolderIcon fontSize="small" sx={{ color: folder.color || DEFAULT_ENTITY_COLOR }} /></ListItemIcon>
          <ListItemText primary={folder.name} primaryTypographyProps={{ noWrap: true }} />
        </MenuItem>
      ))}
    </Menu>
  );
}
