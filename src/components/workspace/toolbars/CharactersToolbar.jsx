import React, { useState } from 'react';
import {
  Box,
  Button,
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
  Divider,
  useMediaQuery,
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
import { useTranslations } from 'next-intl';

import { useWorkspaceView } from '../../../context/WorkspaceViewContext';
import { DEFAULT_ENTITY_COLOR } from '../../../constants/constants';
import { getMainFolder, nestUnderMainFolder } from '../../../utils/characterFolders';
import IconAction from '../../common/IconAction';
import { useListLabel } from '../../../i18n/lists';

const SCOPES = [
  { value: 0, countKey: 'local' },
  { value: 1, countKey: 'global' },
  { value: 2, countKey: 'all' },
];

const VIEW_MODES = [
  { value: 'gallery', Icon: GridViewIcon },
  { value: 'compact', Icon: ViewModuleIcon },
  { value: 'medium', Icon: ViewComfyIcon },
  { value: 'detailed', Icon: ViewAgendaIcon },
];

const selectSx = {
  borderRadius: 1.8,
  fontSize: '0.8rem',
  fontWeight: 600,
  height: 36,
  '& .MuiSelect-select': { py: 0 },
};

const filterLabelSx = { display: 'block', mb: 0.75, fontSize: '0.75rem', fontWeight: 600, color: 'text.secondary' };

// Carpetas en el orden del árbol de la barra lateral, con su nivel para la sangría
const inTreeOrder = (folders, parentId = null, level = 0) =>
  folders
    .filter((folder) => (folder.parent_folder_id || null) === parentId)
    .flatMap((folder) => [{ ...folder, level }, ...inTreeOrder(folders, folder.id, level + 1)]);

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
  const t = useTranslations('charactersToolbar');
  const tCommon = useTranslations('common');
  const listText = useListLabel();
  const {
    charactersSearch,
    setCharactersSearch,
    charactersRoleFilter,
    setCharactersRoleFilter,
    charactersScope,
    setCharactersScope,
    charactersTag,
    setCharactersTag,
    charactersFolder,
    setCharactersFolder,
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
  } = useWorkspaceView();

  const {
    counts = { local: 0, global: 0, all: 0, shown: 0 },
    tags = [],
    roles = [],
    folders = [],
    archetypesCount = 0,
    onOpenArchetypes,
    onOpenTags,
    onOpenExport,
  } = charactersToolbar || {};

  const [filtersAnchor, setFiltersAnchor] = useState(null);
  const [manageAnchor, setManageAnchor] = useState(null);

  // El orden no cuenta: no oculta personajes
  const activeFilters = (charactersFolder !== 'all' ? 1 : 0) + (charactersTag !== 'all' ? 1 : 0) + (charactersRoleFilter !== 'all' ? 1 : 0);

  // La carpeta se puede elegir aquí o en la barra lateral. La Principal es la raíz y equivale a
  // «Todas las carpetas», así que se listan las que cuelgan de ella
  const folderOptions = inTreeOrder(nestUnderMainFolder(folders), getMainFolder(folders)?.id ?? null);
  const selectedFolder = folderOptions.find((folder) => folder.id === charactersFolder) || null;
  const selectFolder = (folderId) => {
    if (folderId !== 'all') setCharactersScope(2); // la carpeta se ve completa: locales y globales
    setCharactersFolder(folderId);
  };

  const runManageAction = (action) => {
    setManageAnchor(null);
    action?.();
  };

  // En el teléfono la barra son dos filas fijas: búsqueda y ámbito arriba; filtros, vista y «Gestionar»
  // abajo. Los interruptores de las cartas pasan dentro de ese menú.
  const isMobile = useMediaQuery((theme) => theme.breakpoints.down('sm'));
  const rowSx = isMobile ? { width: '100%', flexWrap: 'nowrap', minWidth: 0 } : { flexWrap: 'wrap' };

  const cardToggles = [
    {
      key: 'descriptions',
      label: charactersShowDescriptions ? t('hideDescriptions') : t('showDescriptions'),
      Icon: DescriptionOutlinedIcon,
      active: !charactersShowDescriptions,
      toggle: () => setCharactersShowDescriptions(!charactersShowDescriptions),
    },
    {
      key: 'color',
      label: charactersColorCards ? t('neutralCards') : t('colorCards'),
      Icon: PaletteOutlinedIcon,
      active: charactersColorCards,
      toggle: () => setCharactersColorCards(!charactersColorCards),
    },
    {
      key: 'group',
      label: charactersGroupByRole ? t('ungroup') : t('group'),
      Icon: AccountTreeOutlinedIcon,
      active: charactersGroupByRole,
      toggle: () => setCharactersGroupByRole(!charactersGroupByRole),
    },
  ];

  const filtersButton = (
    <Button
      variant="outlined"
      color="inherit"
      startIcon={<FilterListIcon sx={{ fontSize: 18 }} />}
      onClick={(e) => setFiltersAnchor(e.currentTarget)}
      aria-haspopup="dialog"
      aria-expanded={Boolean(filtersAnchor)}
      aria-label={t('filters')}
      sx={{ ...toolbarBtnSx, ...(isMobile && { minWidth: 0, flexShrink: 0, px: 1, '& .MuiButton-startIcon': { mx: 0 } }) }}
    >
      {!isMobile && <span className="wb-l3-hide">{t('filters')}</span>}
      {activeFilters > 0 && (
        <Box
          component="span"
          sx={{ ml: 0.8, minWidth: 20, borderRadius: '10px', fontSize: '0.72rem', lineHeight: '20px', bgcolor: 'primary.main', color: 'primary.contrastText' }}
        >
          {activeFilters}
        </Box>
      )}
    </Button>
  );

  return (
    <>
      {/* ── Izquierda: búsqueda, ámbito y filtros ── */}
      <Box className="wb-group" sx={{ display: 'flex', alignItems: 'center', gap: 1, ...rowSx }}>
        <TextField
          className="wb-search"
          size="small"
          placeholder={t('searchPlaceholder')}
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
                <IconAction label={tCommon('clearSearch')} size="small" onClick={() => setCharactersSearch('')} sx={{ p: 0.2 }}>
                  <ClearIcon sx={{ fontSize: 14 }} />
                </IconAction>
              </InputAdornment>
            ) : null,
          }}
          sx={{
            width: { sm: 220 },
            ...(isMobile && { flex: 1, minWidth: 0 }),
            '& .MuiInputBase-root': { height: 34, fontSize: '0.82rem', bgcolor: 'background.paper', borderRadius: 1.8 },
          }}
        />

        {/* Ámbito: Locales / Globales / Todos (con conteo) */}
        <Box sx={{ ...segmentedSx, flexShrink: 0 }}>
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
                  {t(s.countKey)}
                  <span className="wb-l2-hide">{` (${counts[s.countKey] ?? 0})`}</span>
                </span>
              </Button>
            );
          })}
        </Box>

        {!isMobile && filtersButton}

        <Popover
          anchorEl={filtersAnchor}
          open={Boolean(filtersAnchor)}
          onClose={() => setFiltersAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
          transformOrigin={{ vertical: 'top', horizontal: 'left' }}
          PaperProps={{
            role: 'dialog',
            'aria-label': t('filtersDialog'),
            sx: { mt: 0.8, p: 2, width: 300, maxWidth: 'calc(100vw - 32px)', borderRadius: 2.5, display: 'flex', flexDirection: 'column', gap: 1.8 },
          }}
        >
          {/* Carpeta */}
          <Box>
            <Typography variant="caption" sx={filterLabelSx}>{t('folder')}</Typography>
            <FormControl size="small" fullWidth>
              <Select
                value={selectedFolder ? selectedFolder.id : 'all'}
                onChange={(e) => selectFolder(e.target.value)}
                SelectDisplayProps={{ 'aria-label': t('filterByFolder') }}
                startAdornment={<FolderIcon sx={{ fontSize: 16, mr: 0.5, color: selectedFolder?.color || 'text.secondary' }} />}
                sx={selectSx}
              >
                <MenuItem value="all">{t('allFolders')}</MenuItem>
                {folderOptions.map((folder) => (
                  <MenuItem key={folder.id} value={folder.id} sx={{ pl: 2 + folder.level * 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: folder.color || DEFAULT_ENTITY_COLOR }} />
                      {listText('folder', folder.name)}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          {/* Etiqueta */}
          <Box>
            <Typography variant="caption" sx={filterLabelSx}>{t('tag')}</Typography>
            <FormControl size="small" fullWidth>
              <Select
                value={charactersTag}
                onChange={(e) => setCharactersTag(e.target.value)}
                SelectDisplayProps={{ 'aria-label': t('filterByTag') }}
                startAdornment={<LocalOfferOutlinedIcon sx={{ fontSize: 16, mr: 0.5, color: 'text.secondary' }} />}
                sx={selectSx}
              >
                <MenuItem value="all">{t('allTags')}</MenuItem>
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
            <Typography variant="caption" sx={filterLabelSx}>{t('role')}</Typography>
            <FormControl size="small" fullWidth>
              <Select
                value={charactersRoleFilter}
                onChange={(e) => setCharactersRoleFilter(e.target.value)}
                SelectDisplayProps={{ 'aria-label': t('filterByRole') }}
                startAdornment={<FilterListIcon sx={{ fontSize: 16, mr: 0.5, color: 'text.secondary' }} />}
                sx={selectSx}
              >
                <MenuItem value="all">{t('allRoles')}</MenuItem>
                {roles.map((role) => (
                  <MenuItem key={role} value={role}>
                    {listText('role', role)}
                  </MenuItem>
                ))}
                <MenuItem value="Sin rol">{t('noRole')}</MenuItem>
              </Select>
            </FormControl>
          </Box>

          {/* Orden */}
          <Box>
            <Typography variant="caption" sx={filterLabelSx}>{t('order')}</Typography>
            <FormControl size="small" fullWidth>
              <Select
                value={charactersSort}
                onChange={(e) => setCharactersSort(e.target.value)}
                SelectDisplayProps={{ 'aria-label': t('sortCharacters') }}
                startAdornment={<SortByAlphaIcon sx={{ fontSize: 16, mr: 0.5, color: 'text.secondary' }} />}
                sx={selectSx}
              >
                <MenuItem value="name-asc">{t('sortNameAsc')}</MenuItem>
                <MenuItem value="name-desc">{t('sortNameDesc')}</MenuItem>
                <MenuItem value="recent">{t('sortRecent')}</MenuItem>
                <MenuItem value="has-image">{t('sortImage')}</MenuItem>
                <MenuItem value="special">{t('sortSpecial')}</MenuItem>
                <MenuItem value="vital">{t('sortVital')}</MenuItem>
                <MenuItem value="life-stage">{t('sortLifeStage')}</MenuItem>
                <MenuItem value="alignment">{t('sortAlignment')}</MenuItem>
                <MenuItem value="gender">{t('sortGender')}</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </Popover>
      </Box>

      {/* ── Derecha: total, vista y gestión ── */}
      <Box className="wb-group" sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto', ...rowSx }}>
        {isMobile && filtersButton}
        {!isMobile && <Typography className="wb-l1-hide" variant="caption" sx={{ fontSize: '0.8rem', color: 'text.secondary', whiteSpace: 'nowrap' }}>
          {t('shown', { count: counts.shown })}
        </Typography>}

        <Box role="group" aria-label={t('viewMode')} sx={{ ...segmentedSx, flexShrink: 0 }}>
          {VIEW_MODES.map(({ value, Icon }) => {
            const active = charactersViewMode === value;
            return (
              <Tooltip key={value} title={t(value)}>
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

        {!isMobile && cardToggles.map(({ key, label, Icon, active, toggle }) => (
          <Tooltip key={key} title={label}>
            <IconButton size="small" onClick={toggle} sx={toggleSx(active)}>
              <Icon sx={{ fontSize: 17 }} />
            </IconButton>
          </Tooltip>
        ))}

        <Button
          variant="outlined"
          color="inherit"
          startIcon={<TuneIcon sx={{ fontSize: 17 }} />}
          endIcon={<KeyboardArrowDownIcon sx={{ fontSize: 18 }} />}
          onClick={(e) => setManageAnchor(e.currentTarget)}
          aria-haspopup="menu"
          aria-expanded={Boolean(manageAnchor)}
          aria-label={t('manage')}
          sx={{ ...toolbarBtnSx, ...(isMobile && { ml: 'auto', flexShrink: 0, minWidth: 0 }) }}
        >
          {!isMobile && <span className="wb-l2-hide">{t('manage')}</span>}
        </Button>

        <Menu
          anchorEl={manageAnchor}
          open={Boolean(manageAnchor)}
          onClose={() => setManageAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          PaperProps={{ sx: { minWidth: 200, borderRadius: 2 } }}
        >
          {isMobile && [
            ...cardToggles.map(({ key, label, Icon, active, toggle }) => (
              <MenuItem key={key} onClick={() => runManageAction(toggle)} sx={{ gap: 1.2, fontSize: '0.85rem', color: active ? 'primary.main' : 'text.primary' }}>
                <Icon fontSize="small" />
                {label}
              </MenuItem>
            )),
            <Divider key="divider" />,
          ]}
          <MenuItem onClick={() => runManageAction(onOpenArchetypes)} sx={{ gap: 1.2, fontSize: '0.85rem' }}>
            <PsychologyOutlinedIcon fontSize="small" />
            {t('archetypes', { count: archetypesCount })}
          </MenuItem>
          <MenuItem onClick={() => runManageAction(onOpenTags)} sx={{ gap: 1.2, fontSize: '0.85rem' }}>
            <LocalOfferOutlinedIcon fontSize="small" />
            {t('tags', { count: tags.length })}
          </MenuItem>
          <MenuItem onClick={() => runManageAction(onOpenExport)} sx={{ gap: 1.2, fontSize: '0.85rem' }}>
            <FileDownloadOutlinedIcon fontSize="small" />
            {t('export')}
          </MenuItem>
        </Menu>
      </Box>
    </>
  );
}
