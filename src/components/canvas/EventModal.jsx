import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Box,
  Typography,
  TextField,
  MenuItem,
  OutlinedInput,
  Select,
  InputLabel,
  FormControl,
  Chip,
  Avatar,
  FormControlLabel,
  Switch,
  Divider,
  Tooltip,
  IconButton,
  Menu,
  Badge,
  ButtonBase,
  Collapse,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import EventIcon from '@mui/icons-material/Event';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import EventPanelFrame from './EventPanelFrame';
import EventColorSelector from './EventColorSelector';
import CustomButton from '../common/CustomButton';
import CharacterPicker from '../characters/CharacterPicker';
import { APP_CONFIG, EVENT_IMPORTANCE, normalizeImportance } from '../../constants/constants';
import { characterAvatarSx } from '../../constants/characterAvatarStyles';
import { useLoreTheme } from '../../context/ThemeContext';
import { useWorkspaceView } from '../../context/WorkspaceViewContext';
import { useConfirm } from '../../context/FeedbackContext';
import { useEventOrder } from '../../hooks/useEventOrder';

// ─── Swipe Hook ───────────────────────────────────────────────────────────────
function useSwipeNavigation({ onSwipeLeft, onSwipeRight, enabled = true }) {
  const touchStartX = useRef(null);
  const touchStartY = useRef(null);
  const handleTouchStart = useCallback((e) => {
    if (!enabled) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  }, [enabled]);
  const handleTouchEnd = useCallback((e) => {
    if (!enabled || touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 60) {
      if (dx < 0) onSwipeLeft?.();
      else onSwipeRight?.();
    }
    touchStartX.current = null;
    touchStartY.current = null;
  }, [enabled, onSwipeLeft, onSwipeRight]);
  return { handleTouchStart, handleTouchEnd };
}

