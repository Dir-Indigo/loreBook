import React, { useState, useCallback, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import { Box } from '@mui/material';
import Navbar from './Navbar';
import SidebarLore from './SidebarLore';
import SidebarDetail from './sidebar-detail/SidebarDetail';
import PullToRefresh from '../common/PullToRefresh';
import { useStory } from '../../context/StoryContext';
import { useWorkspaceData, useWorkspaceActions } from '../../context/WorkspaceContext';
import { StorySelectorProvider } from '../../context/StorySelectorContext';
import { useCharacterActions } from '../../hooks/useCharacterActions';
import { useGlobalActions } from '../../context/GlobalActionsContext';
import { useCharacterDrawer } from '../../context/CharacterDrawerContext';
import { useQuickNotes } from '../../context/QuickNotesContext';
import { useWorkspaceView, WORKSPACE_VIEW_KEYS } from '../../context/WorkspaceViewContext';
import { useSidebarDetail } from '../../context/SidebarDetailContext';
import { useNotify, useConfirm } from '../../context/FeedbackContext';

// Modales pesados: se descargan solo la primera vez que se abren
const StoryModal = dynamic(() => import('../stories/StoryModal'), { ssr: false });
const CharacterModal = dynamic(() => import('../characters/CharacterModal'), { ssr: false });
const EventPanelHost = dynamic(() => import('../canvas/EventPanelHost'), { ssr: false });

export default function MainLayout({ children }) {
  const router = useRouter();
  const { setActiveView } = useWorkspaceView();
  const { stories, activeStory, activeStoryId, changeActiveStory, createStory, updateStory, deleteStory } = useStory();
  const { characters, relationships, characterFolders, characterTags, customArchetypes, allEvents } = useWorkspaceData();
  const { saveEvent, deleteEvent } = useWorkspaceActions();
  const { charModalOpen, charModalRequest, openCreateChar, closeCreateChar, requestEventPanel } = useGlobalActions();
  const {
    isExpanded: isDetailExpanded,
    characterPanelKey,
    characterSlot,
    setCharacterPanelDirty,
    requestCharacterPanel,
    releaseCharacterPanel,
  } = useSidebarDetail();
  const notify = useNotify();
  const confirm = useConfirm();
  // Ficha abierta desde los accesos globales: { character, isClone }
  const [globalEditor, setGlobalEditor] = useState(null);
  const ownsCharacterPanel = Boolean(characterPanelKey?.startsWith('global:'));
  const { isOpen: isNotesOpen, setIsOpen: setNotesOpen } = useQuickNotes();
  const {
    open: charDrawerOpen,
    focusedCharacterId,
    selectedCharacter: requestedCharacter,
    isCloneMode: requestedCloneMode,
    openDrawer: openCharacterDrawer,
    closeDrawer: closeCharacterDrawer,
    prepareCreateChar,
    prepareEditChar,
    prepareCloneChar,
    clearCharSelection,
  } = useCharacterDrawer();

  // Mutual exclusion: only ONE secondary panel (Notes OR Characters) open at a time
  // to avoid stacking multiple sidebars and stretching the workspace sheet
  const lastSecondaryRef = useRef(null);
  useEffect(() => {
    if (charDrawerOpen && isNotesOpen) {
      if (lastSecondaryRef.current === 'char') {
        closeCharacterDrawer();
      } else {
        setNotesOpen(false);
      }
    }
    if (charDrawerOpen && !isNotesOpen) lastSecondaryRef.current = 'char';
    if (isNotesOpen && !charDrawerOpen) lastSecondaryRef.current = 'notes';
  }, [charDrawerOpen, isNotesOpen, closeCharacterDrawer, setNotesOpen]);

  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [storyModalMounted, setStoryModalMounted] = useState(false);
  const [charModalMounted, setCharModalMounted] = useState(false);
  useEffect(() => { if (storyModalOpen) setStoryModalMounted(true); }, [storyModalOpen]);
  useEffect(() => { if (charModalOpen) setCharModalMounted(true); }, [charModalOpen]);

  const handleOpenStorySelector = useCallback(() => setStoryModalOpen(true), []);
  const handleCloseStorySelector = useCallback(() => setStoryModalOpen(false), []);
  // Preferencias → «Ver la guía»: abre el selector de historias con la guía a la vista
  const [storyGuideRequest, setStoryGuideRequest] = useState(0);
  const handleShowStoryGuide = useCallback(() => {
    setStoryGuideRequest((count) => count + 1);
    setStoryModalOpen(true);
  }, []);

  // ─── Character CRUD handlers (compartidos por todas las páginas) ─────────────
  const handleCloseCharacterModal = useCallback(() => {
    setGlobalEditor(null);
    clearCharSelection();
    closeCreateChar();
    releaseCharacterPanel('global');
  }, [clearCharSelection, closeCreateChar, releaseCharacterPanel]);

  // La ficha se edita en el panel de detalles: cada solicitud nueva pide el panel
  useEffect(() => {
    if (!charModalRequest) return;
    const character = requestedCharacter;
    const isClone = requestedCloneMode;
    const mode = isClone ? 'clone' : character ? 'edit' : 'create';
    requestCharacterPanel(`global:${mode}:${character?.id || 'new'}`).then((result) => {
      if (result === 'open') setGlobalEditor({ character, isClone });
      // Si se siguió con la ficha de otra sección, esta solicitud se descarta
      else if (!result && !globalEditor) closeCreateChar();
    });
    // Solo debe reaccionar a una solicitud nueva; si no, reabriría el panel después de cerrarlo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [charModalRequest]);

  // Otra sección tomó el panel: la ficha global se cierra
  useEffect(() => {
    if (globalEditor && characterPanelKey && !ownsCharacterPanel) handleCloseCharacterModal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [characterPanelKey]);

  // El panel no bloquea la app: si cambia la historia, la ficha abierta se cierra para no guardarla en otra
  const editorStoryRef = useRef(null);
  useEffect(() => {
    if (!globalEditor) {
      editorStoryRef.current = null;
    } else if (editorStoryRef.current === null) {
      editorStoryRef.current = activeStoryId;
    } else if (editorStoryRef.current !== activeStoryId) {
      handleCloseCharacterModal();
      notify.warning('Se cerró la ficha del personaje porque cambiaste de historia.');
    }
  }, [globalEditor, activeStoryId, handleCloseCharacterModal, notify]);

  const {
    handleSave: handleSaveCharacter,
    handleClone: handleCloneCharacter,
    handleDelete: handleDeleteCharacter,
    handleSetGlobal: handleSetCharactersGlobal,
    handleCopyAsLocal: handleCopyCharactersAsLocal,
    handleCreateRelationship,
    handleDeleteRelationship,
    handleRoleChange,
  } = useCharacterActions({
    selectedCharacter: globalEditor?.character || null,
    isCloneMode: Boolean(globalEditor?.isClone),
    onSaved: handleCloseCharacterModal,
  });

  const handleOpenCreateCharacter = useCallback(() => {
    prepareCreateChar();
    openCreateChar();
  }, [prepareCreateChar, openCreateChar]);

  const handleOpenEditCharacter = useCallback((char) => {
    prepareEditChar(char);
    openCreateChar();
  }, [prepareEditChar, openCreateChar]);

  const handleOpenCloneCharacter = useCallback((char) => {
    prepareCloneChar(char);
    openCreateChar();
  }, [prepareCloneChar, openCreateChar]);

  // "Eliminar" en el árbol lateral: pide confirmación antes de borrar
  const handleDeleteCharacterFromTree = useCallback(async (charId) => {
    const character = characters.find((c) => c.id === charId);
    const accepted = await confirm({
      title: 'Eliminar personaje',
      description: `Se eliminará de forma permanente a ${character?.name || 'este personaje'} junto con sus relaciones. Esta acción no se puede deshacer.`,
      confirmText: 'Eliminar',
      tone: 'danger',
    });
    if (!accepted) return;
    if (globalEditor?.character?.id === charId) handleCloseCharacterModal();
    const result = await handleDeleteCharacter(charId);
    if (result?.error) notify.error('No se pudo eliminar el personaje.');
  }, [characters, confirm, globalEditor, handleCloseCharacterModal, handleDeleteCharacter, notify]);

  // Lápiz del árbol de tramas: cambia solo el nombre, sin salir del árbol
  const handleRenameEventFromTree = useCallback((eventId, title) => {
    saveEvent({ storyId: activeStoryId, eventData: { title }, selectedEventId: eventId });
  }, [saveEvent, activeStoryId]);

  // Clic en un evento del árbol: se muestra su ficha en el panel, sin cambiar de vista
  const handleViewEventFromTree = useCallback((event) => {
    requestEventPanel({ type: 'view', event });
  }, [requestEventPanel]);

  // Papelera del árbol de tramas: misma confirmación que en la carta
  const handleDeleteEventFromTree = useCallback(async (eventId) => {
    const target = allEvents.find((e) => e.id === eventId);
    const accepted = await confirm({
      title: 'Eliminar evento',
      description: `Se eliminará de forma permanente ${target?.title ? `«${target.title}»` : 'este evento'} junto con sus conexiones. Esta acción no se puede deshacer.`,
      confirmText: 'Eliminar',
      tone: 'danger',
    });
    if (!accepted) return;
    requestEventPanel({ type: 'deleted', eventId }); // cierra el panel si mostraba ese evento
    deleteEvent({ storyId: activeStoryId, eventId });
  }, [allEvents, confirm, requestEventPanel, deleteEvent, activeStoryId]);

  const handleUpdateStoryCover = useCallback(
    (storyId, coverUrl) => updateStory(storyId, { cover_url: coverUrl }),
    [updateStory]
  );

  const handleSelectStory = useCallback((id) => {
    changeActiveStory(id);
    if (router.pathname.startsWith('/characters/')) {
      // Stay on dashboard, switch to characters view without full reload
      setActiveView(WORKSPACE_VIEW_KEYS.CHARACTERS);
      router.push('/dashboard');
    }
  }, [changeActiveStory, router, setActiveView]);

  // Páginas a pantalla completa, sin la estructura de la app (barras laterales, navbar…)
  const isAuthPage = ['/', '/login', '/404'].includes(router.pathname);

  // El early return va después de todos los hooks para respetar las reglas de hooks
  if (isAuthPage) {
    return <Box sx={{ height: '100dvh', width: '100vw' }}>{children}</Box>;
  }

  return (
    <StorySelectorProvider value={handleOpenStorySelector}>
      <PullToRefresh>
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100dvh', overflow: 'hidden' }}>
          <Navbar activeStory={activeStory} onOpenStorySelector={handleOpenStorySelector} onShowStoryGuide={handleShowStoryGuide} />

          <Box sx={{ flexGrow: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
            {/* ─── Persistent Primary Left Sidebar (El Padre) ──────────────────── */}
            <SidebarLore
              story={activeStory}
              characters={characters}
              characterFolders={characterFolders}
              onOpenCharactersDrawer={openCharacterDrawer}
              onDeleteCharacter={handleDeleteCharacterFromTree}
              onOpenEditEvent={handleViewEventFromTree}
              onRenameEvent={handleRenameEventFromTree}
              onDeleteEvent={handleDeleteEventFromTree}
              onOpenStorySelector={handleOpenStorySelector}
              onUpdateStoryCover={handleUpdateStoryCover}
            />

            {/* ─── Unified Secondary Sidebar (El Hijo Único: SidebarDetail) ─────── */}
            <SidebarDetail
              storyId={activeStoryId}
              characters={characters}
              relationships={relationships}
              focusedCharacterId={focusedCharacterId}
              onOpenCreateCharacter={handleOpenCreateCharacter}
              onOpenEditCharacter={handleOpenEditCharacter}
              onOpenCloneCharacter={handleOpenCloneCharacter}
              onDeleteCharacter={handleDeleteCharacter}
              onSetCharactersGlobal={handleSetCharactersGlobal}
              onCopyCharactersAsLocal={handleCopyCharactersAsLocal}
              onRoleChange={handleRoleChange}
              onCreateRelationship={handleCreateRelationship}
              onDeleteRelationship={handleDeleteRelationship}
            />

            {/* ─── Page Content (Lienzo / Workspace amplio y despejado) ───────── */}
            <Box sx={{ flexGrow: 1, height: '100%', overflow: 'hidden', display: 'flex', minWidth: 0 }}>
              {children}
            </Box>
          </Box>

          {/* ─── Ficha de personaje: se muestra dentro del panel de detalles ──── */}
          {charModalMounted && (
            <CharacterModal
              variant="panel"
              portalTarget={ownsCharacterPanel ? characterSlot : null}
              wide={isDetailExpanded}
              onDirtyChange={ownsCharacterPanel ? setCharacterPanelDirty : undefined}
              open={Boolean(globalEditor)}
              onClose={handleCloseCharacterModal}
              character={globalEditor?.character || null}
              isCloneMode={Boolean(globalEditor?.isClone)}
              availableTags={characterTags}
              availableFolders={characterFolders}
              customArchetypes={customArchetypes}
              onSave={handleSaveCharacter}
              onClone={handleCloneCharacter}
            />
          )}

          {/* ─── Eventos: ficha, edición, historial y respaldo en el panel ──── */}
          <EventPanelHost />

          {storyModalMounted && (
            <StoryModal
              open={storyModalOpen}
              guideRequest={storyGuideRequest}
              onClose={handleCloseStorySelector}
              stories={stories}
              activeStoryId={activeStoryId}
              onSelectStory={handleSelectStory}
              onCreateStory={createStory}
              onUpdateStory={updateStory}
              onDeleteStory={deleteStory}
            />
          )}
        </Box>
      </PullToRefresh>
    </StorySelectorProvider>
  );
}
