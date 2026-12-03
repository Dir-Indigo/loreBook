import React, { useState, useEffect } from 'react';
import {
  Box,
  Tabs,
  Tab,
  Tooltip,
  Typography,
  IconButton,
  Button,
  Chip,
  Menu,
  MenuItem,
  FormControl,
  Select,
  useTheme,
  useMediaQuery,
  Collapse,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import AddIcon from '@mui/icons-material/Add';
import TuneIcon from '@mui/icons-material/Tune';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import CheckIcon from '@mui/icons-material/Check';
import ViewAgendaOutlinedIcon from '@mui/icons-material/ViewAgendaOutlined';
import ViewHeadlineIcon from '@mui/icons-material/ViewHeadline';
import FilterListIcon from '@mui/icons-material/FilterList';
import BookmarkAddOutlinedIcon from '@mui/icons-material/BookmarkAddOutlined';
import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined';
import HistoryIcon from '@mui/icons-material/History';
import DifferenceIcon from '@mui/icons-material/Difference';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import { useTranslations } from 'next-intl';

import { useStory } from '../../context/StoryContext';
import { useSidebarDetail, DETAIL_VIEWS } from '../../context/SidebarDetailContext';
import { useWorkspaceView, WORKSPACE_VIEW_KEYS } from '../../context/WorkspaceViewContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useQuickNotes } from '../../context/QuickNotesContext';
import { useGlobalActions } from '../../context/GlobalActionsContext';
import { useCharacterDrawer } from '../../context/CharacterDrawerContext';
import { useManuscriptCore } from '../../context/ManuscriptContext';
import CharactersToolbar from './toolbars/CharactersToolbar';
import WritingToolbar from '../manuscript/WritingToolbar';
import IdeasToolbar from './toolbars/IdeasToolbar';
import { focusWhenReady, IDEA_CAPTURE_ID } from '../../utils/focusWhenReady';
import { SUB_ROW_HEIGHT, subRowCompactSx, subRowWrapWhenNarrowSx } from '../../constants/barLayout';
import { SMALL_PHONE, SMALL_PHONE_QUERY } from '../../constants/smallPhone';
import ManuscriptMobileToolbar from './toolbars/ManuscriptMobileToolbar';
import { useChapterMenu } from '../folders/chapterMenu';
import { useListLabel } from '../../i18n/lists';

// Estados narrativos del capítulo, con su punto de color para el selector
const CHAPTER_STATUSES = [
  { value: 'draft', color: 'text.disabled' },
  { value: 'review', color: 'custom.status.warning' },
  { value: 'done', color: 'custom.status.success' },
];

/**
 * WorkspaceNavbar — Barra de herramientas dedicada de 2 pisos para el área de trabajo / lienzo.
 * Piso 1: Navegación entre áreas de trabajo (Ideas, Personajes, Tramas, Capítulos) y botón de acción principal.
 * Piso 2: Barra de herramientas contextual dinámica según la vista activa.
 */
export default function WorkspaceNavbar() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));
  const isSmallPhone = useMediaQuery(SMALL_PHONE_QUERY);
  const tBar = useTranslations('workspaceBar');
  const tCommon = useTranslations('common');
  const tStatus = useTranslations('chapterStatus');
  const listText = useListLabel();
  const chapterStatuses = CHAPTER_STATUSES.map((status) => ({ ...status, label: tStatus(status.value) }));

  const {
    activeView,
    setActiveView,
    views,
    isSubbarOpen,
    toggleSubbar,
    charactersToolbar,
    eventsCompact,
    setEventsCompact,
    eventsAutoCompact,
    setHasWorkspaceNavbar,
    setIdeasCaptureSlot,
  } = useWorkspaceView();

  // En pantallas anchas la captura de ideas vive en el piso 2 y no se oculta con la barra
  const showIdeasCapture = activeView === WORKSPACE_VIEW_KEYS.IDEAS && !isTablet;
  // En pantallas anchas las acciones flotantes de Tramas viven aquí
  const showEventsActions = activeView === WORKSPACE_VIEW_KEYS.EVENTS && !isTablet;
  // Resumen activo: elegido en el selector o forzado por el zoom del lienzo
  const eventsSummaryActive = eventsCompact || eventsAutoCompact;

  const { activeStory } = useStory();
  const { openDetail } = useSidebarDetail();

  // Menu de creación secundaria junto al botón principal (vista de eventos)
  const [createMenuAnchor, setCreateMenuAnchor] = useState(null);

  const {
    characters = [],
    events = [],
    eventConnections = [],
    boards = [],
    activeBoardId,
    selectBoard,
  } = useWorkspace();

  const { notes: loadedNotes = [], totalCount: notesCount } = useQuickNotes();
  const { openCreateEvent, openCreateChar } = useGlobalActions();
  const { prepareCreateChar } = useCharacterDrawer();

  const {
    chapters = [],
    activeChapter,
    activeChapterId,
    setActiveChapterId,
    workingStatus,
    setWorkingStatus,
    reviewMode,
    setReviewMode,
    wordCount: chapterWordCount,
    totalManuscriptWords,
    isDirty: isChapterDirty,
    diffSummary: chapterDiffSummary,
    createChapter,
    requestSaveCopy,
    copiesToReplace,
    maxVersions,
    writingPrefs,
    updateWritingPrefs,
    resetWritingPrefs,
    editorApiRef,
    setIsHistoryDrawerOpen,
    setIsDiffModalOpen,
  } = useManuscriptCore();

  // Menu de tableros para la vista de eventos
  const [boardMenuAnchor, setBoardMenuAnchor] = useState(null);
  const activeBoard = boards.find((b) => b.id === activeBoardId) || boards[0] || null;

  // Menu de capítulos para el subbar de manuscrito
  const [chapterMenuAnchor, setChapterMenuAnchor] = useState(null);
  const tFolders = useTranslations('contentFolders');
  const chapterMenu = useChapterMenu(chapters);

  // Avisa a las vistas que el navbar existe (así no duplican su propia barra de controles)
  useEffect(() => {
    setHasWorkspaceNavbar(true);
    return () => setHasWorkspaceNavbar(false);
  }, [setHasWorkspaceNavbar]);

  // Badge count per view
  const getBadgeCount = (viewId) => {
    if (viewId === WORKSPACE_VIEW_KEYS.EVENTS) return events.length;
    if (viewId === WORKSPACE_VIEW_KEYS.CHARACTERS) return characters.length;
    if (viewId === WORKSPACE_VIEW_KEYS.IDEAS) return notesCount;
    if (viewId === WORKSPACE_VIEW_KEYS.MANUSCRIPT) return chapters.length;
    return 0;
  };

  // Botón de acción principal contextual (Lado derecho del Piso 1)
  const handlePrimaryAction = () => {
    if (activeView === WORKSPACE_VIEW_KEYS.EVENTS) {
      openCreateEvent(activeBoardId);
    } else if (activeView === WORKSPACE_VIEW_KEYS.CHARACTERS) {
      if (charactersToolbar?.onCreate) {
        charactersToolbar.onCreate();
      } else {
        prepareCreateChar();
        openCreateChar();
      }
    } else if (activeView === WORKSPACE_VIEW_KEYS.IDEAS) {
      // Lleva el cursor a la captura rápida (en esta barra o sobre el muro)
      focusWhenReady(IDEA_CAPTURE_ID);
    } else if (activeView === WORKSPACE_VIEW_KEYS.MANUSCRIPT) {
      createChapter();
    }
  };

  const primaryActionLabel = {
    [WORKSPACE_VIEW_KEYS.EVENTS]: tBar('newScene'),
    [WORKSPACE_VIEW_KEYS.CHARACTERS]: tBar('newCharacter'),
    [WORKSPACE_VIEW_KEYS.IDEAS]: tBar('newNote'),
    [WORKSPACE_VIEW_KEYS.MANUSCRIPT]: tBar('newChapter'),
  }[activeView] || tCommon('create');

  // Acceso a las ideas desde Tramas; con la barra oculta sube al piso 1 para no perderse
  const ideasButton = showEventsActions ? (
    <Tooltip title={tBar('captureIdea')}>
      <Button
        size="small"
        variant="outlined"
        color="secondary"
        startIcon={<LightbulbOutlinedIcon sx={{ fontSize: 16 }} />}
        onClick={() => openDetail(DETAIL_VIEWS.NOTES)}
        sx={{ height: 34, px: 1.5, py: 0, fontWeight: 700, borderRadius: 1.8, bgcolor: 'background.paper', whiteSpace: 'nowrap' }}
      >
        {tBar('ideasCount', { count: loadedNotes.length > 99 ? '99+' : loadedNotes.length })}
      </Button>
    </Tooltip>
  ) : null;

  return (
    <Box
      sx={{
        width: '100%',
        bgcolor: 'background.paper',
        borderBottom: 1,
        borderColor: 'divider',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        zIndex: 4,
        flexShrink: 0,
        boxShadow: '0 6px 14px -12px rgba(30,20,10,0.45)',
      }}
    >
      {/* ═══════════════════════════════════════════════════════════════════════
          PISO 1: PESTAÑAS DE NAVEGACIÓN DEL WORKSPACE & BOTÓN HERO
          ═══════════════════════════════════════════════════════════════════════ */}
      <Box
        sx={{
          height: 52,
          minHeight: 52,
          pr: { xs: 1, sm: 2 },
          display: 'flex',
          alignItems: 'stretch',
          gap: 1.5,
          // Mide su ancho para compactarse cuando el panel de detalles le quita sitio
          containerType: 'inline-size',
          [SMALL_PHONE]: { pr: 0.75, gap: 0.75 },
        }}
      >
        {/* Lado Izquierdo: las secciones, en columnas iguales que llenan la fila */}
        <Tabs
          value={activeView}
          onChange={(e, val) => setActiveView(val)}
          variant="fullWidth"
          TabIndicatorProps={{ sx: { height: 3, bgcolor: 'primary.main' } }}
          sx={{ flex: 1, minWidth: 0, minHeight: 52 }}
        >
          {views.map((v) => {
            const isSelected = activeView === v.id;
            const count = getBadgeCount(v.id);
            const ViewIcon = v.icon;
            // En el teléfono solo la sección abierta lleva nombre; las demás quedan en icono y número
            const iconOnly = isMobile && !isSelected;

            return (
              <Tab
                key={v.id}
                value={v.id}
                data-tour={`tab-${v.id}`}
                aria-label={iconOnly ? v.navShortLabel : undefined}
                label={(
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 1,
                      width: '100%',
                      minWidth: 0,
                      '& .line-short': { display: 'none' },
                      // Sin sitio para los nombres completos se usan los cortos
                      '@container (max-width: 1230px)': {
                        '& .line-long': { display: 'none' },
                        '& .line-short': { display: 'inline' },
                      },
                      // En una barra angosta (el teléfono) el nombre baja bajo el icono
                      '@container (max-width: 790px)': {
                        flexWrap: 'wrap',
                        columnGap: 0.5,
                        rowGap: '2px',
                        '& .line-icon': { fontSize: 17 },
                        '& .line-name': { order: 3, flexBasis: '100%', textAlign: 'center', fontSize: '0.74rem', lineHeight: 1.25 },
                        '& .line-count': { minWidth: 17, px: 0.5, fontSize: '0.65rem', lineHeight: '16px' },
                      },
                    }}
                  >
                    <ViewIcon className="line-icon" sx={{ fontSize: 19, color: isSelected ? 'primary.main' : 'text.secondary' }} />
                    {!iconOnly && (
                      <Typography
                        className="line-name"
                        component="span"
                        noWrap
                        sx={{ minWidth: 0, fontWeight: isSelected ? 800 : 600, fontSize: '0.94rem', color: isSelected ? 'text.primary' : 'text.secondary' }}
                      >
                        <span className="line-long">{v.navLabel}</span>
                        <span className="line-short">{v.navShortLabel}</span>
                      </Typography>
                    )}
                    {count > 0 && (
                      <Box
                        component="span"
                        className="line-count"
                        sx={{
                          flexShrink: 0,
                          minWidth: 22,
                          px: 0.75,
                          borderRadius: '10px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          lineHeight: '20px',
                          bgcolor: isSelected ? (t) => alpha(t.palette.primary.main, 0.14) : 'action.hover',
                          color: isSelected ? 'primary.main' : 'text.secondary',
                        }}
                      >
                        {count > 99 ? '99+' : count}
                      </Box>
                    )}
                    {v.isUpcoming && (
                      <Chip
                        label={tBar('soon')}
                        size="small"
                        sx={{ height: 16, fontSize: '0.6rem', fontWeight: 700, bgcolor: 'action.hover', color: 'text.secondary', borderRadius: 1 }}
                      />
                    )}
                  </Box>
                )}
                sx={{
                  minHeight: 52,
                  minWidth: 0,
                  py: 0,
                  px: 1,
                  [SMALL_PHONE]: { px: 0 },
                  textTransform: 'none',
                  borderRight: '1px solid',
                  borderRightColor: (t) => alpha(t.palette.divider, 0.6),
                  transition: 'background-color 0.2s ease',
                  '&:hover': { bgcolor: 'action.hover' },
                  // En el teléfono la abierta se ensancha para que su nombre quepa entero
                  '&.Mui-selected': { bgcolor: (t) => alpha(t.palette.primary.main, 0.08), flexGrow: { xs: 2, sm: 1 } },
                }}
              />
            );
          })}
        </Tabs>

        {/* Lado Derecho: Botón de Acción Rápida & Toggle del Piso 2. Su ancho mínimo evita que las
            secciones se muevan al cambiar el texto del botón */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 1,
            flexShrink: 0,
            minWidth: { sm: 216, md: 236 },
            '@container (max-width: 900px)': { minWidth: 0 },
            [SMALL_PHONE]: { gap: 0.75 },
          }}
        >
          {!isSubbarOpen && ideasButton}

          {/* Botón Principal Contextual */}
          <Box sx={{ display: 'flex', gap: '1px' }}>
            <Button
              data-tour="primary-action"
              variant="contained"
              color="primary"
              size="small"
              aria-label={primaryActionLabel}
              onClick={handlePrimaryAction}
              sx={{
                fontWeight: 700,
                fontSize: { xs: '0.75rem', sm: '0.8rem' },
                textTransform: 'none',
                borderRadius: showEventsActions ? '20px 0 0 20px' : 2,
                height: 36,
                gap: 0.75,
                px: 2,
                py: 0,
                whiteSpace: 'nowrap',
                // En una barra angosta queda solo la cruz, para dejar sitio a las secciones
                '@container (max-width: 900px)': { minWidth: 0, width: 36, px: 0, '& .primary-label': { display: 'none' } },
              }}
            >
              <AddIcon fontSize="small" />
              <span className="primary-label">{primaryActionLabel}</span>
            </Button>
            {showEventsActions && (
              <Tooltip title={tBar('moreCreate')}>
                <Button
                  variant="contained"
                  color="primary"
                  size="small"
                  aria-label={tBar('moreCreate')}
                  aria-haspopup="menu"
                  aria-expanded={Boolean(createMenuAnchor)}
                  onClick={(e) => setCreateMenuAnchor(e.currentTarget)}
                  sx={{ minWidth: 0, width: 36, height: 36, p: 0, borderRadius: '0 20px 20px 0' }}
                >
                  <KeyboardArrowDownIcon fontSize="small" />
                </Button>
              </Tooltip>
            )}
          </Box>

          <Menu
            anchorEl={createMenuAnchor}
            open={Boolean(createMenuAnchor) && showEventsActions}
            onClose={() => setCreateMenuAnchor(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            PaperProps={{ sx: { minWidth: 190, borderRadius: 2 } }}
          >
            <MenuItem
              onClick={() => {
                setCreateMenuAnchor(null);
                prepareCreateChar();
                openCreateChar();
              }}
              sx={{ gap: 1.2, fontSize: '0.85rem' }}
            >
              <PersonAddIcon fontSize="small" />
              {tBar('createCharacter')}
            </MenuItem>
          </Menu>

          {/* Toggle para mostrar/ocultar el Piso 2 */}
          <Tooltip title={isSubbarOpen ? tBar('hideToolbar') : tBar('showToolbar')}>
            <IconButton
              size="small"
              onClick={toggleSubbar}
              sx={{
                border: 1,
                borderColor: 'divider',
                borderRadius: 1.8,
                p: 0.6,
                color: isSubbarOpen ? 'primary.main' : 'text.secondary',
                bgcolor: isSubbarOpen ? 'action.selected' : 'transparent',
              }}
            >
              <TuneIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* ═══════════════════════════════════════════════════════════════════════
          PISO 2: BARRA DE HERRAMIENTAS CONTEXTUAL DINÁMICA
          ═══════════════════════════════════════════════════════════════════════ */}
      <Collapse in={isSubbarOpen || showIdeasCapture} timeout={180}>
        {/* La barra mide su propio ancho: así se compacta cuando el panel de detalles le quita sitio */}
        <Box
          sx={{
            containerType: 'inline-size',
            borderTop: 1,
            borderColor: 'divider',
            // La captura de ideas va sobre papel; las demás barras, sobre un tono que separa sus controles
            bgcolor: activeView === WORKSPACE_VIEW_KEYS.IDEAS ? 'background.paper' : 'custom.subtle',
          }}
        >
        <Box
          sx={{
            // Con la línea superior iguala la altura de las cabeceras del panel de detalles
            minHeight: SUB_ROW_HEIGHT - 1,
            py: activeView === WORKSPACE_VIEW_KEYS.IDEAS ? 0.5 : 0.8,
            px: { xs: 1, sm: 2 },
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            columnGap: 1.5,
            rowGap: 0.8,
            // En pantallas anchas va en una sola fila; si ni compacta cabe, se desplaza en horizontal
            flexWrap: { xs: 'wrap', md: 'nowrap' },
            ...(activeView !== WORKSPACE_VIEW_KEYS.IDEAS && { overflowX: { md: 'auto' } }),
            // Los controles de cada sección entran con un fundido al cambiar de pestaña
            '& > *': { animation: 'soft-fade-in 260ms ease-out' },
            ...subRowCompactSx,
            ...(activeView === WORKSPACE_VIEW_KEYS.IDEAS && subRowWrapWhenNarrowSx),
          }}
        >
          {/* ── SUBBAR: TRAMAS & EVENTOS ─────────────────────────────────── */}
          {activeView === WORKSPACE_VIEW_KEYS.EVENTS && (
            <>
              {/* En el teléfono el selector de tablero cede sitio (recorta su nombre) antes que partir la barra */}
              <Box className="wb-group" sx={{ display: 'flex', alignItems: 'center', gap: 1.2, ...(isMobile && { flex: '1 1 0', minWidth: 0 }) }}>
                {/* Selector de Tablero */}
                {boards.length > 0 && (
                  <>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={(e) => setBoardMenuAnchor(e.currentTarget)}
                      endIcon={<KeyboardArrowDownIcon fontSize="small" />}
                      sx={{
                        height: 34,
                        py: 0,
                        px: 1.5,
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        textTransform: 'none',
                        borderRadius: 1.8,
                        borderColor: 'divider',
                        bgcolor: 'background.paper',
                        color: 'text.primary',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.8,
                        ...(isMobile && { minWidth: 0, maxWidth: '100%' }),
                      }}
                    >
                      <Box
                        sx={{
                          width: 10,
                          height: 10,
                          flexShrink: 0,
                          borderRadius: '50%',
                          bgcolor: activeBoard?.color || 'primary.main',
                          boxShadow: '0 0 4px rgba(0,0,0,0.2)',
                        }}
                      />
                      <Typography variant="caption" noWrap sx={{ fontWeight: 700, minWidth: 0 }}>
                        {activeBoard ? listText('board', activeBoard.name) : tBar('board')}
                      </Typography>
                    </Button>

                    <Menu
                      anchorEl={boardMenuAnchor}
                      open={Boolean(boardMenuAnchor)}
                      onClose={() => setBoardMenuAnchor(null)}
                      PaperProps={{ sx: { minWidth: 180, borderRadius: 2 } }}
                    >
                      <Box sx={{ px: 2, py: 0.5, borderBottom: 1, borderColor: 'divider' }}>
                        <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary' }}>
                          {tBar('boardsHeading', { count: boards.length })}
                        </Typography>
                      </Box>
                      {boards.map((b) => (
                        <MenuItem
                          key={b.id}
                          selected={b.id === activeBoardId}
                          onClick={() => {
                            // Además de marcarlo, hay que traer sus eventos al lienzo
                            if (b.id !== activeBoardId) selectBoard({ storyId: activeStory?.id, boardId: b.id });
                            setBoardMenuAnchor(null);
                          }}
                          sx={{ display: 'flex', alignItems: 'center', gap: 1.2, py: 0.8 }}
                        >
                          <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: b.color || 'primary.main' }} />
                          <Typography variant="body2" sx={{ fontWeight: b.id === activeBoardId ? 800 : 500, flexGrow: 1 }}>
                            {listText('board', b.name)}
                          </Typography>
                          {b.id === activeBoardId && <CheckIcon fontSize="small" color="primary" />}
                        </MenuItem>
                      ))}
                    </Menu>
                  </>
                )}

                {/* Métricas rápidas */}
                <Typography className="wb-l3-hide" variant="caption" sx={{ fontSize: '0.8rem', color: 'text.secondary', whiteSpace: 'nowrap' }}>
                  {tBar.rich('sceneStats', {
                    scenes: events.length,
                    connections: eventConnections.length,
                    strong: (chunks) => <Box component="strong" sx={{ color: 'text.primary' }}>{chunks}</Box>,
                  })}
                </Typography>
              </Box>

              {/* Lado derecho de Tramas: ayuda, selector Detallada / Resumen y acceso a ideas */}
              <Box className="wb-group" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, ml: 'auto', flexWrap: 'wrap', ...(isMobile && { flexShrink: 0, flexWrap: 'nowrap' }) }}>
                {activeStory && (
                  <Tooltip title={tBar('doubleClickTooltip')}>
                    <Typography className="wb-l2-hide" variant="caption" sx={{ display: { xs: 'none', lg: 'block' }, fontSize: '0.8rem', color: 'text.secondary' }}>
                      {tBar('doubleClickHint')}
                    </Typography>
                  </Tooltip>
                )}

                <Tooltip title={eventsAutoCompact ? tBar('zoomSummary') : ''}>
                  <Box
                    role="group"
                    aria-label={tBar('eventsView')}
                    sx={{ display: 'flex', gap: 0.25, p: '3px', height: 34, borderRadius: 1.8, border: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
                  >
                    {[
                      { summary: false, label: tBar('detailed') },
                      // En un teléfono angosto basta «Resumen»: el color ya avisa de que lo activó el zoom
                      { summary: true, label: eventsAutoCompact && !isSmallPhone ? tBar('summaryAuto') : tBar('summary') },
                    ].map((option) => {
                      const active = eventsSummaryActive === option.summary;
                      const activeColor = eventsAutoCompact ? 'warning' : 'primary';
                      return (
                        <Button
                          key={String(option.summary)}
                          color="inherit"
                          aria-pressed={active}
                          onClick={() => setEventsCompact(option.summary)}
                          sx={{
                            minWidth: 0,
                            py: 0,
                            px: 1.5,
                            [SMALL_PHONE]: { px: 1.1 },
                            fontSize: '0.78rem',
                            fontWeight: active ? 700 : 600,
                            borderRadius: 1.2,
                            whiteSpace: 'nowrap',
                            color: active ? `${activeColor}.contrastText` : 'text.secondary',
                            bgcolor: active ? `${activeColor}.main` : 'transparent',
                            '&:hover': { bgcolor: active ? `${activeColor}.main` : 'action.hover' },
                          }}
                        >
                          {option.label}
                        </Button>
                      );
                    })}
                  </Box>
                </Tooltip>

                {isSubbarOpen && ideasButton}
              </Box>
            </>
          )}

          {/* ── SUBBAR: PERSONAJES ────────────────────────────────────────── */}
          {activeView === WORKSPACE_VIEW_KEYS.CHARACTERS && <CharactersToolbar />}

          {/* ── SUBBAR: PIZARRA DE IDEAS ─────────────────────────────────── */}
          {/* Ranura donde la vista de Ideas monta su captura rápida; siempre montada para recibirla */}
          <Box
            ref={setIdeasCaptureSlot}
            sx={{
              display: showIdeasCapture ? 'block' : 'none',
              flex: '1 1 480px',
              minWidth: 0,
              minHeight: 47,
            }}
          />
          {activeView === WORKSPACE_VIEW_KEYS.IDEAS && isSubbarOpen && <IdeasToolbar />}

          {/* ── SUBBAR: MANUSCRITO ───────────────────────────────────────── */}
          {activeView === WORKSPACE_VIEW_KEYS.MANUSCRIPT && isMobile && (
            <ManuscriptMobileToolbar statuses={chapterStatuses} />
          )}
          {activeView === WORKSPACE_VIEW_KEYS.MANUSCRIPT && !isMobile && (
            <>
              <Box className="wb-group" sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                {/* Selector de Capítulo Activo */}
                {chapters.length > 0 && (
                  <>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={(e) => setChapterMenuAnchor(e.currentTarget)}
                      endIcon={<KeyboardArrowDownIcon fontSize="small" />}
                      sx={{
                        height: 34,
                        py: 0,
                        px: 1.5,
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        textTransform: 'none',
                        borderRadius: 1.8,
                        borderColor: 'divider',
                        bgcolor: 'background.paper',
                        color: 'text.primary',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.8,
                      }}
                    >
                      <AutoStoriesIcon sx={{ fontSize: 16, color: 'primary.main' }} />
                      <Typography className="wb-truncate" variant="caption" sx={{ fontWeight: 700, fontSize: '0.8rem', maxWidth: 180 }} noWrap>
                        {activeChapter ? activeChapter.title : tBar('selectChapter')}
                      </Typography>
                    </Button>

                    <Menu
                      anchorEl={chapterMenuAnchor}
                      open={Boolean(chapterMenuAnchor)}
                      onClose={() => setChapterMenuAnchor(null)}
                      PaperProps={{ sx: { minWidth: 200, borderRadius: 2 } }}
                    >
                      <Box sx={{ px: 2, py: 0.5, borderBottom: 1, borderColor: 'divider' }}>
                        <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary' }}>
                          {chapterMenu.activeFolder
                            ? tFolders('folder', { name: chapterMenu.activeFolder.name })
                            : tBar('chaptersHeading', { count: chapters.length })}
                        </Typography>
                      </Box>
                      {chapterMenu.renderEntries({
                        activeChapterId,
                        onPick: (chapterId) => {
                          setActiveChapterId(chapterId);
                          setChapterMenuAnchor(null);
                        },
                        itemSx: { py: 0.8 },
                      })}
                    </Menu>
                  </>
                )}

                {/* Selector de estado narrativo */}
                <FormControl size="small">
                  <Select
                    value={workingStatus || 'draft'}
                    onChange={(e) => setWorkingStatus(e.target.value)}
                    sx={{
                      height: 34,
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      borderRadius: 1.8,
                      bgcolor: 'background.paper',
                      '& .MuiSelect-select': { py: 0, pl: 1.5, display: 'flex', alignItems: 'center' },
                    }}
                  >
                    {chapterStatuses.map((status) => (
                      <MenuItem key={status.value} value={status.value} sx={{ fontSize: '0.8rem' }}>
                        <Box component="span" sx={{ width: 8, height: 8, mr: 1, borderRadius: '50%', flexShrink: 0, bgcolor: status.color }} />
                        {/* En una barra muy angosta el selector muestra solo el punto de color */}
                        <span className="wb-l3-hide">{status.label}</span>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                {/* Estado de la copia de seguridad: informa y abre la comparación de cambios */}
                <Tooltip
                  title={
                    isChapterDirty
                      ? tBar('seeChangesTooltip')
                      : tBar('noChanges')
                  }
                >
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<DifferenceIcon sx={{ fontSize: 15 }} />}
                    onClick={() => setIsDiffModalOpen(true)}
                    className="wb-l3-icon"
                    aria-label={isChapterDirty ? tBar('seeChanges') : tBar('upToDateSeeChanges')}
                    sx={{
                      whiteSpace: 'nowrap',
                      height: 34,
                      py: 0,
                      px: 1.4,
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      textTransform: 'none',
                      borderRadius: 1.8,
                      bgcolor: 'background.paper',
                      color: isChapterDirty ? 'custom.status.warning' : 'custom.status.success',
                      borderColor: isChapterDirty ? 'custom.status.warning' : 'divider',
                      '&:hover': {
                        bgcolor: 'action.hover',
                        borderColor: isChapterDirty ? 'custom.status.warning' : 'divider',
                      },
                    }}
                  >
                    {isChapterDirty ? (
                      <span className="wb-label">
                        <span className="wb-l1-hide">{tBar('seeChanges')} </span>
                        {`+${chapterDiffSummary?.addedLines || 0} −${chapterDiffSummary?.removedLines || 0}`}
                      </span>
                    ) : (
                      <span className="wb-label">
                        <span className="wb-l1-hide">{tBar('upToDate')} · </span>{tBar('seeChanges')}
                      </span>
                    )}
                  </Button>
                </Tooltip>

                {/* Conteo de palabras */}
                <Typography className="wb-l2-hide" variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                  {tBar('words', { count: chapterWordCount })}
                </Typography>
              </Box>

              {/* Botones de acción narrativa del Subbar */}
              <Box className="wb-group" sx={{ display: 'flex', alignItems: 'center', gap: 0.8, ml: 'auto', flexWrap: 'wrap' }}>
                {/* Formato del texto: negrita, tamaño de letra y menú Vista */}
                <WritingToolbar
                  onBold={() => editorApiRef.current?.toggleBold()}
                  prefs={writingPrefs}
                  onChangePrefs={updateWritingPrefs}
                  onResetPrefs={resetWritingPrefs}
                />

                {/* Toggle Modo Revisión en Vivo */}
                <Tooltip title={reviewMode ? tBar('closeReview') : tBar('openReview')}>
                  <Button
                    size="small"
                    variant={reviewMode ? 'contained' : 'outlined'}
                    color={reviewMode ? 'success' : 'inherit'}
                    startIcon={<RateReviewOutlinedIcon sx={{ fontSize: 15 }} />}
                    onClick={() => setReviewMode((prev) => !prev)}
                    className="wb-l2-icon"
                    aria-label={reviewMode ? tBar('reviewOn') : tBar('reviewMode')}
                    sx={{
                      whiteSpace: 'nowrap',
                      height: 34,
                      fontSize: '0.8rem',
                      py: 0,
                      px: 1.4,
                      textTransform: 'none',
                      fontWeight: 600,
                      borderRadius: 1.8,
                      ...(!reviewMode && { borderColor: 'divider', bgcolor: 'background.paper' }),
                    }}
                  >
                    <span className="wb-label">{reviewMode ? tBar('reviewOn') : tBar('reviewMode')}</span>
                  </Button>
                </Tooltip>

                {/* Copia de seguridad: distinta del autoguardado (el texto ya se guarda solo) */}
                <Tooltip
                  title={
                    isChapterDirty
                      ? tBar(copiesToReplace > 0 ? 'backupTooltipReplace' : 'backupTooltip', { max: maxVersions })
                      : tBar('noChanges')
                  }
                >
                  <span>
                    <Button
                      size="small"
                      variant="outlined"
                      color="primary"
                      startIcon={<BookmarkAddOutlinedIcon sx={{ fontSize: 15 }} />}
                      onClick={requestSaveCopy}
                      disabled={!isChapterDirty}
                      className="wb-l2-icon"
                      aria-label={tBar('createBackup')}
                      sx={{
                        whiteSpace: 'nowrap',
                        height: 34,
                        fontSize: '0.8rem',
                        py: 0,
                        px: 1.4,
                        fontWeight: 700,
                        textTransform: 'none',
                        borderRadius: 1.8,
                        bgcolor: 'background.paper',
                      }}
                    >
                      <span className="wb-label">
                        <span className="wb-l1-hide">{tBar('createBackup')}</span>
                        <span className="wb-short">{tBar('createBackupShort')}</span>
                      </span>
                    </Button>
                  </span>
                </Tooltip>

                {/* Historial de Versiones */}
                <Tooltip title={tBar('history', { max: maxVersions })}>
                  <IconButton
                    size="small"
                    onClick={() => setIsHistoryDrawerOpen(true)}
                    sx={{
                      width: 34,
                      height: 34,
                      border: 1,
                      borderColor: 'divider',
                      borderRadius: 1.8,
                      bgcolor: 'background.paper',
                    }}
                  >
                    <HistoryIcon sx={{ fontSize: 18 }} />
                  </IconButton>
                </Tooltip>
              </Box>
            </>
          )}
        </Box>
        </Box>
      </Collapse>
    </Box>
  );
}
