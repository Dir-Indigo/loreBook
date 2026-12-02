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
  useMediaQuery,
} from '@mui/material';
import SortIcon from '@mui/icons-material/Sort';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import FilterListIcon from '@mui/icons-material/FilterList';
import PublicIcon from '@mui/icons-material/Public';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import FolderIcon from '@mui/icons-material/Folder';

import { useWorkspaceView } from '../../../context/WorkspaceViewContext';
import { useQuickNotes, NOTE_STATUSES, NOTE_SORT_OPTIONS } from '../../../context/QuickNotesContext';
import { useStory } from '../../../context/StoryContext';
import IconAction from '../../common/IconAction';
import { useContentFolders, FOLDER_KINDS } from '../../../context/ContentFoldersContext';
import { GENERAL_FOLDER_ID, getFoldersInTreeOrder, getItemsInBranch } from '../../../utils/folderTree';
import { useGeneralFolder, useSelectedFolder } from '../../../hooks/useSelectedFolder';
import { DEFAULT_ENTITY_COLOR } from '../../../constants/constants';
import { useTranslations } from 'next-intl';

const VIEW_MODES = [
  { value: 'grid', id: 'wall' },
  { value: 'kanban', id: 'board' },
];

const filterSelectSx = { borderRadius: 1.8, fontSize: '0.8rem', fontWeight: 600, height: 36, '& .MuiSelect-select': { py: 0 } };
const filterLabelSx = { display: 'block', mb: 0.75, fontSize: '0.75rem', fontWeight: 600, color: 'text.secondary' };

/**
 * IdeasToolbar — Controles contextuales de la Pizarra de Ideas: búsqueda, filtros (en un panel) y vista.
 * Estado (estado de nota, historia, búsqueda, modo de vista) vive en WorkspaceViewContext.
 */
