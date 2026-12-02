import React, { useEffect, useRef, useState } from 'react';
import {
  Box, Typography, IconButton, Tooltip, Collapse, Menu, MenuItem, ListItemIcon, ListItemText, Divider, TextField, ButtonBase,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import FolderIcon from '@mui/icons-material/Folder';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import FilterListIcon from '@mui/icons-material/FilterList';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AddIcon from '@mui/icons-material/Add';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import { useTranslations } from 'next-intl';
import IconAction from '../common/IconAction';
import { InlineFolderInput, FOLDER_COLORS } from '../characters/CharacterFolderTree';
import { useConfirm } from '../../context/FeedbackContext';
import { useContentFolders, FOLDER_KINDS } from '../../context/ContentFoldersContext';
import { GENERAL_FOLDER_ID, getFolderBranchIds, getItemsInBranch, isUnfiled } from '../../utils/folderTree';
import { useGeneralFolder } from '../../hooks/useSelectedFolder';
import { DEFAULT_ENTITY_COLOR } from '../../constants/constants';
import {
  treeSectionSx, treeHeaderSx, treeIconSx, treeTitleSx, treeCountSx, treeBodySx, revealActionsSx,
} from '../../constants/treeStyles';

// Una línea fina separa un elemento del siguiente
const dividedItemSx = { py: 0.5, borderTop: 1, borderColor: 'divider', '&:first-of-type': { borderTop: 0 } };

// La carpeta elegida se marca con su propio color
const activeRowSx = (color) => ({
  bgcolor: alpha(color, 0.22),
  boxShadow: `inset 0 0 0 1.5px ${color}`,
  '&:hover': { bgcolor: alpha(color, 0.3) },
});

// Sin líneas entre carpetas: las distinguen el aire y la sangría
const sectionSx = (level) => ({ ...treeSectionSx(level), ...(level === 0 && { borderTop: 0, py: 0.6 }) });

const dropZoneSx = (isTarget, color) => ({
  borderRadius: 1.5,
  outline: isTarget ? `2px dashed ${color}` : '2px dashed transparent',
  outlineOffset: -2,
  bgcolor: isTarget ? 'action.hover' : 'transparent',
  transition: 'background-color 0.12s ease, outline-color 0.12s ease',
});

function ExpandArrow({ open, label, onToggle }) {
  return (
    <IconAction
      label={label}
      tooltip={false}
      size="small"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      sx={{ p: 0.2, flexShrink: 0, color: 'text.secondary' }}
    >
      <ExpandMoreIcon sx={{ fontSize: 18, transform: open ? 'none' : 'rotate(-90deg)', transition: 'transform 0.18s ease' }} />
    </IconAction>
  );
}

/** El nombre de una carpeta mientras se escribe: Enter o salir guarda, Escape lo deja como estaba. */
function RenameField({ value, onRename, onClose }) {
  const [draft, setDraft] = useState(value);
  const inputRef = useRef(null);
  const doneRef = useRef(false);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  // Una sola vez: al desaparecer el campo puede llegar además la pérdida del foco
  const finish = (save) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const name = draft.trim();
    if (save && name && name !== value) onRename(name);
    onClose();
  };

  return (
    <TextField
      inputRef={inputRef}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => finish(true)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') finish(true);
        if (e.key === 'Escape') finish(false);
        e.stopPropagation();
      }}
      onClick={(e) => e.stopPropagation()}
      size="small"
      variant="standard"
      sx={{ flexGrow: 1 }}
      inputProps={{ style: { fontSize: '0.82rem', fontWeight: 700, padding: '1px 0' } }}
    />
  );
}

