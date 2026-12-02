import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/router";
import { useLocale, useTranslations } from 'next-intl';
import { useEventOrder } from '../../hooks/useEventOrder';
import { useQuickNotes } from '../../context/QuickNotesContext';
import { useStory } from '../../context/StoryContext';
import { useWorkspace, useWorkspaceActions } from '../../context/WorkspaceContext';
import { useGlobalActions } from '../../context/GlobalActionsContext';
import { alpha } from '@mui/material/styles';
import {
  Box,
  Typography,
  IconButton,
  Tooltip,
  Divider,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Tabs,
  Tab,
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  ListItemButton,
  InputAdornment,
  ButtonBase,
  useMediaQuery,
  useTheme,
  Button,
  ButtonGroup,
  CircularProgress,
} from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutline";
import AddIcon from "@mui/icons-material/Add";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import FileUploadOutlinedIcon from "@mui/icons-material/FileUploadOutlined";
import LinkIcon from "@mui/icons-material/Link";
import LinkOffIcon from "@mui/icons-material/LinkOff";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import LightbulbOutlinedIcon from "@mui/icons-material/LightbulbOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import SearchIcon from "@mui/icons-material/Search";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import BookmarkBorderIcon from "@mui/icons-material/BookmarkBorder";
import PsychologyOutlinedIcon from "@mui/icons-material/PsychologyOutlined";
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import CreateNewFolderOutlinedIcon from "@mui/icons-material/CreateNewFolderOutlined";
import FolderSpecialIcon from "@mui/icons-material/FolderSpecial";
import CustomButton from "../common/CustomButton";
import BoardTreeItem from "../sidebar/BoardTreeItem";
import CharacterFolderTreeItem, { InlineFolderInput as InlineCharFolderInput } from "../characters/CharacterFolderTree";
import MoveToFolderModal from "../characters/MoveToFolderModal";
import ImageCropModal from "../common/ImageCropModal";
import StoryExportModal from "../stories/StoryExportModal";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import SidebarIdeasSection from "./sidebar-lore/SidebarIdeasSection";
import SidebarManuscriptSection from "./sidebar-lore/SidebarManuscriptSection";
import { TOOL_BUTTON_SX, FOOTER_BUTTON_SX, FOOTER_SX } from "./sidebar-lore/SidebarParts";
import AutoStoriesIcon from "@mui/icons-material/AutoStories";
import ViewSidebarOutlinedIcon from "@mui/icons-material/ViewSidebarOutlined";
import { useSidebarDetail, DETAIL_VIEWS } from "../../context/SidebarDetailContext";
import { useWorkspaceView, WORKSPACE_VIEW_KEYS } from "../../context/WorkspaceViewContext";
import { useManuscriptCore } from "../../context/ManuscriptContext";
import { uploadStoryCover } from "../../services/storageService";
import { useSwipeToClose } from '../../hooks/useSwipeToClose';
import SwipeSidebar from './SwipeSidebar';
import { APP_CONFIG, DEFAULT_ENTITY_COLOR } from '../../constants/constants';
import { ApiService } from '../../utils/ApiService';
import { getFolderBranchIds, getMainFolder, nestUnderMainFolder } from '../../utils/characterFolders';
import { useNotify, useConfirm } from '../../context/FeedbackContext';
import { useListLabel } from '../../i18n/lists';
import { useCharacterDrawer } from '../../context/CharacterDrawerContext';
import { focusWhenReady, IDEA_PANEL_CAPTURE_ID } from '../../utils/focusWhenReady';

// En el teléfono la barra abierta se superpone al contenido (en lugar de aplastarlo) y se abre y se
// cierra deslizando el dedo
function SidebarShell({ asDrawer, open, onOpen, onClose, children }) {
  if (!asDrawer) return children;
  return (
    <SwipeSidebar open={open} onOpen={onOpen} onClose={onClose}>
      {children}
    </SwipeSidebar>
  );
}

