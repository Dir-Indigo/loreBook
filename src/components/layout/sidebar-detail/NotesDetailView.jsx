import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Box,
  Typography,
  IconButton,
  Tooltip,
  Chip,
  TextField,
  InputAdornment,
  CircularProgress,
} from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import SendIcon from '@mui/icons-material/Send';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import ViewAgendaOutlinedIcon from '@mui/icons-material/ViewAgendaOutlined';
import ViewListOutlinedIcon from '@mui/icons-material/ViewListOutlined';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { useQuickNotes, NOTE_COLORS, NOTE_STATUSES, isDarkNoteColor } from '../../../context/QuickNotesContext';
import { useStory } from '../../../context/StoryContext';
import { useWorkspaceView, WORKSPACE_VIEW_KEYS } from '../../../context/WorkspaceViewContext';
import IconAction from '../../common/IconAction';
import EventColorSelector from '../../canvas/EventColorSelector';
import Illustration from '../../common/Illustration';
import IdeaCard from '../../ideas/IdeaCard';
import { useDraft } from '../../../hooks/useDraft';
import { corkBoardSx, boardLabelSx } from '../../../constants/corkStyles';
import { IDEA_PANEL_CAPTURE_ID } from '../../../utils/focusWhenReady';
import { useTranslations } from 'next-intl';

// ─── Ultra-Dense Row View (List Mode) ─────────────────────────────────────────
function DenseNoteRow({ note, onUpdate, onDelete }) {
  const t = useTranslations('notesPanel');
  const statusInfo = NOTE_STATUSES.find((s) => s.value === note.status) || NOTE_STATUSES[0];

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.8,
        py: 0.6,
        px: 1,
        borderRadius: '4px',
        bgcolor: note.color || '#f5e6c8',
        color: isDarkNoteColor(note.color) ? '#f1f5f9' : '#3a2b1f',
        boxShadow: '0 1px 2px rgba(40,25,10,0.2)',
        transition: 'filter 0.12s ease',
        '&:hover': { filter: 'brightness(0.97)' },
      }}
    >
      <Box
        onClick={() => {
          const idx = NOTE_STATUSES.findIndex((s) => s.value === note.status);
          const next = NOTE_STATUSES[(idx + 1) % NOTE_STATUSES.length];
          onUpdate(note.id, { status: next.value });
        }}
        sx={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          bgcolor: statusInfo.color,
          cursor: 'pointer',
          flexShrink: 0,
        }}
      />

      <Typography
        variant="body2"
        sx={{
          fontSize: '0.76rem',
          fontWeight: 600,
          flex: 1,
          minWidth: 0,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {note.content || t('noText')}
      </Typography>

      <IconAction label={t('deleteNote')}
        size="small"
        onClick={() => onDelete(note.id)}
        sx={{ p: 0.2, color: 'inherit', opacity: 0.55, '&:hover': { color: 'error.main', opacity: 1 } }}
      >
        <DeleteOutlineIcon sx={{ fontSize: 13 }} />
      </IconAction>
    </Box>
  );
}