function ColorSwatches({ title, value, onPick }) {
  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.8 }}>
        <PaletteOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
          {title}
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6, maxWidth: 180 }}>
        {FOLDER_COLORS.map((swatch) => (
          <Box
            key={swatch}
            onClick={(e) => {
              e.stopPropagation();
              onPick(swatch);
            }}
            sx={{
              width: 18,
              height: 18,
              borderRadius: '50%',
              bgcolor: swatch,
              cursor: 'pointer',
              border: value === swatch ? '2px solid white' : '2px solid transparent',
              boxShadow: value === swatch ? `0 0 0 2px ${swatch}` : 'none',
              transition: 'transform 0.12s',
              '&:hover': { transform: 'scale(1.25)' },
            }}
          />
        ))}
      </Box>
    </>
  );
}

const colorItemSx = { flexDirection: 'column', alignItems: 'flex-start', py: 1 };

/** Lo propio de una carpeta. Con límite, las listas largas se despliegan a pedido. */
function ItemList({ tree, items }) {
  const [showAll, setShowAll] = useState(false);
  const { t, itemLimit } = tree;
  // Si solo sobra uno, se muestra: ocultarlo ocuparía lo mismo
  const extra = itemLimit && items.length > itemLimit + 1 ? items.length - itemLimit : 0;
  const visible = extra && !showAll ? items.slice(0, itemLimit) : items;

  return (
    <Box>
      {visible.map((item) => tree.renderDraggable(item))}
      {extra > 0 && (
        <ButtonBase
          onClick={() => setShowAll((value) => !value)}
          aria-expanded={showAll}
          sx={{ width: '100%', justifyContent: 'flex-start', gap: 0.5, px: 0.8, minHeight: 32, borderRadius: 1.5, fontFamily: 'inherit', color: 'text.secondary', '&:hover': { bgcolor: 'action.hover', color: 'text.primary' } }}
        >
          <ExpandMoreIcon sx={{ fontSize: 17, transform: showAll ? 'rotate(180deg)' : 'none', transition: 'transform 0.18s ease' }} />
          <Typography component="span" sx={{ fontSize: '0.74rem', fontWeight: 800 }}>
            {showAll ? t('showLess') : t('showMore', { count: extra })}
          </Typography>
        </ButtonBase>
      )}
    </Box>
  );
}

