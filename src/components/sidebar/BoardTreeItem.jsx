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
} from '@mui/material';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import FolderIcon from '@mui/icons-material/Folder';
import AddIcon from '@mui/icons-material/Add';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import FlareIcon from '@mui/icons-material/Flare';
import PostAddOutlinedIcon from '@mui/icons-material/PostAddOutlined';
import { getLuminance } from '@mui/material/styles';
import IconAction from '../common/IconAction';
import { APP_CONFIG, DEFAULT_ENTITY_COLOR, normalizeImportance } from '../../constants/constants';
import {
  treeSectionSx, treeHeaderSx, treeIconSx, treeTitleSx, treeCountSx, treeBodySx, treeRowSx,
  revealActionsSx, treeInlineInputSx,
} from '../../constants/treeStyles';
import { useTranslations } from 'next-intl';
import { useListLabel } from '../../i18n/lists';

// El mismo marcador numerado de las cartas de evento
const RIBBON_SHAPE = 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)';

const BOARD_COLORS = [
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

export default function BoardTreeItem({
  board,
  boards = [],
  events = [],
  eventOrderMap = new Map(),
  level = 0,
  activeBoardId,
  isDefaultBoard = false,
  creatingInParentId = null,
  onStartCreateBoard,
  onCommitCreateBoard,
  onCancelCreateBoard,
  onSelect,
  onRename,
  onDelete,
  onChangeColor,
  onOpenCreateEventForBoard,
  onOpenEditEvent,
  onRenameEvent,
  onDeleteEvent,
}) {
  const t = useTranslations('boardTree');
  const tCommon = useTranslations('common');
  const listText = useListLabel();
  // Renombrado de un evento en su propia fila: { id, title }
  const [eventDraft, setEventDraft] = useState(null);
  const eventDraftRef = useRef(null);
  const updateEventDraft = (draft) => {
    eventDraftRef.current = draft;
    setEventDraft(draft);
  };
  // La referencia evita que, tras cancelar con Escape, la pérdida de foco guarde igualmente
  const finishEventRename = (ev, save) => {
    const draft = eventDraftRef.current;
    if (!draft || draft.id !== ev.id) return;
    updateEventDraft(null);
    const title = draft.title.trim();
    if (save && title && title !== ev.title) onRenameEvent && onRenameEvent(ev.id, title);
  };

  const [open, setOpen] = useState(true);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(board.name);
  const inputRef = useRef(null);

  const children = boards.filter((b) => b.parent_board_id === board.id);
  // Get events belonging to this board (or orphaned events if this is the default board)
  const boardEvents = events.filter(
    (ev) => ev.board_id === board.id || (isDefaultBoard && !ev.board_id)
  );

  const hasChildren = children.length > 0;
  const hasEvents = boardEvents.length > 0;
  const hasExpandableContent = hasChildren || hasEvents;
  const isActive = activeBoardId === board.id;
  const isCreatingChildHere = creatingInParentId === board.id;

  // Auto-expand if user starts creating child here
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
    if (trimmed && trimmed !== board.name) {
      onRename && onRename(board.id, trimmed);
    } else {
      setDraftName(board.name);
    }
    setEditingName(false);
  };

  const color = board.color || 'primary.main';

  return (
    <Box sx={treeSectionSx(level)}>
      {/* Board / Folder Row */}
      <Box
        onClick={(e) => {
          e.stopPropagation();
          const selectingAnotherBoard = activeBoardId !== board.id;

          if (hasExpandableContent) {
            if (selectingAnotherBoard) {
              setOpen(true);
            } else {
              setOpen((v) => !v);
            }
          }
          if (onSelect) onSelect(board);
        }}
        sx={{
          ...treeHeaderSx(isActive),
          ...revealActionsSx('board-actions', 'board-meta'),
        }}
      >
        {/* Expand / Collapse arrow */}
        {hasExpandableContent ? (
          <IconAction label={open ? t('collapse') : t('expand')}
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
        {open && hasExpandableContent ? (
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
                setDraftName(board.name);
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
            {listText('board', board.name)}
          </Typography>
        )}

        {/* Total de eventos */}
        {boardEvents.length > 0 && !editingName && (
          <Typography component="span" className="board-meta" sx={treeCountSx}>
            {boardEvents.length}
          </Typography>
        )}

        {/* Hover Actions */}
        <Box
          className="board-actions"
          sx={{ bgcolor: 'background.paper', borderRadius: 1.5, flexShrink: 0 }}
        >
          <Tooltip title={t('createSubBoard')}>
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onStartCreateBoard && onStartCreateBoard(board.id);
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

      {/* Context Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
        PaperProps={{ sx: { borderRadius: 2, minWidth: 190 } }}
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
            onOpenCreateEventForBoard && onOpenCreateEventForBoard(board.id);
          }}
          dense
        >
          <ListItemIcon>
            <PostAddOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary={t('createEventHere')} />
        </MenuItem>

        <MenuItem
          onClick={() => {
            setMenuAnchor(null);
            onStartCreateBoard && onStartCreateBoard(board.id);
          }}
          dense
        >
          <ListItemIcon>
            <AccountTreeOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary={t('createSubFolder')} />
        </MenuItem>

        <MenuItem dense disableRipple sx={{ flexDirection: 'column', alignItems: 'flex-start', py: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.8 }}>
            <PaletteOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
              {tCommon('folderColor')}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6 }}>
            {BOARD_COLORS.map((c) => (
              <Box
                key={c}
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeColor && onChangeColor(board.id, c);
                  setMenuAnchor(null);
                }}
                sx={{
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  bgcolor: c,
                  cursor: 'pointer',
                  border: board.color === c ? '2px solid white' : '2px solid transparent',
                  boxShadow: board.color === c ? `0 0 0 2px ${c}` : 'none',
                  '&:hover': { transform: 'scale(1.25)' },
                  transition: 'transform 0.12s',
                }}
              />
            ))}
          </Box>
        </MenuItem>

        <Divider />

        <MenuItem
          onClick={() => {
            setMenuAnchor(null);
            onDelete && onDelete(board);
          }}
          dense
          sx={{ color: 'error.main' }}
        >
          <ListItemIcon>
            <DeleteOutlineIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText primary={t('deleteFolder')} />
        </MenuItem>
      </Menu>

      {/* Expanded Content: Sub-boards + Events */}
      <Collapse in={open} timeout="auto">
        <Box sx={hasExpandableContent || isCreatingChildHere ? treeBodySx : undefined}>
        {/* Inline Folder Creator for Sub-board */}
        {isCreatingChildHere && (
          <InlineFolderInput
            level={level + 1}
            onCommit={(name) => onCommitCreateBoard(name, board.id)}
            onCancel={onCancelCreateBoard}
          />
        )}

        {/* Sub-boards (Folders) */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.2 }}>
          {children.map((child) => (
            <BoardTreeItem
              key={child.id}
              board={child}
              boards={boards}
              events={events}
              eventOrderMap={eventOrderMap}
              level={level + 1}
              activeBoardId={activeBoardId}
              creatingInParentId={creatingInParentId}
              onStartCreateBoard={onStartCreateBoard}
              onCommitCreateBoard={onCommitCreateBoard}
              onCancelCreateBoard={onCancelCreateBoard}
              onSelect={onSelect}
              onRename={onRename}
              onDelete={onDelete}
              onChangeColor={onChangeColor}
              onOpenCreateEventForBoard={onOpenCreateEventForBoard}
              onOpenEditEvent={onOpenEditEvent}
              onRenameEvent={onRenameEvent}
              onDeleteEvent={onDeleteEvent}
            />
          ))}
        </Box>

        {/* Events (Files inside this folder) */}
        {boardEvents.map((ev) => {
          const accent = ev.color_tag || board.color || DEFAULT_ENTITY_COLOR;
          // Sobre colores claros el número va en café para que se lea
          const isLightAccent = accent.startsWith('#') && getLuminance(accent) > 0.4;
          return (
          <Box
            key={ev.id}
            // Clic: muestra la ficha del evento en el panel. El lápiz renombra aquí mismo
            onClick={() => {
              if (activeBoardId !== board.id) {
                onSelect && onSelect(board);
              }
              onOpenEditEvent && onOpenEditEvent(ev);
            }}
            sx={{ ...treeRowSx, cursor: 'pointer', ...revealActionsSx('ev-actions', 'ev-meta') }}
          >
            {/* Marcador numerado, igual que en la carta del lienzo */}
            <Box
              sx={{
                width: 21,
                height: 27,
                pt: '5px',
                alignSelf: 'flex-start',
                flexShrink: 0,
                textAlign: 'center',
                bgcolor: accent,
                color: isLightAccent ? '#5c3a1c' : '#fff',
                clipPath: RIBBON_SHAPE,
                fontSize: '0.66rem',
                fontWeight: 800,
                lineHeight: 1.2,
              }}
            >
              {eventOrderMap.get(ev.id) ?? Math.round(Number(ev.order_index) || 1)}
            </Box>

            {/* Event Title (or Inline Renaming) */}
            {eventDraft?.id === ev.id ? (
              <TextField
                autoFocus
                value={eventDraft.title}
                onChange={(e) => updateEventDraft({ id: ev.id, title: e.target.value })}
                onFocus={(e) => e.target.select()}
                onBlur={() => finishEventRename(ev, true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') finishEventRename(ev, true);
                  if (e.key === 'Escape') finishEventRename(ev, false);
                  e.stopPropagation();
                }}
                onClick={(e) => e.stopPropagation()}
                size="small"
                variant="standard"
                sx={{ flexGrow: 1 }}
                inputProps={{
                  'aria-label': t('eventName'),
                  maxLength: APP_CONFIG.EVENT_TITLE_MAX_LENGTH,
                  style: { fontSize: '0.8rem', fontWeight: 600, padding: '1px 0' },
                }}
              />
            ) : (
              <Typography
                noWrap
                sx={{
                  flexGrow: 1,
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  color: 'text.primary',
                  lineHeight: 1.3,
                }}
              >
                {ev.title}
              </Typography>
            )}

            <Box className="ev-meta" sx={{ display: 'flex', alignItems: 'center', gap: 0.6, flexShrink: 0 }}>
              {/* Legendary / Major Event Icon */}
              {normalizeImportance(ev.importance_level) === 'high' && (
                <FlareIcon sx={{ fontSize: 14, color: 'secondary.main', flexShrink: 0 }} />
              )}

              {/* Event Character color dots preview */}
              {ev.event_characters && ev.event_characters.length > 0 && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3, flexShrink: 0 }}>
                  {ev.event_characters.slice(0, 3).map((ec) => (
                    <Box
                      key={ec.id}
                      sx={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        bgcolor: ec.character?.color_tag || 'text.disabled',
                      }}
                    />
                  ))}
                </Box>
              )}
            </Box>

            {/* Hover Actions for Event */}
            {eventDraft?.id !== ev.id && (
              <Box
                className="ev-actions"
                sx={{ bgcolor: 'background.paper', borderRadius: 1.5, flexShrink: 0 }}
              >
                <Tooltip title={t('renameEvent')}>
                  <IconButton
                    size="small"
                    aria-label={t('renameEvent')}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateEventDraft({ id: ev.id, title: ev.title || '' });
                    }}
                    sx={{ p: 0.2, color: 'text.secondary', '&:hover': { color: 'primary.main' } }}
                  >
                    <EditOutlinedIcon sx={{ fontSize: 13 }} />
                  </IconButton>
                </Tooltip>
                <Tooltip title={t('deleteEvent')}>
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteEvent && onDeleteEvent(ev.id);
                    }}
                    sx={{ p: 0.2, color: 'text.secondary', '&:hover': { color: 'error.main' } }}
                  >
                    <DeleteOutlineIcon sx={{ fontSize: 13 }} />
                  </IconButton>
                </Tooltip>
              </Box>
            )}
          </Box>
          );
        })}
        </Box>
      </Collapse>
    </Box>
  );
}
