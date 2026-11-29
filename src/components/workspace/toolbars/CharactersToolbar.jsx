import React, { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  FormControl,
  IconButton,
  InputAdornment,
  Menu,
  MenuItem,
  Popover,
  Select,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import FilterListIcon from '@mui/icons-material/FilterList';
import SortByAlphaIcon from '@mui/icons-material/SortByAlpha';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import PsychologyOutlinedIcon from '@mui/icons-material/PsychologyOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import GridViewIcon from '@mui/icons-material/GridView';
import ViewModuleIcon from '@mui/icons-material/ViewModule';
import ViewComfyIcon from '@mui/icons-material/ViewComfy';
import ViewAgendaIcon from '@mui/icons-material/ViewAgenda';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import FolderIcon from '@mui/icons-material/Folder';
import TuneIcon from '@mui/icons-material/Tune';

import { useWorkspaceView } from '../../../context/WorkspaceViewContext';
import { DEFAULT_ENTITY_COLOR } from '../../../constants/constants';
import IconAction from '../../common/IconAction';

const SCOPES = [
  { label: 'Locales', value: 0, countKey: 'local' },
  { label: 'Globales', value: 1, countKey: 'global' },
  { label: 'Todos', value: 2, countKey: 'all' },
];

const VIEW_MODES = [
  { value: 'gallery', label: 'Mosaico (galería de retratos)', Icon: GridViewIcon },
  { value: 'compact', label: 'Vista compacta', Icon: ViewModuleIcon },
  { value: 'medium', label: 'Vista media', Icon: ViewComfyIcon },
  { value: 'detailed', label: 'Vista detallada', Icon: ViewAgendaIcon },
];

const selectSx = {
  borderRadius: 1.8,
  fontSize: '0.8rem',
  fontWeight: 600,
  height: 36,
  '& .MuiSelect-select': { py: 0 },
};

const filterLabelSx = { display: 'block', mb: 0.75, fontSize: '0.75rem', fontWeight: 600, color: 'text.secondary' };

const toggleSx = (active) => ({
  border: 1,
  borderColor: active ? 'primary.main' : 'divider',
  bgcolor: active ? 'action.selected' : 'background.paper',
  color: active ? 'primary.main' : 'text.secondary',
  borderRadius: 1.8,
  p: 0.5,
  height: 34,
  width: 34,
});

const toolbarBtnSx = {
  height: 34,
  py: 0,
  px: 1.4,
  fontSize: '0.8rem',
  fontWeight: 700,
  textTransform: 'none',
  borderRadius: 1.8,
  borderColor: 'divider',
  bgcolor: 'background.paper',
  color: 'text.primary',
  whiteSpace: 'nowrap',
};

const segmentedSx = {
  display: 'flex',
  alignItems: 'center',
  gap: 0.25,
  p: '3px',
  height: 34,
  bgcolor: 'background.paper',
  borderRadius: 1.8,
  border: 1,
  borderColor: 'divider',
};

/**
 * CharactersToolbar — Controles contextuales de la vista de Personajes.
 * Se renderiza en el piso 2 del WorkspaceNavbar (o dentro de la vista si no hay navbar).
 * Los datos (tags, roles, conteos) y los modales los registra CharactersWorkspaceView vía contexto.
 */
export default function CharactersToolbar() {
  const {
    charactersSearch,
    setCharactersSearch,
    charactersRoleFilter,
    setCharactersRoleFilter,
    charactersScope,
    setCharactersScope,
    charactersTag,
    setCharactersTag,
    charactersSort,
    setCharactersSort,
    charactersViewMode,
    setCharactersViewMode,
    charactersShowDescriptions,
    setCharactersShowDescriptions,
    charactersGroupByRole,
    setCharactersGroupByRole,
    charactersColorCards,
    setCharactersColorCards,
    charactersToolbar,
    hasWorkspaceNavbar,
  } = useWorkspaceView();

  const {
    counts = { local: 0, global: 0, all: 0, shown: 0 },
    tags = [],
    roles = [],
    archetypesCount = 0,
    activeFolder = null,
    onClearFolder,
    onOpenArchetypes,
    onOpenTags,
    onOpenExport,
  } = charactersToolbar || {};

  const [filtersAnchor, setFiltersAnchor] = useState(null);
  const [manageAnchor, setManageAnchor] = useState(null);

  // El orden no cuenta: no oculta personajes
  const activeFilters = (charactersTag !== 'all' ? 1 : 0) + (charactersRoleFilter !== 'all' ? 1 : 0);

  const runManageAction = (action) => {
    setManageAnchor(null);
    action?.();
  };

  return (
    <>
      {/* ── Izquierda: búsqueda, ámbito, filtros y carpeta activa ── */}
      <Box className="wb-group" sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <TextField
          className="wb-search"
          size="small"
          placeholder="Buscar personaje o etiqueta…"
          value={charactersSearch}
          onChange={(e) => setCharactersSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
              </InputAdornment>
            ),
            endAdornment: charactersSearch ? (
              <InputAdornment position="end">
                <IconAction label="Limpiar búsqueda" size="small" onClick={() => setCharactersSearch('')} sx={{ p: 0.2 }}>
                  <ClearIcon sx={{ fontSize: 14 }} />
                </IconAction>
              </InputAdornment>
            ) : null,
          }}
          sx={{
            width: { xs: 160, sm: 220 },
            '& .MuiInputBase-root': { height: 34, fontSize: '0.82rem', bgcolor: 'background.paper', borderRadius: 1.8 },
          }}
        />

        {/* Ámbito: Locales / Globales / Todos (con conteo) */}
        <Box sx={segmentedSx}>
          {SCOPES.map((s) => {
            const active = charactersScope === s.value;
            return (
              <Button
                key={s.value}
                size="small"
                aria-pressed={active}
                onClick={() => setCharactersScope(s.value)}
                sx={{
                  py: 0,
                  px: 1.2,
                  height: '100%',
                  fontSize: '0.76rem',
                  fontWeight: active ? 700 : 600,
                  textTransform: 'none',
                  minWidth: 0,
                  borderRadius: 1.2,
                  bgcolor: active ? 'primary.main' : 'transparent',
                  color: active ? 'primary.contrastText' : 'text.secondary',
                  '&:hover': { bgcolor: active ? 'primary.dark' : 'action.hover' },
                }}
              >
                <span>
                  {s.label}
                  <span className="wb-l2-hide">{` (${counts[s.countKey] ?? 0})`}</span>
                </span>
              </Button>
            );
          })}
        </Box>

        <Button
          variant="outlined"
          color="inherit"
          startIcon={<FilterListIcon sx={{ fontSize: 18 }} />}
          onClick={(e) => setFiltersAnchor(e.currentTarget)}
          aria-haspopup="dialog"
          aria-expanded={Boolean(filtersAnchor)}
          aria-label="Filtros"
          sx={toolbarBtnSx}
        >
          <span className="wb-l3-hide">Filtros</span>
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
          anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
          transformOrigin={{ vertical: 'top', horizontal: 'left' }}
          PaperProps={{
            role: 'dialog',
            'aria-label': 'Filtros de personajes',
            sx: { mt: 0.8, p: 2, width: 300, maxWidth: 'calc(100vw - 32px)', borderRadius: 2.5, display: 'flex', flexDirection: 'column', gap: 1.8 },
          }}
        >
          {/* Etiqueta */}
          <Box>
            <Typography variant="caption" sx={filterLabelSx}>Etiqueta</Typography>
            <FormControl size="small" fullWidth>
              <Select
                value={charactersTag}
                onChange={(e) => setCharactersTag(e.target.value)}
                SelectDisplayProps={{ 'aria-label': 'Filtrar por etiqueta' }}
                startAdornment={<LocalOfferOutlinedIcon sx={{ fontSize: 16, mr: 0.5, color: 'text.secondary' }} />}
                sx={selectSx}
              >
                <MenuItem value="all">Todas las etiquetas</MenuItem>
                {tags.map((tag) => (
                  <MenuItem key={tag.id} value={tag.id}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: tag.color || DEFAULT_ENTITY_COLOR }} />
                      {tag.name}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          {/* Rol / arquetipo */}
          <Box>
            <Typography variant="caption" sx={filterLabelSx}>Rol</Typography>
            <FormControl size="small" fullWidth>
              <Select
                value={charactersRoleFilter}
                onChange={(e) => setCharactersRoleFilter(e.target.value)}
                SelectDisplayProps={{ 'aria-label': 'Filtrar por rol' }}
                startAdornment={<FilterListIcon sx={{ fontSize: 16, mr: 0.5, color: 'text.secondary' }} />}
                sx={selectSx}
              >
                <MenuItem value="all">Todos los roles</MenuItem>
                {roles.map((role) => (
                  <MenuItem key={role} value={role}>
                    {role}
                  </MenuItem>
                ))}
                <MenuItem value="Sin rol">Sin rol</MenuItem>
              </Select>
            </FormControl>
          </Box>

          {/* Orden */}
          <Box>
            <Typography variant="caption" sx={filterLabelSx}>Orden</Typography>
            <FormControl size="small" fullWidth>
              <Select
                value={charactersSort}
                onChange={(e) => setCharactersSort(e.target.value)}
                SelectDisplayProps={{ 'aria-label': 'Ordenar personajes' }}
                startAdornment={<SortByAlphaIcon sx={{ fontSize: 16, mr: 0.5, color: 'text.secondary' }} />}
                sx={selectSx}
              >
                <MenuItem value="name-asc">Nombre A-Z</MenuItem>
                <MenuItem value="name-desc">Nombre Z-A</MenuItem>
                <MenuItem value="recent">Más recientes</MenuItem>
                <MenuItem value="has-image">Con imagen primero</MenuItem>
                <MenuItem value="special">Especiales primero</MenuItem>
                <MenuItem value="vital">Estado Vital</MenuItem>
                <MenuItem value="life-stage">Etapa de Vida</MenuItem>
                <MenuItem value="alignment">Alineamiento</MenuItem>
                <MenuItem value="gender">Género</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </Popover>

        {/* Carpeta activa: en páginas sueltas ya la muestra el encabezado de la vista */}
        {hasWorkspaceNavbar && activeFolder && (
          <Chip
            className="wb-truncate"
            icon={<FolderIcon sx={{ fontSize: '14px !important', color: `${activeFolder.color} !important` }} />}
            label={`Carpeta: ${activeFolder.name}`}
            onDelete={onClearFolder}
            sx={{ height: 34, fontWeight: 700, fontSize: '0.78rem', borderRadius: 1.8, bgcolor: 'background.paper', border: '1px solid', borderColor: activeFolder.color || 'divider' }}
          />
        )}
      </Box>

      {/* ── Derecha: total, vista y gestión ── */}
      <Box className="wb-group" sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto', flexWrap: 'wrap' }}>
        <Typography className="wb-l1-hide" variant="caption" sx={{ fontSize: '0.8rem', color: 'text.secondary', whiteSpace: 'nowrap' }}>
          {counts.shown} mostrados
        </Typography>

        <Box role="group" aria-label="Modo de vista" sx={segmentedSx}>
          {VIEW_MODES.map(({ value, label, Icon }) => {
            const active = charactersViewMode === value;
            return (
              <Tooltip key={value} title={label}>
                <IconButton
                  size="small"
                  aria-pressed={active}
                  onClick={() => setCharactersViewMode(value)}
                  sx={{
                    width: 30,
                    height: '100%',
                    borderRadius: 1.2,
                    bgcolor: active ? 'primary.main' : 'transparent',
                    color: active ? 'primary.contrastText' : 'text.secondary',
                    '&:hover': { bgcolor: active ? 'primary.dark' : 'action.hover' },
                  }}
                >
                  <Icon sx={{ fontSize: 17 }} />
                </IconButton>
              </Tooltip>
            );
          })}
        </Box>

        <Tooltip title={charactersShowDescriptions ? 'Ocultar descripciones' : 'Mostrar descripciones'}>
          <IconButton size="small" onClick={() => setCharactersShowDescriptions(!charactersShowDescriptions)} sx={toggleSx(!charactersShowDescriptions)}>
            <DescriptionOutlinedIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Tooltip>

        <Tooltip title={charactersColorCards ? 'Tarjetas neutras (solo acento de color)' : 'Tarjetas con color de fondo'}>
          <IconButton size="small" onClick={() => setCharactersColorCards(!charactersColorCards)} sx={toggleSx(charactersColorCards)}>
            <PaletteOutlinedIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Tooltip>

        <Tooltip title={charactersGroupByRole ? 'Desagrupar secciones' : 'Agrupar secciones'}>
          <IconButton size="small" onClick={() => setCharactersGroupByRole(!charactersGroupByRole)} sx={toggleSx(charactersGroupByRole)}>
            <AccountTreeOutlinedIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Tooltip>

        <Button
          variant="outlined"
          color="inherit"
          startIcon={<TuneIcon sx={{ fontSize: 17 }} />}
          endIcon={<KeyboardArrowDownIcon sx={{ fontSize: 18 }} />}
          onClick={(e) => setManageAnchor(e.currentTarget)}
          aria-haspopup="menu"
          aria-expanded={Boolean(manageAnchor)}
          aria-label="Gestionar"
          sx={toolbarBtnSx}
        >
          <span className="wb-l2-hide">Gestionar</span>
        </Button>

        <Menu
          anchorEl={manageAnchor}
          open={Boolean(manageAnchor)}
          onClose={() => setManageAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          PaperProps={{ sx: { minWidth: 200, borderRadius: 2 } }}
        >
          <MenuItem onClick={() => runManageAction(onOpenArchetypes)} sx={{ gap: 1.2, fontSize: '0.85rem' }}>
            <PsychologyOutlinedIcon fontSize="small" />
            Arquetipos ({archetypesCount})
          </MenuItem>
          <MenuItem onClick={() => runManageAction(onOpenTags)} sx={{ gap: 1.2, fontSize: '0.85rem' }}>
            <LocalOfferOutlinedIcon fontSize="small" />
            Etiquetas ({tags.length})
          </MenuItem>
          <MenuItem onClick={() => runManageAction(onOpenExport)} sx={{ gap: 1.2, fontSize: '0.85rem' }}>
            <FileDownloadOutlinedIcon fontSize="small" />
            Exportar
          </MenuItem>
        </Menu>
      </Box>
    </>
  );
}
