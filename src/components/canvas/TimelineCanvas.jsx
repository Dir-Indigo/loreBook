import React, { useCallback, useMemo, useState, useEffect, useRef } from 'react';
import { useEventOrder } from '../../hooks/useEventOrder';
import {
  ReactFlow,
  MiniMap,
  Controls,
  useNodesState,
  useEdgesState,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  Box,
  Typography,
  Snackbar,
  Alert,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ContentPasteIcon from '@mui/icons-material/ContentPaste';
import EventNode from './EventNode';
import NoteNode from './NoteNode';
import CustomButton from '../common/CustomButton';
import Illustration from '../common/Illustration';
import { APP_CONFIG } from '../../constants/constants';
import { corkBoardSx } from '../../constants/corkStyles';
import { SMALL_PHONE_QUERY } from '../../constants/smallPhone';
import { useLoreTheme } from '../../context/ThemeContext';
import { useWorkspaceView } from '../../context/WorkspaceViewContext';
import { useTranslations } from 'next-intl';

const nodeTypes = {
  eventNode: EventNode,
  noteNode: NoteNode,
};

// Medidas de referencia para colocar una carta nueva junto a otra
const NEW_CARD_WIDTH = 310;
const NEW_CARD_HEIGHT = 260;
const NEW_CARD_GAP_X = 90;
const NEW_CARD_GAP_Y = 40;

// Hueco junto a una carta en el lado pedido; si está ocupado (otra rama), baja hasta encontrar sitio libre
function findSpotBeside(instance, nodeId, side) {
  const origin = instance?.getNode(nodeId);
  if (!origin) return {};

  const widthOf = (node) => node.measured?.width || NEW_CARD_WIDTH;
  const heightOf = (node) => node.measured?.height || NEW_CARD_HEIGHT;
  const x = side === 'left'
    ? origin.position.x - NEW_CARD_WIDTH - NEW_CARD_GAP_X
    : origin.position.x + widthOf(origin) + NEW_CARD_GAP_X;
  const nodes = instance.getNodes();
  let y = origin.position.y;
  let blocker = null;
  do {
    blocker = nodes.find((node) => (
      x < node.position.x + widthOf(node) && x + NEW_CARD_WIDTH > node.position.x
      && y < node.position.y + heightOf(node) && y + NEW_CARD_HEIGHT > node.position.y
    ));
    if (blocker) y = blocker.position.y + heightOf(blocker) + NEW_CARD_GAP_Y;
  } while (blocker);

  return { x: Math.round(x), y: Math.round(y) };
}

export default function TimelineCanvas({
  events = [],
  characters = [],
  eventConnections = [],
  onCreateConnection,
  onDeleteConnection,
  onOpenCreateEvent,
  onOpenEditEvent,
  onDeleteEvent,
  onOpenVersions,
  onCreateBackup,
  onNodeDragStop,
  onDuplicateEvent,
  onDuplicateEvents,
  onInlineUpdateEvent,
  onUpdateEventCharacters,
  notes = [],
  onCreateNoteAtPosition,
  onUpdateNote,
  onDeleteNote,
  onNoteFocused,
  onMoveNotes,
  onQuickCreateConnectedEvent,
  hasStory = true,
  onOpenStorySelector,
  focusEventId = null,
  onEventFocused,
}) {
  const t = useTranslations('canvas');
  const { currentThemeConfig } = useLoreTheme();
  const { eventsCompact, setEventsAutoCompact } = useWorkspaceView();
  const reactFlowInstanceRef = useRef(null);
  const theme = useTheme();
  const isNarrow = useMediaQuery(theme.breakpoints.down('md'));
  const isSmallPhone = useMediaQuery(SMALL_PHONE_QUERY);

  // Compact mode: selector del navbar OR auto-trigger at extreme zoom
  // Threshold muy bajo: sólo colapsa automáticamente con zoom muy extremo (Ctrl+Scroll muy alejado)
  const AUTO_COMPACT_THRESHOLD = 0.32;
  const [zoomLevel, setZoomLevel] = useState(1);
  const autoCompact = zoomLevel < AUTO_COMPACT_THRESHOLD;
  const isCompact = eventsCompact || autoCompact;

  useEffect(() => {
    setEventsAutoCompact(autoCompact);
  }, [autoCompact, setEventsAutoCompact]);

  // Selected node and clipboard state for Ctrl+C and Ctrl+V
  const selectedNodeIdsRef = useRef([]);
  const copiedEventsRef = useRef([]);
  const [snackbarInfo, setSnackbarInfo] = useState(null);

  // Compute sequence rank / order index for each node based on DAG connections (Topological BFS)
  const computedOrderMap = useEventOrder(events, eventConnections);

  // Transform events into React Flow nodes
  const eventNodes = useMemo(() => {
    return events.map((ev, index) => {
      const eventChars = (ev.event_characters || [])
        .map((ec) => ec.character)
        .filter(Boolean);

      const calcOrder = computedOrderMap.get(ev.id) || (index + 1);

      return {
        id: ev.id,
        type: 'eventNode',
        // Retroceso no quita cartas (arrastraba sus cables); se eliminan desde su menú, con confirmación
        deletable: false,
        position: {
          x: ev.pos_x ?? 120 + (index % 4) * 360,
          y: ev.pos_y ?? 100 + Math.floor(index / 4) * 220,
        },
        data: {
          id: ev.id,
          title: ev.title,
          summary: ev.summary,
          details: ev.details,
          orderIndex: calcOrder,
          colorTag: ev.color_tag,
          importanceLevel: ev.importance_level,
          characters: eventChars,
          allCharacters: characters,
          versionsCount: ev.event_versions?.length || 1,
          isCompact: isCompact,
          onEdit: () => onOpenEditEvent(ev),
          onDelete: () => onDeleteEvent(ev.id),
          onOpenVersions: () => onOpenVersions(ev.id, ev.title),
          onCreateBackup: () => onCreateBackup(ev.id),
          onDuplicate: () => onDuplicateEvent(ev),
          onInlineUpdate: (eventId, patchData) => onInlineUpdateEvent && onInlineUpdateEvent(eventId, patchData),
          onUpdateCharacters: (eventId, charIds) => onUpdateEventCharacters && onUpdateEventCharacters(eventId, charIds),
          onQuickCreateConnected: (sourcePosition) => onQuickCreateConnectedEvent && onQuickCreateConnectedEvent({
            sourceEventId: ev.id,
            sourcePosition,
            // Se calcula al hacer clic, con la posición actual de las cartas en el lienzo
            ...findSpotBeside(reactFlowInstanceRef.current, ev.id, sourcePosition),
          }),
        },
      };
    });
  }, [
    events,
    characters,
    computedOrderMap,
    isCompact,
    onOpenEditEvent,
    onDeleteEvent,
    onOpenVersions,
    onCreateBackup,
    onDuplicateEvent,
    onInlineUpdateEvent,
    onUpdateEventCharacters,
    onQuickCreateConnectedEvent,
  ]);

  // Notas sueltas: comparten el lienzo con las cartas, sin cables ni orden
  const noteNodes = useMemo(() => notes.map((note) => ({
    id: note.id,
    type: 'noteNode',
    deletable: false,
    connectable: false,
    position: { x: note.pos_x, y: note.pos_y },
    // Sin tamaño guardado, la caja se ajusta al texto. El alto no se fija: la caja crece con lo escrito
    width: note.width ?? undefined,
    data: {
      content: note.content || '',
      colorTag: note.color,
      isNew: note.isNew,
      sized: note.width != null,
      boxHeight: note.height,
      onUpdate: onUpdateNote,
      onDelete: onDeleteNote,
      onFocused: onNoteFocused,
    },
  })), [notes, onUpdateNote, onDeleteNote, onNoteFocused]);

  const initialNodes = useMemo(() => [...eventNodes, ...noteNodes], [eventNodes, noteNodes]);

  // Generate DAG cable vector edges from eventConnections
  const initialEdges = useMemo(() => {
    return eventConnections.map((conn) => ({
      id: `e-${conn.source_event_id}-${conn.target_event_id}`,
      source: conn.source_event_id,
      target: conn.target_event_id,
      type: 'smoothstep',
      animated: true,
      interactionWidth: 25,
      style: {
        stroke: currentThemeConfig.palette.primary.main,
        strokeWidth: 2.5,
      },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: currentThemeConfig.palette.primary.main,
        width: 16,
        height: 16,
      },
    }));
  }, [eventConnections, currentThemeConfig]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const handleNodesChange = useCallback((changes) => {
    onNodesChange(changes.filter((change) => change.type !== 'select'));
  }, [onNodesChange]);

  // Sync state when props change
  useEffect(() => {
    if (!isDraggingRef.current) {
      setNodes((currentNodes) => {
        return initialNodes.map((newNode) => {
          const currentNode = currentNodes.find((n) => n.id === newNode.id);
          return {
            ...newNode,
            // Preserve current position if available to prevent snap-back during state updates
            position: currentNode?.position || newNode.position,
            selected: selectedNodeIdsRef.current.includes(newNode.id),
          };
        });
      });
    }
  }, [initialNodes]);

  useEffect(() => {
    setEdges(initialEdges);
  }, [initialEdges, setEdges]);

  // Handle connecting a cable (source node -> target node)
  const handleConnect = useCallback(
    (params) => {
      if (params.source && params.target && params.source !== params.target) {
        if (onCreateConnection) {
          onCreateConnection(params.source, params.target);
          setSnackbarInfo({
            severity: 'success',
            message: t('connected'),
          });
        }
      }
    },
    [onCreateConnection, t]
  );

  // Reconnection and Detachment (pulling cable away from node to disconnect)
  const edgeReconnectSuccessful = useRef(true);

  const handleReconnectStart = useCallback(() => {
    edgeReconnectSuccessful.current = false;
  }, []);

  const handleReconnect = useCallback(
    (oldEdge, newConnection) => {
      edgeReconnectSuccessful.current = true;
      if (newConnection.source && newConnection.target && newConnection.source !== newConnection.target) {
        if (onDeleteConnection) onDeleteConnection(oldEdge.source, oldEdge.target);
        if (onCreateConnection) onCreateConnection(newConnection.source, newConnection.target);
        setSnackbarInfo({
          severity: 'success',
          message: t('reconnected'),
        });
      }
    },
    [onCreateConnection, onDeleteConnection, t]
  );

  const handleReconnectEnd = useCallback(
    (event, edge) => {
      if (!edgeReconnectSuccessful.current) {
        if (onDeleteConnection && edge?.source && edge?.target) {
          onDeleteConnection(edge.source, edge.target);
          setSnackbarInfo({
            severity: 'info',
            message: t('disconnected'),
          });
        }
      }
      edgeReconnectSuccessful.current = true;
    },
    [onDeleteConnection, t]
  );

  // Handle disconnecting cables (deleting edges)
  const handleEdgesDelete = useCallback(
    (deletedEdges) => {
      if (onDeleteConnection && deletedEdges.length > 0) {
        deletedEdges.forEach((edge) => {
          onDeleteConnection(edge.source, edge.target);
        });
        setSnackbarInfo({
          severity: 'info',
          message: t('disconnected'),
        });
      }
    },
    [onDeleteConnection, t]
  );

  const commitSelection = useCallback((nextIds) => {
    const uniqueIds = [...new Set(nextIds)];
    selectedNodeIdsRef.current = uniqueIds;
    setNodes((currentNodes) => currentNodes.map((currentNode) => ({
      ...currentNode,
      selected: uniqueIds.includes(currentNode.id),
    })));
  }, [setNodes]);

  const handleNodeClick = useCallback((event, node) => {
    if (!event.ctrlKey && !event.metaKey) {
      commitSelection([node.id]);
      return;
    }

    const currentIds = selectedNodeIdsRef.current;
    const nextIds = currentIds.includes(node.id)
      ? currentIds.filter((id) => id !== node.id)
      : [...currentIds, node.id];
    commitSelection(nextIds);
  }, [commitSelection]);

  const handlePaneClick = useCallback(() => {
    if (selectedNodeIdsRef.current.length > 0) {
      commitSelection([]);
    }
  }, [commitSelection]);

  // «Ver en Tramas»: centra y selecciona la carta pedida cuando ya está en el lienzo
  useEffect(() => {
    if (!focusEventId || !nodes.some((node) => node.id === focusEventId)) return undefined;
    // La espera deja que la vista termine de aparecer y que React Flow haga su encuadre inicial
    const timer = setTimeout(() => {
      const instance = reactFlowInstanceRef.current;
      const node = instance?.getNode(focusEventId);
      if (!node) return;
      const width = node.measured?.width || NEW_CARD_WIDTH;
      const height = node.measured?.height || NEW_CARD_HEIGHT;
      commitSelection([focusEventId]);
      // Se respeta el zoom del usuario salvo que esté demasiado lejos o demasiado cerca para leer la carta
      const zoom = Math.min(Math.max(instance.getZoom(), 0.75), 1.2);
      instance.setCenter(node.position.x + width / 2, node.position.y + height / 2, { zoom, duration: 600 });
      onEventFocused?.();
    }, 450);
    return () => clearTimeout(timer);
  }, [focusEventId, nodes, commitSelection, onEventFocused]);

  const handlePaneDoubleClick = useCallback((event) => {
    // onPaneDoubleClick no existe en @xyflow/react v12 — se usa onDoubleClick
    // guardado en el propio componente ReactFlow (ver abajo)
  }, []);

  const handleCanvasDoubleClick = useCallback((event) => {
    // Solo actuar si el click fue directamente sobre el pane (fondo vacío)
    const target = event.target;
    const isPaneClick =
      target?.classList?.contains('react-flow__pane') ||
      target?.classList?.contains('react-flow__background');
    if (!isPaneClick) return;

    if (onCreateNoteAtPosition && reactFlowInstanceRef.current) {
      const position = reactFlowInstanceRef.current.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      onCreateNoteAtPosition({
        x: Math.round(position.x),
        y: Math.round(position.y),
      });
    }
  }, [onCreateNoteAtPosition]);

  // Handle Ctrl+C and Ctrl+V keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select' || document.activeElement?.isContentEditable) {
        return;
      }

      const isCtrlOrCmd = e.ctrlKey || e.metaKey;

      if (isCtrlOrCmd && (e.key === 'c' || e.key === 'C')) {
        const committedIds = selectedNodeIdsRef.current;
        if (committedIds.length > 0) {
          const targetEvents = events.filter((ev) => committedIds.includes(ev.id));
          if (targetEvents.length > 0) {
            copiedEventsRef.current = targetEvents;
            setSnackbarInfo({
              severity: 'info',
              message: t('copied', { count: targetEvents.length }),
              icon: <ContentCopyIcon fontSize="small" />,
            });
          }
        }
      }

      if (isCtrlOrCmd && (e.key === 'v' || e.key === 'V')) {
        if (copiedEventsRef.current.length > 0 && (onDuplicateEvents || onDuplicateEvent)) {
          const copiedEvents = [...copiedEventsRef.current];
          const duplicatePromise = onDuplicateEvents
            ? onDuplicateEvents(copiedEvents)
            : Promise.all(copiedEvents.map((ev, index) =>
                onDuplicateEvent(ev, { x: 50 + (index * 20), y: 40 + (index * 20) })
              ));

          Promise.resolve(duplicatePromise).then((createdIds) => {
            if (Array.isArray(createdIds) && createdIds.length > 0) {
              commitSelection(createdIds);
            }
            setSnackbarInfo({
              severity: 'success',
              message: t('pasted', { count: copiedEvents.length }),
              icon: <ContentPasteIcon fontSize="small" />,
            });
          });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [events, onDuplicateEvent, onDuplicateEvents, commitSelection, t]);

  const isDraggingRef = useRef(false);

  // Handle Drag Start
  const handleNodeDragStart = useCallback(() => {
    isDraggingRef.current = true;
  }, []);

  // Handle Drag End to persist (X, Y) coordinates
  const handleNodeDragStop = useCallback(
    (event, node, draggedNodes = [node]) => {
      isDraggingRef.current = false;
      // Update local ReactFlow state optimistically to prevent snap-back
      setNodes((nds) =>
        nds.map((currentNode) => {
          const draggedNode = draggedNodes.find((item) => item.id === currentNode.id);
          return draggedNode ? { ...currentNode, position: draggedNode.position } : currentNode;
        })
      );

      const movedNotes = draggedNodes.filter((item) => item.type === 'noteNode');
      const movedEvents = draggedNodes.filter((item) => item.type !== 'noteNode');
      if (movedNotes.length && onMoveNotes) onMoveNotes(movedNotes);
      if (movedEvents.length && onNodeDragStop) {
        onNodeDragStop(movedEvents);
      }
    },
    [onNodeDragStop, onMoveNotes, setNodes]
  );

  // El corcho acompaña a las cartas al desplazar el lienzo; al hacer zoom se queda quieto
  const corkRef = useRef(null);
  const corkOffsetRef = useRef({ x: 0, y: 0 });
  const lastViewportRef = useRef(null);

  const handleMove = useCallback((evt, viewport) => {
    if (viewport?.zoom !== undefined) {
      setZoomLevel(viewport.zoom);
    }
    const last = lastViewportRef.current;
    lastViewportRef.current = viewport;
    if (!corkRef.current || !last || !viewport || last.zoom !== viewport.zoom) return;
    const offset = corkOffsetRef.current;
    offset.x += viewport.x - last.x;
    offset.y += viewport.y - last.y;
    // Se escribe en el DOM para no volver a renderizar el lienzo en cada movimiento
    corkRef.current.style.backgroundPosition = `${offset.x}px ${offset.y}px`;
  }, []);

  return (
    <Box
      ref={corkRef}
      className="timeline-canvas"
      sx={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        ...corkBoardSx,
        backgroundAttachment: 'scroll',
      }}
    >
      {/* Empty State */}
      {!hasStory ? (
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
            zIndex: 5,
            p: { xs: 2.5, sm: 4 },
            width: { xs: 'calc(100vw - 48px)', sm: 'auto' },
            maxWidth: 440,
            bgcolor: 'background.paper',
            borderRadius: 3,
            border: 1,
            borderColor: 'divider',
            boxSizing: 'border-box',
            animation: 'soft-fade-in 420ms ease-out',
          }}
        >
          <Illustration name="library" width={{ xs: 150, sm: 220 }} sx={{ mb: 1 }} />
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.8, fontSize: { xs: '1rem', sm: '1.25rem' } }}>
            {t('noStoryTitle')}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5, fontSize: { xs: '0.8rem', sm: '0.875rem' }, lineHeight: 1.5 }}>
            {t('noStoryText')}
          </Typography>
          <CustomButton
            startIcon={<AutoStoriesIcon fontSize="small" />}
            onClick={onOpenStorySelector}
          >
            {t('selectStory')}
          </CustomButton>
        </Box>
      ) : events.length === 0 && notes.length === 0 ? (
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
            zIndex: 5,
            p: { xs: 2.5, sm: 4 },
            width: { xs: 'calc(100vw - 48px)', sm: 'auto' },
            maxWidth: 420,
            bgcolor: 'background.paper',
            borderRadius: 3,
            border: 1,
            borderColor: 'divider',
            boxSizing: 'border-box',
            animation: 'soft-fade-in 420ms ease-out',
          }}
        >
          <Illustration name="timeline" width={{ xs: 150, sm: 220 }} sx={{ mb: 1 }} />
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.8, fontSize: { xs: '1rem', sm: '1.25rem' } }}>
            {t('emptyTitle')}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2, fontSize: { xs: '0.8rem', sm: '0.875rem' }, lineHeight: 1.4 }}>
            {t('emptyText')}
          </Typography>
          <CustomButton
            startIcon={<AddIcon fontSize="small" />}
            onClick={onOpenCreateEvent}
          >
            {t('createFirst')}
          </CustomButton>
        </Box>
      ) : null}

      {/* React Flow Canvas */}
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={handleConnect}
        onReconnectStart={handleReconnectStart}
        onReconnect={handleReconnect}
        onReconnectEnd={handleReconnectEnd}
        edgesReconnectable={true}
        reconnectRadius={30}
        onEdgesDelete={handleEdgesDelete}
        onNodeDragStart={handleNodeDragStart}
        onNodeDragStop={handleNodeDragStop}
        onNodeClick={handleNodeClick}
        onPaneClick={handlePaneClick}
        onDoubleClick={handleCanvasDoubleClick}
        onInit={(instance) => {
          reactFlowInstanceRef.current = instance;
        }}
        onMove={handleMove}
        onlyRenderVisibleElements
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.2}
        maxZoom={1.8}
        zoomOnDoubleClick={false}
        proOptions={{ hideAttribution: true }}
        connectionLineStyle={{
          stroke: currentThemeConfig.palette.primary.main,
          strokeWidth: 3,
          strokeDasharray: '5,5',
        }}
      >
        <Controls
          showInteractive={false}
          // En pantallas anchas el zoom queda junto al minimapa (200px de ancho + márgenes)
          position={isNarrow ? 'bottom-left' : 'bottom-right'}
          style={{
            marginRight: isNarrow ? undefined : 227,
            borderRadius: 8,
            overflow: 'hidden',
            border: `1px solid ${currentThemeConfig.palette.divider}`,
            backgroundColor: currentThemeConfig.palette.background.paper,
          }}
        />
        <MiniMap
          pannable
          zoomable
          nodeColor={(node) => {
            // Las notas suelen ser blancas y no se verían en el minimapa
            if (node.type === 'noteNode') return '#b9aa94';
            return node.data?.colorTag || currentThemeConfig.palette.primary.main;
          }}
          nodeStrokeWidth={2}
          nodeBorderRadius={4}
          maskColor={
            currentThemeConfig.mode === 'dark'
              ? 'rgba(15, 23, 42, 0.65)'
              : 'rgba(226, 232, 240, 0.65)'
          }
          maskStrokeColor={currentThemeConfig.palette.primary.main}
          maskStrokeWidth={2}
          style={{
            borderRadius: 10,
            border: `1px solid ${currentThemeConfig.palette.divider}`,
            backgroundColor: currentThemeConfig.palette.background.paper,
            boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
            cursor: 'grab',
            touchAction: 'none',
            // En un teléfono angosto el minimapa a tamaño completo tapa medio lienzo
            ...(isSmallPhone && { width: 128, height: 96 }),
          }}
        />
      </ReactFlow>

      {/* Snackbar feedback */}
      <Snackbar
        open={Boolean(snackbarInfo)}
        autoHideDuration={2800}
        onClose={() => setSnackbarInfo(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        {snackbarInfo ? (
          <Alert
            severity={snackbarInfo.severity || 'info'}
            icon={snackbarInfo.icon}
            onClose={() => setSnackbarInfo(null)}
            sx={{
              borderRadius: 2,
              boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
              fontWeight: 600,
            }}
          >
            {snackbarInfo.message}
          </Alert>
        ) : null}
      </Snackbar>
    </Box>
  );
}
