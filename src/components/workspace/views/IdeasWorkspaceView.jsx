import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/router';
import { alpha } from '@mui/material/styles';
import {
  Box,
  Typography,
  Container,
  Grid,
  TextField,
  Chip,
  MenuItem,
  InputAdornment,
  Paper,
  ButtonBase,
  CircularProgress,
  Select,
  FormControl,
  useMediaQuery,
  useTheme,
  LinearProgress,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import SendIcon from '@mui/icons-material/Send';
import PublicIcon from '@mui/icons-material/Public';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import FolderIcon from '@mui/icons-material/Folder';
import { useStory } from '../../../context/StoryContext';
import { useQuickNotes, NOTE_COLORS, NOTE_STATUSES, compareNotes } from '../../../context/QuickNotesContext';
import { useWorkspace } from '../../../context/WorkspaceContext';
import { useWorkspaceView } from '../../../context/WorkspaceViewContext';
import { useContentFolders, FOLDER_KINDS } from '../../../context/ContentFoldersContext';
import { getItemsInBranch, toStoredFolderId } from '../../../utils/folderTree';
import { useSelectedFolder } from '../../../hooks/useSelectedFolder';
import CustomLoading from '../../common/CustomLoading';
import CustomButton from '../../common/CustomButton';
import IconAction from '../../common/IconAction';
import Illustration from '../../common/Illustration';
import IdeasToolbar from '../toolbars/IdeasToolbar';
import { useIdeaCelebration, ideaBounceSx, TypingMirror } from '../../common/IdeaSendBurst';
import { corkBoardSx, boardLabelSx, boardLineColor } from '../../../constants/corkStyles';
import IdeaCard from '../../ideas/IdeaCard';
import EventColorSelector from '../../canvas/EventColorSelector';
import { useDraft } from '../../../hooks/useDraft';
import useFilterEntrance from '../../../hooks/useFilterEntrance';
import { IDEA_CAPTURE_ID } from '../../../utils/focusWhenReady';
import { useTranslations } from 'next-intl';

// ─── Masonry en orden de lectura ──────────────────────────────────────────────
// Cada celda ocupa tantas filas de la grilla como mide su contenido: así el muro se lee
// de izquierda a derecha (respetando el orden elegido) sin dejar huecos ni estirar tarjetas.
// La fila no es de 1px porque Firefox limita la grilla a 10.000 líneas.
const MASONRY_ROW = 8;
const MASONRY_GAP = 24;

function MasonryItem({ children, index = 0 }) {
  const contentRef = useRef(null);
  const [span, setSpan] = useState(1);

  useLayoutEffect(() => {
    const element = contentRef.current;
    if (!element) return undefined;
    const measure = () => setSpan(Math.ceil((element.offsetHeight + MASONRY_GAP) / MASONRY_ROW));
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    // Las notas entran en cascada; el tope evita esperas largas en muros grandes
    <Box data-entrance-item sx={{ gridRowEnd: `span ${span}`, minWidth: 0, animation: `rise-in 440ms cubic-bezier(0.22, 1, 0.36, 1) ${Math.min(index, 12) * 40}ms backwards` }}>
      <div ref={contentRef}>{children}</div>
    </Box>
  );
}

// ─── Pila de ideas sin cargar ─────────────────────────────────────────────────
// Un montón de hojas con las que faltan, con el mismo lenguaje que las notas. Toda la pila es el botón.
const pileSheetSx = {
  content: '""',
  position: 'absolute',
  inset: 0,
  border: '1px solid rgba(90,65,30,0.18)',
  borderRadius: '4px',
  boxShadow: '0 1px 2px rgba(40,25,10,0.14), 0 10px 18px -12px rgba(40,25,10,0.45)',
  transition: 'transform 0.22s ease',
};

function PendingIdeasPile({ loaded, total, loading, onLoad }) {
  const t = useTranslations('ideasView');
  const pending = total - loaded;

  return (
    <ButtonBase
      onClick={onLoad}
      disabled={loading}
      sx={{
        position: 'relative',
        display: 'block',
        width: '100%',
        fontFamily: 'inherit',
        textAlign: 'center',
        // Las dos hojas de debajo asoman torcidas y se abren al pasar el cursor
        '&::before': { ...pileSheetSx, bgcolor: 'custom.sidebar', transform: 'rotate(-3deg)' },
        '&::after': { ...pileSheetSx, bgcolor: 'custom.canvas', transform: 'rotate(2.2deg)', zIndex: 0 },
        '&:hover::before': { transform: 'rotate(-5deg) translateX(-4px)' },
        '&:hover::after': { transform: 'rotate(4deg) translateX(4px)' },
        '&:hover .pile-action': { bgcolor: 'primary.dark' },
        '&.Mui-focusVisible .pile-sheet': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '2px' },
      }}
    >
      <Box
        component="span"
        className="pile-sheet"
        sx={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          px: 2,
          pt: 2.8,
          pb: 1.8,
          bgcolor: 'background.paper',
          color: 'text.primary',
          border: '1px solid rgba(90,65,30,0.18)',
          borderRadius: '4px',
          boxShadow: '0 2px 5px rgba(40,25,10,0.18)',
        }}
      >
        {/* Cinta adhesiva que sujeta la pila */}
        <Box
          component="span"
          aria-hidden
          sx={{
            position: 'absolute',
            top: -9,
            left: '50%',
            width: 82,
            height: 20,
            transform: 'translateX(-50%) rotate(-1.5deg)',
            bgcolor: 'rgba(255,250,225,0.72)',
            borderLeft: '1px dashed rgba(120,95,50,0.35)',
            borderRight: '1px dashed rgba(120,95,50,0.35)',
            boxShadow: '0 1px 2px rgba(0,0,0,0.14)',
          }}
        />

        <Typography component="span" sx={{ fontSize: '2.4rem', fontWeight: 800, lineHeight: 1, color: 'primary.main' }}>
          +{pending}
        </Typography>
        <Typography component="span" sx={{ mt: 0.4, fontSize: '0.92rem', fontWeight: 700 }}>
          {t('inPile', { count: pending })}
        </Typography>

        <LinearProgress
          component="span"
          variant="determinate"
          value={(loaded / total) * 100}
          aria-hidden
          sx={{ display: 'block', width: '100%', height: 6, mt: 1.6, borderRadius: 3, bgcolor: 'custom.sidebar' }}
        />
        <Typography component="span" variant="caption" sx={{ mt: 0.6, color: 'text.secondary', fontWeight: 600 }}>
          {t('inSight', { loaded, total })}
        </Typography>

        <Box
          component="span"
          className="pile-action"
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 0.6,
            width: '100%',
            height: 38,
            mt: 1.6,
            borderRadius: '19px',
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            fontSize: '0.85rem',
            fontWeight: 700,
            transition: 'background-color 0.18s ease',
          }}
        >
          {loading ? <CircularProgress size={16} color="inherit" /> : <ExpandMoreIcon sx={{ fontSize: 20 }} />}
          {loading ? t('loading') : t('showAll')}
        </Box>

        <Typography component="span" variant="caption" sx={{ mt: 1.2, fontSize: '0.7rem', lineHeight: 1.4, color: 'text.secondary' }}>
          {t('loadedOnly')}
        </Typography>
      </Box>
    </ButtonBase>
  );
}

