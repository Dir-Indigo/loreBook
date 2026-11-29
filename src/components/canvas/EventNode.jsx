import React, { useState, useEffect, useRef, memo } from 'react';
import { Handle, Position, useNodeConnections } from '@xyflow/react';
import { alpha, getLuminance, useTheme } from '@mui/material/styles';
import {
  Box,
  Typography,
  IconButton,
  Avatar,
  AvatarGroup,
  Chip,
  Tooltip,
  Collapse,
  Badge,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Divider,
  InputBase,
  SvgIcon,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import HistoryIcon from '@mui/icons-material/History';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import FlareIcon from '@mui/icons-material/Flare';
import ViewHeadlineIcon from '@mui/icons-material/ViewHeadline';
import ViewAgendaOutlinedIcon from '@mui/icons-material/ViewAgendaOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import AddIcon from '@mui/icons-material/Add';
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import { APP_CONFIG, DEFAULT_ENTITY_COLOR, normalizeImportance } from '../../constants/constants';
import IconAction from '../common/IconAction';
import { CHARACTER_AVATAR_RADIUS } from '../../constants/characterAvatarStyles';
import CharacterPicker from '../characters/CharacterPicker';

// Opciones de lista (puntitos y guiones) de la descripción: ocultas de momento
const SHOW_LIST_TOOLS = false;
// El número de orden cuelga del borde superior como un marcapáginas
const RIBBON_SHAPE = 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)';
// Si el puntero se mueve o se mantiene más que esto, es un arrastre de cable y no un clic
const HANDLE_CLICK_MAX_DISTANCE = 5;
const HANDLE_CLICK_MAX_MS = 500;

// Lista con guiones: la librería de iconos no trae un equivalente
function DashListIcon(props) {
  return (
    <SvgIcon {...props}>
      <path d="M3 6h4v2H3zm0 5h4v2H3zm0 5h4v2H3zM9 6h12v2H9zm0 5h12v2H9zm0 5h12v2H9z" />
    </SvgIcon>
  );
}

const toolButtonSx = (active, color = 'primary') => ({
  width: 28,
  height: 28,
  p: 0,
  borderRadius: '8px',
  color: active ? `${color}.main` : 'text.secondary',
  bgcolor: active ? 'action.selected' : 'transparent',
  transition: 'color 120ms ease, background-color 120ms ease',
  '&:hover': { color: `${color}.main`, bgcolor: 'action.hover' },
});

