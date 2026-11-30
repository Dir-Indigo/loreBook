import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { Box, Typography, TextField, InputAdornment, ButtonBase, Collapse, useMediaQuery, useTheme } from '@mui/material';
import { getLuminance } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { useStory } from '../../../context/StoryContext';
import { useWorkspaceData } from '../../../context/WorkspaceContext';
import { useGlobalActions } from '../../../context/GlobalActionsContext';
import { useSidebarDetail } from '../../../context/SidebarDetailContext';
import { useWorkspaceView, WORKSPACE_VIEW_KEYS } from '../../../context/WorkspaceViewContext';
import { useEventOrder } from '../../../hooks/useEventOrder';
import IconAction from '../../common/IconAction';
import Illustration from '../../common/Illustration';
import CustomButton from '../../common/CustomButton';
import { corkBoardSx, boardLabelSx } from '../../../constants/corkStyles';
import { DEFAULT_ENTITY_COLOR, EVENT_IMPORTANCE, normalizeImportance } from '../../../constants/constants';
import { useTranslations } from 'next-intl';
import { useListLabel } from '../../../i18n/lists';

const RIBBON_SHAPE = 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)';

// Fila de un evento: el mismo marcador numerado de su carta en el lienzo
function EventRow({ event, number, onOpen }) {
  const t = useTranslations('plotsPanel');
  const tImportance = useTranslations('importance');
  const accent = event.color_tag || DEFAULT_ENTITY_COLOR;
  const importance = normalizeImportance(event.importance_level);
  const relevance = EVENT_IMPORTANCE.some((item) => item.value === importance) ? tImportance(importance) : undefined;
  const characters = (event.event_characters || []).map((link) => link.character).filter(Boolean);

  return (
    <ButtonBase
      onClick={() => onOpen(event)}
      sx={{
        display: 'flex',
        alignItems: 'stretch',
        justifyContent: 'flex-start',
        gap: 1.2,
        width: '100%',
        minHeight: 52,
        pl: 1.2,
        pr: 0.8,
        textAlign: 'left',
        fontFamily: 'inherit',
        borderTop: 1,
        borderColor: 'divider',
        '&:hover, &.Mui-focusVisible': { bgcolor: 'action.hover' },
      }}
    >
      <Box
        sx={{
          width: 26,
          height: 36,
          pt: '8px',
          flexShrink: 0,
          alignSelf: 'flex-start',
          textAlign: 'center',
          bgcolor: accent,
          // Sobre colores claros el número va en café para que se lea
          color: getLuminance(accent) > 0.4 ? '#5c3a1c' : '#fff',
          clipPath: RIBBON_SHAPE,
          fontSize: '0.72rem',
          lineHeight: 1.2,
          fontWeight: 800,
        }}
      >
        {number}
      </Box>
      <Box sx={{ flexGrow: 1, minWidth: 0, alignSelf: 'center', py: 0.8 }}>
        <Typography variant="body2" noWrap sx={{ fontWeight: 700, fontSize: '0.82rem' }}>
          {event.title}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mt: 0.2 }}>
          <Typography variant="caption" noWrap sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>
            {relevance}
          </Typography>
          {characters.length > 0 && (
            <Box
              role="img"
              aria-label={t('characters', { names: characters.map((character) => character.name).join(', ') })}
              sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}
            >
              {characters.slice(0, 5).map((character) => (
                <Box key={character.id} sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: character.color_tag || 'text.disabled' }} />
              ))}
              {characters.length > 5 && (
                <Typography variant="caption" sx={{ fontSize: '0.64rem', color: 'text.secondary' }}>
                  +{characters.length - 5}
                </Typography>
              )}
            </Box>
          )}
        </Box>
      </Box>
      <ChevronRightIcon sx={{ fontSize: 18, alignSelf: 'center', color: 'text.secondary' }} />
    </ButtonBase>
  );
}

/**
 * Tramas dentro del panel de detalles: los tableros de la historia con sus eventos.
 * Cada evento abre su ficha en el mismo panel, sin cambiar de sección.
 */
