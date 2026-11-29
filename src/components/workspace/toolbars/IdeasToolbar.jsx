import React, { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Divider,
  FormControl,
  FormControlLabel,
  InputAdornment,
  MenuItem,
  Popover,
  Select,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import SortIcon from '@mui/icons-material/Sort';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import FilterListIcon from '@mui/icons-material/FilterList';
import PublicIcon from '@mui/icons-material/Public';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';

import { useWorkspaceView } from '../../../context/WorkspaceViewContext';
import { useQuickNotes, NOTE_STATUSES, NOTE_SORT_OPTIONS } from '../../../context/QuickNotesContext';
import { useStory } from '../../../context/StoryContext';
import IconAction from '../../common/IconAction';

const VIEW_MODES = [
  { value: 'grid', label: 'Muro' },
  { value: 'kanban', label: 'Tablero' },
];

const filterSelectSx = { borderRadius: 1.8, fontSize: '0.8rem', fontWeight: 600, height: 36, '& .MuiSelect-select': { py: 0 } };
const filterLabelSx = { display: 'block', mb: 0.75, fontSize: '0.75rem', fontWeight: 600, color: 'text.secondary' };

/**
 * IdeasToolbar — Controles contextuales de la Pizarra de Ideas: búsqueda, filtros (en un panel) y vista.
 * Estado (estado de nota, historia, búsqueda, modo de vista) vive en WorkspaceViewContext.
 */
export default function IdeasToolbar() {
  const {
    ideasSearch,
    setIdeasSearch,
    ideasStatus,
    setIdeasStatus,
    ideasStoryFilter,
    setIdeasStoryFilter,
    ideasViewMode,
    setIdeasViewMode,
  } = useWorkspaceView();
  const {
    notes = [],
    totalCount,
    noteSort,
    setNoteSort,
    setShowAll,
    loadsAll,
    loadsAllForced,
    sortRequiresAll,
    scopeFilter,
  } = useQuickNotes();
  const { stories = [], activeStoryId } = useStory();
  const [filtersAnchor, setFiltersAnchor] = useState(null);

  // Filtros que se apartan de lo predeterminado (todos los estados de la historia activa)
  const activeFilters =
    (ideasStatus !== 'all' ? 1 : 0) + (ideasStoryFilter !== (activeStoryId ?? 'all') ? 1 : 0);

  // Solo se muestran contadores de las ideas que están cargadas
  const countLabel = (filter, count) => {
    const isLoaded =
      scopeFilter === 'all' ||
      (scopeFilter === 'global' && filter === 'global') ||
      (scopeFilter === 'story' && filter === activeStoryId);
    return isLoaded ? ` (${count})` : '';
  };

  // Conteos por estado dentro de la historia seleccionada
  const scoped =
    ideasStoryFilter === 'global'
      ? notes.filter((n) => !n.story_id)
      : ideasStoryFilter !== 'all'
      ? notes.filter((n) => n.story_id === ideasStoryFilter)
      : notes;

  const statusChips = [{ value: 'all', label: 'Todas', count: scoped.length }].concat(
    NOTE_STATUSES.map((st) => ({
      value: st.value,
      label: st.label,
      count: scoped.filter((n) => n.status === st.value).length,
    }))
  );

  return (
    <Box className="wb-group" sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto', flexWrap: 'wrap' }}>
      <TextField
        className="wb-search"
        size="small"
        placeholder="Buscar en ideas…"
        value={ideasSearch}
        onChange={(e) => setIdeasSearch(e.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
            </InputAdornment>
          ),
          endAdornment: ideasSearch ? (
            <InputAdornment position="end">
              <IconAction label="Limpiar búsqueda" size="small" onClick={() => setIdeasSearch('')} sx={{ p: 0.2 }}>
                <ClearIcon sx={{ fontSize: 14 }} />
              </IconAction>
            </InputAdornment>
          ) : null,
        }}
        sx={{
          width: { xs: 140, sm: 200 },
          '& .MuiInputBase-root': { height: 40, fontSize: '0.82rem', bgcolor: 'background.paper', borderRadius: 2 },
        }}
      />

      <Button
        variant="outlined"
        color="inherit"
        startIcon={<FilterListIcon sx={{ fontSize: 18 }} />}
        onClick={(e) => setFiltersAnchor(e.currentTarget)}
        aria-haspopup="dialog"
        aria-expanded={Boolean(filtersAnchor)}
        sx={{ height: 40, px: 1.5, fontSize: '0.85rem', borderRadius: 2, borderColor: 'divider', bgcolor: 'background.paper' }}
      >
        Filtros
        {activeFilters > 0 && (
          <Box
            component="span"
            sx={{ ml: 0.8, minWidth: 20, borderRadius: '10px', fontSize: '0.72rem', lineHeight: '20px', bgcolor: 'primary.main', color: 'primary.contrastText' }}
          >
            {activeFilters}
          </Box>
        )}
      </Button>

      <Popover
        anchorEl={filtersAnchor}
        open={Boolean(filtersAnchor)}
        onClose={() => setFiltersAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{
          role: 'dialog',
          'aria-label': 'Filtros de ideas',
          sx: { mt: 0.8, p: 2, width: 340, maxWidth: 'calc(100vw - 32px)', borderRadius: 2.5, display: 'flex', flexDirection: 'column', gap: 1.8 },
        }}
      >
        <Box>
          <Typography variant="caption" sx={filterLabelSx}>Estado</Typography>
          <Box sx={{ display: 'flex', gap: 0.6, flexWrap: 'wrap' }}>
            {statusChips.map((st) => (
              <Chip
                key={st.value}
                size="small"
                label={`${st.label} (${st.count})`}
                clickable
                color={ideasStatus === st.value ? 'primary' : 'default'}
                onClick={() => setIdeasStatus(st.value)}
                sx={{ height: 28, fontSize: '0.75rem', fontWeight: ideasStatus === st.value ? 800 : 500 }}
              />
            ))}
          </Box>
        </Box>

        <Box>
          <Typography variant="caption" sx={filterLabelSx}>Historia</Typography>
          <FormControl size="small" fullWidth>
            <Select
              value={ideasStoryFilter}
              onChange={(e) => setIdeasStoryFilter(e.target.value)}
              SelectDisplayProps={{ 'aria-label': 'Filtrar por historia' }}
              sx={filterSelectSx}
            >
              <MenuItem value="all">Todas las historias{countLabel('all', notes.length)}</MenuItem>
              <MenuItem value="global">
                <PublicIcon fontSize="small" sx={{ mr: 1 }} /> Globales{countLabel('global', notes.filter((n) => !n.story_id).length)}
              </MenuItem>
              {stories.map((s) => (
                <MenuItem key={s.id} value={s.id}>
                  <BookmarkBorderIcon fontSize="small" sx={{ mr: 1 }} /> {s.title}{countLabel(s.id, notes.filter((n) => n.story_id === s.id).length)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        <Box>
          <Typography variant="caption" sx={filterLabelSx}>Orden</Typography>
          <FormControl size="small" fullWidth>
            <Select
              value={noteSort}
              onChange={(e) => setNoteSort(e.target.value)}
              SelectDisplayProps={{ 'aria-label': 'Ordenar ideas' }}
              startAdornment={<SortIcon sx={{ fontSize: 16, mr: 0.5, color: 'text.secondary' }} />}
              sx={filterSelectSx}
            >
              {NOTE_SORT_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value} sx={{ fontSize: '0.8rem' }}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        <Divider />

        <Tooltip
          title={
            sortRequiresAll
              ? 'Este orden necesita todas las ideas cargadas'
              : loadsAllForced
              ? 'Para ver este filtro se cargan todas las ideas'
              : 'Cargar todas las ideas en lugar de solo la primera página'
          }
        >
          <FormControlLabel
            control={
              <Switch
                size="small"
                color="secondary"
                checked={Boolean(loadsAll)}
                disabled={loadsAllForced}
                onChange={(e) => setShowAll(e.target.checked)}
              />
            }
            label={
              <Typography variant="caption" sx={{ fontSize: '0.78rem', fontWeight: 600, color: 'text.secondary', whiteSpace: 'nowrap' }}>
                Cargar todas ({totalCount})
              </Typography>
            }
            sx={{ m: 0, gap: 0.8 }}
          />
        </Tooltip>
      </Popover>

      <Box
        role="group"
        aria-label="Modo de vista"
        sx={{ display: 'flex', gap: 0.25, p: '3px', height: 40, borderRadius: 2, bgcolor: 'action.selected' }}
      >
        {VIEW_MODES.map(({ value, label }) => {
          const active = ideasViewMode === value;
          return (
            <Button
              key={value}
              color="inherit"
              aria-pressed={active}
              onClick={() => setIdeasViewMode(value)}
              sx={{
                minWidth: 0,
                py: 0,
                px: 1.6,
                fontSize: '0.8rem',
                fontWeight: active ? 700 : 600,
                borderRadius: 1.6,
                color: active ? 'text.primary' : 'text.secondary',
                bgcolor: active ? 'background.paper' : 'transparent',
                boxShadow: active ? '0 1px 3px rgba(0,0,0,0.14)' : 'none',
                '&:hover': { bgcolor: active ? 'background.paper' : 'action.hover' },
              }}
            >
              {label}
            </Button>
          );
        })}
      </Box>
    </Box>
  );
}