function SidebarLore({
  view = 'dashboard',
  story,
  characters = [],
  events = [],
  eventConnections = [],
  boards = [],
  activeBoardId,
  characterFolders = null,
  activeCharacterFolderId = 'all',
  onSelectCharacterFolder,
  onCreateCharacterFolder,
  onRenameCharacterFolder,
  onDeleteCharacterFolder,
  onChangeCharacterFolderColor,
  onMoveCharacterToFolder,
  onOpenStorySelector,
  onOpenCharactersDrawer,
  onOpenCharacterModal,
  onViewCharacter,
  onEditCharacterSheet,
  onOpenArchetypeManager,
  onOpenTagManager,
  onOpenCreateEvent,
  onUpdateStoryCover,
  onSelectBoard,
  onCreateBoard,
  onRenameBoard,
  onDeleteBoard,
  onChangeBoardColor,
  onOpenEditEvent,
  onRenameEvent,
  onDeleteEvent,
  onDeleteCharacter,
}) {
  const notify = useNotify();
  const confirm = useConfirm();
  const router = useRouter();
  const t = useTranslations('sidebar');
  const tCommon = useTranslations('common');
  const tDeletion = useTranslations('deletion');
  const tSheet = useTranslations('storySheet');
  const locale = useLocale();
  const listText = useListLabel();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  // Global Contexts
  const { activeStory, changeActiveStory } = useStory();
  const {
    characters: ctxCharacters,
    allEvents: ctxAllEvents,
    events: ctxEvents,
    eventConnections: ctxEventConnections,
    boards: ctxBoards,
    relationships: ctxRelationships = [],
    activeBoardId: ctxActiveBoardId,
    selectBoard: ctxSelectBoard,
    createBoard: ctxCreateBoard,
    updateBoard: ctxUpdateBoard,
    deleteBoard: ctxDeleteBoard,
  } = useWorkspace();
  const { chapters: manuscriptChapters = [], totalManuscriptWords = 0 } = useManuscriptCore();
  const { moveCharactersToFolder, setCharacterFolders, setCharacters } = useWorkspaceActions();
  const { openCreateEvent, openCreateChar } = useGlobalActions();
  const { prepareCreateChar } = useCharacterDrawer();
  const {
    notes,
    notesLoading,
    totalCount: notesTotalCount,
    isOpen: isNotesOpen,
    setIsOpen: setIsNotesOpen,
    toggleOpen: toggleNotesPanel,
  } = useQuickNotes();
  const { openDetail, toggleDetail, activeView, isOpen: isDetailOpen, openCatalog } = useSidebarDetail();
  const {
    activeView: workspaceActiveView,
    setActiveView: setWorkspaceActiveView,
    tabsLinked,
    setTabsLinked,
    charactersFolder,
    setCharactersFolder,
    setCharactersScope,
  } = useWorkspaceView();

  // Effective fallbacks so SidebarLore works anywhere without missing data
  const effectiveStory = story || activeStory;
  const effectiveCharacters = (characters && characters.length > 0) ? characters : (ctxCharacters || []);
  const effectiveEvents = (events && events.length > 0) ? events : (ctxAllEvents && ctxAllEvents.length > 0 ? ctxAllEvents : (ctxEvents || []));
  const effectiveConnections = (eventConnections && eventConnections.length > 0) ? eventConnections : (ctxEventConnections || []);
  const effectiveBoards = (boards && boards.length > 0) ? boards : (ctxBoards || []);
  const effectiveActiveBoardId = activeBoardId || ctxActiveBoardId;

  const [collapsed, setCollapsed] = useState(false);
  const sidebarRef = useRef(null);
  // La animación se activa tras el primer ajuste al tamaño de pantalla, para que no se vea al cargar
  const [animateWidth, setAnimateWidth] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setAnimateWidth(true), 500);
    return () => clearTimeout(timer);
  }, []);

  // Swipe-to-close: swipe left → collapse (sidebar is on the left side)
  const handleCollapse = useCallback(() => setCollapsed(true), []);
  useSwipeToClose(sidebarRef, handleCollapse, 'left', 60, !collapsed && !isMobile);
  
  // Persist sidebarTab (safe against SSR hydration mismatch)
  const [sidebarTab, setSidebarTab] = useState(0);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('lorebook_sidebar_tab');
      if (saved !== null) {
        setSidebarTab(parseInt(saved, 10));
      }
    }
  }, []);

  // Pestaña del sidebar <-> vista de trabajo (la Ficha no tiene vista equivalente)
  const TAB_TO_VIEW = [
    WORKSPACE_VIEW_KEYS.EVENTS,
    WORKSPACE_VIEW_KEYS.CHARACTERS,
    WORKSPACE_VIEW_KEYS.IDEAS,
    WORKSPACE_VIEW_KEYS.MANUSCRIPT,
  ];

  // Todas las formas de cambiar de pestaña pasan por aquí para respetar el vínculo
  const selectSidebarTab = (tab) => {
    setSidebarTab(tab);
    if (tabsLinked && TAB_TO_VIEW[tab]) setWorkspaceActiveView(TAB_TO_VIEW[tab]);
  };

  // Con el vínculo activo, la vista de trabajo manda sobre el sidebar (también al activarlo)
  useEffect(() => {
    if (!tabsLinked) return;
    const tab = TAB_TO_VIEW.indexOf(workspaceActiveView);
    if (tab !== -1) setSidebarTab(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabsLinked, workspaceActiveView]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('lorebook_sidebar_tab', sidebarTab.toString());
    }
  }, [sidebarTab]);

  // Tabs of sidebar and workspace are fully independent (no forced synchronization)
  
  // Search states
  const [charSearch, setCharSearch] = useState("");


  // Internal character folders state if not provided as props
  const [localFolders, setLocalFolders] = useState([]);
  const [isCreatingRootCharFolder, setIsCreatingRootCharFolder] = useState(false);
  const [creatingCharChildInParentId, setCreatingCharChildInParentId] = useState(null);

  // Move character modal in sidebar
  const [sidebarMoveChar, setSidebarMoveChar] = useState(null);

  useEffect(() => {
    if (characterFolders) {
      setLocalFolders(characterFolders);
    } else if (effectiveStory?.id) {
      ApiService.characterFolders.ensureDefaultFolder(effectiveStory.id).then(() => {
        ApiService.characterFolders.getAll(effectiveStory.id).then((res) => {
          if (res.data) setLocalFolders(res.data);
        });
      });
    }
  }, [characterFolders, effectiveStory?.id]);

  const effectiveFolders = characterFolders || localFolders;
  // Los cambios van a la lista que se está pintando: la del workspace (también la usa la sección
  // Personajes) o la propia cuando no llega por props
  const updateCharFolders = characterFolders ? setCharacterFolders : setLocalFolders;
  // Para no mezclar con otra historia una respuesta que llega tarde
  const folderStoryRef = useRef(null);
  folderStoryRef.current = effectiveStory?.id;

  // La Principal es la raíz del árbol de personajes
  const mainCharFolder = useMemo(() => getMainFolder(effectiveFolders), [effectiveFolders]);
  const treeFolders = useMemo(() => nestUnderMainFolder(effectiveFolders), [effectiveFolders]);

  // Root character folders
  const rootCharacterFolders = useMemo(() => {
    return treeFolders.filter((f) => !f.parent_folder_id);
  }, [treeFolders]);

  // Default to collapsed on mobile/tablets upon initial mount or viewport resize
  // La barra superpuesta del teléfono solo se puede abrir después de ese ajuste, para que no parpadee al cargar
  const [mobileReady, setMobileReady] = useState(false);
  useEffect(() => {
    if (isMobile) {
      setCollapsed(true);
      setMobileReady(true);
    }
  }, [isMobile]);

  // En el teléfono, abrir el panel de detalles recoge la barra para que no queden una sobre otra
  useEffect(() => {
    if (isMobile && isDetailOpen) setCollapsed(true);
  }, [isMobile, isDetailOpen]);

  // Al abrirse el panel con la barra abierta, el botón de la línea rebota una vez hacia la izquierda: avisa
  // de que cerrarla amplía el área de trabajo. Solo en la apertura, no cada vez que se abre o cierra la barra
  const [edgeTap, setEdgeTap] = useState(false);
  useEffect(() => {
    setEdgeTap(isDetailOpen && !collapsed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDetailOpen]);

  // Botón sobre la línea que separa la barra del panel: la cierra o la vuelve a abrir
  const toggleFromEdge = () => {
    setEdgeTap(false);
    setCollapsed((value) => !value);
  };

  const [storyExportOpen, setStoryExportOpen] = useState(false);
  const [quickCoverOpen, setQuickCoverOpen] = useState(false);
  const [newCoverUrl, setNewCoverUrl] = useState("");
  const [coverMode, setCoverMode] = useState("upload");
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [rawCoverImageSrc, setRawCoverImageSrc] = useState(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const coverFileInputRef = useRef(null);

  const [newBoardDialogOpen, setNewBoardDialogOpen] = useState(false);
  const [newBoardName, setNewBoardName] = useState("");
  const [newBoardParentId, setNewBoardParentId] = useState(null);

  const rootBoards = useMemo(
    () => effectiveBoards.filter((b) => !b.parent_board_id),
    [effectiveBoards]
  );

  const storyNotes = useMemo(() => {
    if (!effectiveStory?.id) return [];
    return notes.filter((n) => n.story_id === effectiveStory.id);
  }, [notes, effectiveStory?.id]);

  const filteredCharacters = useMemo(() => {
    let availableCharacters = effectiveCharacters.filter((c) => {
      if (c.story_id === effectiveStory?.id) return true;
      if (c.is_global && (!c.story_id || c.story_id === effectiveStory?.id)) return true;
      return false;
    });

    if (!charSearch.trim()) return availableCharacters;
    const q = charSearch.toLowerCase();
    return availableCharacters.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.role_archetype?.toLowerCase().includes(q) || listText('role', c.role_archetype)?.toLowerCase().includes(q)
    );
  }, [effectiveCharacters, charSearch, effectiveStory?.id, listText]);

  const eventOrderMap = useEventOrder(effectiveEvents, effectiveConnections);

  const handleOpenQuickCover = () => {
    const currentUrl = story?.cover_url || "";
    setNewCoverUrl(currentUrl);
    setCoverMode(currentUrl && !currentUrl.includes('supabase.co/storage') && currentUrl.startsWith('http') ? 'url' : 'upload');
    setQuickCoverOpen(true);
  };

  const handleCoverFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setRawCoverImageSrc(reader.result);
      setCropModalOpen(true);
      e.target.value = '';
    };
    reader.readAsDataURL(file);
  };

  const handleCropComplete = async (optimizedBlob, previewUrl) => {
    setUploadingCover(true);
    try {
      const result = await uploadStoryCover(optimizedBlob, story?.id || 'new');
      if (result?.url) {
        setNewCoverUrl(result.url);
        if (story && onUpdateStoryCover) {
          await onUpdateStoryCover(story.id, result.url);
        }
      } else {
        setNewCoverUrl(previewUrl);
      }
    } catch (err) {
      console.error('Error uploading story cover:', err);
      setNewCoverUrl(previewUrl);
    } finally {
      setUploadingCover(false);
      setQuickCoverOpen(false);
    }
  };

  const handleRemoveCover = async () => {
    setNewCoverUrl("");
    if (story && onUpdateStoryCover) {
      await onUpdateStoryCover(story.id, null);
    }
    setQuickCoverOpen(false);
  };

  const handleSaveCover = async () => {
    if (story && onUpdateStoryCover) {
      await onUpdateStoryCover(story.id, newCoverUrl.trim() || null);
    }
    setQuickCoverOpen(false);
  };

  const handleRequestCreateBoard = (parentBoardId = null) => {
    setNewBoardParentId(parentBoardId);
    setNewBoardName("");
    setNewBoardDialogOpen(true);
  };

  const handleSelectBoardAction = (boardId) => {
    if (onSelectBoard) {
      onSelectBoard(boardId);
    } else {
      ctxSelectBoard({ storyId: effectiveStory?.id, boardId });
      if (router.pathname !== '/dashboard') {
        router.push('/dashboard');
      }
    }
  };

  const handleConfirmCreateBoard = async () => {
    const name = newBoardName.trim() || t('newBoardName');
    setNewBoardDialogOpen(false); // el tablero aparece al instante; el servidor confirma en segundo plano
    if (onCreateBoard) {
      onCreateBoard(name, newBoardParentId);
    } else if (effectiveStory?.id) {
      ctxCreateBoard({ storyId: effectiveStory.id, name, parentBoardId: newBoardParentId });
    }
  };

  const handleRenameBoardAction = async (boardId, name) => {
    if (onRenameBoard) {
      onRenameBoard(boardId, name);
    } else {
      await ctxUpdateBoard({ boardId, patch: { name } });
    }
  };

  const handleDeleteBoardAction = async (board) => {
    const boardId = board?.id || board;
    if (onDeleteBoard) {
      onDeleteBoard(board);
    } else if (effectiveStory?.id) {
      await ctxDeleteBoard({ storyId: effectiveStory.id, boardId });
    }
  };

  const handleChangeBoardColorAction = async (boardId, color) => {
    if (onChangeBoardColor) {
      onChangeBoardColor(boardId, color);
    } else {
      await ctxUpdateBoard({ boardId, patch: { color } });
    }
  };

  const handleOpenCreateEventAction = (targetBoardId) => {
    const bId = targetBoardId || effectiveActiveBoardId;
    if (onOpenCreateEvent) {
      onOpenCreateEvent(bId);
    } else if (openCreateEvent) {
      openCreateEvent(bId);
    } else {
      router.push('/dashboard');
    }
  };

  const handleOpenCharModalAction = () => {
    if (onOpenCharacterModal) {
      onOpenCharacterModal();
    } else if (openCreateChar) {
      openCreateChar();
    } else {
      // Switch to characters view without a full page reload
      setWorkspaceActiveView(WORKSPACE_VIEW_KEYS.CHARACTERS);
      if (router.pathname !== '/dashboard') router.push('/dashboard');
    }
  };

  // Character folder creation handler in Sidebar
  const handleCommitCreateCharFolder = async (name, parentFolderId = null) => {
    if (!story?.id || !name.trim()) return;
    // El campo se cierra ya: si siguiera abierto, al perder el foco crearía la carpeta otra vez
    setIsCreatingRootCharFolder(false);
    setCreatingCharChildInParentId(null);
    if (onCreateCharacterFolder) {
      await onCreateCharacterFolder(name.trim(), parentFolderId);
      return;
    }
    const result = await ApiService.characterFolders.create({
      story_id: story.id,
      name: name.trim(),
      parent_folder_id: parentFolderId,
      color: DEFAULT_ENTITY_COLOR,
      position: effectiveFolders.length,
    });
    if (!result.data) {
      notify.error(t('folderSaveFailed'));
    } else if (folderStoryRef.current === result.data.story_id) {
      updateCharFolders((prev) => (prev.some((f) => f.id === result.data.id) ? prev : [...prev, result.data]));
    }
  };

  // Nombre o color: se ve al instante y vuelve atrás si el servidor no lo guarda
  const saveCharFolderChange = async (folderId, patch) => {
    const previous = effectiveFolders.find((f) => f.id === folderId);
    const apply = (values) => updateCharFolders((prev) => prev.map((f) => (f.id === folderId ? { ...f, ...values } : f)));
    apply(patch);
    const result = await ApiService.characterFolders.update(folderId, patch);
    if (result.error) {
      if (previous) apply(Object.fromEntries(Object.keys(patch).map((key) => [key, previous[key]])));
      notify.error(t('folderSaveFailed'));
    }
  };

  const handleRenameCharFolder = async (folderId, newName) => {
    if (onRenameCharacterFolder) {
      await onRenameCharacterFolder(folderId, newName);
    } else {
      await saveCharFolderChange(folderId, { name: newName });
    }
  };

  const handleChangeCharFolderColor = async (folderId, color) => {
    if (onChangeCharacterFolderColor) {
      await onChangeCharacterFolderColor(folderId, color);
    } else {
      await saveCharFolderChange(folderId, { color });
    }
  };

  const handleDeleteCharFolder = async (folder) => {
    if (folder.is_default || folder.name?.toLowerCase() === 'principal') {
      notify.warning(t('principalLocked'));
      return;
    }
    if (onDeleteCharacterFolder) {
      await onDeleteCharacterFolder(folder);
      return;
    }
    // El servidor se lleva también las subcarpetas; sus personajes quedan sin carpeta (se ven en la Principal)
    const removedIds = getFolderBranchIds(effectiveFolders, folder.id);

    const name = listText('folder', folder.name);
    const accepted = await confirm({
      title: tDeletion('folderTitle'),
      description: removedIds.size > 1
        ? tDeletion('folderWithSubfoldersDescription', { name, count: removedIds.size - 1 })
        : tDeletion('folderDescription', { name }),
      confirmText: tCommon('delete'),
      tone: 'danger',
    });
    if (!accepted) return;

    updateCharFolders((prev) => prev.filter((f) => !removedIds.has(f.id)));
    setCharacters((prev) => prev.map((c) => (removedIds.has(c.folder_id) ? { ...c, folder_id: null } : c)));
    if (removedIds.has(charactersFolder)) setCharactersFolder('all');

    const result = await ApiService.characterFolders.delete(folder.id, story.id);
    if (!result.error) return;
    notify.error(t('folderSaveFailed'));
    // El borrado tiene dos pasos y pudo quedarse a medias: se vuelve a leer lo guardado
    const [foldersResult, charactersResult] = await Promise.all([
      ApiService.characterFolders.getAll(story.id),
      ApiService.characters.getAll(story.id),
    ]);
    if (folderStoryRef.current !== story.id) return;
    if (!foldersResult.error) updateCharFolders(foldersResult.data || []);
    if (!charactersResult.error) setCharacters(charactersResult.data || []);
  };

  // Elegir una carpeta filtra la sección Personajes; la Principal, que es la raíz, los muestra todos
  const selectedCharFolderId = onSelectCharacterFolder ? activeCharacterFolderId : charactersFolder;
  const handleSelectCharFolder = (folderId) => {
    if (onSelectCharacterFolder) {
      onSelectCharacterFolder(folderId);
      return;
    }
    // Al elegir en la barra se ven locales y globales, igual que cuenta su número
    if (folderId !== charactersFolder) setCharactersScope(2);
    setCharactersFolder(folderId === mainCharFolder?.id ? 'all' : folderId);
    // El filtro tiene que verse: se pasa a la sección (la página suelta de personajes ya la muestra)
    if (router.pathname === '/dashboard') {
      setWorkspaceActiveView(WORKSPACE_VIEW_KEYS.CHARACTERS);
    } else if (!router.pathname.startsWith('/characters')) {
      router.push({ pathname: '/dashboard', query: { view: WORKSPACE_VIEW_KEYS.CHARACTERS } });
    }
    if (isMobile) setCollapsed(true);
  };

  const handleConfirmSidebarMoveChar = async (charIds, targetFolderId) => {
    if (onMoveCharacterToFolder) {
      await onMoveCharacterToFolder(charIds, targetFolderId);
    } else {
      // Actualiza el estado al instante (sidebar y pestaña Personajes) y guarda en segundo plano
      moveCharactersToFolder({ characterIds: charIds, folderId: targetFolderId });
    }
    setSidebarMoveChar(null);
  };

  const hasCover = Boolean(effectiveStory?.cover_url);

  // Pestañas de la barra angosta, cada una con su nombre en vertical
  const railTabs = [
    { tab: 2, label: t('tabs.ideas'), hint: t('hints.ideas', { count: storyNotes.length }), Icon: LightbulbOutlinedIcon, active: isDetailOpen && activeView === DETAIL_VIEWS.NOTES },
    { tab: 1, label: t('tabs.characters'), hint: t('hints.characters', { count: filteredCharacters.length }), Icon: PeopleOutlineIcon, active: sidebarTab === 1 },
    { tab: 0, label: t('tabs.plots'), hint: t('hints.plots', { count: effectiveBoards.length }), Icon: AccountTreeOutlinedIcon, active: sidebarTab === 0 },
    { tab: 3, label: t('tabs.chapters'), hint: t('hints.chapters'), Icon: AutoStoriesIcon, active: sidebarTab === 3 },
    { tab: 4, label: t('tabs.story'), hint: t('hints.story'), Icon: InfoOutlinedIcon, active: sidebarTab === 4 },
  ];
  const openRailTab = (tab) => {
    selectSidebarTab(tab);
    setCollapsed(false);
  };

  // La idea se escribe en el panel, sin cambiar de sección; el cursor llega cuando el panel termina de abrirse
  const handleQuickIdea = () => {
    openDetail(DETAIL_VIEWS.NOTES);
    setTimeout(() => focusWhenReady(IDEA_PANEL_CAPTURE_ID), 300);
  };

  // Accesos rápidos al pie de la barra angosta; el personaje y el evento necesitan dónde crearse
  const quickCreate = [
    { key: 'idea', label: t('createIdea'), Icon: LightbulbOutlinedIcon, onClick: handleQuickIdea },
    effectiveStory && { key: 'character', label: t('createCharacter'), Icon: PeopleOutlineIcon, onClick: () => { prepareCreateChar(); handleOpenCharModalAction(); } },
    effectiveActiveBoardId && { key: 'event', label: t('createEventActive'), Icon: AccountTreeOutlinedIcon, onClick: () => handleOpenCreateEventAction(effectiveActiveBoardId) },
  ].filter(Boolean);

  return (
    <>
    <Box
      data-tour="sidebar"
      sx={{
        display: "flex",
        height: "100%",
        flexShrink: 0,
        position: "relative",
        zIndex: 10,
        // Abrir y cerrar anima el ancho; cada estado tiene medida fija y se va descubriendo
        width: isMobile ? 30 : collapsed ? 40 : 340,
        overflow: 'hidden',
        bgcolor: 'custom.sidebar',
        transition: animateWidth ? 'width 260ms cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
      }}
    >
      {/* ─── Collapsed Slim Sidebar View (40px; 30px en el teléfono) ────── */}
      {(collapsed || isMobile) && (
        <Box
          sx={{
            width: isMobile ? 30 : 40,
            height: "100%",
            bgcolor: "custom.sidebar",
            borderRight: 1,
            borderColor: "divider",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            py: isMobile ? 1 : 1.5,
            gap: isMobile ? 0.6 : 1,
            // En pantallas bajas los nombres en vertical pueden no caber: la barra se desplaza
            overflowY: 'auto',
            overflowX: 'hidden',
            zIndex: 5,
            flexShrink: 0,
            animation: 'soft-fade-in 260ms ease-out',
          }}
        >
          <Tooltip title={t('expand')} placement="right">
            <IconButton size="small" onClick={() => setCollapsed(false)} sx={isMobile ? { p: 0.4 } : undefined}>
              <ChevronRightIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Divider sx={{ width: "80%" }} />

          {railTabs.map(({ tab, label, hint, Icon, active }) => (
            // Con cursor, la ayuda emergente añade el detalle; en el teléfono no hace falta
            <Tooltip key={tab} title={isMobile ? '' : hint} placement="right">
              <ButtonBase
                aria-label={hint}
                aria-current={active ? 'true' : undefined}
                onClick={() => openRailTab(tab)}
                sx={{
                  flexShrink: 0,
                  flexDirection: 'column',
                  gap: 0.7,
                  width: isMobile ? 26 : 34,
                  py: 0.9,
                  borderRadius: 2,
                  bgcolor: active ? 'background.paper' : 'transparent',
                  '&:hover': { bgcolor: active ? 'background.paper' : 'action.hover' },
                }}
              >
                <Icon sx={{ fontSize: isMobile ? 18 : 20 }} color={active ? 'primary' : 'action'} />
                {/* Nombre en vertical, de abajo hacia arriba; la Ficha (4) se reconoce solo por su icono */}
                {tab !== 4 && <Typography
                  component="span"
                  sx={{
                    writingMode: 'vertical-rl',
                    transform: 'rotate(180deg)',
                    fontSize: '0.68rem',
                    fontWeight: active ? 800 : 600,
                    lineHeight: 1,
                    letterSpacing: '0.02em',
                    color: active ? 'primary.main' : 'text.secondary',
                  }}
                >
                  {label}
                </Typography>}
              </ButtonBase>
            </Tooltip>
          ))}

          {/* Accesos rápidos para crear, cada uno con el icono de su sección */}
          <Box sx={{ mt: 'auto', pt: 0.6, flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
            {quickCreate.map(({ key, label, Icon, onClick }) => (
              <Tooltip key={key} title={label} placement="right">
                <IconButton
                  size="small"
                  aria-label={label}
                  onClick={onClick}
                  sx={{ width: isMobile ? 24 : 28, height: isMobile ? 24 : 28, p: 0, bgcolor: "primary.main", color: "#fff", '&:hover': { bgcolor: 'primary.dark' } }}
                >
                  <Icon sx={{ fontSize: isMobile ? 15 : 17 }} />
                </IconButton>
              </Tooltip>
            ))}
          </Box>
        </Box>
      )}

      {(!collapsed || isMobile) && (
        <SidebarShell asDrawer={isMobile} open={mobileReady && !collapsed} onOpen={() => setCollapsed(false)} onClose={handleCollapse}>
        <Box
          ref={sidebarRef}
          sx={{
            width: isMobile ? 'min(340px, 88vw)' : 340,
            minWidth: isMobile ? 0 : 340,
            height: "100%",
            bgcolor: "custom.sidebar",
            borderRight: 1,
            borderColor: "divider",
            display: "flex",
            flexDirection: "column",
            zIndex: 5,
            position: 'relative',
            overflowX: 'hidden',
            animation: 'soft-fade-in 260ms ease-out',
          }}
        >
      {/* Cabecera unificada: la portada cubre el título del panel y el resumen de la historia */}
      <Box
        // La clave repite la entrada de la cabecera cada vez que se carga otra historia
        key={effectiveStory?.id || 'sin-historia'}
        sx={{
          animation: 'drop-in 420ms cubic-bezier(0.22, 1, 0.36, 1)',
          position: 'relative',
          flexShrink: 0,
          borderBottom: 1,
          borderColor: 'divider',
          bgcolor: hasCover ? 'transparent' : 'background.subtle',
          backgroundImage: hasCover
            ? `linear-gradient(to bottom, rgba(15, 23, 42, 0.62) 0%, rgba(15, 23, 42, 0.92) 100%), url(${effectiveStory.cover_url})`
            : 'none',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          ...(hasCover && {
            color: '#fff',
            '& .MuiIconButton-root': {
              color: 'rgba(255,255,255,0.9) !important',
              borderColor: 'rgba(255,255,255,0.35) !important',
            },
          }),
        }}
      >
      {/* Top Header */}
      <Box
        sx={{
          p: 1.2,
          px: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 800, fontSize: '1rem', lineHeight: 1.2, minWidth: 0, pr: 1 }} noWrap>
          {effectiveStory ? effectiveStory.title : t('noStory')}
        </Typography>

        {/* Grupo de acciones del header: vincular pestañas + colapsar */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4, flexShrink: 0 }}>
          {/* Vincular pestañas: el sidebar y la barra de trabajo cambian juntos */}
          <Tooltip title={tabsLinked ? t('unlinkTabs') : t('linkTabs')}>
            <IconButton
              size="small"
              onClick={() => setTabsLinked(!tabsLinked)}
              aria-pressed={tabsLinked}
              sx={{
                border: 1,
                borderRadius: 1.5,
                p: 0.5,
                borderColor: tabsLinked ? 'primary.main' : 'divider',
                color: tabsLinked ? 'primary.main' : 'text.secondary',
                bgcolor: tabsLinked ? 'action.selected' : 'transparent',
                transition: 'all 0.18s cubic-bezier(0.4,0,0.2,1)',
                '&:hover': { borderColor: 'primary.main', color: 'primary.main', bgcolor: 'action.hover' },
              }}
            >
              {tabsLinked ? <LinkIcon sx={{ fontSize: 17 }} /> : <LinkOffIcon sx={{ fontSize: 17 }} />}
            </IconButton>
          </Tooltip>

          <Tooltip title={t('collapse')}>
            <IconButton size="small" onClick={() => setCollapsed(true)}>
              <ChevronLeftIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Story Summary Banner */}
      <Box
        sx={{
          width: "100%",
          p: 1.5,
          pt: 0.5,
          px: 2,
          position: "relative",
          color: hasCover ? "#fff" : "inherit",
          display: "flex",
          flexDirection: "column",
          gap: 0.5,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
          {/* Acceso al panel de detalles (ideas, personajes y tramas) */}
          <Button
            data-tour="open-panel"
            size="small"
            color="inherit"
            onClick={toggleDetail}
            startIcon={<ViewSidebarOutlinedIcon sx={{ fontSize: '16px !important' }} />}
            sx={{
              height: 28,
              minWidth: 0,
              py: 0,
              px: 1.2,
              textTransform: 'none',
              fontSize: '0.74rem',
              fontWeight: 700,
              borderRadius: 1.5,
              border: '1px solid',
              ...(isDetailOpen
                ? { color: 'primary.contrastText', bgcolor: 'primary.main', borderColor: 'primary.main', '&:hover': { bgcolor: 'primary.dark' } }
                : hasCover
                ? { color: '#fff', bgcolor: 'rgba(58,43,31,0.45)', borderColor: 'rgba(255,255,255,0.35)', '&:hover': { bgcolor: 'rgba(58,43,31,0.7)', borderColor: 'rgba(255,255,255,0.6)' } }
                : { color: 'text.primary', bgcolor: 'background.paper', borderColor: 'divider', '&:hover': { bgcolor: 'action.hover', borderColor: 'primary.main' } }),
            }}
          >
            {isDetailOpen ? tCommon('closePanel') : tCommon('openPanel')}
          </Button>
          <Tooltip title={t('changeCover')}>
            <IconButton
              size="small"
              onClick={handleOpenQuickCover}
              sx={{ color: hasCover ? "rgba(255,255,255,0.8)" : "text.secondary", p: 0.2 }}
            >
              <PhotoCameraIcon sx={{ fontSize: 15 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      </Box>

      {/* ─── Modular Section Tabs (Navigation Hub) ────────────────────────── */}
      <Tabs
        value={sidebarTab}
        onChange={(e, val) => selectSidebarTab(val)}
        variant="fullWidth"
        sx={{
          minHeight: 44,
          flexShrink: 0, // una lista larga debajo no debe aplastar las pestañas
          borderBottom: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
          '& .MuiTab-root': {
            minHeight: 44,
            py: 1,
            px: 0,
            minWidth: 0,
            fontSize: '0.68rem',
            fontWeight: 700,
            textTransform: 'none',
          },
        }}
      >
        <Tab value={2} icon={<LightbulbOutlinedIcon sx={{ fontSize: 18 }} />} label={t('tabs.ideas')} />
        <Tab value={1} icon={<PeopleOutlineIcon sx={{ fontSize: 18 }} />} label={t('tabs.characters')} />
        <Tab value={0} icon={<AccountTreeOutlinedIcon sx={{ fontSize: 18 }} />} label={t('tabs.plots')} />
        <Tab value={3} icon={<AutoStoriesIcon sx={{ fontSize: 18 }} />} label={t('tabs.chapters')} />
        <Tab value={4} icon={<InfoOutlinedIcon sx={{ fontSize: 18 }} />} label={t('tabs.story')} />
      </Tabs>

      {/* La clave hace que el contenido de cada pestaña entre con una transición corta */}
      <Box key={sidebarTab} sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0, animation: 'detail-fade-in 220ms ease-out' }}>

      {/* ─── SECTION 0: TRAMAS (Líneas Narrativas & Eventos) ──────────────── */}
      {sidebarTab === 0 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, overflow: 'hidden' }}>
          <Box
            sx={{
              flexShrink: 0,
              px: 1.6,
              py: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1,
              borderBottom: 1,
              borderColor: 'divider',
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography noWrap sx={{ fontWeight: 800, fontSize: '0.86rem', lineHeight: 1.3 }}>
                {t('boardsTitle')}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: '0.68rem', lineHeight: 1.3 }}>
                {t('boardsCount', { count: effectiveBoards.length })}
              </Typography>
            </Box>
            <Tooltip title={t('createRootBoard')}>
              <CustomButton
                variant="outlined"
                size="small"
                startIcon={<AddIcon />}
                onClick={() => handleRequestCreateBoard(null)}
                sx={{ flexShrink: 0, height: 34, fontSize: '0.76rem', fontWeight: 700, bgcolor: 'background.paper' }}
              >
                {tCommon('new')}
              </CustomButton>
            </Tooltip>
          </Box>

          <Box sx={{ flexGrow: 1, overflowY: "auto", px: 1, pb: 1, display: 'flex', flexDirection: 'column', '& > :first-of-type': { borderTop: 0 } }}>
            {rootBoards.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4, px: 2 }}>
                <AccountTreeOutlinedIcon sx={{ fontSize: 32, color: 'text.disabled', mb: 1 }} />
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                  {t('noBoards')}
                </Typography>
              </Box>
            ) : (
              rootBoards.map((board) => (
                <BoardTreeItem
                  key={board.id}
                  board={board}
                  boards={effectiveBoards}
                  events={effectiveEvents}
                  eventOrderMap={eventOrderMap}
                  level={0}
                  activeBoardId={effectiveActiveBoardId}
                  onSelect={(b) => handleSelectBoardAction(b.id)}
                  onStartCreateBoard={(parentId) => handleRequestCreateBoard(parentId)}
                  onRename={(boardId, newName) => handleRenameBoardAction(boardId, newName)}
                  onDelete={(b) => handleDeleteBoardAction(b)}
                  onChangeColor={(boardId, color) => handleChangeBoardColorAction(boardId, color)}
                  onOpenCreateEventForBoard={(boardId) => handleOpenCreateEventAction(boardId)}
                  onOpenEditEvent={onOpenEditEvent}
                  onRenameEvent={onRenameEvent}
                  onDeleteEvent={onDeleteEvent}
                />
              ))
            )}
          </Box>
        </Box>
      )}

      {/* ─── SECTION 1: PERSONAJES Y CARPETAS (Árbol de Archivos de Personajes) ────────────────────── */}
      {sidebarTab === 1 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, overflow: 'hidden' }}>
          {/* Top Actions & Search */}
          <Box sx={{ flexShrink: 0, px: 1.2, py: 1, display: 'flex', gap: 0.6, alignItems: 'center', borderBottom: 1, borderColor: 'divider' }}>
            <TextField
              size="small"
              placeholder={t('searchCharacter')}
              value={charSearch}
              onChange={(e) => setCharSearch(e.target.value)}
              fullWidth
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                  </InputAdornment>
                ),
                sx: { height: 34, fontSize: '0.8rem', borderRadius: 2, bgcolor: 'background.paper' },
              }}
            />
            <Tooltip title={t('openCharactersPanel')}>
              <IconButton
                size="small"
                aria-label={t('openCharactersPanel')}
                onClick={() => {
                  openDetail(DETAIL_VIEWS.CHARACTERS);
                  if (onOpenCharactersDrawer) {
                    onOpenCharactersDrawer();
                  } else if (onOpenCharacterModal) {
                    onOpenCharacterModal();
                  } else if (openCreateChar) {
                    openCreateChar();
                  }
                }}
                sx={{ ...TOOL_BUTTON_SX, color: 'primary.main' }}
              >
                <PeopleOutlineIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title={t('createCharacterFolder')}>
              <IconButton
                size="small"
                aria-label={t('createCharacterFolder')}
                // Las carpetas nuevas nacen dentro de la Principal
                onClick={() => (mainCharFolder ? setCreatingCharChildInParentId(mainCharFolder.id) : setIsCreatingRootCharFolder(true))}
                sx={{ ...TOOL_BUTTON_SX, color: 'text.secondary' }}
              >
                <CreateNewFolderOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title={t('openCharacterManager')}>
              <IconButton
                size="small"
                aria-label={t('openCharacterManager')}
                onClick={() => setWorkspaceActiveView(WORKSPACE_VIEW_KEYS.CHARACTERS)}
                sx={TOOL_BUTTON_SX}
              >
                <OpenInNewIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>

          {/* Character Folder Tree with Characters Inside */}
          <Box sx={{ flexGrow: 1, overflowY: "auto", px: 1, py: 1, display: 'flex', flexDirection: 'column', '& > :first-of-type': { borderTop: 0 } }}>
            {/* 'Todos los personajes': solo mientras la historia no tenga la carpeta Principal, que hace ese papel */}
            {!mainCharFolder && (
              <ButtonBase
                aria-pressed={selectedCharFolderId === 'all'}
                onClick={() => handleSelectCharFolder('all')}
                sx={{
                  flexShrink: 0,
                  width: '100%',
                  justifyContent: 'flex-start',
                  gap: 0.8,
                  px: 0.8,
                  minHeight: 36,
                  mb: 0.5,
                  textAlign: 'left',
                  fontFamily: 'inherit',
                  borderRadius: 1.5,
                  bgcolor: selectedCharFolderId === 'all' ? 'action.selected' : 'transparent',
                  '&:hover': { bgcolor: selectedCharFolderId === 'all' ? 'action.selected' : 'action.hover' },
                }}
              >
                <PeopleOutlineIcon sx={{ fontSize: 18, color: 'primary.main' }} />
                <Typography component="span" sx={{ flexGrow: 1, fontSize: '0.86rem', fontWeight: 800 }}>
                  {t('allCharacters')}
                </Typography>
                <Typography component="span" sx={{ fontSize: '0.72rem', fontWeight: 700, color: 'text.secondary' }}>
                  {filteredCharacters.length}
                </Typography>
              </ButtonBase>
            )}

            {/* Inline creator for root character folder */}
            {isCreatingRootCharFolder && (
              <InlineCharFolderInput
                level={0}
                onCommit={(name) => handleCommitCreateCharFolder(name, null)}
                onCancel={() => setIsCreatingRootCharFolder(false)}
              />
            )}

            {/* Tree of character folders with collapsible character lists */}
            {rootCharacterFolders.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 3, px: 2, borderTop: 1, borderColor: 'divider' }}>
                <PeopleOutlineIcon sx={{ fontSize: 28, color: 'text.disabled', mb: 0.5 }} />
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.78rem' }}>
                  {t('noFolders')}
                </Typography>
              </Box>
            ) : (
              rootCharacterFolders.map((folder) => (
                <CharacterFolderTreeItem
                  key={folder.id}
                  folder={folder}
                  folders={treeFolders}
                  characters={filteredCharacters}
                  level={0}
                  isRoot={folder.id === mainCharFolder?.id}
                  activeFolderId={selectedCharFolderId}
                  creatingInParentId={creatingCharChildInParentId}
                  onStartCreateFolder={(parentId) => setCreatingCharChildInParentId(parentId)}
                  onCommitCreateFolder={handleCommitCreateCharFolder}
                  onCancelCreateFolder={() => setCreatingCharChildInParentId(null)}
                  onSelectFolder={handleSelectCharFolder}
                  onRenameFolder={handleRenameCharFolder}
                  onDeleteFolder={handleDeleteCharFolder}
                  onChangeColorFolder={handleChangeCharFolderColor}
                  // Clic: la ficha de lectura en el panel. «Editar ficha» abre el formulario
                  onSelectCharacter={(char) => onViewCharacter ? onViewCharacter(char) : onOpenCharactersDrawer ? onOpenCharactersDrawer(char) : null}
                  onEditCharacter={(char) => onEditCharacterSheet ? onEditCharacterSheet(char) : onOpenCharacterModal ? onOpenCharacterModal(char) : null}
                  onMoveCharacter={(char) => setSidebarMoveChar(char)}
                  onMoveCharacterToFolder={(charId, targetFolderId) => {
                    if (onMoveCharacterToFolder) {
                      onMoveCharacterToFolder(charId, targetFolderId);
                    } else {
                      handleConfirmSidebarMoveChar([charId], targetFolderId);
                    }
                  }}
                  onDeleteCharacter={(cId) => onDeleteCharacter ? onDeleteCharacter(cId) : null}
                />
              ))
            )}
          </Box>

          {/* Bottom Bar: Arquetipos, Etiquetas y Cajón */}
          <Box sx={FOOTER_SX}>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0.8 }}>
              <CustomButton
                variant="text"
                color="inherit"
                size="small"
                startIcon={<PsychologyOutlinedIcon fontSize="small" />}
                onClick={() => {
                  if (onOpenArchetypeManager) {
                    onOpenArchetypeManager();
                  } else {
                    setWorkspaceActiveView(WORKSPACE_VIEW_KEYS.CHARACTERS);
                    if (router.pathname !== '/dashboard') router.push('/dashboard');
                    openCatalog('archetypes');
                  }
                }}
                sx={FOOTER_BUTTON_SX}
              >
                {t('archetypes')}
              </CustomButton>
              <CustomButton
                variant="text"
                color="inherit"
                size="small"
                startIcon={<LocalOfferOutlinedIcon fontSize="small" />}
                onClick={() => {
                  if (onOpenTagManager) {
                    onOpenTagManager();
                  } else {
                    setWorkspaceActiveView(WORKSPACE_VIEW_KEYS.CHARACTERS);
                    if (router.pathname !== '/dashboard') router.push('/dashboard');
                    openCatalog('tags');
                  }
                }}
                sx={FOOTER_BUTTON_SX}
              >
                {t('tags')}
              </CustomButton>
            </Box>

            <CustomButton
              variant="contained"
              size="small"
              fullWidth
              startIcon={<PeopleOutlineIcon fontSize="small" />}
              onClick={() => {
                openDetail(DETAIL_VIEWS.CHARACTERS);
                if (onOpenCharactersDrawer) {
                  onOpenCharactersDrawer();
                } else if (onOpenCharacterModal) {
                  onOpenCharacterModal();
                } else if (openCreateChar) {
                  openCreateChar();
                }
              }}
              sx={{ height: 36, fontSize: '0.78rem', fontWeight: 700 }}
            >
              {t('characterDrawer')}
            </CustomButton>
          </Box>
        </Box>
      )}

      {/* ─── SECTION 2: IDEAS DE LA HISTORIA (Hub Estructural sin duplicación) ── */}
      {sidebarTab === 2 && (
        <SidebarIdeasSection
          story={effectiveStory}
          storyNotes={storyNotes}
          onFolderSelected={() => { if (isMobile) setCollapsed(true); }}
        />
      )}

      {/* ─── SECTION 3: CAPÍTULOS & MANUSCRITO ────────────────────────────── */}
      {sidebarTab === 3 && (
        <SidebarManuscriptSection story={effectiveStory} onFolderSelected={() => { if (isMobile) setCollapsed(true); }} />
      )}

      {/* ─── SECTION 4: FICHA & METADATOS DE LA HISTORIA ─────────────────── */}
      {sidebarTab === 4 && (() => {
        const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
        const storyChars = effectiveCharacters.filter((c) => c.story_id === effectiveStory?.id);
        const globalChars = effectiveCharacters.filter((c) => c.is_global).length;
        const roleCounts = Object.entries(
          filteredCharacters.reduce((acc, c) => {
            const r = listText('role', c.role_archetype) || tSheet('noRole');
            acc[r] = (acc[r] || 0) + 1;
            return acc;
          }, {})
        ).sort((a, b) => b[1] - a[1]).slice(0, 5);
        const avgWords = manuscriptChapters.length ? Math.round(totalManuscriptWords / manuscriptChapters.length) : 0;

        const Stat = ({ label, value, hint }) => (
          <Box sx={{ p: 1.1, borderRadius: 2, bgcolor: 'background.subtle', border: 1, borderColor: 'divider', minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', fontSize: '0.68rem' }}>{label}</Typography>
            <Typography variant="h6" sx={{ fontWeight: 800, fontSize: '1.05rem', lineHeight: 1.2 }}>{value}</Typography>
            {hint && <Typography variant="caption" color="text.disabled" noWrap sx={{ display: 'block', fontSize: '0.68rem' }}>{hint}</Typography>}
          </Box>
        );
        const SectionLabel = ({ children }) => (
          <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', fontSize: '0.68rem', letterSpacing: '0.04em' }}>
            {children}
          </Typography>
        );

        return (
          <Box sx={{ p: 2, flexGrow: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6 }}>
              {effectiveStory?.genre && <Chip size="small" label={effectiveStory.genre} sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }} />}
              {effectiveStory?.universe?.title && (
                <Chip size="small" variant="outlined" icon={<BookmarkBorderIcon style={{ fontSize: 12 }} />} label={tSheet('universe', { title: effectiveStory.universe.title })} sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }} />
              )}
              {effectiveStory?.is_universe_root && <Chip size="small" color="secondary" label={tSheet('universeRoot')} sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }} />}
            </Box>

            <Box>
              <SectionLabel>{tSheet('synopsis')}</SectionLabel>
              <Typography variant="body2" sx={{ mt: 0.5, fontSize: '0.82rem', lineHeight: 1.5, color: effectiveStory?.synopsis ? 'text.primary' : 'text.disabled' }}>
                {effectiveStory?.synopsis || tSheet('noSynopsis')}
              </Typography>
            </Box>

            <Divider />

            <Box>
              <SectionLabel>{tSheet('manuscript')}</SectionLabel>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 1, mt: 1 }}>
                <Stat label={tSheet('words')} value={totalManuscriptWords.toLocaleString(locale)} />
                <Stat label={tSheet('chapters')} value={manuscriptChapters.length} />
                <Stat label={tSheet('average')} value={avgWords.toLocaleString(locale)} />
              </Box>
            </Box>

            <Box>
              <SectionLabel>{tSheet('structure')}</SectionLabel>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, mt: 1 }}>
                <Stat label={tSheet('scenes')} value={effectiveEvents.length} hint={tSheet('connections', { count: effectiveConnections.length })} />
                <Stat label={tSheet('boards')} value={effectiveBoards.length} />
                <Stat label={tSheet('characters')} value={filteredCharacters.length} hint={tSheet('localGlobal', { local: storyChars.length, global: globalChars })} />
                <Stat label={tSheet('relationships')} value={ctxRelationships.length} />
              </Box>
            </Box>

            {roleCounts.length > 0 && (
              <Box>
                <SectionLabel>{tSheet('cast')}</SectionLabel>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6, mt: 0.8 }}>
                  {roleCounts.map(([role, n]) => (
                    <Chip key={role} size="small" variant="outlined" label={`${role} · ${n}`} sx={{ height: 22, fontSize: '0.68rem', fontWeight: 600 }} />
                  ))}
                </Box>
              </Box>
            )}

            <Divider />

            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>{tSheet('created', { date: fmtDate(effectiveStory?.created_at) })}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>{tSheet('updated', { date: fmtDate(effectiveStory?.updated_at) })}</Typography>
            </Box>

            <CustomButton size="small" startIcon={<FileDownloadOutlinedIcon fontSize="small" />} onClick={() => setStoryExportOpen(true)} disabled={!effectiveStory} sx={{ fontSize: '0.75rem' }}>
              {tSheet('export')}
            </CustomButton>
            <CustomButton variant="outlined" size="small" startIcon={<PhotoCameraIcon fontSize="small" />} onClick={handleOpenQuickCover} sx={{ fontSize: '0.75rem' }}>
              {tSheet('changeCover')}
            </CustomButton>
          </Box>
        );
      })()}

      </Box>

      {/* Version display. Ocupa su propia línea para no quedar encima de los botones de cada pestaña */}
      <Box sx={{ flexShrink: 0, px: 1.5, py: 0.2, textAlign: 'right' }}>
        <Typography variant="caption" sx={{ display: 'block', fontSize: '0.64rem', color: 'text.disabled' }}>
          {APP_CONFIG.VERSION}
        </Typography>
      </Box>
    </Box>
        </SidebarShell>
      )}

      {/* ─── Move Character Modal in Sidebar ──────────────────────────────── */}
      <MoveToFolderModal
        open={Boolean(sidebarMoveChar)}
        onClose={() => setSidebarMoveChar(null)}
        charactersToMove={sidebarMoveChar ? [sidebarMoveChar] : []}
        folders={effectiveFolders}
        onConfirmMove={handleConfirmSidebarMoveChar}
      />

      {/* ─── Dialogs ─────────────────────────────────────────────────────── */}
      <Dialog
        open={newBoardDialogOpen}
        onClose={() => setNewBoardDialogOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, p: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, fontSize: "1rem", pb: 1 }}>
          {newBoardParentId ? t('newSubBoard') : t('newBoard')}
        </DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          <TextField
            label={t('boardNameLabel')}
            placeholder={t('boardNamePlaceholder')}
            value={newBoardName}
            onChange={(e) => setNewBoardName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleConfirmCreateBoard(); }}
            fullWidth
            autoFocus
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <CustomButton variant="outlined" color="inherit" onClick={() => setNewBoardDialogOpen(false)}>
            {tCommon('cancel')}
          </CustomButton>
          <CustomButton onClick={handleConfirmCreateBoard}>{tCommon('create')}</CustomButton>
        </DialogActions>
      </Dialog>

      {/* Hidden File Input for Story Cover Selection */}
      <input
        ref={coverFileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        style={{ display: 'none' }}
        onChange={handleCoverFileChange}
      />

      <ImageCropModal
        open={cropModalOpen}
        imageSrc={rawCoverImageSrc}
        aspectRatio="panoramic"
        shape="rounded"
        title={t('cropTitle')}
        onClose={() => setCropModalOpen(false)}
        onCropComplete={handleCropComplete}
      />

      {/* Quick Cover Dialog */}
      <Dialog
        open={quickCoverOpen}
        onClose={() => setQuickCoverOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, p: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, fontSize: "1rem", pb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
          <PhotoCameraIcon color="primary" fontSize="small" />
          {t('coverTitle')}
        </DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            {t('coverHint')}
          </Typography>

          <ButtonGroup size="small" fullWidth sx={{ mb: 0.5 }}>
            <Button
              variant={coverMode === 'upload' ? 'contained' : 'outlined'}
              onClick={() => setCoverMode('upload')}
              startIcon={<FileUploadOutlinedIcon fontSize="small" />}
              sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.78rem' }}
            >
              {t('uploadImage')}
            </Button>
            <Button
              variant={coverMode === 'url' ? 'contained' : 'outlined'}
              onClick={() => setCoverMode('url')}
              startIcon={<LinkIcon fontSize="small" />}
              sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.78rem' }}
            >
              {t('urlLink')}
            </Button>
          </ButtonGroup>

          {coverMode === 'upload' ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, alignItems: 'center' }}>
              <CustomButton
                variant="outlined"
                fullWidth
                startIcon={uploadingCover ? <CircularProgress size={16} /> : <FileUploadOutlinedIcon fontSize="small" />}
                onClick={() => coverFileInputRef.current?.click()}
                disabled={uploadingCover}
                sx={{ py: 1.2, fontSize: '0.84rem' }}
              >
                {uploadingCover ? t('uploading') : t('pickImage')}
              </CustomButton>

              <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', fontSize: '0.72rem' }}>
                {t('formats')}
              </Typography>
            </Box>
          ) : (
            <TextField
              label={t('imageUrl')}
              placeholder="https://images.unsplash.com/..."
              value={newCoverUrl}
              onChange={(e) => setNewCoverUrl(e.target.value)}
              fullWidth
              autoFocus
              size="small"
              InputProps={{ sx: { borderRadius: 2 } }}
            />
          )}

          {newCoverUrl && (
            <Box sx={{ position: 'relative', width: "100%" }}>
              <Box
                sx={{
                  width: "100%",
                  height: 110,
                  borderRadius: 2,
                  backgroundImage: `linear-gradient(to bottom, rgba(58,43,31,0.1), rgba(58,43,31,0.72)), url(${newCoverUrl})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  border: 1,
                  borderColor: "divider",
                  display: 'flex',
                  alignItems: 'flex-end',
                  p: 1,
                }}
              >
                <Typography variant="caption" sx={{ color: '#fff', fontWeight: 700, textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>
                  {t('preview', { title: story?.title || tCommon('story') })}
                </Typography>
              </Box>

              <Tooltip title={t('removeCover')}>
                <IconButton
                  size="small"
                  onClick={handleRemoveCover}
                  sx={{
                    position: 'absolute',
                    top: 6,
                    right: 6,
                    bgcolor: 'rgba(58,43,31,0.75)',
                    color: '#fff',
                    '&:hover': { bgcolor: 'rgba(211, 47, 47, 0.9)' },
                  }}
                >
                  <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, justifyContent: 'space-between' }}>
          <CustomButton variant="outlined" color="inherit" onClick={() => setQuickCoverOpen(false)}>
            {tCommon('cancel')}
          </CustomButton>
          {coverMode === 'url' && (
            <CustomButton onClick={handleSaveCover}>{t('saveCover')}</CustomButton>
          )}
        </DialogActions>
      </Dialog>

      <StoryExportModal open={storyExportOpen} onClose={() => setStoryExportOpen(false)} story={effectiveStory} />
    </Box>

    {/* Va fuera de la barra, que recorta lo que sobresale, para poder montarse sobre la línea */}
    {!isMobile && isDetailOpen && (
      <Box sx={{ position: 'relative', width: 0, flexShrink: 0, zIndex: 11 }}>
        <Tooltip title={collapsed ? t('expand') : t('collapseForSpace')} placement="right">
          <ButtonBase
            aria-label={collapsed ? t('expand') : t('collapseForSpace')}
            onClick={toggleFromEdge}
            onAnimationEnd={(event) => { if (event.animationName === 'edge-tap') setEdgeTap(false); }}
            sx={{
              position: 'absolute',
              top: '50%',
              left: 0,
              transform: 'translate(-50%, -50%)',
              // Sobre la barra cerrada va más delgado, para no tapar sus pestañas
              width: collapsed ? 16 : 22,
              height: 64,
              borderRadius: '11px',
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              border: '2px solid',
              borderColor: 'background.paper',
              boxShadow: '0 2px 8px rgba(40, 25, 10, 0.3)',
              // La entrada se mantiene en la lista al sumar el rebote, para que no se repita
              animation: edgeTap && !collapsed
                ? 'soft-fade-in 260ms ease-out, edge-tap 420ms ease-in-out 320ms'
                : 'soft-fade-in 260ms ease-out',
              '@keyframes edge-tap': {
                '0%, 100%': { transform: 'translate(-50%, -50%)' },
                '50%': { transform: 'translate(calc(-50% - 3px), -50%)' },
              },
              transition: 'width 150ms ease, background-color 150ms ease',
              '&:hover': { width: collapsed ? 20 : 26, bgcolor: 'primary.dark' },
            }}
          >
            {collapsed ? <ChevronRightIcon sx={{ fontSize: 16 }} /> : <ChevronLeftIcon sx={{ fontSize: 20 }} />}
          </ButtonBase>
        </Tooltip>
      </Box>
    )}
    </>
  );
}

export default React.memo(SidebarLore);
