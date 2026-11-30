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
import { useTranslations } from 'next-intl';
import { useUsageTracking } from '../../hooks/useUsageTracking';

// Modales pesados: se descargan solo la primera vez que se abren
const StoryModal = dynamic(() => import('../stories/StoryModal'), { ssr: false });
const CharacterModal = dynamic(() => import('../characters/CharacterModal'), { ssr: false });
const CharacterReadModal = dynamic(() => import('../characters/CharacterReadModal'), { ssr: false });
const EventPanelHost = dynamic(() => import('../canvas/EventPanelHost'), { ssr: false });
const AppTour = dynamic(() => import('../tour/AppTour'), { ssr: false });
const CommandPalette = dynamic(() => import('../command/CommandPalette'), { ssr: false });

export default function MainLayout({ children }) {
  const router = useRouter();
  const { setActiveView } = useWorkspaceView();
  useUsageTracking();
  const { stories, activeStory, activeStoryId, changeActiveStory, createStory, updateStory, deleteStory } = useStory();
  const { characters, relationships, characterFolders, characterTags, customArchetypes, allEvents } = useWorkspaceData();
  const { saveEvent, deleteEvent } = useWorkspaceActions();
  const { charModalOpen, charModalRequest, openCreateChar, closeCreateChar, requestEventPanel } = useGlobalActions();
  const {
    isOpen: isDetailOpen,
    isExpanded: isDetailExpanded,
    characterPanelKey,
    characterSlot,
    setCharacterPanelDirty,
    requestCharacterPanel,
    releaseCharacterPanel,
  } = useSidebarDetail();
  const notify = useNotify();
  const confirm = useConfirm();
  const t = useTranslations('deletion');
  const tCommon = useTranslations('common');
  // Ficha abierta desde los accesos globales: { character, isClone }
  const [globalEditor, setGlobalEditor] = useState(null);
  // Ficha de lectura abierta desde el árbol de la barra lateral
  const [readCharacterId, setReadCharacterId] = useState(null);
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
  // Preferencias → «Ver el tutorial»: el recorrido inicial se puede repetir
  const [tourRequest, setTourRequest] = useState(0);
  const handleStartTour = useCallback(() => setTourRequest((count) => count + 1), []);

  // Buscador rápido (Ctrl/⌘ + K). `null` hasta el primer uso, para no descargarlo si no se usa
  const [searchOpen, setSearchOpen] = useState(null);
  const handleOpenSearch = useCallback(() => setSearchOpen(true), []);
  useEffect(() => {
    const handleShortcut = (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k') return;
      if (['/', '/login', '/404'].includes(router.pathname)) return;
      event.preventDefault();
      setSearchOpen((current) => !current);
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [router.pathname]);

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
      if (result === 'open') {
        setReadCharacterId(null);
        setGlobalEditor({ character, isClone });
      }
      // Si se siguió con la ficha de otra sección, esta solicitud se descarta
      else if (!result && !globalEditor) closeCreateChar();
    });
    // Solo debe reaccionar a una solicitud nueva; si no, reabriría el panel después de cerrarlo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [charModalRequest]);

  // Otra sección tomó el panel: la ficha global se cierra
  useEffect(() => {
    if (globalEditor && characterPanelKey && !ownsCharacterPanel) handleCloseCharacterModal();
    if (readCharacterId && characterPanelKey && !ownsCharacterPanel) setReadCharacterId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [characterPanelKey]);

  const closeCharacterSheet = useCallback(() => {
    setReadCharacterId(null);
    releaseCharacterPanel('global');
  }, [releaseCharacterPanel]);

  // Clic en un personaje del árbol lateral: su ficha de lectura en el panel, sin cambiar de sección
  const handleViewCharacterFromTree = useCallback(async (character) => {
    const result = await requestCharacterPanel(`global:view:${character.id}`);
    if (result !== 'open') return; // ya estaba abierta, o se siguió con una ficha sin guardar
    setGlobalEditor(null);
    clearCharSelection();
    closeCreateChar();
    setReadCharacterId(character.id);
  }, [requestCharacterPanel, clearCharSelection, closeCreateChar]);

  // La ficha de lectura no tiene nada que conservar: cerrar el panel la cierra
  useEffect(() => {
    if (!isDetailOpen && readCharacterId) closeCharacterSheet();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDetailOpen]);

  // El personaje que se leía ya no está (se eliminó o cambió la historia)
  const readCharacter = readCharacterId ? characters.find((c) => c.id === readCharacterId) || null : null;
  useEffect(() => {
    if (readCharacterId && !readCharacter) closeCharacterSheet();
  }, [readCharacterId, readCharacter, closeCharacterSheet]);

  // El panel no bloquea la app: si cambia la historia, la ficha abierta se cierra para no guardarla en otra
  const editorStoryRef = useRef(null);
  useEffect(() => {
    if (!globalEditor) {
      editorStoryRef.current = null;
    } else if (editorStoryRef.current === null) {
      editorStoryRef.current = activeStoryId;
    } else if (editorStoryRef.current !== activeStoryId) {
      handleCloseCharacterModal();
      notify.warning(t('sheetClosed'));
    }
  }, [globalEditor, activeStoryId, handleCloseCharacterModal, notify, t]);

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
      title: t('characterTitle'),
      description: t('characterDescription', { name: character?.name || t('thisCharacter') }),
      confirmText: tCommon('delete'),
      tone: 'danger',
    });
    if (!accepted) return;
    if (globalEditor?.character?.id === charId) handleCloseCharacterModal();
    const result = await handleDeleteCharacter(charId);
    if (result?.error) notify.error(t('characterFailed'));
  }, [characters, confirm, globalEditor, handleCloseCharacterModal, handleDeleteCharacter, notify, t, tCommon]);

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
      title: t('eventTitle'),
      description: target?.title ? t('eventDescription', { title: target.title }) : t('thisEventDescription'),
      confirmText: tCommon('delete'),
      tone: 'danger',
    });
    if (!accepted) return;
    requestEventPanel({ type: 'deleted', eventId }); // cierra el panel si mostraba ese evento
    deleteEvent({ storyId: activeStoryId, eventId });
  }, [allEvents, confirm, requestEventPanel, deleteEvent, activeStoryId, t, tCommon]);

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
          <Navbar activeStory={activeStory} onOpenStorySelector={handleOpenStorySelector} onShowStoryGuide={handleShowStoryGuide} onStartTour={handleStartTour} onOpenSearch={handleOpenSearch} />

          <Box sx={{ flexGrow: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
            {/* ─── Persistent Primary Left Sidebar (El Padre) ──────────────────── */}
            <SidebarLore
              story={activeStory}
              characters={characters}
              characterFolders={characterFolders}
              onOpenCharactersDrawer={openCharacterDrawer}
              onViewCharacter={handleViewCharacterFromTree}
              onEditCharacterSheet={handleOpenEditCharacter}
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
            {/* La clave hace que cada página entre con un fundido al navegar */}
            <Box key={router.pathname} sx={{ flexGrow: 1, height: '100%', overflow: 'hidden', display: 'flex', minWidth: 0, animation: 'soft-fade-in 300ms ease-out' }}>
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

          {readCharacterId && (
            <CharacterReadModal
              variant="panel"
              portalTarget={ownsCharacterPanel ? characterSlot : null}
              wide={isDetailExpanded}
              open
              onClose={closeCharacterSheet}
              character={readCharacter}
              availableTags={characterTags}
              availableFolders={characterFolders}
              customArchetypes={customArchetypes}
              onEdit={handleOpenEditCharacter}
            />
          )}

          {/* ─── Eventos: ficha, edición, historial y respaldo en el panel ──── */}
          <EventPanelHost />

          {/* ─── Recorrido inicial para quien llega por primera vez ──── */}
          <AppTour startRequest={tourRequest} onOpenStorySelector={handleOpenStorySelector} />

          {searchOpen !== null && (
            <CommandPalette
              open={searchOpen}
              onClose={() => setSearchOpen(false)}
              onOpenStories={handleOpenStorySelector}
              onStartTour={handleStartTour}
            />
          )}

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