export default function PlotsDetailView() {
  const router = useRouter();
  const t = useTranslations('plotsPanel');
  const tCommon = useTranslations('common');
  const listText = useListLabel();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { activeStoryId } = useStory();
  const { boards, allEvents, eventConnections, activeBoardId } = useWorkspaceData();
  const { requestEventPanel, openCreateEvent } = useGlobalActions();
  const { closeDetail } = useSidebarDetail();
  const { setActiveView } = useWorkspaceView();
  const orderMap = useEventOrder(allEvents, eventConnections);

  const [query, setQuery] = useState('');
  const [closedBoards, setClosedBoards] = useState({});
  const search = query.trim().toLowerCase();

  // Tableros en el orden del árbol lateral, cada uno con su profundidad
  const orderedBoards = useMemo(() => {
    const result = [];
    const visit = (parentId, depth) => {
      boards
        .filter((board) => (board.parent_board_id || null) === parentId)
        .forEach((board) => {
          result.push({ board, depth });
          visit(board.id, depth + 1);
        });
    };
    visit(null, 0);
    return result;
  }, [boards]);

  const numberOf = (event) => orderMap.get(event.id) ?? Math.round(Number(event.order_index) || 1);

  const sections = orderedBoards
    .map((section) => ({
      ...section,
      events: allEvents
        .filter((event) => event.board_id === section.board.id)
        .filter((event) => !search || (event.title || '').toLowerCase().includes(search))
        .sort((a, b) => numberOf(a) - numberOf(b)),
    }))
    // Al buscar solo quedan los tableros con coincidencias
    .filter((section) => !search || section.events.length > 0);

  const openEvent = (event) => requestEventPanel({ type: 'view', event });

  const openCanvas = () => {
    setActiveView(WORKSPACE_VIEW_KEYS.EVENTS);
    if (router.pathname !== '/dashboard') router.push('/dashboard');
    if (isMobile) closeDetail(); // en el teléfono el panel tapa el lienzo
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0, overflow: 'hidden' }}>
      <Box className="detail-panel-bar detail-subheader" sx={{ display: 'flex', alignItems: 'center', gap: 0.6, px: 1.2, py: 0.8, borderBottom: 1, borderColor: 'divider' }}>
        <TextField
          size="small"
          fullWidth
          placeholder={t('searchEvent')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          inputProps={{ 'aria-label': t('searchEventLabel') }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
              </InputAdornment>
            ),
            endAdornment: query ? (
              <InputAdornment position="end">
                <IconAction label={tCommon('clearSearch')} size="small" onClick={() => setQuery('')} sx={{ p: 0.2 }}>
                  <ClearIcon sx={{ fontSize: 14 }} />
                </IconAction>
              </InputAdornment>
            ) : null,
            sx: { height: 32, fontSize: '0.78rem', borderRadius: 2 },
          }}
        />
        <IconAction label={t('seeCanvas')} size="small" onClick={openCanvas} sx={{ p: 0.6 }}>
          <OpenInNewIcon sx={{ fontSize: 17 }} />
        </IconAction>
      </Box>

      <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 1.5, ...corkBoardSx }}>
        {sections.length === 0 ? (
          <Box sx={{ ...boardLabelSx, textAlign: 'center', py: 3, mt: 2, color: 'text.secondary' }}>
            <Illustration name={search ? 'search' : 'timeline'} width={180} sx={{ mb: 1 }} />
            <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>
              {search ? t('noMatch') : t('noBoards')}
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.4 }}>
            {sections.map(({ board, depth, events }) => {
              // Al buscar los tableros se muestran desplegados para ver las coincidencias
              const open = Boolean(search) || !closedBoards[board.id];
              return (
                <Box
                  key={board.id}
                  sx={{
                    flexShrink: 0,
                    ml: search ? 0 : depth * 1.8,
                    bgcolor: 'background.paper',
                    borderRadius: 2,
                    overflow: 'hidden',
                    boxShadow: '0 2px 6px rgba(40,25,10,0.22)',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', pr: 0.6 }}>
                    <ButtonBase
                      aria-expanded={open}
                      onClick={() => setClosedBoards((current) => ({ ...current, [board.id]: !current[board.id] }))}
                      sx={{ flexGrow: 1, minWidth: 0, justifyContent: 'flex-start', gap: 0.8, px: 1, py: 1, textAlign: 'left', fontFamily: 'inherit' }}
                    >
                      <ExpandMoreIcon sx={{ fontSize: 18, color: 'text.secondary', transform: open ? 'none' : 'rotate(-90deg)', transition: 'transform 0.15s ease' }} />
                      <Box sx={{ width: 10, height: 10, borderRadius: '3px', flexShrink: 0, bgcolor: board.color || DEFAULT_ENTITY_COLOR }} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="subtitle2" noWrap sx={{ fontWeight: 800, fontSize: '0.82rem', lineHeight: 1.3 }}>
                          {listText('board', board.name)}
                        </Typography>
                        <Typography variant="caption" noWrap sx={{ display: 'block', fontSize: '0.66rem', color: 'text.secondary' }}>
                          {t('events', { count: events.length })}
                          {board.id === activeBoardId ? t('onCanvas') : ''}
                        </Typography>
                      </Box>
                    </ButtonBase>
                    <IconAction label={t('newEventIn', { board: listText('board', board.name) })} size="small" color="primary" onClick={() => openCreateEvent(board.id)} sx={{ p: 0.5 }}>
                      <AddIcon sx={{ fontSize: 18 }} />
                    </IconAction>
                  </Box>

                  <Collapse in={open} timeout="auto">
                    {events.map((event) => (
                      <EventRow key={event.id} event={event} number={numberOf(event)} onOpen={openEvent} />
                    ))}
                    {events.length === 0 && (
                      <Typography variant="body2" sx={{ borderTop: 1, borderColor: 'divider', px: 1.5, py: 1.2, fontSize: '0.76rem', color: 'text.secondary' }}>
                        {t('noEvents')}
                      </Typography>
                    )}
                  </Collapse>
                </Box>
              );
            })}
          </Box>
        )}
      </Box>

      <Box className="detail-panel-bar" sx={{ p: 1.2, borderTop: 1, borderColor: 'divider' }}>
        <CustomButton fullWidth size="small" startIcon={<AddIcon />} disabled={!activeStoryId} onClick={() => openCreateEvent(activeBoardId)}>
          {t('newEvent')}
        </CustomButton>
      </Box>
    </Box>
  );
}