function EventNodeComponent({ data, selected }) {
  const {
    id,
    title = '',
    summary = '',
    details = '',
    orderIndex = 1,
    colorTag = DEFAULT_ENTITY_COLOR,
    importanceLevel = 'medium',
    characters = [],
    allCharacters = [],
    versionsCount = 1,
    isCompact = false, // multiscale flag
    onEdit,
    onDelete,
    onOpenVersions,
    onCreateBackup,
    onDuplicate,
    onInlineUpdate,
    onUpdateCharacters,
    onQuickCreateConnected,
  } = data;

  const [expanded, setExpanded] = useState(false);
  // cardMode: null = auto (from zoom/switch), 'compact' = forced summary, 'expanded' = forced detailed
  const [cardMode, setCardMode] = useState(null);
  const [anchorEl, setAnchorEl] = useState(null);
  // summaryListMode: null = plain text, 'bullets' = • points, 'dashes' = - list
  const [summaryListMode, setSummaryListMode] = useState(null);
  const isMenuOpen = Boolean(anchorEl);

  // Inline title & summary local state
  const [localTitle, setLocalTitle] = useState(title);
  const [localSummary, setLocalSummary] = useState(summary);
  const [isCharDragOver, setIsCharDragOver] = useState(false);

  // Character Picker Popover state
  const [charPickerAnchorEl, setCharPickerAnchorEl] = useState(null);

  // Keep local state in sync when external event data updates
  useEffect(() => {
    setLocalTitle(title);
  }, [title]);

  useEffect(() => {
    setLocalSummary(summary);
  }, [summary]);

  // Show compact if forced compact, OR (auto and global isCompact is true, provided not forced expanded)
  const showCompact = cardMode === 'compact' ? true : cardMode === 'expanded' ? false : isCompact;
  const isVisuallySelected = selected;

  // Detect existing connections per side (to show + button only when unconnected)
  const targetConnections = useNodeConnections({ type: 'target' });
  const sourceConnections = useNodeConnections({ type: 'source' });
  const hasTargetConnection = targetConnections.length > 0;
  const hasSourceConnection = sourceConnections.length > 0;

  const theme = useTheme();
  const accent = colorTag || DEFAULT_ENTITY_COLOR;

  // Clic en un círculo de conexión: crea un evento conectado. Arrastrarlo sigue tendiendo un cable.
  const handlePressRef = useRef(null);

  const registerHandlePress = (e) => {
    const point = e.touches?.[0] || e;
    handlePressRef.current = { x: point.clientX, y: point.clientY, time: Date.now() };
  };

  const handleHandleClick = (e, side) => {
    e.stopPropagation();
    const press = handlePressRef.current;
    handlePressRef.current = null;
    if (!press) return;
    if (Date.now() - press.time > HANDLE_CLICK_MAX_MS) return;
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > HANDLE_CLICK_MAX_DISTANCE) return;
    onQuickCreateConnected && onQuickCreateConnected(side);
  };

  const cardSx = {
    position: 'relative',
    width: 310,
    boxSizing: 'border-box',
    bgcolor: 'background.paper',
    borderRadius: '12px',
    border: isCharDragOver ? '1px dashed' : '1px solid',
    borderColor: isCharDragOver ? 'custom.status.success' : isVisuallySelected ? 'primary.main' : 'divider',
    // Selección y arrastre engrosan la línea del borde: sin sombras ni resplandores
    boxShadow: (t) => (isCharDragOver
      ? `0 0 0 1px ${t.palette.custom.status.success}`
      : isVisuallySelected
      ? `0 0 0 1px ${t.palette.primary.main}`
      : 'none'),
    '&:hover': isCharDragOver || isVisuallySelected ? {} : { borderColor: alpha(accent, 0.7) },
    animation: isVisuallySelected ? 'selected-event-bounce 360ms ease-out' : 'none',
    transition: 'border-color 160ms ease',
    userSelect: 'none',
    // `scale` se suma al transform con el que React Flow centra el círculo; usar transform lo desplazaría
    '& .event-handle': { transition: 'scale 140ms ease' },
    '& .event-handle:hover': { scale: '1.35' },
    // En un lado libre el círculo muestra el «+» siempre; en uno ya conectado, solo al pasar el cursor
    '& .event-handle-plus': { opacity: 0, transition: 'opacity 120ms ease' },
    '& .event-handle:hover .event-handle-plus, & .event-handle-free .event-handle-plus': { opacity: 1 },
  };

  // Círculos de conexión: un clic crea un evento conectado y arrastrarlos tiende un cable
  const renderConnectors = () => (
    <>
      {[
        { type: 'target', position: Position.Left, side: 'left', connected: hasTargetConnection },
        { type: 'source', position: Position.Right, side: 'right', connected: hasSourceConnection },
      ].map(({ type, position, side, connected }) => (
        <Tooltip key={side} title="Clic: crear evento conectado · Arrastrar: unir con un cable" placement="top" enterDelay={500} disableInteractive>
          <Handle
            type={type}
            position={position}
            className={connected ? 'event-handle' : 'event-handle event-handle-free'}
            onMouseDown={registerHandlePress}
            onTouchStart={registerHandlePress}
            onClick={(e) => handleHandleClick(e, side)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: accent,
              // El tamaño no cambia al conectar: React Flow calcula desde él dónde termina el cable
              width: 18,
              height: 18,
              border: `2px solid ${theme.palette.background.paper}`,
              cursor: 'pointer',
              zIndex: 5,
            }}
          >
            <AddIcon className="event-handle-plus" sx={{ fontSize: 13, color: '#fff', pointerEvents: 'none' }} />
          </Handle>
        </Tooltip>
      ))}
    </>
  );

  const renderOrderRibbon = (label) => (
    <Box
      sx={{
        position: 'absolute',
        top: -1,
        left: 14,
        width: 30,
        height: 42,
        pt: '11px',
        boxSizing: 'border-box',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-start',
        bgcolor: accent,
        // Sobre colores claros el número va en café para que se lea
        color: getLuminance(accent) > 0.4 ? '#5c3a1c' : '#fff',
        clipPath: RIBBON_SHAPE,
        fontSize: '0.76rem',
        lineHeight: 1.2,
        fontWeight: 800,
      }}
    >
      {label}
    </Box>
  );

  const handleToggleCharacter = (charId) => {
    const currentIds = (characters || []).map((c) => c.id);
    const newIds = currentIds.includes(charId)
      ? currentIds.filter((id) => id !== charId)
      : [...currentIds, charId];

    if (onUpdateCharacters) {
      onUpdateCharacters(id, newIds);
    }
  };

  const handleDragOverCard = (e) => {
    if (e.dataTransfer.types.includes('application/lorebook-character-id') || e.dataTransfer.types.includes('text/plain')) {
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = 'copy';
      if (!isCharDragOver) setIsCharDragOver(true);
    }
  };

  const handleDragLeaveCard = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsCharDragOver(false);
  };

  const handleDropCard = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsCharDragOver(false);
    const charId = e.dataTransfer.getData('application/lorebook-character-id') || e.dataTransfer.getData('text/plain');
    if (charId) {
      const currentIds = (characters || []).map((c) => c.id);
      if (!currentIds.includes(charId)) {
        onUpdateCharacters && onUpdateCharacters(id, [...currentIds, charId]);
      }
    }
  };

  const handleCommitTitle = () => {
    const trimmed = localTitle.trim();
    if (trimmed && trimmed !== title) {
      onInlineUpdate && onInlineUpdate(id, { title: trimmed });
    } else if (!trimmed) {
      setLocalTitle(title);
    }
  };

  const handleCommitSummary = () => {
    const trimmed = localSummary.trim();
    if (trimmed !== summary) {
      onInlineUpdate && onInlineUpdate(id, { summary: trimmed });
    }
  };

  // ─── COMPACT MULTISCALE VIEW (modo resumen) ───
  if (showCompact) {
    return (
      <Box
        onDragOver={handleDragOverCard}
        onDragLeave={handleDragLeaveCard}
        onDrop={handleDropCard}
        sx={cardSx}
      >
        {renderConnectors()}
        {renderOrderRibbon(Math.round(orderIndex))}

        <Box
          sx={{
            py: 1.1,
            pr: 1,
            pl: '54px',
            minHeight: 74,
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            gap: 0.8,
          }}
        >
          {/* Top Row: Editable Title + Card Expand Button */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, width: '100%' }}>
            <InputBase
              value={localTitle}
              onChange={(e) => setLocalTitle(e.target.value.substring(0, APP_CONFIG.EVENT_TITLE_MAX_LENGTH))}
              onFocus={(e) => e.stopPropagation()}
              onBlur={handleCommitTitle}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === 'Enter') e.target.blur();
              }}
              placeholder="Título del evento..."
              className="nodrag nopan nowheel"
              sx={{
                flexGrow: 1,
                minWidth: 0,
                fontWeight: 800,
                fontSize: '1.08rem',
                letterSpacing: '-0.01em',
                color: 'text.primary',
                px: 0.5,
                py: 0.1,
                borderRadius: '6px',
                transition: 'background-color 0.15s ease',
                '&:hover, &.Mui-focused': { bgcolor: 'action.hover' },
                '& input': { p: 0, textOverflow: 'ellipsis' },
              }}
            />

            {/* Expand Card Button */}
            <Tooltip title="Expandir esta carta (modo completo)">
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  setCardMode('expanded');
                }}
                sx={{
                  p: 0.4,
                  flexShrink: 0,
                  color: 'text.secondary',
                  '&:hover': { color: 'primary.main', bgcolor: 'action.hover' },
                  transition: 'color 120ms ease, background-color 120ms ease',
                }}
              >
                <ExpandMoreIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          </Box>

          {/* Avatars + inline Add button in summary mode */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, pl: 0.5 }}>
            {characters.length > 0 && (
              <AvatarGroup
                max={7}
                sx={{
                  '& .MuiAvatar-root': {
                    width: 24,
                    height: 24,
                    fontSize: '0.64rem',
                    borderRadius: CHARACTER_AVATAR_RADIUS,
                    border: '2px solid',
                    borderColor: 'background.paper',
                  },
                }}
              >
                {characters.map((char) => (
                  <Tooltip key={char.id} title={`${char.name} (${char.role_archetype || 'Rol no definido'})`}>
                    <Avatar
                      src={char.avatar_url}
                      alt={char.name}
                      sx={{
                        bgcolor: char.color_tag || 'primary.main',
                        color: '#ffffff',
                      }}
                    >
                      {char.name?.charAt(0)}
                    </Avatar>
                  </Tooltip>
                ))}
              </AvatarGroup>
            )}

            {/* Inline "+" Character Picker Button */}
            <Tooltip title="Gestionar personajes de este evento">
              <IconButton
                size="small"
                className="nodrag nopan nowheel"
                onClick={(e) => {
                  e.stopPropagation();
                  setCharPickerAnchorEl(e.currentTarget);
                }}
                sx={{
                  width: 24,
                  height: 24,
                  p: 0,
                  color: 'primary.main',
                  bgcolor: (t) => alpha(t.palette.primary.main, 0.1),
                  '&:hover': {
                    bgcolor: 'primary.main',
                    color: '#ffffff',
                  },
                  transition: 'color 0.15s ease, background-color 0.15s ease',
                  flexShrink: 0,
                }}
              >
                <AddIcon sx={{ fontSize: 15 }} />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {/* Character Picker Popover (Reusable) */}
        {renderCharacterPickerPopover()}
      </Box>
    );
  }

  // Helper to render Character Picker Popover
  function renderCharacterPickerPopover() {
    return (
      <CharacterPicker
        anchorEl={charPickerAnchorEl}
        onClose={() => setCharPickerAnchorEl(null)}
        characters={allCharacters}
        selectedIds={characters.map((c) => c.id)}
        onSelect={handleToggleCharacter}
        title="Personajes en Evento"
        className="nodrag nopan nowheel"
      />
    );
  }

  // ─── FULL EXTENDED VIEW (Modo Completo con Edición Directa) ───
  return (
    <Box
      onDragOver={handleDragOverCard}
      onDragLeave={handleDragLeaveCard}
      onDrop={handleDropCard}
      sx={cardSx}
    >
      {renderConnectors()}
      {renderOrderRibbon(`#${orderIndex}`)}

      {/* Cabecera: título y personajes */}
      <Box>
        {/* Node Header: inline editable title + Collapse Button */}
        <Box sx={{ pl: '54px', pr: 1, pt: 1, minHeight: 44, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 0.6 }}>
          {/* Inline Editable Title */}
          <InputBase
            value={localTitle}
            onChange={(e) => setLocalTitle(e.target.value.substring(0, APP_CONFIG.EVENT_TITLE_MAX_LENGTH))}
            onFocus={(e) => e.stopPropagation()}
            onBlur={handleCommitTitle}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Enter') e.target.blur();
            }}
            placeholder="Título del evento..."
            className="nodrag nopan nowheel"
            sx={{
              flexGrow: 1,
              minWidth: 0,
              fontWeight: 800,
              fontSize: '1.02rem',
              letterSpacing: '-0.02em',
              color: 'text.primary',
              px: 0.6,
              py: 0.2,
              borderRadius: '6px',
              transition: 'background-color 0.15s ease',
              '&:hover, &.Mui-focused': { bgcolor: 'action.hover' },
              '& input': { p: 0, textOverflow: 'ellipsis' },
            }}
          />

          {/* Card Collapse Button */}
          <Tooltip title="Colapsar esta carta (modo resumen)">
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                setCardMode('compact');
              }}
              sx={{
                p: 0.4,
                flexShrink: 0,
                color: 'text.secondary',
                '&:hover': { color: 'primary.main', bgcolor: 'action.hover' },
                transition: 'color 120ms ease, background-color 120ms ease',
              }}
            >
              <ExpandLessIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>

        {/* Linked Characters below title + Inline Add Button */}
        <Box sx={{ px: 1.5, pt: 1, pb: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, flexWrap: 'wrap' }}>
            {characters.length > 0 && (
              <AvatarGroup
                max={8}
                sx={{
                  '& .MuiAvatar-root': {
                    width: 28,
                    height: 28,
                    fontSize: '0.72rem',
                    borderRadius: CHARACTER_AVATAR_RADIUS,
                    border: '2px solid',
                    borderColor: 'background.paper',
                  },
                }}
              >
                {characters.map((char) => (
                  <Tooltip key={char.id} title={`${char.name} (${char.role_archetype || 'Rol no definido'})`}>
                    <Avatar
                      src={char.avatar_url}
                      alt={char.name}
                      sx={{
                        bgcolor: char.color_tag || 'primary.main',
                        color: '#ffffff',
                      }}
                    >
                      {char.name?.charAt(0)}
                    </Avatar>
                  </Tooltip>
                ))}
              </AvatarGroup>
            )}

            {/* Inline "+" Button to open Character Selector */}
            <Tooltip title="Añadir o quitar personajes de este evento">
              <IconButton
                size="small"
                className="nodrag nopan nowheel"
                onClick={(e) => {
                  e.stopPropagation();
                  setCharPickerAnchorEl(e.currentTarget);
                }}
                sx={{
                  width: 28,
                  height: 28,
                  p: 0,
                  color: 'primary.main',
                  bgcolor: (t) => alpha(t.palette.primary.main, 0.1),
                  '&:hover': {
                    bgcolor: 'primary.main',
                    color: '#ffffff',
                  },
                  transition: 'color 0.15s ease, background-color 0.15s ease',
                  flexShrink: 0,
                }}
              >
                <AddIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
          </Box>

          {normalizeImportance(importanceLevel) === 'high' && (
            <Chip
              icon={<FlareIcon fontSize="inherit" />}
              label="Clímax"
              size="small"
              color="primary"
              sx={{ height: 22, fontSize: '0.68rem', fontWeight: 800, borderRadius: '11px', flexShrink: 0 }}
            />
          )}
        </Box>
      </Box>

      {/* Inline Editable Description / Summary — sección principal destacada */}
      <Box
        sx={{
          mx: 1.25,
          mb: 0.75,
          borderRadius: '8px',
          border: '1px solid transparent',
          bgcolor: (t) => alpha(t.palette.primary.main, 0.04),
          p: 1.1,
          transition: 'border-color 0.15s ease, background-color 0.15s ease',
          '&:focus-within': { borderColor: 'divider', bgcolor: 'transparent' },
        }}
      >
        <InputBase
          multiline
          minRows={expanded ? 5 : 3}
          value={localSummary}
          onChange={(e) => {
            let val = e.target.value;
            // Si está en modo lista, al presionar Enter agrega el prefijo automáticamente
            setLocalSummary(val);
          }}
          onFocus={(e) => e.stopPropagation()}
          onBlur={handleCommitSummary}
          onKeyDown={(e) => {
            e.stopPropagation();
            // Auto-prefijo en nueva línea según modo
            if (e.key === 'Enter' && summaryListMode) {
              e.preventDefault();
              const prefix = summaryListMode === 'bullets' ? '• ' : '- ';
              const textarea = e.target;
              const pos = textarea.selectionStart;
              const before = localSummary.substring(0, pos);
              const after = localSummary.substring(pos);
              const updated = before + '\n' + prefix + after;
              setLocalSummary(updated);
              // Mueve el cursor después del prefijo
              setTimeout(() => {
                textarea.selectionStart = pos + 1 + prefix.length;
                textarea.selectionEnd = pos + 1 + prefix.length;
              }, 0);
            }
          }}
          placeholder={summaryListMode === 'bullets' ? '• Escribe el suceso del evento...' : summaryListMode === 'dashes' ? '- Escribe el suceso del evento...' : 'Describe el suceso de este evento...'}
          className="nodrag nopan nowheel"
          sx={{
            width: '100%',
            fontSize: '0.92rem',
            lineHeight: 1.6,
            fontWeight: 500,
            color: 'text.primary',
            px: 0.2,
            py: 0,
            '& textarea': {
              p: 0,
              cursor: 'text',
              resize: 'none',
            },
          }}
        />
      </Box>

      {/* Expandable Extended Details */}
      <Collapse in={expanded} timeout="auto" unmountOnExit>
        <Box sx={{ mx: 1.25, mb: 0.75, px: 1.1, pt: 1, pb: 0.5, borderTop: 1, borderColor: 'divider' }}>
          {details ? (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', whiteSpace: 'pre-wrap' }}>
              {details}
            </Typography>
          ) : (
            <Typography variant="caption" color="text.disabled" sx={{ fontStyle: 'italic' }}>
              Sin notas extras. Usa el botón de editar para agregarlas.
            </Typography>
          )}
        </Box>
      </Collapse>

      {/* Footer Node Actions */}
      <Box sx={{ px: 1.25, pb: 1.1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
          {/* Details Toggle Button */}
          <Tooltip title={expanded ? 'Ocultar notas extras' : 'Mostrar notas extras'}>
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                setExpanded(!expanded);
              }}
              sx={toolButtonSx(expanded)}
            >
              {expanded ? <ViewAgendaOutlinedIcon sx={{ fontSize: 18 }} /> : <ViewHeadlineIcon sx={{ fontSize: 18 }} />}
            </IconButton>
          </Tooltip>

          {/* List mode toggles for summary */}
          {SHOW_LIST_TOOLS && (
            <>
              <Tooltip title={summaryListMode === 'bullets' ? 'Desactivar lista de puntitos' : 'Lista con puntitos (•)'}>
                <IconButton
                  size="small"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSummaryListMode(summaryListMode === 'bullets' ? null : 'bullets');
                  }}
                  sx={toolButtonSx(summaryListMode === 'bullets')}
                >
                  <FormatListBulletedIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Tooltip>

              <Tooltip title={summaryListMode === 'dashes' ? 'Desactivar lista de guiones' : 'Lista con guiones (-)'}>
                <IconButton
                  size="small"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSummaryListMode(summaryListMode === 'dashes' ? null : 'dashes');
                  }}
                  sx={toolButtonSx(summaryListMode === 'dashes', 'secondary')}
                >
                  <DashListIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Tooltip>
            </>
          )}
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          {/* Edit (Full Modal) */}
          <Tooltip title="Editar en el panel de detalles">
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onEdit && onEdit(data);
              }}
              sx={toolButtonSx(false)}
            >
              <EditOutlinedIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>

          {/* More Menu */}
          <IconAction label="Más acciones del evento"
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              setAnchorEl(e.currentTarget);
            }}
            sx={toolButtonSx(false)}
          >
            <MoreVertIcon fontSize="small" />
          </IconAction>
        </Box>
        <Menu
          anchorEl={anchorEl}
          open={isMenuOpen}
          onClose={(e) => {
            e?.stopPropagation();
            setAnchorEl(null);
          }}
        >
          <MenuItem
            onClick={(e) => {
              e.stopPropagation();
              setAnchorEl(null);
              onDuplicate && onDuplicate(data);
            }}
          >
            <ListItemIcon>
              <ContentCopyIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Duplicar" />
          </MenuItem>
          <MenuItem
            onClick={(e) => {
              e.stopPropagation();
              setAnchorEl(null);
              onOpenVersions && onOpenVersions(id);
            }}
          >
            <ListItemIcon>
              <Badge badgeContent={versionsCount > 1 ? versionsCount : 0} color="primary" variant="dot">
                <HistoryIcon fontSize="small" />
              </Badge>
            </ListItemIcon>
            <ListItemText primary="Historial" />
          </MenuItem>
          <MenuItem
            onClick={(e) => {
              e.stopPropagation();
              setAnchorEl(null);
              onCreateBackup && onCreateBackup(id);
            }}
          >
            <ListItemIcon>
              <BookmarkBorderIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Guardar versión" />
          </MenuItem>
          <Divider />
          <MenuItem
            onClick={(e) => {
              e.stopPropagation();
              setAnchorEl(null);
              onDelete && onDelete(id);
            }}
            sx={{ color: 'error.main' }}
          >
            <ListItemIcon>
              <DeleteOutlineIcon fontSize="small" color="error" />
            </ListItemIcon>
            <ListItemText primary="Eliminar" />
          </MenuItem>
        </Menu>
      </Box>

      {/* Character Picker Popover */}
      {renderCharacterPickerPopover()}
    </Box>
  );
}

const areCharactersEqual = (previous = [], next = []) => {
  if (previous.length !== next.length) return false;
  return previous.every((character, index) => {
    const nextCharacter = next[index];
    return character.id === nextCharacter?.id
      && character.name === nextCharacter?.name
      && character.avatar_url === nextCharacter?.avatar_url
      && character.color_tag === nextCharacter?.color_tag;
  });
};

const areEventNodesEqual = (previous, next) => {
  if (previous.selected !== next.selected) return false;

  const previousData = previous.data;
  const nextData = next.data;
  return previousData.id === nextData.id
    && previousData.title === nextData.title
    && previousData.summary === nextData.summary
    && previousData.details === nextData.details
    && previousData.orderIndex === nextData.orderIndex
    && previousData.colorTag === nextData.colorTag
    && previousData.importanceLevel === nextData.importanceLevel
    && previousData.versionsCount === nextData.versionsCount
    && previousData.isCompact === nextData.isCompact
    && (previousData.allCharacters?.length === nextData.allCharacters?.length)
    && areCharactersEqual(previousData.characters, nextData.characters);
};

export default memo(EventNodeComponent, areEventNodesEqual);
