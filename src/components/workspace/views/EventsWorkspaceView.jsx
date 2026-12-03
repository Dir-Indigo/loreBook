import React, { useState, useMemo, useRef } from 'react';
import {
  Box,
  Snackbar,
  Alert,
} from '@mui/material';
import { useStory } from '../../../context/StoryContext';
import { useWorkspace } from '../../../context/WorkspaceContext';
import { useGlobalActions } from '../../../context/GlobalActionsContext';
import { useConfirm } from '../../../context/FeedbackContext';
import { useWorkspaceView } from '../../../context/WorkspaceViewContext';
import TimelineCanvas from '../../canvas/TimelineCanvas';
import { useCanvasNotes } from '../../../hooks/useCanvasNotes';
import { CANVAS_NOTE_COLOR } from '../../canvas/NoteNode';
import { useTranslations } from 'next-intl';

export default function EventsWorkspaceView({ onOpenStorySelector }) {
  const t = useTranslations('eventsView');
  const tDelete = useTranslations('deletion');
  const tCommon = useTranslations('common');
  const tNotes = useTranslations('canvasNotes');
  const { activeStory, activeStoryId } = useStory();
  // Crear, editar, historial y respaldo se muestran en el panel de detalles (EventPanelHost)
  const { requestEventPanel, eventFocusRequest, clearEventFocus } = useGlobalActions();
  const confirm = useConfirm();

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
      title: tDelete('eventTitle'),
      description: target?.title ? tDelete('eventDescription', { title: target.title }) : tDelete('thisEventDescription'),
      confirmText: tCommon('delete'),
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

  // Notas del lienzo: el doble clic deja una en el punto pulsado
  const { notes, addNote, updateNote, deleteNote, clearNewNote } = useCanvasNotes(
    activeStoryId,
    activeBoardId,
    () => setFeedback(tNotes('saveFailed'))
  );

  const handleCreateNoteAtPosition = ({ x, y }) => {
    if (!activeStoryId || !activeBoardId) {
      setFeedback(tNotes('needBoard'));
      return;
    }
    addNote({ x, y, color: CANVAS_NOTE_COLOR });
  };

  const handleMoveNotes = (movedNotes) => {
    movedNotes.forEach((node) => updateNote(node.id, { pos_x: node.position.x, pos_y: node.position.y }));
  };

  const handleQuickCreateConnectedEvent = async ({ sourceEventId, sourcePosition, x, y, orderIndex }) => {
    const sourceEvent = events.find((e) => e.id === sourceEventId);
    const newTitle = sourceEvent ? t('sequelTitle', { title: sourceEvent.title }) : t('newTitle', { number: orderIndex });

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
          notes={notes}
          onCreateNoteAtPosition={handleCreateNoteAtPosition}
          onUpdateNote={updateNote}
          onDeleteNote={deleteNote}
          onNoteFocused={clearNewNote}
          onMoveNotes={handleMoveNotes}
          onQuickCreateConnectedEvent={handleQuickCreateConnectedEvent}
          focusEventId={eventFocusRequest}
          onEventFocused={clearEventFocus}
        />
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