// ─── Centralized Ideas Page ───────────────────────────────────────────────────
export default function CentralizedIdeasPage() {
  const t = useTranslations('ideasView');
  const tStatus = useTranslations('noteStatus');
  const tFolders = useTranslations('contentFolders');
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { activeStory, stories } = useStory();
  const hasLoadedRef = useRef(false);
  const {
    notes,
    notesLoading,
    loadNotes,
    createNote,
    updateNote,
    deleteNote,
    togglePin,
    totalCount,
    noteSort,
    setShowAll,
    loadsAll,
    storyIdeas,
    storyIdeasLoading,
  } = useQuickNotes();
  const { characters } = useWorkspace();
  const {
    ideasSearch,
    ideasStatus,
    ideasStoryFilter: storyFilter,
    setIdeasStoryFilter: setStoryFilter,
    ideasViewMode: viewMode,
    hasWorkspaceNavbar,
    ideasCaptureSlot,
    defaultNoteColor,
    setDefaultNoteColor,
    ideasFolder,
    setIdeasFolder,
    isSubbarOpen,
  } = useWorkspaceView();
  const { storyId: foldersStoryId, ideaFolders } = useContentFolders();
  // La carpeta solo acota el muro cuando este muestra la historia a la que pertenece
  const chosenFolder = useSelectedFolder(FOLDER_KINDS.IDEAS, ideasFolder);
  const activeFolder = storyFilter === foldersStoryId ? chosenFolder : null;
  // Con carpeta elegida se parte de todas las ideas de la historia, no solo de la página cargada
  const loadingNotes = activeFolder ? storyIdeasLoading : notesLoading;

  // En pantallas anchas la captura rápida vive en el navbar; en angostas se queda arriba del muro
  const isNarrow = useMediaQuery(theme.breakpoints.down('md'));
  const captureInHeader = Boolean(ideasCaptureSlot) && !isNarrow;

  // Fast note creation
  // Lo escrito sin enviar sobrevive a una recarga accidental
  const [quickInput, setQuickInput] = useDraft('idea_board');
  const { celebration, celebrate } = useIdeaCelebration();
  const mirrorRef = useRef(null);
  // Sin elegir otro, la idea nace con el color por defecto
  const [pickedColor, setPickedColor] = useState(null);
  const newColor = pickedColor || defaultNoteColor || NOTE_COLORS[0];
  const [targetStoryId, setTargetStoryId] = useState(activeStory?.id || '');

  useEffect(() => {
    if (activeStory?.id && !targetStoryId) {
      setTargetStoryId(activeStory.id);
    }
  }, [activeStory?.id, targetStoryId]);

  // Al cambiar de historia, la captura rápida apunta a la nueva (es la que muestra el muro)
  useEffect(() => {
    if (activeStory?.id) setTargetStoryId(activeStory.id);
  }, [activeStory?.id]);

  useEffect(() => {
    // Solo cargar si aún no hay datos — evita re-fetch al alternar tabs
    if (!hasLoadedRef.current && !notes.length) {
      loadNotes(null);
      hasLoadedRef.current = true;
    } else if (!hasLoadedRef.current) {
      hasLoadedRef.current = true;
    }
  }, [loadNotes, notes.length]);

  useEffect(() => {
    if (router.query.story_id) {
      setStoryFilter(router.query.story_id);
    }
  }, [router.query.story_id, setStoryFilter]);

  // Lo que se escribe mirando una carpeta nace dentro de ella
  const captureFolder = activeFolder && targetStoryId === activeFolder.story_id ? activeFolder : null;

  const handleCreateFast = async (e) => {
    if (e) e.preventDefault();
    const text = quickInput.trim();
    if (!text) return;

    setQuickInput('');
    celebrate();
    let ok = false;
    try {
      const result = await createNote({
        content: text,
        color: newColor,
        story_id: targetStoryId ? targetStoryId : null,
        status: 'idea',
        folder_id: toStoredFolderId(captureFolder?.id),
      });
      ok = Boolean(result && !result.error && result.data);
    } catch (err) {
      ok = false;
    }
    // Si el servicio falla, se devuelve lo escrito (antes de lo que se haya tecleado mientras tanto)
    if (!ok) setQuickInput((current) => (current.trim() ? `${text}\n${current}` : text));
  };

  // Orden elegido en la barra (aquí además conoce los títulos de historia)
  const orderedNotes = useMemo(
    () => [...notes].sort(compareNotes(noteSort, stories)),
    [notes, noteSort, stories]
  );

  const sourceNotes = useMemo(
    () => (activeFolder
      ? getItemsInBranch([...storyIdeas].sort(compareNotes(noteSort, stories)), ideaFolders, activeFolder.id)
      : orderedNotes),
    [activeFolder, storyIdeas, ideaFolders, orderedNotes, noteSort, stories]
  );

  const filteredNotes = useMemo(() => {
    let result = sourceNotes;

    if (storyFilter === 'global') {
      result = result.filter((n) => !n.story_id);
    } else if (storyFilter !== 'all') {
      result = result.filter((n) => n.story_id === storyFilter);
    }

    if (ideasStatus !== 'all') {
      result = result.filter((n) => n.status === ideasStatus);
    }

    const effectiveQuery = (ideasSearch || '').trim().toLowerCase();
    if (effectiveQuery) {
      result = result.filter((n) => n.content?.toLowerCase().includes(effectiveQuery));
    }

    return result;
  }, [sourceNotes, storyFilter, ideasStatus, ideasSearch]);

  const scopedNotes = useMemo(() => {
    if (storyFilter === 'global') return sourceNotes.filter((n) => !n.story_id);
    if (storyFilter !== 'all') return sourceNotes.filter((n) => n.story_id === storyFilter);
    return sourceNotes;
  }, [sourceNotes, storyFilter]);

  // Al cambiar un filtro o el orden, las notas vuelven a entrar
  const listRef = useRef(null);
  useFilterEntrance(
    listRef,
    '[data-entrance-item]',
    [storyFilter, ideasStatus, noteSort, activeFolder?.id].join('|'),
    (ideasSearch || '').trim().toLowerCase(),
  );

  // La pila sigue a la vista mientras trae lo que falta: se pulsa al final del muro y ahí se ve el avance
  const [loadingRest, setLoadingRest] = useState(false);

  useEffect(() => {
    if (!notesLoading) setLoadingRest(false);
  }, [notesLoading]);

  // Si ya se pidieron todas y faltan (falló un lote), pulsar de nuevo reintenta
  const handleLoadRest = () => {
    setLoadingRest(true);
    if (loadsAll) loadNotes(null);
    else setShowAll(true);
  };

  const showPile =
    !activeFolder &&
    notes.length < totalCount &&
    (!notesLoading || (loadingRest && filteredNotes.length > 0));
  const pendingPile = showPile ? (
    <PendingIdeasPile
      loaded={notes.length}
      total={totalCount}
      loading={notesLoading}
      onLoad={handleLoadRest}
    />
  ) : null;
  // En el muro la pila ocupa el siguiente hueco; en el tablero o sin resultados va debajo
  const pileInWall = viewMode === 'grid' && filteredNotes.length > 0;

  // El estado de la captura se queda en la vista: lo escrito se conserva al cambiar de pestaña
  const quickCapture = (
    <Paper
      data-tour="idea-capture"
      elevation={captureInHeader ? 0 : 1}
      component="form"
      onSubmit={handleCreateFast}
      sx={{
        p: captureInHeader ? '2px 4px 2px 0' : { xs: 1, sm: 1.2 },
        mb: captureInHeader ? 0 : 1.8,
        borderRadius: 2.5,
        bgcolor: 'background.paper',
        border: '1.5px solid',
        borderColor: 'primary.main',
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        gap: 1,
        alignItems: { xs: 'stretch', md: 'center' },
        position: 'relative',
        '&:focus-within': { boxShadow: (t) => `0 0 0 3px ${alpha(t.palette.primary.main, 0.18)}` },
        ...ideaBounceSx(celebration),
      }}
    >
      <TextField
        id={IDEA_CAPTURE_ID}
        value={quickInput}
        onChange={(e) => setQuickInput(e.target.value)}
        multiline
        maxRows={4}
        inputProps={{
          onScroll: (e) => {
            if (mirrorRef.current) mirrorRef.current.scrollTop = e.target.scrollTop;
          },
        }}
        placeholder={captureFolder ? tFolders('writeIn', { name: captureFolder.name }) : t('capturePlaceholder')}
        fullWidth
        size="small"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleCreateFast();
          }
        }}
        InputProps={{
          startAdornment: (
            <>
              <InputAdornment position="start">
                <LightbulbOutlinedIcon fontSize="small" color="primary" />
              </InputAdornment>
              <TypingMirror ref={mirrorRef} value={quickInput} left={42} />
            </>
          ),
          sx: {
            borderRadius: 2,
            bgcolor: 'transparent',
            fontSize: '0.88rem',
            '& fieldset': { display: 'none' }, // el borde lo pone el contenedor
            '& textarea': { color: 'transparent', caretColor: (t) => t.palette.text.primary },
            '& textarea::placeholder': { color: 'text.secondary', opacity: 0.75 },
          },
        }}
      />

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: { xs: 0.6, sm: 1 },
          width: { xs: '100%', md: 'auto' },
          justifyContent: 'space-between',
          flexWrap: { xs: 'nowrap', sm: 'nowrap' },
        }}
      >
        <FormControl size="small" sx={{ flexGrow: 1, minWidth: { xs: 100, sm: 150 }, maxWidth: { xs: 160, sm: 220 } }}>
          <Select
            value={targetStoryId}
            onChange={(e) => setTargetStoryId(e.target.value)}
            displayEmpty
            sx={{ borderRadius: 2, fontSize: '0.82rem', height: 36, bgcolor: 'action.hover', '& fieldset': { display: 'none' } }}
          >
            <MenuItem value="">
              <em><PublicIcon sx={{ fontSize: 16, mr: 1, verticalAlign: 'middle' }} /> {t('global')}</em>
            </MenuItem>
            {stories.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                <BookmarkBorderIcon sx={{ fontSize: 16, mr: 1, verticalAlign: 'middle' }} /> {s.title}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <EventColorSelector
          label={t('ideaColor')}
          size={32}
          value={newColor}
          palette={NOTE_COLORS}
          defaultColor={defaultNoteColor}
          onChange={setPickedColor}
          onSetDefault={(color) => {
            setPickedColor(newColor); // quitar el predeterminado no cambia el color elegido
            setDefaultNoteColor(color);
          }}
        />

        <IconAction label={t('addIdea')}
          type="submit"
          disabled={!quickInput.trim()}
          sx={{
            borderRadius: 2,
            width: 36,
            height: 36,
            bgcolor: 'primary.main',
            color: '#fff',
            flexShrink: 0,
            transition: 'transform 0.2s ease-out',
            transform: quickInput.trim() ? 'scale(1.06)' : 'none',
            '&:hover': { bgcolor: 'primary.dark' },
            '&.Mui-disabled': {
              bgcolor: 'action.disabledBackground',
              color: 'action.disabled',
            },
          }}
        >
          <SendIcon fontSize="small" />
        </IconAction>
      </Box>
    </Paper>
  );

  return (
    <Box sx={{ flexGrow: 1, overflowY: 'auto', p: { xs: 0.8, sm: 2.5 }, ...corkBoardSx }}>
        <Container ref={listRef} maxWidth="xl" disableGutters sx={{ px: { xs: 0.5, sm: 2 } }}>
          {!hasWorkspaceNavbar && (
            <>
          {/* Header Compacto */}
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              justify: 'space-between',
              alignItems: { xs: 'flex-start', sm: 'center' },
              gap: 1.5,
              mb: 1.5,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: 2,
                  bgcolor: 'primary.main',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justify: 'center',
                }}
              >
                <LightbulbOutlinedIcon sx={{ fontSize: 22 }} />
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 800, fontSize: { xs: '1.2rem', sm: '1.4rem' } }}>
                {t('title')}
              </Typography>
            </Box>

          </Box>

            </>
          )}

          {/* ─── Captura Instantánea: se monta en el navbar o aquí arriba del muro ─── */}
          {captureInHeader ? createPortal(quickCapture, ideasCaptureSlot) : quickCapture}

          {/* ─── Controles: viven en el WorkspaceNavbar; aquí solo como respaldo en páginas sueltas ─── */}
          {!hasWorkspaceNavbar && (
            <Paper
              elevation={0}
              sx={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 1,
                mb: 2,
                p: 1,
                borderRadius: 2.5,
                bgcolor: 'background.paper',
                border: 1,
                borderColor: 'divider',
              }}
            >
              <IdeasToolbar />
            </Paper>
          )}

          {/* Con la barra de filtros recogida, la carpeta elegida sigue a la vista */}
          {activeFolder && hasWorkspaceNavbar && !isSubbarOpen && (
            <Box sx={{ display: 'flex', mb: 1.2 }}>
              <Chip
                size="small"
                icon={<FolderIcon sx={{ color: `${activeFolder.color} !important` }} />}
                label={activeFolder.name}
                onDelete={() => setIdeasFolder('all')}
                sx={{ height: 28, maxWidth: '100%', fontWeight: 700, bgcolor: 'background.paper', border: 1, borderColor: activeFolder.color }}
              />
            </Box>
          )}

          {/* ─── Main Content Display ─────────────────────────────────────── */}
          {/* Al recargar (orden o "cargar todas") se mantienen las tarjetas visibles */}
          {loadingNotes && filteredNotes.length > 0 && <LinearProgress sx={{ mb: 1.5, borderRadius: 1 }} />}
          {loadingNotes && filteredNotes.length === 0 ? (
            <Box sx={{ ...boardLabelSx, py: 2 }}>
              <CustomLoading message={t('loadingIdeas')} />
            </Box>
          ) : filteredNotes.length === 0 ? (
            <Box data-entrance-item sx={{ ...boardLabelSx, textAlign: 'center', py: 4, px: 2, mt: 3, animation: 'soft-fade-in 420ms ease-out' }}>
              <Illustration name={ideasSearch ? 'search' : 'ideas'} width={{ xs: 190, sm: 250 }} sx={{ mb: 1.5 }} />
              <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '1rem' }}>
                {ideasSearch ? t('noMatch') : activeFolder && !scopedNotes.length ? tFolders('emptyFolderIdeas') : t('noneInFilter')}
              </Typography>
              {!ideasSearch && activeFolder && !scopedNotes.length && (
                <Typography variant="body2" sx={{ mt: 0.6, color: 'text.secondary' }}>
                  {tFolders('emptyFolderIdeasHint')}
                </Typography>
              )}
            </Box>
          ) : viewMode === 'grid' ? (
            /* MASONRY WALL VIEW (orden de izquierda a derecha, sin estirar tarjetas) */
            <Box sx={{ pt: 1, px: { xs: 0.5, sm: 0 } }}>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: 'minmax(0, 1fr)',
                    sm: 'repeat(2, minmax(0, 1fr))',
                    md: 'repeat(3, minmax(0, 1fr))',
                    lg: 'repeat(4, minmax(0, 1fr))',
                  },
                  gridAutoRows: `${MASONRY_ROW}px`,
                  columnGap: `${MASONRY_GAP}px`,
                  alignItems: 'start',
                  width: '100%',
                }}
              >
                {filteredNotes.map((note, noteIndex) => (
                  <MasonryItem key={note.id} index={noteIndex}>
                    <IdeaCard
                      note={note}
                      stories={stories}
                      onUpdate={updateNote}
                      onDelete={deleteNote}
                      onTogglePin={togglePin}
                    />
                  </MasonryItem>
                ))}
                {pendingPile && (
                  <MasonryItem key="pending-ideas" index={filteredNotes.length}>
                    <Box sx={{ pt: 1.2, px: 0.8, pb: 0.5 }}>{pendingPile}</Box>
                  </MasonryItem>
                )}
              </Box>
            </Box>
          ) : (
            /* KANBAN VIEW */
            <Box sx={{ pt: 1 }}>
              <Grid container spacing={2}>
                {NOTE_STATUSES.map((statusObj, columnIndex) => {
                  const columnNotes = scopedNotes.filter((n) => n.status === statusObj.value);
                  return (
                    <Grid item data-entrance-item key={statusObj.value} xs={12} sm={6} md={3} sx={{ animation: `rise-in 440ms cubic-bezier(0.22, 1, 0.36, 1) ${columnIndex * 70}ms backwards` }}>
                      <Paper
                        elevation={0}
                        sx={{
                          p: 1,
                          borderRadius: '6px',
                          bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(255,246,230,0.24)'),
                          border: '1.5px dashed',
                          borderColor: boardLineColor,
                          minHeight: 400,
                          display: 'flex',
                          flexDirection: 'column',
                        }}
                      >
                        {/* Rótulo de la columna */}
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            px: 1.2,
                            py: 0.6,
                            bgcolor: 'background.paper',
                            borderRadius: '2px',
                            boxShadow: '0 3px 6px rgba(0,0,0,0.28)',
                          }}
                        >
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: statusObj.color }} />
                            <Typography variant="subtitle2" sx={{ fontWeight: 800, fontSize: '0.85rem' }}>
                              {tStatus(statusObj.value)}
                            </Typography>
                          </Box>
                          <Chip size="small" label={columnNotes.length} sx={{ height: 18, fontSize: '0.68rem', fontWeight: 700 }} />
                        </Box>

                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1, overflowY: 'auto', px: 1, pt: 2.5, pb: 1.5 }}>
                          {columnNotes.map((note) => (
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
                      </Paper>
                    </Grid>
                  );
                })}
              </Grid>
            </Box>
          )}

          {/* ─── Carga parcial: la pila fuera del muro ────────────────────── */}
          {!pileInWall && pendingPile && (
            <Box sx={{ width: '100%', maxWidth: 270, mx: 'auto', mt: 4, mb: 1.5, px: 1 }}>{pendingPile}</Box>
          )}
        </Container>
      </Box>
  );
}