import React, { useState, useMemo, useRef } from 'react';
import {
  Box,
  Snackbar,
  Alert,
  Fab,
  Badge,
  Tooltip,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import { useStory } from '../../../context/StoryContext';
import { useWorkspace } from '../../../context/WorkspaceContext';
import { useQuickNotes } from '../../../context/QuickNotesContext';
import { useGlobalActions } from '../../../context/GlobalActionsContext';
import { useCharacterDrawer } from '../../../context/CharacterDrawerContext';
import { useSidebarDetail, DETAIL_VIEWS } from '../../../context/SidebarDetailContext';
import { useConfirm } from '../../../context/FeedbackContext';
import { useWorkspaceView } from '../../../context/WorkspaceViewContext';
import TimelineCanvas from '../../canvas/TimelineCanvas';
import SpeedDialActions from '../../common/SpeedDialActions';

export default function EventsWorkspaceView({ onOpenStorySelector }) {
  const { activeStory, activeStoryId } = useStory();
  const { notes } = useQuickNotes();
  const { openDetail } = useSidebarDetail();
  // Crear, editar, historial y respaldo se muestran en el panel de detalles (EventPanelHost)
  const { openCreateChar, requestEventPanel, eventFocusRequest, clearEventFocus } = useGlobalActions();
  const confirm = useConfirm();
  const { prepareCreateChar } = useCharacterDrawer();
  const theme = useTheme();
  // Los botones flotantes solo quedan en pantallas angostas; en anchas sus acciones están en el navbar
  const isNarrow = useMediaQuery(theme.breakpoints.down('md'));

  const {
    characters,
    events,
    setEvents,
    eventConnections,
    activeBoardId,
    createConnection,
    deleteConnection,
    saveEvent,
    deleteEvent,
    duplicateEvent,
    duplicateEvents,
    saveEventPosition,
  } = useWorkspace();

  const [feedback, setFeedback] = useState(null);

  // Color por defecto de las preferencias para los eventos creados desde el lienzo. Por referencia, porque
  // las cartas conservan funciones de renders anteriores
  const { defaultEventColor } = useWorkspaceView();
  const defaultColorRef = useRef(defaultEventColor);
  defaultColorRef.current = defaultEventColor;
  const defaultColorFields = () => (defaultColorRef.current ? { color_tag: defaultColorRef.current } : {});

  // Optimistic Connection Handlers
  const handleCreateConnection = (sourceEventId, targetEventId) => {
    createConnection({ storyId: activeStoryId, sourceEventId, targetEventId });
  };

  const handleDeleteConnection = (sourceEventId, targetEventId) => {
    deleteConnection({ storyId: activeStoryId, sourceEventId, targetEventId });
  };

  // Las acciones aplican el cambio en pantalla al instante; el guardado en el servidor ocurre en segundo plano.
  // Si el servidor falla, WorkspaceContext revierte el cambio y avisa al usuario.

  // Eliminar desde la carta pide confirmación antes de borrar
  const handleDeleteEvent = async (eventId) => {
    const target = events.find((e) => e.id === eventId);
    const accepted = await confirm({
      title: 'Eliminar evento',
      description: `Se eliminará de forma permanente ${target?.title ? `«${target.title}»` : 'este evento'} junto con sus conexiones. Esta acción no se puede deshacer.`,
      confirmText: 'Eliminar',
      tone: 'danger',
    });
    if (!accepted) return;
    requestEventPanel({ type: 'deleted', eventId }); // cierra el panel si mostraba ese evento
    deleteEvent({ storyId: activeStoryId, boardId: activeBoardId, eventId });
  };

  const handleDuplicateEvent = async (originalEvent) => {
    const { ids } = await duplicateEvent({ storyId: activeStoryId, boardId: activeBoardId, originalEvent });
    return ids;
  };

  const handleDuplicateEvents = async (originalEvents) => {
    const { ids } = await duplicateEvents({ storyId: activeStoryId, boardId: activeBoardId, originalEvents });
    return ids;
  };

  const handleInlineUpdateEvent = (eventId, fields) => (
    saveEvent({ storyId: activeStoryId, eventData: fields, selectedEventId: eventId })
  );

  const handleUpdateEventCharacters = (eventId, characterIds) => (
    saveEvent({ storyId: activeStoryId, eventData: {}, characterIds, selectedEventId: eventId })
  );

  const handleQuickCreateEventAtPosition = async ({ x, y, orderIndex }) => {
    const result = await saveEvent({
      storyId: activeStoryId,
      eventData: {
        title: `Evento #${orderIndex || events.length + 1}`,
        pos_x: x,
        pos_y: y,
        order_index: orderIndex || events.length + 1,
        ...defaultColorFields(),
      },
      selectedEventId: null,
    });
    if (result?.error) setFeedback('Primero crea un tablero narrativo para guardar eventos.');
  };

  const handleQuickCreateConnectedEvent = async ({ sourceEventId, sourcePosition, x, y, orderIndex }) => {
    const sourceEvent = events.find((e) => e.id === sourceEventId);
    const newTitle = sourceEvent ? `Secuela de "${sourceEvent.title}"` : `Nuevo Evento #${orderIndex}`;

    const result = await saveEvent({
      storyId: activeStoryId,
      eventData: {
        title: newTitle,
        pos_x: x,
        pos_y: y,
        // La columna no admite nulos: mismo valor por defecto que al crear con doble clic
        order_index: orderIndex || events.length + 1,
        ...defaultColorFields(),
      },
      selectedEventId: null,
    });

    // La conexión también es instantánea: usa el id temporal y el contexto la confirma cuando el evento exista
    if (result?.data?.id && sourceEventId) {
      // Creada desde el lado izquierdo, la nueva precede: el cable sale de ella y entra en la de origen
      const newComesFirst = sourcePosition === 'left';
      createConnection({
        storyId: activeStoryId,
        sourceEventId: newComesFirst ? result.data.id : sourceEventId,
        targetEventId: newComesFirst ? sourceEventId : result.data.id,
      });
    }
  };

  // Debounced auto-save for dragged nodes
  const debouncedSave = useMemo(() => {
    const timers = {};
    return (id, x, y) => {
      if (timers[id]) clearTimeout(timers[id]);
      timers[id] = setTimeout(() => {
        saveEventPosition({ storyId: activeStoryId, eventId: id, posX: x, posY: y });
        delete timers[id];
      }, 500);
    };
  }, [activeStoryId, saveEventPosition]);

  const handleNodeDragStop = (draggedNodes = []) => {
    setEvents((prevEvents) =>
      prevEvents.map((event) => {
        const movedNode = draggedNodes.find((node) => node.id === event.id);
        return movedNode
          ? { ...event, pos_x: movedNode.position.x, pos_y: movedNode.position.y }
          : event;
      })
    );

    draggedNodes.forEach((node) => {
      debouncedSave(node.id, node.position.x, node.position.y);
    });
  };

  const openCreateForm = () => requestEventPanel({ type: 'create' });

  return (
    <Box sx={{ flexGrow: 1, height: '100%', position: 'relative', display: 'flex', overflow: 'hidden', minWidth: 0 }}>
      <Box sx={{ flexGrow: 1, height: '100%', position: 'relative', minWidth: 0 }}>
        <TimelineCanvas
          events={events}
          characters={characters}
          eventConnections={eventConnections}
          hasStory={Boolean(activeStory)}
          onOpenStorySelector={onOpenStorySelector}
          onCreateConnection={handleCreateConnection}
          onDeleteConnection={handleDeleteConnection}
          onOpenCreateEvent={openCreateForm}
          onOpenEditEvent={(event) => requestEventPanel({ type: 'edit', event })}
          onDeleteEvent={handleDeleteEvent}
          onOpenVersions={(eventId, title) => requestEventPanel({ type: 'versions', eventId, title })}
          onCreateBackup={(eventId) => requestEventPanel({ type: 'backup', eventId })}
          onNodeDragStop={handleNodeDragStop}
          onDuplicateEvent={handleDuplicateEvent}
          onDuplicateEvents={handleDuplicateEvents}
          onInlineUpdateEvent={handleInlineUpdateEvent}
          onUpdateEventCharacters={handleUpdateEventCharacters}
          onQuickCreateEventAtPosition={handleQuickCreateEventAtPosition}
          onQuickCreateConnectedEvent={handleQuickCreateConnectedEvent}
          focusEventId={eventFocusRequest}
          onEventFocused={clearEventFocus}
        />

        {isNarrow && (
          <>
            {/* Speed Dial Actions */}
            <SpeedDialActions
              onOpenCreateEvent={openCreateForm}
              onOpenCreateCharacter={() => {
                prepareCreateChar();
                openCreateChar();
              }}
            />

            {/* Quick Notes FAB */}
            <Tooltip title="Capturar Idea Rápida" placement="left">
              <Fab
                size="medium"
                color="primary"
                onClick={() => openDetail(DETAIL_VIEWS.NOTES)}
                sx={{
                  position: 'absolute',
                  bottom: { xs: 20, sm: 80 },
                  right: { xs: 16, sm: 20 },
                  zIndex: 10,
                  boxShadow: '0 4px 20px rgba(0,0,0,0.25)',
                  '&:hover': { transform: 'scale(1.08)' },
                  transition: 'transform 0.15s ease',
                }}
              >
                <Badge badgeContent={notes.length} color="secondary" max={99}>
                  <LightbulbOutlinedIcon sx={{ fontSize: 24 }} />
                </Badge>
              </Fab>
            </Tooltip>
          </>
        )}
      </Box>

      <Snackbar
        open={Boolean(feedback)}
        autoHideDuration={3500}
        onClose={() => setFeedback(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="warning" onClose={() => setFeedback(null)}>{feedback}</Alert>
      </Snackbar>
    </Box>
  );
}