// ─── Header Connection Nav ───────────────────────────────────────────────────
function HeaderConnectionNav({ connectedEvents, computedOrderMap, allEvents, onNavigate }) {
  const [prevAnchorEl, setPrevAnchorEl] = useState(null);
  const [nextAnchorEl, setNextAnchorEl] = useState(null);

  const prevEvents = useMemo(() => connectedEvents.filter((c) => c.direction === 'prev'), [connectedEvents]);
  const nextEvents = useMemo(() => connectedEvents.filter((c) => c.direction === 'next'), [connectedEvents]);

  const getEventNumber = useCallback((ev) => {
    if (!ev) return 1;
    if (computedOrderMap && computedOrderMap.has(ev.id)) {
      return computedOrderMap.get(ev.id);
    }
    if (allEvents && allEvents.length > 0) {
      const idx = allEvents.findIndex((e) => e.id === ev.id);
      if (idx !== -1) return idx + 1;
    }
    return Math.round(ev.order_index ?? ev.orderIndex ?? 1);
  }, [computedOrderMap, allEvents]);

  if (!connectedEvents || connectedEvents.length === 0) return null;

  const handlePrevClick = (e) => {
    if (prevEvents.length === 1) {
      onNavigate(prevEvents[0].event, 'prev');
    } else if (prevEvents.length > 1) {
      setPrevAnchorEl(e.currentTarget);
    }
  };

  const handleNextClick = (e) => {
    if (nextEvents.length === 1) {
      onNavigate(nextEvents[0].event, 'next');
    } else if (nextEvents.length > 1) {
      setNextAnchorEl(e.currentTarget);
    }
  };

  const hasPrev = prevEvents.length > 0;
  const hasNext = nextEvents.length > 0;

  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        borderRadius: 2,
        p: '2px',
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'divider',
      }}
    >
      {/* ── BOTÓN ANTERIOR (←) ── */}
      <Tooltip
        title={
          !hasPrev
            ? 'Sin conexiones anteriores'
            : prevEvents.length === 1
            ? `Ir a (#${getEventNumber(prevEvents[0].event)}): ${prevEvents[0].event.title}`
            : `${prevEvents.length} eventos anteriores (clic para desplegar opciones)`
        }
        arrow
      >
        <Box
          component={hasPrev ? 'button' : 'div'}
          onClick={hasPrev ? handlePrevClick : undefined}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
            px: { xs: 0.6, sm: 0.9 },
            py: 0.35,
            borderRadius: 1.5,
            border: 'none',
            background: 'none',
            cursor: hasPrev ? 'pointer' : 'default',
            color: hasPrev ? 'text.primary' : 'text.disabled',
            opacity: hasPrev ? 1 : 0.4,
            transition: 'all 0.15s ease',
            '&:hover': hasPrev
              ? {
                  bgcolor: (theme) => alpha(theme.palette.primary.main, 0.12),
                  color: 'primary.main',
                }
              : {},
          }}
        >
          <ChevronLeftIcon sx={{ fontSize: { xs: 18, sm: 20 }, flexShrink: 0 }} />
          {hasPrev && prevEvents.length === 1 && (
            <>
              <Box
                sx={{
                  minWidth: 19,
                  height: 19,
                  px: 0.35,
                  borderRadius: '50%',
                  bgcolor: prevEvents[0].event.color_tag || 'primary.main',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  flexShrink: 0,
                  lineHeight: 1,
                }}
              >
                {getEventNumber(prevEvents[0].event)}
              </Box>
              <Typography
                variant="caption"
                noWrap
                sx={{
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  maxWidth: { xs: 55, sm: 110 },
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  textAlign: 'left',
                }}
              >
                {prevEvents[0].event.title}
              </Typography>
            </>
          )}
          {hasPrev && prevEvents.length > 1 && (
            <>
              <Typography
                variant="caption"
                noWrap
                sx={{
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  maxWidth: { xs: 60, sm: 110 },
                }}
              >
                {prevEvents.length} anteriores
              </Typography>
              <ArrowDropDownIcon sx={{ fontSize: 16, opacity: 0.8, flexShrink: 0, ml: -0.3 }} />
            </>
          )}
        </Box>
      </Tooltip>

      {/* Menú desplegable si hay más de 1 anterior */}
      {prevEvents.length > 1 && (
        <Menu
          anchorEl={prevAnchorEl}
          open={Boolean(prevAnchorEl)}
          onClose={() => setPrevAnchorEl(null)}
          PaperProps={{
            elevation: 4,
            sx: {
              mt: 0.8,
              borderRadius: 2.5,
              minWidth: 200,
              maxWidth: 300,
              p: 0.5,
            },
          }}
        >
          <Typography
            variant="caption"
            sx={{
              px: 1.5,
              py: 0.6,
              display: 'block',
              fontWeight: 700,
              color: 'text.secondary',
              textTransform: 'uppercase',
              fontSize: '0.68rem',
              letterSpacing: '0.04em',
            }}
          >
            Eventos Anteriores ({prevEvents.length})
          </Typography>
          {prevEvents.map(({ event: ev }) => (
            <MenuItem
              key={ev.id}
              onClick={() => {
                setPrevAnchorEl(null);
                onNavigate(ev, 'prev');
              }}
              sx={{
                borderRadius: 1.5,
                py: 0.8,
                px: 1.2,
                gap: 1.2,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <Box
                sx={{
                  minWidth: 22,
                  height: 22,
                  borderRadius: '50%',
                  bgcolor: ev.color_tag || 'primary.main',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                {getEventNumber(ev)}
              </Box>
              <Typography variant="body2" noWrap sx={{ fontSize: '0.82rem', fontWeight: 600 }}>
                {ev.title}
              </Typography>
            </MenuItem>
          ))}
        </Menu>
      )}

      <Divider orientation="vertical" flexItem sx={{ mx: 0.2, my: 0.5, opacity: 0.5 }} />

      {/* ── BOTÓN SIGUIENTE (→) ── */}
      <Tooltip
        title={
          !hasNext
            ? 'Sin conexiones siguientes'
            : nextEvents.length === 1
            ? `Ir a (#${getEventNumber(nextEvents[0].event)}): ${nextEvents[0].event.title}`
            : `${nextEvents.length} eventos siguientes (clic para desplegar opciones)`
        }
        arrow
      >
        <Box
          component={hasNext ? 'button' : 'div'}
          onClick={hasNext ? handleNextClick : undefined}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
            px: { xs: 0.6, sm: 0.9 },
            py: 0.35,
            borderRadius: 1.5,
            border: 'none',
            background: 'none',
            cursor: hasNext ? 'pointer' : 'default',
            color: hasNext ? 'text.primary' : 'text.disabled',
            opacity: hasNext ? 1 : 0.4,
            transition: 'all 0.15s ease',
            '&:hover': hasNext
              ? {
                  bgcolor: (theme) => alpha(theme.palette.primary.main, 0.12),
                  color: 'primary.main',
                }
              : {},
          }}
        >
          {hasNext && nextEvents.length === 1 && (
            <>
              <Typography
                variant="caption"
                noWrap
                sx={{
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  maxWidth: { xs: 55, sm: 110 },
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  textAlign: 'right',
                }}
              >
                {nextEvents[0].event.title}
              </Typography>
              <Box
                sx={{
                  minWidth: 19,
                  height: 19,
                  px: 0.35,
                  borderRadius: '50%',
                  bgcolor: nextEvents[0].event.color_tag || 'primary.main',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  flexShrink: 0,
                  lineHeight: 1,
                }}
              >
                {getEventNumber(nextEvents[0].event)}
              </Box>
            </>
          )}
          {hasNext && nextEvents.length > 1 && (
            <>
              <Typography
                variant="caption"
                noWrap
                sx={{
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  maxWidth: { xs: 60, sm: 110 },
                }}
              >
                {nextEvents.length} siguientes
              </Typography>
              <ArrowDropDownIcon sx={{ fontSize: 16, opacity: 0.8, flexShrink: 0, mr: -0.3 }} />
            </>
          )}
          <ChevronRightIcon sx={{ fontSize: { xs: 18, sm: 20 }, flexShrink: 0 }} />
        </Box>
      </Tooltip>

      {/* Menú desplegable si hay más de 1 siguiente */}
      {nextEvents.length > 1 && (
        <Menu
          anchorEl={nextAnchorEl}
          open={Boolean(nextAnchorEl)}
          onClose={() => setNextAnchorEl(null)}
          PaperProps={{
            elevation: 4,
            sx: {
              mt: 0.8,
              borderRadius: 2.5,
              minWidth: 200,
              maxWidth: 300,
              p: 0.5,
            },
          }}
        >
          <Typography
            variant="caption"
            sx={{
              px: 1.5,
              py: 0.6,
              display: 'block',
              fontWeight: 700,
              color: 'text.secondary',
              textTransform: 'uppercase',
              fontSize: '0.68rem',
              letterSpacing: '0.04em',
            }}
          >
            Conexiones Siguientes ({nextEvents.length})
          </Typography>
          {nextEvents.map(({ event: ev }) => (
            <MenuItem
              key={ev.id}
              onClick={() => {
                setNextAnchorEl(null);
                onNavigate(ev, 'next');
              }}
              sx={{
                borderRadius: 1.5,
                py: 0.8,
                px: 1.2,
                gap: 1.2,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <Box
                sx={{
                  minWidth: 22,
                  height: 22,
                  borderRadius: '50%',
                  bgcolor: ev.color_tag || 'primary.main',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                {getEventNumber(ev)}
              </Box>
              <Typography variant="body2" noWrap sx={{ fontSize: '0.82rem', fontWeight: 600 }}>
                {ev.title}
              </Typography>
            </MenuItem>
          ))}
        </Menu>
      )}
    </Box>
  );
}

// ─── Slide animation wrapper ──────────────────────────────────────────────────
const SLIDE_DURATION = 230;
function SlideContainer({ children, slideKey, direction = 'next' }) {
  const [animClass, setAnimClass] = useState('');
  const prevKey = useRef(slideKey);

  useEffect(() => {
    if (slideKey && slideKey !== prevKey.current) {
      prevKey.current = slideKey;
      const cls = direction === 'next' ? 'ev-slide-from-right' : 'ev-slide-from-left';
      setAnimClass(cls);
      const t = setTimeout(() => setAnimClass(''), SLIDE_DURATION);
      return () => clearTimeout(t);
    }
  }, [slideKey, direction]);

  return (
    <>
      <style>{`
        @keyframes evSlideFromRight {
          0% {
            opacity: 0;
            transform: translateX(28px);
          }
          100% {
            opacity: 1;
            transform: translateX(0);
          }
        }
        @keyframes evSlideFromLeft {
          0% {
            opacity: 0;
            transform: translateX(-28px);
          }
          100% {
            opacity: 1;
            transform: translateX(0);
          }
        }
        .ev-slide-from-right {
          animation: evSlideFromRight ${SLIDE_DURATION}ms cubic-bezier(0.16, 1, 0.3, 1) both;
          will-change: transform, opacity;
        }
        .ev-slide-from-left {
          animation: evSlideFromLeft ${SLIDE_DURATION}ms cubic-bezier(0.16, 1, 0.3, 1) both;
          will-change: transform, opacity;
        }
      `}</style>
      <Box className={animClass}>{children}</Box>
    </>
  );
}

// Valores del formulario a partir de un evento (o vacíos para uno nuevo)
const formValuesFrom = (source, fallbackColor) => ({
  title: source?.title || '',
  summary: source?.summary || '',
  details: source?.details || '',
  importanceLevel: normalizeImportance(source?.importance_level),
  colorTag: source?.color_tag || fallbackColor,
  characterIds: (source?.event_characters?.map((ec) => ec.character?.id || ec.character_id) || []).filter(Boolean),
});

const sameValue = (a, b) => (Array.isArray(a) ? a.join('|') === (b || []).join('|') : a === b);

/**
 * Formulario para crear o editar un evento. Se monta en `portalTarget` (el panel de detalles);
 * el borrador se conserva aunque el panel se cierre o cambie de vista.
 */
export default function EventModal({
  open,
  onClose,
  event = null,
  characters = [],
  allEvents = [],
  eventConnections = [],
  nextOrderIndex = 1,
  onSave,
  onNavigateToEvent,
  loading = false,
  portalTarget = null,
  onDirtyChange,
  boardName = '',
}) {
  const confirm = useConfirm();
  const { currentThemeConfig } = useLoreTheme();
  const tagColorPalette = currentThemeConfig.palette.tagColors || [
    '#8c6d53',
    '#607d8b',
    '#558b2f',
    '#ad1457',
    '#e65100',
    '#4e342e',
  ];

  // Color con el que nacen los eventos nuevos: el elegido en preferencias o el primero del tema
  const { defaultEventColor, setDefaultEventColor } = useWorkspaceView();
  const newEventColor = defaultEventColor || tagColorPalette[0];

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [orderIndex, setOrderIndex] = useState(nextOrderIndex);
  const [importanceLevel, setImportanceLevel] = useState('medium');
  const [colorTag, setColorTag] = useState(newEventColor);
  const [selectedCharacterIds, setSelectedCharacterIds] = useState([]);
  const [characterPickerAnchor, setCharacterPickerAnchor] = useState(null);
  const characterFieldRef = useRef(null);
  const [createBackup, setCreateBackup] = useState(true);
  // Notas extras y versión anterior quedan plegadas hasta que se pidan
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Navigation slide tracking
  const [slideKey, setSlideKey] = useState('init');
  const [slideDirection, setSlideDirection] = useState('next');

  // Compute sequence rank / order index for each node based on DAG connections (matches TimelineCanvas and SidebarLore)
  const computedOrderMap = useEventOrder(allEvents, eventConnections);

  const currentCalculatedNumber = useMemo(() => {
    if (event && computedOrderMap && computedOrderMap.has(event.id)) {
      return computedOrderMap.get(event.id);
    }
    if (event && allEvents && allEvents.length > 0) {
      const idx = allEvents.findIndex((e) => e.id === event.id);
      if (idx !== -1) return idx + 1;
    }
    return Math.round(orderIndex || 1);
  }, [event, computedOrderMap, allEvents, orderIndex]);

  // Compute connected events from eventConnections
  const connectedEvents = useMemo(() => {
    if (!event || !allEvents.length || !eventConnections.length) return [];
    const result = [];
    for (const conn of eventConnections) {
      if (conn.source_event_id === event.id) {
        const targetEv = allEvents.find((e) => e.id === conn.target_event_id);
        if (targetEv) result.push({ direction: 'next', event: targetEv });
      } else if (conn.target_event_id === event.id) {
        const sourceEv = allEvents.find((e) => e.id === conn.source_event_id);
        if (sourceEv) result.push({ direction: 'prev', event: sourceEv });
      }
    }
    return result;
  }, [event, allEvents, eventConnections]);

  // ─── Sincronía con el evento y cambios sin guardar ───
  const currentValues = { title, summary, details, importanceLevel, colorTag, characterIds: selectedCharacterIds };
  const currentValuesRef = useRef(currentValues);
  currentValuesRef.current = currentValues;
  const baselineRef = useRef({ id: null, values: null });
  const setters = {
    title: setTitle,
    summary: setSummary,
    details: setDetails,
    importanceLevel: setImportanceLevel,
    colorTag: setColorTag,
    characterIds: setSelectedCharacterIds,
  };

  useEffect(() => {
    // Un evento existente sin color conserva el criterio anterior; solo los nuevos usan la preferencia
    const next = formValuesFrom(event, event ? tagColorPalette[0] : newEventColor);
    const id = event?.id || null;
    const baseline = baselineRef.current;
    if (id && baseline.values && baseline.id === id) {
      // El mismo evento cambió fuera del panel (carta del lienzo o carga del detalle):
      // se actualizan solo los campos que aquí no se han tocado
      Object.keys(next).forEach((key) => {
        if (sameValue(currentValuesRef.current[key], baseline.values[key])) setters[key](next[key]);
      });
    } else {
      Object.keys(next).forEach((key) => setters[key](next[key]));
      setCreateBackup(Boolean(event));
      setShowAdvanced(false);
    }
    setOrderIndex(event?.order_index ?? nextOrderIndex);
    baselineRef.current = { id, values: next };
    // Solo se vuelve a cargar si cambia el evento: crear otros en el lienzo no debe borrar el borrador
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event]);

  const baselineValues = baselineRef.current.values;
  const isDirty = Boolean(open && baselineValues)
    && Object.keys(baselineValues).some((key) => !sameValue(currentValues[key], baselineValues[key]));

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const handleNavigate = useCallback(async (targetEvent, direction) => {
    if (!targetEvent) return;
    if (isDirty) {
      const accepted = await confirm({
        title: 'Descartar cambios',
        description: 'La escena abierta tiene cambios sin guardar.',
        confirmText: 'Descartar',
        cancelText: 'Seguir editando',
        tone: 'danger',
      });
      if (!accepted) return;
    }
    const dir = direction === 'next' ? 'next' : 'prev';
    setSlideDirection(dir);
    setSlideKey(`${targetEvent.id}-${Date.now()}`);

    if (onNavigateToEvent) {
      onNavigateToEvent(targetEvent);
    }
  }, [isDirty, confirm, onNavigateToEvent]);

  const firstNext = connectedEvents.find((c) => c.direction === 'next')?.event;
  const firstPrev = connectedEvents.find((c) => c.direction === 'prev')?.event;

  const { handleTouchStart, handleTouchEnd } = useSwipeNavigation({
    enabled: connectedEvents.length > 0,
    onSwipeLeft: firstNext ? () => handleNavigate(firstNext, 'next') : undefined,
    onSwipeRight: firstPrev ? () => handleNavigate(firstPrev, 'prev') : undefined,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    await onSave({
      eventData: {
        title: title.trim().substring(0, APP_CONFIG.EVENT_TITLE_MAX_LENGTH),
        summary: summary.trim(),
        details: details.trim(),
        order_index: event?.order_index || 1.0,
        importance_level: importanceLevel,
        color_tag: colorTag,
      },
      characterIds: selectedCharacterIds,
      // Sin cambios no se gasta una de las copias disponibles
      createBackup: Boolean(event && createBackup && isDirty),
      backupNote: 'Antes de editar',
    });
  };

  const toggleCharacter = (charId) => {
    setSelectedCharacterIds((ids) => (ids.includes(charId) ? ids.filter((id) => id !== charId) : [...ids, charId]));
  };

  const isEditing = Boolean(event);

  if (!open || !portalTarget) return null;

  return createPortal(
    <EventPanelFrame
      title={isEditing ? 'Editar Evento' : 'Nuevo Evento'}
      subtitle={isEditing ? `Secuencia #${currentCalculatedNumber} en la línea temporal` : (boardName ? `En el tablero «${boardName}»` : 'Estructura la secuencia narrativa')}
      badge={(
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 34,
            height: 34,
            borderRadius: '9px',
            bgcolor: colorTag || 'primary.main',
            color: '#fff',
            flexShrink: 0,
            fontSize: '0.9rem',
            fontWeight: 800,
            transition: 'background-color 0.2s ease',
          }}
        >
          {currentCalculatedNumber}
        </Box>
      )}
      toolbar={isEditing && connectedEvents.length > 0 ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', px: 1.5, py: 0.8, borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}>
          <HeaderConnectionNav
            connectedEvents={connectedEvents}
            computedOrderMap={computedOrderMap}
            allEvents={allEvents}
            onNavigate={handleNavigate}
          />
        </Box>
      ) : null}
      onBack={onClose}
      onSubmit={handleSubmit}
      bodyProps={{ onTouchStart: handleTouchStart, onTouchEnd: handleTouchEnd }}
      footer={(
        <>
          <CustomButton variant="outlined" color="inherit" onClick={onClose} disabled={loading}>
            Cancelar
          </CustomButton>
          <CustomButton type="submit" loading={loading}>
            {isEditing ? 'Guardar Cambios' : 'Crear Evento'}
          </CustomButton>
        </>
      )}
    >
      <SlideContainer slideKey={slideKey} direction={slideDirection}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          {/* ─── 1. TÍTULO DEL EVENTO (Input Principal Destacado) ─── */}
          <TextField
            label="Título del Evento *"
            placeholder="Ej: La emboscada en el muelle, La revelación del pacto..."
            value={title}
            onChange={(e) => setTitle(e.target.value.substring(0, APP_CONFIG.EVENT_TITLE_MAX_LENGTH))}
            required
            fullWidth
            autoFocus
            InputProps={{
              sx: { fontSize: '1.05rem', fontWeight: 700, borderRadius: 2 },
            }}
            helperText={`${title.length}/${APP_CONFIG.EVENT_TITLE_MAX_LENGTH} caracteres`}
          />

          {/* ─── 2. RELEVANCIA Y COLOR DISTINTIVO ─── */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <TextField
              select
              label="Nivel de Relevancia"
              value={importanceLevel}
              onChange={(e) => setImportanceLevel(e.target.value)}
              fullWidth
              size="small"
              InputProps={{ sx: { borderRadius: 2 } }}
            >
              {EVENT_IMPORTANCE.map((imp) => (
                <MenuItem key={imp.value} value={imp.value}>
                  {imp.label}
                </MenuItem>
              ))}
            </TextField>
            <EventColorSelector
              value={colorTag}
              palette={tagColorPalette}
              defaultColor={defaultEventColor}
              onChange={setColorTag}
              onSetDefault={setDefaultEventColor}
            />
          </Box>

          {/* ─── 3. RESUMEN BREVE DEL SUCESO (Básico) ─── */}
          <TextField
            label="Resumen Breve del Suceso"
            placeholder="Síntesis de lo que ocurre en este hito de la historia…"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            multiline
            minRows={4}
            fullWidth
            InputProps={{
              sx: {
                borderRadius: 2,
                fontSize: '0.9rem',
                '& textarea': {
                  maxHeight: '16em',
                  overflowY: 'auto !important',
                },
              },
            }}
          />

          {/* Personajes: el campo abre el selector con buscador de las cartas de Tramas */}
          <FormControl ref={characterFieldRef} fullWidth size="small">
            <InputLabel id="event-characters-label">Personajes Involucrados</InputLabel>
            <Select
              labelId="event-characters-label"
              multiple
              open={false}
              onOpen={() => setCharacterPickerAnchor(characterFieldRef.current)}
              SelectDisplayProps={{ 'aria-haspopup': 'dialog' }}
              value={selectedCharacterIds}
              input={<OutlinedInput label="Personajes Involucrados" sx={{ borderRadius: 2 }} />}
              renderValue={(selected) => (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {selected.map((charId) => {
                    const char = characters.find((c) => c.id === charId);
                    return (
                      <Chip
                        key={charId}
                        size="small"
                        avatar={<Avatar src={char?.avatar_url} sx={{ bgcolor: char?.color_tag, ...characterAvatarSx(char?.color_tag, 1) }}>{char?.name?.charAt(0)}</Avatar>}
                        label={char ? char.name : charId}
                        sx={{ height: 24, fontSize: '0.74rem', fontWeight: 600, bgcolor: 'custom.sidebar' }}
                      />
                    );
                  })}
                </Box>
              )}
            />
          </FormControl>
          <CharacterPicker
            anchorEl={characterPickerAnchor}
            onClose={() => setCharacterPickerAnchor(null)}
            characters={characters}
            selectedIds={selectedCharacterIds}
            onSelect={toggleCharacter}
            title="Personajes Involucrados"
          />

          {/* ─── Opciones avanzadas: notas extras y versión anterior ─── */}
          <Box sx={{ borderTop: 1, borderBottom: 1, borderColor: 'divider' }}>
            <ButtonBase
              type="button"
              aria-expanded={showAdvanced}
              onClick={() => setShowAdvanced((value) => !value)}
              sx={{ width: '100%', display: 'flex', alignItems: 'center', gap: 1, py: 1.5, px: 0.5, textAlign: 'left', borderRadius: 1, '&:hover': { bgcolor: 'action.hover' } }}
            >
              <Typography component="span" sx={{ flexGrow: 1, fontSize: '0.88rem', fontWeight: 700 }}>
                Opciones avanzadas
              </Typography>
              <Typography component="span" variant="caption" color="text.secondary">
                {isEditing ? (createBackup ? 'Podrás volver atrás' : 'Sin volver atrás') : 'Notas extras'}
              </Typography>
              <ExpandMoreIcon
                sx={{ fontSize: 20, color: 'text.secondary', transform: showAdvanced ? 'rotate(180deg)' : 'none', transition: 'transform 0.22s ease' }}
              />
            </ButtonBase>

            <Collapse in={showAdvanced} timeout={220} unmountOnExit>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1, pb: 2 }}>
                {/* Notas extras (campo `details`) */}
                <TextField
                  label="Notas extras"
                  placeholder="Consecuencias, diálogos clave, secretos revelados, notas privadas…"
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  multiline
                  minRows={4}
                  fullWidth
                  size="small"
                  InputProps={{
                    sx: {
                      borderRadius: 2,
                      fontSize: '0.9rem',
                      '& textarea': {
                        maxHeight: '16em',
                        overflowY: 'auto !important',
                      },
                    },
                  }}
                />

                {/* Versioning / Backup options when editing */}
                {isEditing && (
                  <Box>
                    <FormControlLabel
                      control={(
                        <Switch
                          checked={createBackup}
                          onChange={(e) => setCreateBackup(e.target.checked)}
                          color="primary"
                          size="small"
                        />
                      )}
                      label={(
                        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: 0.6 }}>
                          <BookmarkBorderIcon sx={{ fontSize: 16 }} color="primary" /> Permitir volver a la versión anterior
                        </Typography>
                      )}
                    />
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', ml: 5, lineHeight: 1.6 }}>
                      {createBackup
                        ? `Al guardar, se conserva cómo está el evento ahora. Lo recuperas desde Historial. Se guardan las ${APP_CONFIG.MAX_EVENT_VERSIONS} últimas versiones; no se crea un evento nuevo.`
                        : 'Tus cambios reemplazarán la versión actual y no podrás recuperarla.'}
                    </Typography>
                  </Box>
                )}
              </Box>
            </Collapse>
          </Box>
        </Box>
      </SlideContainer>
    </EventPanelFrame>,
    portalTarget
  );
}
