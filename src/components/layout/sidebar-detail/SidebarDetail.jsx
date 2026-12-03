import React, { useRef } from 'react';
import {
  Box,
  IconButton,
  Tooltip,
  SwipeableDrawer,
  Button,
  Typography,
  useMediaQuery,
  useTheme,
  Collapse,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PersonIcon from '@mui/icons-material/Person';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import PushPinIcon from '@mui/icons-material/PushPin';
import PushPinOutlinedIcon from '@mui/icons-material/PushPinOutlined';
import { useSidebarDetail, DETAIL_VIEWS } from '../../../context/SidebarDetailContext';
import CharactersDetailView from './CharactersDetailView';
import NotesDetailView from './NotesDetailView';
import PlotsDetailView from './PlotsDetailView';
import ProgressPanel from '../../../modules/progress/ProgressPanel';
import { TOP_ROW_HEIGHT, SUB_ROW_HEIGHT } from '../../../constants/barLayout';
import { useTranslations } from 'next-intl';

// Secciones del panel, en el mismo orden que las pestañas de la barra lateral
const PANEL_VIEWS = [
  { value: DETAIL_VIEWS.NOTES, id: 'ideas', Icon: LightbulbOutlinedIcon },
  { value: DETAIL_VIEWS.CHARACTERS, id: 'characters', Icon: PersonIcon },
  { value: DETAIL_VIEWS.PLOTS, id: 'plots', Icon: AccountTreeOutlinedIcon },
];

// Colores de todo el panel en un solo lugar; las vistas montadas por portal también los heredan.
// Marco en el pergamino de la barra lateral, fondo de trabajo un tono más claro y campos en papel.
// Cabeceras, pies y barras de cada vista solo llevan la clase `detail-panel-bar`.
const panelSurfaceSx = {
  bgcolor: 'custom.canvas',
  '& .detail-panel-bar': { bgcolor: 'custom.sidebar' },
  // La cabecera de cada vista mide lo mismo que la barra de herramientas de la zona de trabajo
  '& .detail-subheader': { minHeight: SUB_ROW_HEIGHT },
  '& .MuiOutlinedInput-root': { bgcolor: 'background.paper' },
};

const panelControlSx = (active) => ({
  width: 32,
  height: 32,
  border: 1,
  borderColor: active ? 'primary.main' : 'divider',
  bgcolor: active ? 'action.selected' : 'background.paper',
  borderRadius: 1.5,
});

function SidebarDetail({
  storyId,
  characters = [],
  relationships = [],
  focusedCharacterId = null,
  onOpenCreateCharacter,
  onOpenEditCharacter,
  onOpenCloneCharacter,
  onDeleteCharacter,
  onSetCharactersGlobal,
  onCopyCharactersAsLocal,
  onRoleChange,
  onCreateRelationship,
  onDeleteRelationship,
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const t = useTranslations('detailPanel');
  const tProgress = useTranslations('progress');
  const tCommon = useTranslations('common');

  const {
    isOpen,
    activeView,
    isExpanded,
    isPinned,
    togglePinned,
    closeDetail,
    setDetailView,
    characterPanelKey,
    setCharacterSlot,
    eventPanelActive,
    setEventSlot,
    activeCatalog,
  } = useSidebarDetail();

  const isLargeScreen = useMediaQuery(theme.breakpoints.up('lg'));

  // Mientras el panel se cierra se sigue dibujando la última sección, para que salga con su contenido
  const lastViewRef = useRef(activeView);
  if (activeView) lastViewRef.current = activeView;
  const view = activeView || lastViewRef.current;

  const hasCharacterTask = Boolean(characterPanelKey);
  // Un catálogo abierto desde la ficha la aparta sin perder lo escrito
  const showCharacterSheet = hasCharacterTask && !activeCatalog;
  // Con el panel angosto los nombres de las secciones van sin icono para que quepan los tres
  const showTabIcons = isMobile || isExpanded || isLargeScreen;

  const containerContent = (
    <Box
      sx={{
        width: {
          xs: '100vw',
          sm: isExpanded ? 540 : 360,
          md: isExpanded ? 560 : 360,
          lg: isExpanded ? 640 : 440,
        },
        height: '100%',
        ...panelSurfaceSx,
        display: 'flex',
        flexDirection: 'column',
        borderRight: { xs: 0, sm: '1px solid' },
        borderRightColor: { sm: 'divider' },
        position: 'relative',
        zIndex: 8,
        flexShrink: 0,
        boxShadow: { xs: 'none', sm: '4px 0 24px rgba(0,0,0,0.06)' },
        transition: 'width 0.22s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      {/* Mobile drag handle */}
      {isMobile && (
        <Box className="detail-panel-bar" sx={{ display: 'flex', justifyContent: 'center', pt: 1, pb: 0.4 }}>
          <Box sx={{ width: 42, height: 4, borderRadius: 2, bgcolor: 'text.disabled', opacity: 0.6 }} />
        </Box>
      )}

      {/* ─── Unified Header for SidebarDetail ─────────────────────────────── */}
      <Box
        className="detail-panel-bar"
        sx={{
          px: 1.5,
          py: 0.8,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: 1,
          borderColor: 'divider',
          minHeight: TOP_ROW_HEIGHT,
          flexShrink: 0,
          gap: 1,
        }}
      >
        {/* El conmutador de secciones hace de título; Progreso va aparte y solo lleva su nombre */}
        {view === DETAIL_VIEWS.PROGRESS ? (
          <Typography component="h2" noWrap sx={{ flex: 1, minWidth: 0, pl: 0.5, fontWeight: 800, fontSize: '1rem', lineHeight: '36px' }}>
            {tProgress('title')}
          </Typography>
        ) : (
        <Box
          role="group"
          data-tour="panel-sections"
          aria-label={t('section')}
          sx={{ display: 'flex', flex: 1, minWidth: 0, gap: 0.25, p: '3px', height: 36, borderRadius: 1.8, border: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
        >
          {PANEL_VIEWS.map(({ value, id, Icon }) => {
            const active = view === value;
            return (
              <Button
                key={value}
                color="inherit"
                aria-pressed={active}
                startIcon={showTabIcons ? <Icon sx={{ fontSize: '16px !important' }} /> : null}
                onClick={() => setDetailView(value)}
                sx={{
                  flex: '1 1 auto',
                  minWidth: 0,
                  py: 0,
                  px: 0.8,
                  fontSize: '0.76rem',
                  fontWeight: active ? 700 : 600,
                  textTransform: 'none',
                  whiteSpace: 'nowrap',
                  borderRadius: 1.2,
                  color: active ? 'primary.contrastText' : 'text.secondary',
                  bgcolor: active ? 'primary.main' : 'transparent',
                  '& .MuiButton-startIcon': { mr: 0.6, ml: 0 },
                  '&:hover': { bgcolor: active ? 'primary.main' : 'action.hover' },
                }}
              >
                {t(id)}
              </Button>
            );
          })}
        </Box>
        )}

        {/* Action Controls: Pin / Close */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, flexShrink: 0 }}>
          {/* Pin/Dock Button on Desktop */}
          {!isMobile && (
            <Tooltip title={isPinned ? t('unpin') : t('pin')}>
              <IconButton
                size="small"
                onClick={togglePinned}
                color={isPinned ? 'primary' : 'default'}
                sx={panelControlSx(isPinned)}
              >
                {isPinned ? <PushPinIcon fontSize="small" /> : <PushPinOutlinedIcon fontSize="small" />}
              </IconButton>
            </Tooltip>
          )}

          {/* Close Button */}
          <Tooltip title={tCommon('close')}>
            <IconButton
              size="small"
              aria-label={tCommon('close')}
              onClick={closeDetail}
              sx={{
                ...panelControlSx(false),
                '&:hover': { bgcolor: 'error.main', color: '#fff', borderColor: 'error.main' },
              }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* ─── Dynamic Child View ───────────────────────────────────────────── */}
      {/* Ficha de personaje: ocupa el panel en lugar de la lista; la monta quien la pidió */}
      {hasCharacterTask && (
        <Box
          ref={setCharacterSlot}
          sx={{ display: view === DETAIL_VIEWS.CHARACTERS && showCharacterSheet ? 'flex' : 'none', flexDirection: 'column', flexGrow: 1, minHeight: 0, overflow: 'hidden' }}
        />
      )}

      {view === DETAIL_VIEWS.CHARACTERS && (
        // La lista sigue montada mientras hay una ficha abierta, para volver a la misma pestaña.
        // Al reaparecer (display: none → flex) la animación de regreso se reproduce sola.
        <Box
          sx={{
            display: showCharacterSheet ? 'none' : 'flex',
            flexDirection: 'column',
            flexGrow: 1,
            minHeight: 0,
            animation: 'detail-panel-back 240ms cubic-bezier(0.2, 0, 0, 1)',
          }}
        >
          <CharactersDetailView
            storyId={storyId}
            characters={characters}
            relationships={relationships}
            focusedCharacterId={focusedCharacterId}
            isExpanded={isExpanded}
            onOpenCreateCharacter={onOpenCreateCharacter}
            onOpenEditCharacter={onOpenEditCharacter}
            onOpenCloneCharacter={onOpenCloneCharacter}
            onDeleteCharacter={onDeleteCharacter}
            onSetCharactersGlobal={onSetCharactersGlobal}
            onCopyCharactersAsLocal={onCopyCharactersAsLocal}
            onRoleChange={onRoleChange}
            onCreateRelationship={onCreateRelationship}
            onDeleteRelationship={onDeleteRelationship}
          />
        </Box>
      )}

      {view === DETAIL_VIEWS.NOTES && (
        <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0, animation: 'detail-fade-in 220ms ease-out' }}>
          <NotesDetailView isExpanded={isExpanded} />
        </Box>
      )}

      {/* Escena (crear, editar, historial o respaldo): la monta la vista de tramas */}
      {eventPanelActive && (
        <Box
          ref={setEventSlot}
          sx={{ display: view === DETAIL_VIEWS.PLOTS ? 'flex' : 'none', flexDirection: 'column', flexGrow: 1, minHeight: 0, overflow: 'hidden' }}
        />
      )}

      {view === DETAIL_VIEWS.PLOTS && (
        // La lista sigue montada mientras hay un evento abierto, para conservar la búsqueda y los tableros plegados
        <Box
          sx={{
            display: eventPanelActive ? 'none' : 'flex',
            flexDirection: 'column',
            flexGrow: 1,
            minHeight: 0,
            animation: 'detail-panel-back 240ms cubic-bezier(0.2, 0, 0, 1)',
          }}
        >
          <PlotsDetailView />
        </Box>
      )}

      {view === DETAIL_VIEWS.PROGRESS && (
        <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0, animation: 'detail-fade-in 220ms ease-out' }}>
          <ProgressPanel />
        </Box>
      )}
    </Box>
  );

  // Mobile Drawer vs Desktop Stationary Flex Container
  if (isMobile) {
    return (
      // Se cierra también deslizando hacia abajo; lo escrito en una ficha se conserva
      <SwipeableDrawer
        anchor="bottom"
        open={isOpen}
        onClose={closeDetail}
        onOpen={() => {}}
        disableSwipeToOpen
        PaperProps={{
          sx: {
            height: '85vh',
            maxHeight: '90vh',
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            overflow: 'hidden',
          },
        }}
      >
        {containerContent}
      </SwipeableDrawer>
    );
  }

  return (
    // Se despliega y se recoge cambiando su ancho: la zona central se acomoda sin saltos
    <Collapse
      orientation="horizontal"
      in={isOpen}
      timeout={260}
      mountOnEnter
      unmountOnExit
      sx={{
        height: '100%',
        flexShrink: 0,
        // Anclado al borde derecho: parece salir de detrás de la barra lateral
        '& .MuiCollapse-wrapper': { height: '100%', justifyContent: 'flex-end' },
      }}
    >
      {containerContent}
    </Collapse>
  );
}

export default React.memo(SidebarDetail);