// ─── Main Notes Detail View ───────────────────────────────────────────────────
export default function NotesDetailView({ isExpanded = false }) {
  const router = useRouter();
  const t = useTranslations('notesPanel');
  const tCommon = useTranslations('common');
  const tStatus = useTranslations('noteStatus');
  const { stories, activeStory, activeStoryId } = useStory();
  const { setActiveView, defaultNoteColor, setDefaultNoteColor, notesPanelView: viewFormat, setNotesPanelView } = useWorkspaceView();

  const {
    notes,
    notesLoading,
    totalCount,
    page,
    pageSize,
    setPage,
    scopeFilter,
    setScopeFilter,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    createNote,
    updateNote,
    deleteNote,
    togglePin,
    storyIdeas = [],
    openedNoteId,
    setOpenedNoteId,
  } = useQuickNotes();
  const tFolders = useTranslations('contentFolders');

  // La idea elegida en las carpetas de la barra lateral va arriba, completa
  const openedNote = openedNoteId
    ? storyIdeas.find((n) => n.id === openedNoteId) || notes.find((n) => n.id === openedNoteId) || null
    : null;
  const listedNotes = openedNote ? notes.filter((n) => n.id !== openedNote.id) : notes;
  const listRef = useRef(null);
  useEffect(() => {
    if (openedNoteId) listRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [openedNoteId]);

  // Lo escrito sin enviar se conserva al cambiar de sección del panel o recargar
  const [quickText, setQuickText] = useDraft('idea_panel');
  // Sin elegir otro, la idea nace con el color por defecto
  const [pickedColor, setPickedColor] = useState(null);
  const selectedColor = pickedColor || defaultNoteColor || NOTE_COLORS[0];
  const [showSearch, setShowSearch] = useState(false);
  const quickInputRef = useRef(null);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const handleQuickAdd = async (e) => {
    if (e) e.preventDefault();
    const text = quickText.trim();
    if (!text) return;

    const targetStory = scopeFilter === 'global' ? null : (activeStoryId || null);

    await createNote({
      content: text,
      color: selectedColor,
      story_id: targetStory,
      status: 'idea',
    });

    setQuickText('');
    if (quickInputRef.current) {
      quickInputRef.current.focus();
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, overflow: 'hidden' }}>
      {/* ─── Compact Controls Bar: Scope Filters & View Toggles ──────────── */}
      <Box
        className="detail-panel-bar detail-subheader"
        sx={{
          px: 1.2,
          py: 0.6,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: 1,
          borderColor: 'divider',
          gap: 0.5,
        }}
      >
        {/* Scope Pill Buttons */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
          {activeStory && (
            <Chip
              label={activeStory.title}
              size="small"
              onClick={() => setScopeFilter('story')}
              color={scopeFilter === 'story' ? 'primary' : 'default'}
              variant={scopeFilter === 'story' ? 'filled' : 'outlined'}
              sx={{ height: 22, fontSize: '0.68rem', fontWeight: 700, maxWidth: 110 }}
            />
          )}

          <Chip
            label={t('global')}
            size="small"
            onClick={() => setScopeFilter('global')}
            color={scopeFilter === 'global' ? 'primary' : 'default'}
            variant={scopeFilter === 'global' ? 'filled' : 'outlined'}
            sx={{ height: 22, fontSize: '0.68rem', fontWeight: 700 }}
          />

          <Chip
            label={t('all')}
            size="small"
            onClick={() => setScopeFilter('all')}
            color={scopeFilter === 'all' ? 'primary' : 'default'}
            variant={scopeFilter === 'all' ? 'filled' : 'outlined'}
            sx={{ height: 22, fontSize: '0.68rem', fontWeight: 700 }}
          />
        </Box>

        {/* View Tools: Search Toggle + Cards/List Toggle */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
          <Tooltip title={showSearch ? t('hideSearch') : t('searchIdeas')}>
            <IconButton
              size="small"
              onClick={() => setShowSearch((prev) => !prev)}
              color={showSearch || searchQuery ? 'primary' : 'default'}
              sx={{ p: 0.4 }}
            >
              <SearchIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>

          <Tooltip title={viewFormat === 'cards' ? t('compactMode') : t('cardsMode')}>
            <IconButton
              size="small"
              onClick={() => setNotesPanelView(viewFormat === 'cards' ? 'dense' : 'cards')}
              sx={{ p: 0.4 }}
            >
              {viewFormat === 'cards' ? <ViewListOutlinedIcon sx={{ fontSize: 16 }} /> : <ViewAgendaOutlinedIcon sx={{ fontSize: 16 }} />}
            </IconButton>
          </Tooltip>

          <Tooltip title={t('openBoard')}>
            <IconButton
              size="small"
              onClick={() => setActiveView(WORKSPACE_VIEW_KEYS.IDEAS)}
              sx={{ p: 0.4 }}
            >
              <OpenInNewIcon sx={{ fontSize: 15 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* ─── Collapsible Search Bar (Zero waste when closed) ──────────────── */}
      {showSearch && (
        <Box className="detail-panel-bar" sx={{ px: 1.2, py: 0.6, borderBottom: 1, borderColor: 'divider' }}>
          <TextField
            size="small"
            fullWidth
            autoFocus
            placeholder={t('searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
                </InputAdornment>
              ),
              endAdornment: searchQuery ? (
                <InputAdornment position="end">
                  <IconAction label={tCommon('clearSearch')} size="small" onClick={() => setSearchQuery('')} sx={{ p: 0.2 }}>
                    <ClearIcon sx={{ fontSize: 13 }} />
                  </IconAction>
                </InputAdornment>
              ) : null,
              sx: { height: 28, fontSize: '0.76rem', borderRadius: 1.5, bgcolor: 'background.paper' },
            }}
          />
        </Box>
      )}

      {/* ─── Ultra-Compact 1-Line Quick Add Note Form ─────────────────────── */}
      <Box
        component="form"
        onSubmit={handleQuickAdd}
        className="detail-panel-bar"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 1.2,
          py: 0.8,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <EventColorSelector
          label={t('ideaColor')}
          size={32}
          value={selectedColor}
          palette={NOTE_COLORS}
          defaultColor={defaultNoteColor}
          onChange={setPickedColor}
          onSetDefault={(color) => {
            setPickedColor(selectedColor); // quitar el predeterminado no cambia el color elegido
            setDefaultNoteColor(color);
          }}
        />

        <TextField
          id={IDEA_PANEL_CAPTURE_ID}
          inputRef={quickInputRef}
          size="small"
          fullWidth
          placeholder={
            scopeFilter === 'global'
              ? t('captureGlobal')
              : activeStory
              ? t('captureFor', { title: activeStory.title })
              : t('capture')
          }
          value={quickText}
          onChange={(e) => setQuickText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleQuickAdd();
            }
          }}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconAction label={t('addNote')}
                  size="small"
                  type="submit"
                  disabled={!quickText.trim()}
                  color="primary"
                  sx={{ p: 0.3 }}
                >
                  <SendIcon sx={{ fontSize: 14 }} />
                </IconAction>
              </InputAdornment>
            ),
            sx: {
              height: 32,
              fontSize: '0.78rem',
              borderRadius: 2,
            },
          }}
        />
      </Box>

      {/* ─── Status Filter Mini-Pills ─────────────────────────────────────── */}
      <Box className="detail-panel-bar" sx={{ px: 1.2, py: 0.8, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.5, borderBottom: 1, borderColor: 'divider' }}>
        {[{ value: 'all' }, ...NOTE_STATUSES].map((st) => {
          const selected = statusFilter === st.value;
          return (
            <Chip
              key={st.value}
              label={tStatus(st.value)}
              size="small"
              onClick={() => setStatusFilter(st.value)}
              aria-pressed={selected}
              icon={st.color ? <Box component="span" sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: st.color, ml: '7px !important' }} /> : undefined}
              color={selected ? 'primary' : 'default'}
              variant={selected ? 'filled' : 'outlined'}
              sx={{ height: 22, fontSize: '0.68rem', fontWeight: 700 }}
            />
          );
        })}
      </Box>

      {/* ─── Notes List / Grid ────────────────────────────────────────────── */}
      <Box ref={listRef} sx={{ flexGrow: 1, overflowY: 'auto', p: 1.5, ...corkBoardSx }}>
        {openedNote && (
          <Box sx={{ mb: 3 }}>
            <Box sx={{ ...boardLabelSx, display: 'flex', alignItems: 'center', gap: 1, py: 0.4, pl: 1.2, pr: 0.4, mb: 2.2 }}>
              <Typography variant="caption" sx={{ fontWeight: 800 }}>
                {tFolders('openedIdea')}
              </Typography>
              <IconAction label={tCommon('close')} size="small" onClick={() => setOpenedNoteId(null)} sx={{ p: 0.3 }}>
                <ClearIcon sx={{ fontSize: 15 }} />
              </IconAction>
            </Box>
            <Box sx={{ px: 0.5 }}>
              <IdeaCard
                key={openedNote.id}
                note={openedNote}
                stories={stories}
                onUpdate={updateNote}
                onDelete={deleteNote}
                onTogglePin={togglePin}
                defaultExpanded
              />
            </Box>
          </Box>
        )}
        {notesLoading && notes.length === 0 ? (
          <Box sx={{ ...boardLabelSx, display: 'flex', py: 2, mt: 2 }}>
            <CircularProgress size={24} />
          </Box>
        ) : listedNotes.length === 0 ? (
          openedNote ? null : (
          <Box sx={{ ...boardLabelSx, textAlign: 'center', py: 3, mt: 2, color: 'text.secondary' }}>
            <Illustration name="ideas" width={180} sx={{ mb: 1 }} />
            <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>
              {t('empty')}
            </Typography>
          </Box>
          )
        ) : viewFormat === 'dense' ? (
          /* Dense List Mode */
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.6 }}>
            {listedNotes.map((note) => (
              <DenseNoteRow
                key={note.id}
                note={note}
                onUpdate={updateNote}
                onDelete={deleteNote}
              />
            ))}
          </Box>
        ) : (
          /* Cards Grid Mode (Capaz de crecer: 2 columnas en modo expandido) */
          // El margen superior deja sitio a la cinta y la chincheta de cada hoja
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: isExpanded ? 'repeat(auto-fill, minmax(230px, 1fr))' : 'minmax(0, 1fr)',
              alignItems: 'start',
              columnGap: 2,
              rowGap: 2.8,
              pt: 1,
              px: 0.5,
              pb: 1,
            }}
          >
            {listedNotes.map((note) => (
              <IdeaCard
                key={note.id}
                note={note}
                stories={stories}
                onUpdate={updateNote}
                onDelete={deleteNote}
                onTogglePin={togglePin}
              />
            ))}
          </Box>
        )}
      </Box>

      {/* ─── Minimalist Paginator Footer ─────────────────────────────────── */}
      <Box
        className="detail-panel-bar"
        sx={{
          px: 1.5,
          py: 0.6,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: 1,
          borderColor: 'divider',
          minHeight: 34,
        }}
      >
        <Typography variant="caption" sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>
          {t('page', { page, total: totalPages, count: totalCount })}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
          <IconAction label={t('previous')}
            size="small"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            sx={{ p: 0.2 }}
          >
            <ChevronLeftIcon sx={{ fontSize: 16 }} />
          </IconAction>
          <Typography variant="caption" sx={{ fontSize: '0.7rem', fontWeight: 700, px: 0.5 }}>
            {page}
          </Typography>
          <IconAction label={t('next')}
            size="small"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
            sx={{ p: 0.2 }}
          >
            <ChevronRightIcon sx={{ fontSize: 16 }} />
          </IconAction>
        </Box>
      </Box>
    </Box>
  );
}