function FolderNode({ folder, level, tree }) {
  const { t, tCommon, folders, items, activeFolderId, creatingIn, dropTarget } = tree;
  const confirm = useConfirm();
  const [open, setOpen] = useState(true);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [editing, setEditing] = useState(false);

  const children = folders.filter((f) => f.parent_folder_id === folder.id);
  const ownItems = items.filter((item) => item.folder_id === folder.id);
  const total = getItemsInBranch(items, folders, folder.id).length;
  const expandable = children.length > 0 || ownItems.length > 0;
  const isActive = activeFolderId === folder.id;
  const creatingHere = creatingIn === folder.id;
  const color = folder.color || DEFAULT_ENTITY_COLOR;

  useEffect(() => {
    if (creatingHere) setOpen(true);
  }, [creatingHere]);

  const startSubfolder = () => {
    setOpen(true);
    tree.onCreatingChange(folder.id);
  };

  const handleDelete = async () => {
    setMenuAnchor(null);
    const subfolders = getFolderBranchIds(folders, folder.id).size - 1;
    const key = tree.kind === FOLDER_KINDS.CHAPTERS ? 'deleteChapters' : 'deleteIdeas';
    const accepted = await confirm({
      title: t('deleteTitle', { name: folder.name }),
      description: subfolders
        ? t(`${key}WithSubfolders`, { count: subfolders, general: tree.general.name })
        : t(key, { general: tree.general.name }),
      confirmText: tCommon('delete'),
      tone: 'danger',
    });
    if (accepted) tree.deleteFolder(folder.id);
  };

  return (
    // Toda la carpeta (fila, subcarpetas y contenido) recibe lo que se arrastra
    <Box
      data-folder-zone={folder.id}
      sx={{ ...sectionSx(level), ...dropZoneSx(dropTarget === folder.id, color) }}
    >
      <Box
        onClick={() => {
          // Otro clic sobre la carpeta ya elegida quita el filtro
          if (isActive) {
            tree.onSelectFolder('all');
            return;
          }
          if (expandable) setOpen(true);
          tree.onSelectFolder(folder.id);
        }}
        sx={{
          ...treeHeaderSx(isActive),
          ...(isActive && activeRowSx(color)),
          ...revealActionsSx('folder-actions', 'folder-meta'),
        }}
      >
        {expandable ? (
          <ExpandArrow open={open} label={open ? t('collapse') : t('expand')} onToggle={() => setOpen((value) => !value)} />
        ) : (
          <Box sx={{ width: 22, flexShrink: 0 }} />
        )}

        {open && expandable ? <FolderOpenIcon sx={treeIconSx(level, color)} /> : <FolderIcon sx={treeIconSx(level, color)} />}

        {editing ? (
          <RenameField value={folder.name} onRename={(name) => tree.updateFolder(folder.id, { name })} onClose={() => setEditing(false)} />
        ) : (
          <Typography noWrap sx={treeTitleSx(level)}>
            {folder.name}
          </Typography>
        )}

        {isActive && !editing && (
          <FilterListIcon titleAccess={t('filtering')} sx={{ fontSize: 16, flexShrink: 0, color: 'text.primary' }} />
        )}

        {!editing && (
          <Typography component="span" className="folder-meta" sx={treeCountSx}>
            {total}
          </Typography>
        )}

        <Box className="folder-actions" sx={{ bgcolor: 'background.paper', borderRadius: 1.5, flexShrink: 0 }}>
          <Tooltip title={t('createSubfolder')}>
            <IconButton
              size="small"
              aria-label={t('createSubfolder')}
              onClick={(e) => {
                e.stopPropagation();
                startSubfolder();
              }}
              sx={{ p: 0.3, color: 'text.secondary', '&:hover': { color: 'primary.main' } }}
            >
              <AddIcon sx={{ fontSize: 14 }} />
            </IconButton>
          </Tooltip>
          <IconAction
            label={t('options')}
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

      {/* Sin devolver el foco al botón: quitaría el cursor del nombre que se va a escribir */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
        disableRestoreFocus
        PaperProps={{ sx: { borderRadius: 2, minWidth: 200 } }}
      >
        <MenuItem
          dense
          onClick={() => {
            setMenuAnchor(null);
            setEditing(true);
          }}
        >
          <ListItemIcon><EditOutlinedIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary={tCommon('rename')} />
        </MenuItem>

        <MenuItem
          dense
          onClick={() => {
            setMenuAnchor(null);
            setOpen(true);
            tree.onCreateItem(folder);
          }}
        >
          <ListItemIcon>{tree.createItemIcon}</ListItemIcon>
          <ListItemText primary={tree.createItemLabel} />
        </MenuItem>

        <MenuItem
          dense
          onClick={() => {
            setMenuAnchor(null);
            startSubfolder();
          }}
        >
          <ListItemIcon><AccountTreeOutlinedIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary={t('createSubfolder')} />
        </MenuItem>

        <MenuItem dense disableRipple sx={colorItemSx}>
          <ColorSwatches
            title={tCommon('folderColor')}
            value={folder.color}
            onPick={(color) => {
              tree.updateFolder(folder.id, { color });
              setMenuAnchor(null);
            }}
          />
        </MenuItem>

        <Divider />
        <MenuItem dense onClick={handleDelete} sx={{ color: 'error.main' }}>
          <ListItemIcon><DeleteOutlineIcon fontSize="small" color="error" /></ListItemIcon>
          <ListItemText primary={t('deleteFolder')} />
        </MenuItem>
      </Menu>

      <Collapse in={open} timeout="auto">
        <Box sx={expandable || creatingHere ? treeBodySx : undefined}>
          {creatingHere && (
            <InlineFolderInput level={level + 1} onCommit={(name) => tree.commitCreate(name, folder.id)} onCancel={() => tree.onCreatingChange(null)} />
          )}
          {children.map((child) => (
            <FolderNode key={child.id} folder={child} level={level + 1} tree={tree} />
          ))}
          <ItemList tree={tree} items={ownItems} />
        </Box>
      </Collapse>
    </Box>
  );
}

/** La carpeta que viene de serie: reúne lo que no está en otra. Se renombra y cambia de color, pero no se elimina. */
function GeneralFolder({ tree, items }) {
  const { t, tCommon, folders, general, activeFolderId, dropTarget } = tree;
  const [open, setOpen] = useState(true);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [editing, setEditing] = useState(false);
  const expandable = items.length > 0;
  const isActive = folders.length > 0 && activeFolderId === GENERAL_FOLDER_ID;
  const { color } = general;
  const createHere = () => {
    setOpen(true);
    tree.onCreateItem(general);
  };

  return (
    <Box
      data-folder-zone=""
      sx={{ ...sectionSx(0), ...dropZoneSx(dropTarget === '', color) }}
    >
      <Box
        onClick={() => {
          // Sin otras carpetas no hay nada que filtrar: el clic solo la abre o la cierra
          if (!folders.length) {
            setOpen((value) => !value);
            return;
          }
          // Otro clic sobre ella, ya elegida, quita el filtro
          if (isActive) {
            tree.onSelectFolder('all');
            return;
          }
          if (expandable) setOpen(true);
          tree.onSelectFolder(GENERAL_FOLDER_ID);
        }}
        sx={{ ...treeHeaderSx(isActive), ...(isActive && activeRowSx(color)), ...revealActionsSx('folder-actions', 'folder-meta') }}
      >
        {expandable ? (
          <ExpandArrow open={open} label={open ? t('collapse') : t('expand')} onToggle={() => setOpen((value) => !value)} />
        ) : (
          <Box sx={{ width: 22, flexShrink: 0 }} />
        )}
        {open && expandable ? <FolderOpenIcon sx={treeIconSx(0, color)} /> : <FolderIcon sx={treeIconSx(0, color)} />}
        {editing ? (
          <RenameField value={general.name} onRename={(name) => tree.saveGeneral({ name })} onClose={() => setEditing(false)} />
        ) : (
          <Typography noWrap sx={treeTitleSx(0)}>
            {general.name}
          </Typography>
        )}
        {isActive && !editing && <FilterListIcon titleAccess={t('filtering')} sx={{ fontSize: 16, flexShrink: 0, color: 'text.primary' }} />}
        {!editing && (
          <Typography component="span" className="folder-meta" sx={treeCountSx}>
            {items.length}
          </Typography>
        )}
        <Box className="folder-actions" sx={{ bgcolor: 'background.paper', borderRadius: 1.5, flexShrink: 0 }}>
          <Tooltip title={tree.createItemLabel}>
            <IconButton
              size="small"
              aria-label={tree.createItemLabel}
              onClick={(e) => {
                e.stopPropagation();
                createHere();
              }}
              sx={{ p: 0.3, color: 'text.secondary', '& svg': { fontSize: 15 }, '&:hover': { color: 'primary.main' } }}
            >
              {tree.createItemIcon}
            </IconButton>
          </Tooltip>
          <IconAction
            label={t('options')}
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

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
        disableRestoreFocus
        PaperProps={{ sx: { borderRadius: 2, minWidth: 200 } }}
      >
        <MenuItem
          dense
          onClick={() => {
            setMenuAnchor(null);
            setEditing(true);
          }}
        >
          <ListItemIcon><EditOutlinedIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary={tCommon('rename')} />
        </MenuItem>
        <MenuItem
          dense
          onClick={() => {
            setMenuAnchor(null);
            createHere();
          }}
        >
          <ListItemIcon>{tree.createItemIcon}</ListItemIcon>
          <ListItemText primary={tree.createItemLabel} />
        </MenuItem>
        <MenuItem dense disableRipple sx={colorItemSx}>
          <ColorSwatches
            title={tCommon('folderColor')}
            value={color}
            onPick={(swatch) => {
              tree.saveGeneral({ color: swatch });
              setMenuAnchor(null);
            }}
          />
        </MenuItem>
      </Menu>
      <Collapse in={open} timeout="auto">
        <Box sx={expandable ? treeBodySx : undefined}>
          <ItemList tree={tree} items={items} />
        </Box>
      </Collapse>
    </Box>
  );
}

/**
 * Árbol de carpetas de la barra lateral para capítulos e ideas: carpetas con subcarpetas y, dentro, lo suyo.
 * Los elementos se arrastran de una carpeta a otra. Lo que no está en ninguna creada está en General.
 */
export default function ContentFolderTree({
  kind,
  folders,
  items,
  renderItem,
  itemLimit,
  dragType,
  onMoveItem,
  activeFolderId,
  onSelectFolder,
  creatingIn,
  onCreatingChange,
  createItemLabel,
  createItemIcon,
  onCreateItem,
}) {
  const t = useTranslations('contentFolders');
  const tCommon = useTranslations('common');
  const { createFolder, updateFolder, deleteFolder, saveGeneralFolder } = useContentFolders();
  const general = useGeneralFolder(kind);
  const [dropTarget, setDropTarget] = useState(null); // id de carpeta, '' (sin carpeta) o null

  const hasFolders = folders.length > 0;

  const isItemDrag = (e) => hasFolders && e.dataTransfer.types.includes(dragType);
  // La zona más profunda bajo el cursor: sobre una subcarpeta gana la subcarpeta
  const zoneOf = (e) => e.target?.closest?.('[data-folder-zone]')?.dataset.folderZone;

  const tree = {
    t,
    tCommon,
    kind,
    folders,
    items,
    itemLimit,
    activeFolderId,
    onSelectFolder,
    creatingIn,
    onCreatingChange,
    createItemLabel,
    createItemIcon,
    onCreateItem,
    dropTarget,
    updateFolder,
    deleteFolder,
    general,
    saveGeneral: (patch) => saveGeneralFolder(kind, patch),
    commitCreate: (name, parentId) => {
      onCreatingChange(null);
      createFolder(kind, name, parentId);
    },
    renderDraggable: (item) => (
      <Box
        key={item.id}
        draggable={hasFolders}
        onDragStart={(e) => {
          e.dataTransfer.setData(dragType, item.id);
          e.dataTransfer.effectAllowed = 'move';
        }}
        onDragEnd={() => setDropTarget(null)}
        sx={dividedItemSx}
      >
        {renderItem(item)}
      </Box>
    ),
  };

  return (
    <Box
      onDragOver={(e) => {
        if (!isItemDrag(e)) return;
        const zone = zoneOf(e);
        if (zone !== undefined) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
        }
        const next = zone ?? null;
        if (next !== dropTarget) setDropTarget(next);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setDropTarget(null);
      }}
      onDrop={(e) => {
        if (!isItemDrag(e)) return;
        setDropTarget(null);
        const zone = zoneOf(e);
        const itemId = e.dataTransfer.getData(dragType);
        if (zone === undefined || !itemId) return;
        e.preventDefault();
        onMoveItem(itemId, zone || null);
      }}
      sx={{ flexShrink: 0 }}
    >
      {creatingIn === 'root' && (
        <InlineFolderInput onCommit={(name) => tree.commitCreate(name, null)} onCancel={() => onCreatingChange(null)} />
      )}

      {hasFolders && (
        <Box>
          {folders.filter((folder) => !folder.parent_folder_id).map((folder) => (
            <FolderNode key={folder.id} folder={folder} level={0} tree={tree} />
          ))}
        </Box>
      )}
      <GeneralFolder tree={tree} items={items.filter((item) => isUnfiled(item, folders))} />
    </Box>
  );
}