export default function IdeasToolbar() {
  const t = useTranslations('ideasToolbar');
  const tCommon = useTranslations('common');
  const tStatus = useTranslations('noteStatus');
  const tSort = useTranslations('noteSort');
  const tFolders = useTranslations('contentFolders');
  const {
    ideasSearch,
    setIdeasSearch,
    ideasStatus,
    setIdeasStatus,
    ideasStoryFilter,
    setIdeasStoryFilter,
    ideasViewMode,
    setIdeasViewMode,
    ideasFolder,
    setIdeasFolder,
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
    storyIdeas = [],
  } = useQuickNotes();
  const { storyId: foldersStoryId, ideaFolders } = useContentFolders();
  const general = useGeneralFolder(FOLDER_KINDS.IDEAS);
  const chosenFolder = useSelectedFolder(FOLDER_KINDS.IDEAS, ideasFolder);
  const activeFolder = ideasStoryFilter === foldersStoryId ? chosenFolder : null;
  const { stories = [], activeStoryId } = useStory();
  const [filtersAnchor, setFiltersAnchor] = useState(null);

  // Filtros que se apartan de lo predeterminado (todos los estados de la historia activa)
  const activeFilters =
    (ideasStatus !== 'all' ? 1 : 0) + (ideasStoryFilter !== (activeStoryId ?? 'all') ? 1 : 0) + (activeFolder ? 1 : 0);

  // Solo se muestran contadores de las ideas que están cargadas
  const countLabel = (filter, count) => {
    const isLoaded =
      scopeFilter === 'all' ||
      (scopeFilter === 'global' && filter === 'global') ||
      (scopeFilter === 'story' && filter === activeStoryId);
    return isLoaded ? ` (${count})` : '';
  };

  // Conteos por estado dentro de la historia seleccionada
  const scoped = activeFolder
    ? getItemsInBranch(storyIdeas, ideaFolders, activeFolder.id)
    : ideasStoryFilter === 'global'
      ? notes.filter((n) => !n.story_id)
      : ideasStoryFilter !== 'all'
      ? notes.filter((n) => n.story_id === ideasStoryFilter)
      : notes;

  const statusChips = [{ value: 'all', label: t('allStatuses'), count: scoped.length }].concat(
    NOTE_STATUSES.map((st) => ({
      value: st.value,
      label: tStatus(st.value),
      count: scoped.filter((n) => n.status === st.value).length,
    }))
  );

  // En el teléfono todo va en una sola fila: la búsqueda ocupa lo que dejan los filtros y la vista
  const isMobile = useMediaQuery((theme) => theme.breakpoints.down('sm'));
  const controlHeight = isMobile ? 36 : 40;

  return (
    <Box className="wb-group" sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto', flexWrap: 'wrap', ...(isMobile && { width: '100%', minWidth: 0, flexWrap: 'nowrap' }) }}>
      <TextField
        className="wb-search"
        size="small"
        placeholder={t('searchPlaceholder')}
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
              <IconAction label={tCommon('clearSearch')} size="small" onClick={() => setIdeasSearch('')} sx={{ p: 0.2 }}>
                <ClearIcon sx={{ fontSize: 14 }} />
              </IconAction>
            </InputAdornment>
          ) : null,
        }}
        sx={{
          width: { sm: 200 },
          ...(isMobile && { flex: 1, minWidth: 0 }),
          '& .MuiInputBase-root': { height: controlHeight, fontSize: '0.82rem', bgcolor: 'background.paper', borderRadius: 2 },
        }}
      />

      <Button
        variant="outlined"
        color="inherit"
        startIcon={<FilterListIcon sx={{ fontSize: 18 }} />}
        onClick={(e) => setFiltersAnchor(e.currentTarget)}
        aria-haspopup="dialog"
        aria-expanded={Boolean(filtersAnchor)}
        aria-label={t('filters')}
        sx={{ height: controlHeight, px: 1.5, fontSize: '0.85rem', borderRadius: 2, borderColor: 'divider', bgcolor: 'background.paper', ...(isMobile && { minWidth: 0, flexShrink: 0, px: 1, '& .MuiButton-startIcon': { mx: 0 } }) }}
      >
        {!isMobile && t('filters')}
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
          'aria-label': t('filtersDialog'),
          sx: { mt: 0.8, p: 2, width: 340, maxWidth: 'calc(100vw - 32px)', borderRadius: 2.5, display: 'flex', flexDirection: 'column', gap: 1.8 },
        }}
      >
        {ideaFolders.length > 0 && (
          <Box>
            <Typography variant="caption" sx={filterLabelSx}>{tFolders('folderLabel')}</Typography>
            <FormControl size="small" fullWidth>
              <Select
                value={activeFolder?.id || 'all'}
                onChange={(e) => {
                  setIdeasFolder(e.target.value);
                  // Una carpeta es de la historia activa: el muro vuelve a ella
                  if (e.target.value !== 'all') setIdeasStoryFilter(null);
                }}
                SelectDisplayProps={{ 'aria-label': tFolders('filterByFolder') }}
                sx={{ ...filterSelectSx, ...(activeFolder && { '& .MuiOutlinedInput-notchedOutline': { borderColor: activeFolder.color, borderWidth: 2 } }), '& .MuiSelect-select': { py: 0, display: 'flex', alignItems: 'center' } }}
              >
                <MenuItem value="all" sx={{ fontSize: '0.8rem' }}>{tFolders('allFolders')}</MenuItem>
                {getFoldersInTreeOrder(ideaFolders).map(({ folder, level }) => (
                  <MenuItem key={folder.id} value={folder.id} sx={{ fontSize: '0.8rem', pl: 2 + level * 2 }}>
                    <FolderIcon sx={{ fontSize: 18, mr: 1, color: folder.color || DEFAULT_ENTITY_COLOR }} />
                    {folder.name} ({getItemsInBranch(storyIdeas, ideaFolders, folder.id).length})
                  </MenuItem>
                ))}
                <MenuItem value={GENERAL_FOLDER_ID} sx={{ fontSize: '0.8rem' }}>
                  <FolderIcon sx={{ fontSize: 18, mr: 1, color: general.color }} />
                  {general.name} ({getItemsInBranch(storyIdeas, ideaFolders, GENERAL_FOLDER_ID).length})
                </MenuItem>
              </Select>
            </FormControl>
          </Box>
        )}

        <Box>
          <Typography variant="caption" sx={filterLabelSx}>{t('status')}</Typography>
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
          <Typography variant="caption" sx={filterLabelSx}>{tCommon('story')}</Typography>
          <FormControl size="small" fullWidth>
            <Select
              value={ideasStoryFilter}
              onChange={(e) => {
                setIdeasStoryFilter(e.target.value);
                setIdeasFolder('all');
              }}
              SelectDisplayProps={{ 'aria-label': t('filterByStory') }}
              sx={filterSelectSx}
            >
              <MenuItem value="all">{t('allStories')}{countLabel('all', notes.length)}</MenuItem>
              <MenuItem value="global">
                <PublicIcon fontSize="small" sx={{ mr: 1 }} /> {tCommon('global')}{countLabel('global', notes.filter((n) => !n.story_id).length)}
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
          <Typography variant="caption" sx={filterLabelSx}>{t('order')}</Typography>
          <FormControl size="small" fullWidth>
            <Select
              value={noteSort}
              onChange={(e) => setNoteSort(e.target.value)}
              SelectDisplayProps={{ 'aria-label': t('sortIdeas') }}
              startAdornment={<SortIcon sx={{ fontSize: 16, mr: 0.5, color: 'text.secondary' }} />}
              sx={filterSelectSx}
            >
              {NOTE_SORT_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value} sx={{ fontSize: '0.8rem' }}>
                  {tSort(option.value)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        <Divider />

        <Tooltip
          title={
            sortRequiresAll
              ? t('sortNeedsAll')
              : loadsAllForced
              ? t('filterNeedsAll')
              : t('loadAllHint')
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
                {t('loadAll', { count: totalCount })}
              </Typography>
            }
            sx={{ m: 0, gap: 0.8 }}
          />
        </Tooltip>
      </Popover>

      <Box
        role="group"
        aria-label={t('viewMode')}
        sx={{ display: 'flex', flexShrink: 0, gap: 0.25, p: '3px', height: controlHeight, borderRadius: 2, bgcolor: 'action.selected' }}
      >
        {VIEW_MODES.map(({ value, id }) => {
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
                px: isMobile ? 1.1 : 1.6,
                fontSize: '0.8rem',
                fontWeight: active ? 700 : 600,
                borderRadius: 1.6,
                color: active ? 'text.primary' : 'text.secondary',
                bgcolor: active ? 'background.paper' : 'transparent',
                boxShadow: active ? '0 1px 3px rgba(0,0,0,0.14)' : 'none',
                '&:hover': { bgcolor: active ? 'background.paper' : 'action.hover' },
              }}
            >
              {t(id)}
            </Button>
          );
        })}
      </Box>
    </Box>
  );
}
