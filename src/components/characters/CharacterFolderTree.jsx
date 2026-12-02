import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  Typography,
  IconButton,
  Tooltip,
  Collapse,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Divider,
  TextField,
  Avatar,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import FilterListIcon from '@mui/icons-material/FilterList';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import FolderIcon from '@mui/icons-material/Folder';
import FolderSpecialIcon from '@mui/icons-material/FolderSpecial';
import AddIcon from '@mui/icons-material/Add';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import DriveFileMoveOutlinedIcon from '@mui/icons-material/DriveFileMoveOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import IconAction from '../common/IconAction';
import { DEFAULT_ENTITY_COLOR } from '../../constants/constants';
import { characterAvatarSx } from '../../constants/characterAvatarStyles';
import { getCharactersInFolder, isLooseCharacter } from '../../utils/characterFolders';
import {
  treeSectionSx, treeHeaderSx, treeIconSx, treeTitleSx, treeCountSx, treeBodySx, treeRowSx,
  revealActionsSx, treeInlineInputSx,
} from '../../constants/treeStyles';
import { useTranslations } from 'next-intl';
import { useListLabel } from '../../i18n/lists';

export const FOLDER_COLORS = [
  '#8c6d53', '#6d7a8c', '#5a8c6d', '#8c5a6d',
  '#7a6d8c', '#8c7a5a', '#5a6d8c', '#6d8c5a',
  '#8c6d6d', '#6d8c8c', '#8c8c5a', '#7a5a8c',
];

export function InlineFolderInput({ level = 0, onCommit, onCancel }) {
  const tCommon = useTranslations('common');
  const [name, setName] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      const trimmed = name.trim();
      if (trimmed) onCommit(trimmed);
      else onCancel();
    } else if (e.key === 'Escape') {
      onCancel();
    }
  };

  const handleBlur = () => {
    const trimmed = name.trim();
    if (trimmed) onCommit(trimmed);
    else onCancel();
  };

  return (
    <Box sx={treeInlineInputSx}>
      <FolderIcon sx={{ fontSize: 16, color: 'primary.main', flexShrink: 0 }} />
      <TextField
        inputRef={inputRef}
        value={name}
        placeholder={tCommon('folderNamePlaceholder')}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        size="small"
        variant="standard"
        InputProps={{
          disableUnderline: true,
          style: { fontSize: '0.8rem', fontWeight: 600, padding: 0 },
        }}
        sx={{ flexGrow: 1 }}
      />
    </Box>
  );
}

