import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/router';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useStory } from '../../context/StoryContext';
import { useLoading } from '../../context/LoadingContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useGlobalActions } from '../../context/GlobalActionsContext';
import { useSidebarDetail } from '../../context/SidebarDetailContext';
import { useWorkspaceView, WORKSPACE_VIEW_KEYS } from '../../context/WorkspaceViewContext';
import { useConfirm, useNotify } from '../../context/FeedbackContext';
import EventModal from './EventModal';
import EventReadView from './EventReadView';
import EventVersionsModal from './EventVersionsModal';
import CustomButton from '../common/CustomButton';
import { useUnsavedWarning } from '../../hooks/useUnsavedWarning';
import { APP_CONFIG } from '../../constants/constants';

const isTempId = (id) => typeof id === 'string' && id.startsWith('temp-'); // aún no existe en el servidor

/**
 * Controla las tareas de un evento en el panel de detalles (ver, crear, editar, historial y respaldo).
 * Vive en el layout para funcionar desde cualquier sección, sin cambiar de vista.
 * El resto de la aplicación lo pide con `requestEventPanel`.
 */
export default function EventPanelHost() {
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { activeStoryId } = useStory();
  const { setLoading } = useLoading();
  const { activeView, setActiveView, followEventsInCanvas, setFollowEventsInCanvas } = useWorkspaceView();
  const { eventSlot, openEventPanel, closeEventPanel, closeDetail } = useSidebarDetail();
  const {
    eventModalOpen,
    eventModalRequest,
    eventModalConfig,
    closeCreateEvent,
    eventPanelRequest,
    clearEventPanelRequest,
    requestEventFocus,
  } = useGlobalActions();
  const confirm = useConfirm();
  const notify = useNotify();
  const {
    characters,
    events,
    allEvents,
    eventConnections,
    boards,
    activeBoardId,
    selectBoard,
    saveEvent,
    deleteEvent,
    duplicateEvent,
    getEventDetails,
    createEventBackup,
    getEventVersions,
    restoreEventVersion,
  } = useWorkspace();

  // null | { type: 'view', event } | { type: 'form', event, fromView, boardId } |
  // { type: 'versions', eventId, title, event, fromView }, todos con `session`
  const [panelTask, setPanelTask] = useState(null);
  const [eventVersions, setEventVersions] = useState([]);
  const [versionsLoading, setVersionsLoading] = useState(false);
  const [pendingConfirmation, setPendingConfirmation] = useState(null);

  const panelTaskRef = useRef(null);
  panelTaskRef.current = panelTask;
  const eventsRef = useRef(events);
  eventsRef.current = events;
  const formDirtyRef = useRef(false);
  const sessionRef = useRef(0);
  const openRequestRef = useRef(0); // descarta respuestas de una apertura anterior

  const setFormDirty = useCallback((dirty) => {
    formDirtyRef.current = dirty;
  }, []);

  // Recargar o cerrar la pestaña con un evento a medias pide confirmación
  useUnsavedWarning(() => panelTaskRef.current?.type === 'form' && formDirtyRef.current);

  const showPanel = (task) => {
    sessionRef.current += 1;
    const next = { ...task, session: sessionRef.current };
    formDirtyRef.current = false;
    panelTaskRef.current = next;
    setPanelTask(next);
    openEventPanel();
  };

  const closePanel = () => {
    openRequestRef.current += 1;
    formDirtyRef.current = false;
    panelTaskRef.current = null;
    setPanelTask(null);
    closeEventPanel();
  };

  const isShowing = (eventId) => {
    const task = panelTaskRef.current;
    return Boolean(task && (task.event?.id === eventId || task.eventId === eventId));
  };

  // Pide confirmación si hay un formulario con cambios sin guardar
  const confirmDiscard = async () => {
    if (panelTaskRef.current?.type !== 'form' || !formDirtyRef.current) return true;
    const accepted = await confirm({
      title: 'Descartar cambios',
      description: 'La escena abierta tiene cambios sin guardar.',
      confirmText: 'Descartar',
      cancelText: 'Seguir editando',
      tone: 'danger',
    });
    if (!accepted) openEventPanel();
    return accepted;
  };

  // El detalle completo se completa en segundo plano
  const loadEventDetails = useCallback(async (eventId) => {
    if (isTempId(eventId)) return;
    try {
      const { data } = await getEventDetails({ eventId });
      if (data) setPanelTask((task) => (task?.event?.id === eventId ? { ...task, event: data } : task));
    } catch {
      // se mantiene el evento local
    }
  }, [getEventDetails]);

  // Evento completo: el del tablero cargado o, si es de otro tablero, pedido al servidor
  // (así al guardar no quedan en blanco el resumen ni los detalles)
  const resolveEvent = async (event) => {
    const local = eventsRef.current.find((e) => e.id === event.id);
    if (local) return local;
    if (isTempId(event.id)) return event;
    const { data } = await getEventDetails({ eventId: event.id }).catch(() => ({ data: null }));
    if (!data) notify.error('No se pudo cargar el evento.');
    return data;
  };

  // Preferencia «seguir en el lienzo»: si ya se está en Tramas, centra la carta. Nunca cambia de sección
  const followInTimeline = (event) => {
    if (!followEventsInCanvas) return;
    if (router.pathname !== '/dashboard' || activeView !== WORKSPACE_VIEW_KEYS.EVENTS) return;
    if (event.board_id && event.board_id !== activeBoardId) {
      selectBoard({ storyId: activeStoryId, boardId: event.board_id });
    }
    requestEventFocus(event.id);
  };

  // Abre un evento en lectura ('view') o en edición ('form')
  const openEvent = async (event, type) => {
    const task = panelTaskRef.current;
    // Si ya está abierto solo se muestra; consultarlo no descarta el borrador que se esté editando
    if (task?.event?.id === event.id && (task.type === type || task.type === 'form')) {
      openEventPanel();
      if (type === 'view') followInTimeline(task.event);
      return;
    }
    if (!(await confirmDiscard())) return;
    openRequestRef.current += 1;
    const request = openRequestRef.current;
    const full = await resolveEvent(event);
    if (!full || request !== openRequestRef.current) return;
    showPanel({ type, event: full });
    if (type === 'view') followInTimeline(full);
    loadEventDetails(full.id);
  };

  // `boardId`: tablero elegido en el árbol lateral; sin él se crea en el activo
  const openCreate = async (boardId = null) => {
    const task = panelTaskRef.current;
    if (task?.type === 'form' && !task.event && task.boardId === boardId) {
      openEventPanel();
      return;
    }
    if (!(await confirmDiscard())) return;
    openRequestRef.current += 1;
    showPanel({ type: 'form', event: null, boardId });
  };

  const loadVersions = async (eventId) => {
    const { data } = await getEventVersions({ eventId, setLoading });
    // Si entretanto se abrió otra cosa, esta respuesta ya no aplica
    if (panelTaskRef.current?.type !== 'versions' || panelTaskRef.current.eventId !== eventId) return;
    setEventVersions(data || []);
    setVersionsLoading(false);
  };

  // `origin`: evento cuya ficha estaba abierta, para volver a ella
  const openVersions = async (eventId, title, origin = null) => {
    if (!(await confirmDiscard())) return;
    openRequestRef.current += 1;
    setEventVersions([]);
    setVersionsLoading(true);
    showPanel({ type: 'versions', eventId, title, event: origin, fromView: Boolean(origin) });
    loadVersions(eventId);
  };

  // «Guardar versión»: guarda al momento cómo está el evento, sin pasos intermedios
  const createBackupNow = async (eventId) => {
    const { error } = await createEventBackup({ storyId: activeStoryId, eventId, note: 'Guardada a mano', setLoading });
    if (error) {
      notify.error('No se pudo guardar la versión.');
      return;
    }
    notify.success(`Versión guardada. Puedes restaurarla desde Historial (se guardan las ${APP_CONFIG.MAX_EVENT_VERSIONS} últimas).`);
    if (panelTaskRef.current?.type === 'versions' && panelTaskRef.current.eventId === eventId) loadVersions(eventId);
  };

  useEffect(() => {
    if (!eventPanelRequest) return;
    clearEventPanelRequest();
    const { type, event, eventId, title } = eventPanelRequest;
    if (type === 'view') openEvent(event, 'view');
    else if (type === 'edit') openEvent(event, 'form');
    else if (type === 'create') openCreate();
    else if (type === 'versions') openVersions(eventId, title);
    else if (type === 'backup') createBackupNow(eventId);
    else if (type === 'deleted' && isShowing(eventId)) closePanel();
    // Solo debe reaccionar a una petición nueva
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventPanelRequest]);

  // El navbar y el panel lateral piden crear un evento por su propia vía
  useEffect(() => {
    if (!eventModalRequest || !eventModalOpen) return;
    const boardId = typeof eventModalConfig === 'string' ? eventModalConfig : null;
    closeCreateEvent();
    openCreate(boardId);
    // Solo debe reaccionar a una solicitud nueva
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventModalRequest]);

  // Lo que se cambie fuera del panel (carta del lienzo o nombre en el árbol) se refleja aquí
  useEffect(() => {
    setPanelTask((task) => {
      if (!task?.event) return task;
      const live = events.find((e) => e.id === task.event.id);
      if (live) return live !== task.event ? { ...task, event: live } : task;
      const listed = allEvents.find((e) => e.id === task.event.id);
      return listed && listed.title !== task.event.title ? { ...task, event: { ...task.event, title: listed.title } } : task;
    });
  }, [events, allEvents]);

  // El panel no bloquea la app: si cambia la historia, lo abierto se cierra para no guardarlo en otra
  const taskStoryRef = useRef(null);
  useEffect(() => {
    if (!panelTask) {
      taskStoryRef.current = null;
    } else if (taskStoryRef.current === null) {
      taskStoryRef.current = activeStoryId;
    } else if (taskStoryRef.current !== activeStoryId) {
      closePanel();
      notify.warning('Se cerró el panel del evento porque cambiaste de historia.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panelTask, activeStoryId]);

  // Volver o cancelar en el formulario: regresa a la lectura si se llegó desde ella
  const requestCloseForm = async () => {
    if (!(await confirmDiscard())) return;
    const task = panelTaskRef.current;
    if (task?.fromView && task.event) showPanel({ type: 'view', event: task.event });
    else closePanel();
  };

  const editFromView = () => {
    const task = panelTaskRef.current;
    if (task?.type === 'view') showPanel({ type: 'form', event: task.event, fromView: true });
  };

  // EventModal entrega { eventData, characterIds, createBackup, backupNote }
  const handleSaveEvent = ({ eventData, characterIds, createBackup, backupNote }) => {
    const task = panelTaskRef.current;
    const editing = task?.event || null;
    const save = async () => {
      // Un evento nuevo se guarda en el tablero elegido, que pasa a ser el activo
      // (un id que ya no figura es de un tablero recién creado que cambió de id al confirmarse)
      if (!editing && task?.boardId && task.boardId !== activeBoardId && boards.some((board) => board.id === task.boardId)) {
        await selectBoard({ storyId: activeStoryId, boardId: task.boardId });
      }
      return saveEvent({
        storyId: activeStoryId,
        eventData,
        characterIds,
        createBackup,
        backupNote,
        selectedEventId: editing?.id || null,
      });
    };
    const saving = save();
    // El panel no espera al servidor
    if (!task?.fromView || !editing) {
      closePanel();
      return;
    }
    const links = (characterIds || [])
      .map((characterId) => ({ id: `${editing.id}-${characterId}`, character: characters.find((c) => c.id === characterId) }))
      .filter((link) => link.character);
    showPanel({ type: 'view', event: { ...editing, ...eventData, event_characters: links } });
    saving.then(() => loadEventDetails(editing.id));
  };

  // Pasar a un evento conectado, tanto en lectura como en edición
  const handleNavigate = async (target) => {
    openRequestRef.current += 1;
    const request = openRequestRef.current;
    const full = await resolveEvent(target);
    if (!full || request !== openRequestRef.current) return;
    setPanelTask((task) => (task ? { ...task, event: full } : task));
    followInTimeline(full);
    loadEventDetails(full.id);
  };

  // «Ver en Tramas»: aquí sí se cambia de vista, al tablero del evento y centrado en su carta
  const handleShowInTimeline = () => {
    const event = panelTaskRef.current?.event;
    if (!event) return;
    if (event.board_id && event.board_id !== activeBoardId) {
      selectBoard({ storyId: activeStoryId, boardId: event.board_id });
    }
    setActiveView(WORKSPACE_VIEW_KEYS.EVENTS);
    if (router.pathname !== '/dashboard') router.push('/dashboard');
    requestEventFocus(event.id);
    if (isMobile) closeDetail(); // en el teléfono el panel tapa el lienzo
  };

  // Al salir del historial se vuelve a la ficha si se llegó desde ella
  const closeVersions = () => {
    const task = panelTaskRef.current;
    if (task?.fromView && task.event) {
      showPanel({ type: 'view', event: task.event });
      loadEventDetails(task.event.id);
    } else closePanel();
  };

  const handleRestoreVersion = async (versionId) => {
    setPendingConfirmation({
      title: 'Restaurar versión',
      message: '¿Restaurar esta versión del evento?',
      onConfirm: async () => {
        setPendingConfirmation(null);
        const { error } = await restoreEventVersion({ storyId: activeStoryId, versionId, setLoading });
        if (error) {
          notify.error('No se pudo restaurar la versión.');
          return;
        }
        notify.success('Versión restaurada.');
        closeVersions();
      },
    });
  };

  // ─── Acciones de «Más opciones» en la ficha ───
  const duplicateFromView = async () => {
    const event = panelTaskRef.current?.event;
    if (!event) return;
    const boardId = event.board_id || activeBoardId;
    // La copia se crea en el tablero del original, que se muestra primero
    if (boardId !== activeBoardId) await selectBoard({ storyId: activeStoryId, boardId });
    const { ids } = await duplicateEvent({ storyId: activeStoryId, boardId, originalEvent: event });
    if (ids?.length) notify.success('Evento duplicado.');
  };

  const deleteFromView = async () => {
    const event = panelTaskRef.current?.event;
    if (!event) return;
    const accepted = await confirm({
      title: 'Eliminar evento',
      description: `Se eliminará de forma permanente «${event.title}» junto con sus conexiones. Esta acción no se puede deshacer.`,
      confirmText: 'Eliminar',
      tone: 'danger',
    });
    if (!accepted) return;
    closePanel();
    deleteEvent({ storyId: activeStoryId, eventId: event.id });
  };

  return (
    <>
      {panelTask?.type === 'view' && (
        <EventReadView
          key={panelTask.session}
          event={panelTask.event}
          allEvents={allEvents}
          eventConnections={eventConnections}
          portalTarget={eventSlot}
          onClose={closePanel}
          onEdit={editFromView}
          onShowInTimeline={handleShowInTimeline}
          onNavigate={handleNavigate}
          onOpenVersions={() => openVersions(panelTask.event.id, panelTask.event.title, panelTask.event)}
          onBackup={() => createBackupNow(panelTask.event.id)}
          onDuplicate={duplicateFromView}
          onDelete={deleteFromView}
          followInCanvas={followEventsInCanvas}
          onFollowInCanvasChange={setFollowEventsInCanvas}
        />
      )}

      {panelTask?.type === 'form' && (
        <EventModal
          key={panelTask.session}
          open
          portalTarget={eventSlot}
          onClose={requestCloseForm}
          onDirtyChange={setFormDirty}
          event={panelTask.event}
          characters={characters}
          allEvents={allEvents}
          eventConnections={eventConnections}
          nextOrderIndex={events.length > 0 ? Math.max(...events.map((e) => e.order_index || 0)) + 1 : 1}
          onSave={handleSaveEvent}
          onNavigateToEvent={handleNavigate}
          boardName={boards.find((board) => board.id === panelTask.boardId)?.name || ''}
        />
      )}

      <EventVersionsModal
        open={panelTask?.type === 'versions'}
        portalTarget={eventSlot}
        onClose={closeVersions}
        eventId={panelTask?.eventId}
        eventTitle={panelTask?.title}
        versions={eventVersions}
        loading={versionsLoading}
        onRestoreVersion={handleRestoreVersion}
      />

      <Dialog
        open={Boolean(pendingConfirmation)}
        onClose={() => setPendingConfirmation(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>{pendingConfirmation?.title}</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">{pendingConfirmation?.message}</Typography>
        </DialogContent>
        <DialogActions>
          <CustomButton variant="outlined" color="inherit" onClick={() => setPendingConfirmation(null)}>Cancelar</CustomButton>
          <CustomButton color="error" onClick={() => pendingConfirmation?.onConfirm?.()}>Confirmar</CustomButton>
        </DialogActions>
      </Dialog>
    </>
  );
}