export default function CharacterFolderTreeItem({
  folder,
  folders = [],
  characters = [],
  level = 0,
  isRoot = false,
  activeFolderId,
  creatingInParentId = null,
  onStartCreateFolder,
  onCommitCreateFolder,
  onCancelCreateFolder,
  onSelectFolder,
  onRenameFolder,
  onDeleteFolder,
  onChangeColorFolder,
  onTagAllInFolder,
  onSelectCharacter,
  onEditCharacter,
  onMoveCharacter,
  onMoveCharacterToFolder,
  onDeleteCharacter,
}) {
  const t = useTranslations('folderTree');
  const tCommon = useTranslations('common');
  const listText = useListLabel();
  const [open, setOpen] = useState(true);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [charMenuAnchor, setCharMenuAnchor] = useState(null);
  const [selectedCharForMenu, setSelectedCharForMenu] = useState(null);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(folder.name);
  const [isDragOverFolder, setIsDragOverFolder] = useState(false);
  const inputRef = useRef(null);

  const children = folders.filter((f) => f.parent_folder_id === folder.id);
  
  // Characters belonging to this folder (la Principal recoge además los que no están en ninguna)
  const isDefault = Boolean(folder.is_default || folder.name?.toLowerCase() === 'principal');
  const folderChars = characters.filter((c) =>
    c.folder_id === folder.id || (isDefault && isLooseCharacter(c, folders))
  );
  // El número de la carpeta suma también lo que hay en sus subcarpetas; la lista, solo lo propio
  const mainFolderId = folders.find((f) => f.is_default || f.name?.toLowerCase() === 'principal')?.id;
  const totalCharacters = getCharactersInFolder(characters, folders, folder.id, mainFolderId).length;

  const hasChildren = children.length > 0;
  const hasCharacters = folderChars.length > 0;
  const hasExpandableContent = hasChildren || hasCharacters;
  const isActive = activeFolderId === folder.id;
  const isShowingAll = isRoot && activeFolderId === 'all'; // la raíz queda marcada cuando se ven todos
  const isCreatingChildHere = creatingInParentId === folder.id;

  useEffect(() => {
    if (isCreatingChildHere) {
      setOpen(true);
    }
  }, [isCreatingChildHere]);

  useEffect(() => {
    if (editingName && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingName]);

  const handleCommitRename = () => {
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== folder.name) {
      onRenameFolder && onRenameFolder(folder.id, trimmed);
    } else {
      setDraftName(folder.name);
    }
    setEditingName(false);
  };

  const color = folder.color || 'primary.main';

  const isCharacterDrag = (e) => (
    e.dataTransfer.types.includes('application/lorebook-character-id') || e.dataTransfer.types.includes('text/plain')
  );
  // Carpeta más profunda bajo el cursor: si se suelta sobre una subcarpeta, gana la subcarpeta
  const deepestFolderId = (e) => e.target?.closest?.('[data-char-folder]')?.dataset.charFolder;

  return (
    // Toda la carpeta (fila, subcarpetas y personajes) es zona de soltar, no solo el nombre
    <Box
      data-char-folder={folder.id}
      onDragOver={(e) => {
        if (!isCharacterDrag(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        const isTarget = deepestFolderId(e) === folder.id;
        if (isTarget !== isDragOverFolder) setIsDragOverFolder(isTarget);
      }}
      onDragLeave={(e) => {
        // Solo cuando el cursor sale de toda la carpeta (no al pasar entre sus elementos)
        if (!e.currentTarget.contains(e.relatedTarget)) setIsDragOverFolder(false);
      }}
      onDrop={(e) => {
        if (!isCharacterDrag(e)) return;
        setIsDragOverFolder(false);
        if (deepestFolderId(e) !== folder.id) return; // lo atiende la subcarpeta
        e.preventDefault();
        const charId = e.dataTransfer.getData('application/lorebook-character-id') || e.dataTransfer.getData('text/plain');
        const alreadyHere = characters.some((c) => c.id === charId && (c.folder_id === folder.id || (isDefault && !c.folder_id)));
        if (charId && !alreadyHere && onMoveCharacterToFolder) {
          onMoveCharacterToFolder(charId, folder.id);
        }
      }}
      sx={{
        borderRadius: 1.5,
        ...treeSectionSx(level),
        outline: isDragOverFolder ? `2px dashed ${folder.color || DEFAULT_ENTITY_COLOR}` : '2px dashed transparent',
        outlineOffset: -2,
        bgcolor: isDragOverFolder ? 'action.hover' : 'transparent',
        transition: 'background-color 0.12s ease, outline-color 0.12s ease',
      }}
    >
      {/* Folder Row */}
      <Box
        onClick={(e) => {
          e.stopPropagation();
          const selectingAnotherFolder = !isShowingAll && activeFolderId !== folder.id;
          if (hasExpandableContent) {
            if (selectingAnotherFolder) {
              setOpen(true);
            } else {
              setOpen((v) => !v);
            }
          }
          if (onSelectFolder) onSelectFolder(folder.id);
        }}
        sx={{
          ...treeHeaderSx(isActive || isShowingAll),
          // La carpeta que está filtrando la sección se marca con su propio color
          ...(isActive && {
            bgcolor: alpha(folder.color || DEFAULT_ENTITY_COLOR, 0.22),
            boxShadow: `inset 0 0 0 1.5px ${folder.color || DEFAULT_ENTITY_COLOR}`,
            '&:hover': { bgcolor: alpha(folder.color || DEFAULT_ENTITY_COLOR, 0.3) },
          }),
          ...revealActionsSx('folder-actions', 'folder-meta'),
        }}
      >
        {/* Expand / Collapse arrow */}
        {hasExpandableContent ? (
          <IconAction label={open ? t('collapse') : t('expand')}
            tooltip={false}
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              setOpen((v) => !v);
            }}
            sx={{ p: 0.2, flexShrink: 0, color: 'text.secondary' }}
          >
            <ExpandMoreIcon sx={{ fontSize: 18, transform: open ? 'none' : 'rotate(-90deg)', transition: 'transform 0.18s ease' }} />
          </IconAction>
        ) : (
          <Box sx={{ width: 22, flexShrink: 0 }} />
        )}

        {/* Folder Icon */}
        {isDefault ? (
          <FolderSpecialIcon sx={treeIconSx(level, color)} />
        ) : open && hasExpandableContent ? (
          <FolderOpenIcon sx={treeIconSx(level, color)} />
        ) : (
          <FolderIcon sx={treeIconSx(level, color)} />
        )}

        {/* Folder Name (or Inline Renaming) */}
        {editingName ? (
          <TextField
            inputRef={inputRef}
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            onBlur={handleCommitRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCommitRename();
              if (e.key === 'Escape') {
                setDraftName(folder.name);
                setEditingName(false);
              }
              e.stopPropagation();
            }}
            onClick={(e) => e.stopPropagation()}
            size="small"
            variant="standard"
            sx={{ flexGrow: 1 }}
            inputProps={{ style: { fontSize: '0.82rem', fontWeight: 700, padding: '1px 0' } }}
          />
        ) : (
          <Typography noWrap sx={treeTitleSx(level)}>
            {listText('folder', folder.name)}
          </Typography>
        )}

        {isActive && !editingName && (
          <FilterListIcon titleAccess={t('filtering')} sx={{ fontSize: 16, flexShrink: 0, color: 'text.primary' }} />
        )}

        {/* Total de personajes */}
        {!editingName && (
          <Typography component="span" className="folder-meta" sx={treeCountSx}>
            {totalCharacters}
          </Typography>
        )}

        {/* Hover Actions */}
        <Box
          className="folder-actions"
          sx={{ bgcolor: 'background.paper', borderRadius: 1.5, flexShrink: 0 }}
        >
          <Tooltip title={t('createSubfolder')}>
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onStartCreateFolder && onStartCreateFolder(folder.id);
              }}
              sx={{ p: 0.3, color: 'text.secondary', '&:hover': { color: 'primary.main' } }}
            >
              <AddIcon sx={{ fontSize: 14 }} />
            </IconButton>
          </Tooltip>
          <IconAction label={t('options')}
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              setMenuAnchor(e.currentTarget);
            }}
            sx={{ p: 0.3, color: 'text.secondary' }}
          >
            <MoreVertIcon sx={{ fontSize: 14 }} />
          </IconAction>
        </Box>
      </Box>

      {/* Context Menu for Folder */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
        PaperProps={{ sx: { borderRadius: 2, minWidth: 200 } }}
      >
        <MenuItem
          onClick={() => {
            setMenuAnchor(null);
            setEditingName(true);
          }}
          dense
        >
          <ListItemIcon>
            <EditOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary={tCommon('rename')} />
        </MenuItem>

        <MenuItem
          onClick={() => {
            setMenuAnchor(null);
            onStartCreateFolder && onStartCreateFolder(folder.id);
          }}
          dense
        >
          <ListItemIcon>
            <AccountTreeOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary={t('createSubfolder')} />
        </MenuItem>

        {folderChars.length > 0 && onTagAllInFolder && (
          <MenuItem
            onClick={() => {
              setMenuAnchor(null);
              onTagAllInFolder(folder, folderChars);
            }}
            dense
          >
            <ListItemIcon>
              <LocalOfferOutlinedIcon fontSize="small" color="primary" />
            </ListItemIcon>
            <ListItemText primary={t('tagCharacters')} secondary={t('inThisFolder', { count: folderChars.length })} />
          </MenuItem>
        )}

        <MenuItem dense disableRipple sx={{ flexDirection: 'column', alignItems: 'flex-start', py: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.8 }}>
            <PaletteOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
              {tCommon('folderColor')}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6 }}>
            {FOLDER_COLORS.map((c) => (
              <Box
                key={c}
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeColorFolder && onChangeColorFolder(folder.id, c);
                  setMenuAnchor(null);
                }}
                sx={{
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  bgcolor: c,
                  cursor: 'pointer',
                  border: folder.color === c ? '2px solid white' : '2px solid transparent',
                  boxShadow: folder.color === c ? `0 0 0 2px ${c}` : 'none',
                  '&:hover': { transform: 'scale(1.25)' },
                  transition: 'transform 0.12s',
                }}
              />
            ))}
          </Box>
        </MenuItem>

        {!isDefault && (
          <>
            <Divider />
            <MenuItem
              onClick={() => {
                setMenuAnchor(null);
                onDeleteFolder && onDeleteFolder(folder);
              }}
              dense
              sx={{ color: 'error.main' }}
            >
              <ListItemIcon>
                <DeleteOutlineIcon fontSize="small" color="error" />
              </ListItemIcon>
              <ListItemText primary={t('deleteFolder')} secondary={t('movedToMain')} />
            </MenuItem>
          </>
        )}
      </Menu>

      {/* Expanded Content: Sub-folders + Characters inside this folder */}
      <Collapse in={open} timeout="auto">
        <Box sx={hasExpandableContent || isCreatingChildHere ? treeBodySx : undefined}>
        {/* Inline Folder Creator for Sub-folder */}
        {isCreatingChildHere && (
          <InlineFolderInput
            level={level + 1}
            onCommit={(name) => onCommitCreateFolder(name, folder.id)}
            onCancel={onCancelCreateFolder}
          />
        )}

        {/* Sub-folders */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.2 }}>
          {children.map((child) => (
            <CharacterFolderTreeItem
              key={child.id}
              folder={child}
              folders={folders}
              characters={characters}
              level={level + 1}
              activeFolderId={activeFolderId}
              creatingInParentId={creatingInParentId}
              onStartCreateFolder={onStartCreateFolder}
              onCommitCreateFolder={onCommitCreateFolder}
              onCancelCreateFolder={onCancelCreateFolder}
              onSelectFolder={onSelectFolder}
              onRenameFolder={onRenameFolder}
              onDeleteFolder={onDeleteFolder}
              onChangeColorFolder={onChangeColorFolder}
              onTagAllInFolder={onTagAllInFolder}
              onSelectCharacter={onSelectCharacter}
              onEditCharacter={onEditCharacter}
              onMoveCharacter={onMoveCharacter}
              onMoveCharacterToFolder={onMoveCharacterToFolder}
              onDeleteCharacter={onDeleteCharacter}
            />
          ))}
        </Box>

        {/* Characters inside this folder (File-manager style) */}
        {folderChars.map((char) => (
          <Box
            key={char.id}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData('application/lorebook-character-id', char.id);
              e.dataTransfer.setData('text/plain', char.id);
              e.dataTransfer.effectAllowed = 'copyMove';
            }}
            onClick={() => {
              if (onSelectCharacter) onSelectCharacter(char);
            }}
            sx={{
              ...treeRowSx,
              cursor: 'grab',
              '&:active': { cursor: 'grabbing' },
              ...revealActionsSx('char-item-actions', 'char-item-meta'),
            }}
          >
            {/* Retrato */}
            <Avatar
              src={char.avatar_url || ''}
              sx={{
                width: 28,
                height: 28,
                fontSize: '0.78rem',
                fontWeight: 800,
                bgcolor: char.color_tag || folder.color || 'primary.main',
                color: '#fff',
                flexShrink: 0,
                ...characterAvatarSx(char.color_tag || folder.color, 2),
              }}
            >
              {char.name?.charAt(0)}
            </Avatar>

            {/* Character Name */}
            <Typography
              noWrap
              sx={{
                flexGrow: 1,
                fontSize: '0.82rem',
                fontWeight: 600,
                color: 'text.primary',
                lineHeight: 1.3,
              }}
            >
              {char.name}
            </Typography>

            <Box className="char-item-meta" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
              {/* Rol o arquetipo, como texto discreto */}
              {char.role_archetype && (
                <Typography noWrap variant="caption" sx={{ fontSize: '0.68rem', color: 'text.secondary', maxWidth: 96 }}>
                  {listText('role', char.role_archetype)}
                </Typography>
              )}

              {/* Global Icon */}
              {char.is_global && (
                <PublicOutlinedIcon sx={{ fontSize: 13, color: 'secondary.main', flexShrink: 0 }} />
              )}
            </Box>

            {/* Hover Actions for Character */}
            <Box
              className="char-item-actions"
              sx={{ bgcolor: 'background.paper', borderRadius: 1.5, flexShrink: 0 }}
            >
              <Tooltip title={t('moveToOther')}>
                <IconButton
                  size="small"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoveCharacter && onMoveCharacter(char);
                  }}
                  sx={{ p: 0.2, color: 'text.secondary', '&:hover': { color: 'primary.main' } }}
                >
                  <DriveFileMoveOutlinedIcon sx={{ fontSize: 13 }} />
                </IconButton>
              </Tooltip>

              <Tooltip title={tCommon('options')}>
                <IconButton
                  size="small"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedCharForMenu(char);
                    setCharMenuAnchor(e.currentTarget);
                  }}
                  sx={{ p: 0.2, color: 'text.secondary' }}
                >
                  <MoreVertIcon sx={{ fontSize: 13 }} />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>
        ))}
        </Box>
      </Collapse>

      {/* Context Menu for Individual Character in Tree */}
      <Menu
        anchorEl={charMenuAnchor}
        open={Boolean(charMenuAnchor)}
        onClose={() => {
          setCharMenuAnchor(null);
          setSelectedCharForMenu(null);
        }}
        PaperProps={{ sx: { borderRadius: 2, minWidth: 160 } }}
      >
        <MenuItem
          onClick={() => {
            setCharMenuAnchor(null);
            if (selectedCharForMenu && onMoveCharacter) onMoveCharacter(selectedCharForMenu);
          }}
          dense
        >
          <ListItemIcon>
            <DriveFileMoveOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary={t('moveToFolder')} />
        </MenuItem>

        <MenuItem
          onClick={() => {
            setCharMenuAnchor(null);
            if (selectedCharForMenu && onEditCharacter) onEditCharacter(selectedCharForMenu);
          }}
          dense
        >
          <ListItemIcon>
            <EditOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary={t('editProfile')} />
        </MenuItem>

        <MenuItem
          onClick={() => {
            setCharMenuAnchor(null);
            if (selectedCharForMenu && onDeleteCharacter) onDeleteCharacter(selectedCharForMenu.id);
          }}
          dense
          sx={{ color: 'error.main' }}
        >
          <ListItemIcon sx={{ color: 'error.main' }}>
            <DeleteOutlineIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary={tCommon('delete')} />
        </MenuItem>
      </Menu>
    </Box>
  );
}
