import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/router';
import {
  Box,
  Typography,
  Container,
  Divider,
  Tabs,
  Tab,
  TextField,
  InputAdornment,
  FormControl,
  Select,
  MenuItem,
  ButtonGroup,
  Button,
  IconButton,
  Tooltip,
  Paper,
  Chip,
  Avatar,
  Collapse,
} from '@mui/material';
import { useAuth } from '../../../context/AuthContext';
import { useStory } from '../../../context/StoryContext';
import { useLoading } from '../../../context/LoadingContext';
import { useWorkspaceView } from '../../../context/WorkspaceViewContext';
import { useWorkspaceActions, useWorkspaceData, CHARACTER_FOLDER_EVENT, CHARACTER_DELETED_EVENT } from '../../../context/WorkspaceContext';
import { ApiService } from '../../../utils/ApiService';
import CustomLoading from '../../common/CustomLoading';
import LinearProgress from '@mui/material/LinearProgress';
import CustomModal from '../../common/CustomModal';
import SelectionActionBar from '../../common/SelectionActionBar';
import CharacterModal from '../../characters/CharacterModal';
import CharacterCard from '../../characters/CharacterCard';
import CharacterReadModal from '../../characters/CharacterReadModal';
import CharacterExportModal from '../../characters/CharacterExportModal';
import CopyGlobalConfirmModal from '../../characters/CopyGlobalConfirmModal';
import CharacterFolderTreeItem, { InlineFolderInput } from '../../characters/CharacterFolderTree';
import BatchTagAssignModal from '../../characters/BatchTagAssignModal';
import MoveToFolderModal from '../../characters/MoveToFolderModal';
import CustomButton from '../../common/CustomButton';
import CharactersToolbar from '../toolbars/CharactersToolbar';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import FolderIcon from '@mui/icons-material/Folder';
import BookmarkAddOutlinedIcon from '@mui/icons-material/BookmarkAddOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import FilterListIcon from '@mui/icons-material/FilterList';
import SortByAlphaIcon from '@mui/icons-material/SortByAlpha';
import GridViewIcon from '@mui/icons-material/GridView';
import ViewModuleIcon from '@mui/icons-material/ViewModule';
import ViewComfyIcon from '@mui/icons-material/ViewComfy';
import ViewAgendaIcon from '@mui/icons-material/ViewAgenda';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import PsychologyOutlinedIcon from '@mui/icons-material/PsychologyOutlined';
import DriveFileMoveOutlinedIcon from '@mui/icons-material/DriveFileMoveOutlined';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import FolderSpecialIcon from '@mui/icons-material/FolderSpecial';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CreateNewFolderOutlinedIcon from '@mui/icons-material/CreateNewFolderOutlined';
import { CHARACTER_ALIGNMENTS,
  CHARACTER_LIFE_STAGES,
  CHARACTER_VITAL_STATUSES,
  CHARACTER_GENDERS,
  CHARACTER_ARCHETYPES, DEFAULT_ENTITY_COLOR } from '../../../constants/constants';
import { useNotify } from '../../../context/FeedbackContext';
import { useSidebarDetail } from '../../../context/SidebarDetailContext';
import IconAction from '../../common/IconAction';
import Illustration from '../../common/Illustration';
import { corkBoardSx, boardLabelSx, boardLineColor } from '../../../constants/corkStyles';
import { characterAvatarSx } from '../../../constants/characterAvatarStyles';
import { getCharactersInFolder } from '../../../utils/characterFolders';
import useFilterEntrance from '../../../hooks/useFilterEntrance';
import { useTranslations } from 'next-intl';
import { useListLabel } from '../../../i18n/lists';

export default function CharactersWorkspaceView({ storyId = null }) {
  const tView = useTranslations('charactersView');
  const tCommon = useTranslations('common');
  const listText = useListLabel();
  const notify = useNotify();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { activeStory, activeStoryId } = useStory();
  const story_id = storyId || activeStoryId || router.query.story_id;
  const { setLoading } = useLoading();
  const {
    charactersSearch,
    charactersRoleFilter,
    charactersScope,
    setCharactersScope,
    charactersFolder: activeFolderId, // 'all' | folder.id
    setCharactersFolder: setActiveFolderId,
    charactersTag: tagFilter,
    charactersSort: sortBy,
    charactersViewMode: viewMode,
    charactersShowDescriptions: showDescriptions,
    charactersGroupByRole: groupByRole,
    setCharactersToolbar,
    hasWorkspaceNavbar,
    isSubbarOpen,
  } = useWorkspaceView();

  const {
    moveCharactersToFolder,
    setCharacters: setSharedCharacters,
    setRelationships: setSharedRelationships,
    setCharacterFolders: setSharedFolders,
  } = useWorkspaceActions();
  const {
    characters: sharedCharacters,
    relationships: sharedRelationships,
    characterTags: sharedTags,
    characterFolders: sharedFolders,
    customArchetypes: sharedArchetypes,
    settledStoryId,
  } = useWorkspaceData();

  // Guard: solo cargar una vez por story_id (evita re-fetches al alternar tabs)
  const hasLoadedRef = useRef(false);
  const loadedStoryRef = useRef(null);

  const [ownCharacters, setOwnCharacters] = useState([]);
  const [ownRelationships, setOwnRelationships] = useState([]);
  const [ownFolders, setOwnFolders] = useState([]);
  const [ownTags, setOwnTags] = useState([]);
  const [ownArchetypes, setOwnArchetypes] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);

  // Con la historia activa ya cargada, la sección trabaja sobre los mismos datos que el panel y la
  // barra lateral: lo que cambia en un sitio se ve en los demás. Los datos propios quedan para
  // otra historia (página suelta) o mientras la activa termina de cargar.
  const isShared = Boolean(story_id) && story_id === activeStoryId && story_id === settledStoryId;
  const sharedStoryRef = useRef(null);
  sharedStoryRef.current = isShared ? story_id : null;
  // El destino se decide al aplicar el cambio: una respuesta que llega tarde no se mezcla con otra historia
  const storySetter = (setShared, setOwn) => (update) => {
    if (sharedStoryRef.current === story_id) setShared(update);
    else setOwn(update);
  };

  const characters = isShared ? sharedCharacters : ownCharacters;
  const relationships = isShared ? sharedRelationships : ownRelationships;
  const tags = isShared ? sharedTags : ownTags;
  const customArchetypes = isShared ? sharedArchetypes : ownArchetypes;
  const folders = isShared ? sharedFolders : ownFolders;
  const setCharacters = storySetter(setSharedCharacters, setOwnCharacters);
  const setRelationships = storySetter(setSharedRelationships, setOwnRelationships);
  const setFolders = storySetter(setSharedFolders, setOwnFolders);

  // Modals & Selection States
  const [charModalOpen, setCharModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [moveToFolderOpen, setMoveToFolderOpen] = useState(false);
  const [batchTagModalOpen, setBatchTagModalOpen] = useState(false);
  const [selectedCharacter, setSelectedCharacter] = useState(null);
  const [readCharacterId, setReadCharacterId] = useState(null); // ficha abierta en modo lectura
  const [isCloneCharMode, setIsCloneCharMode] = useState(false);
  const [editorFolderId, setEditorFolderId] = useState(null); // carpeta inicial de la ficha abierta
  const [selectedCharacterIds, setSelectedCharacterIds] = useState([]);
  const [targetCharsForBatch, setTargetCharsForBatch] = useState([]);

  // Folder selection state (la carpeta activa vive en WorkspaceViewContext: se elige en la barra lateral)
  const [creatingInParentId, setCreatingInParentId] = useState(null);
  const [isCreatingRootFolder, setIsCreatingRootFolder] = useState(false);

  // Filtros y modo de vista viven en WorkspaceViewContext (los controla el WorkspaceNavbar)

  const [confirmCopyOpen, setConfirmCopyOpen] = useState(false);
  const [pendingCopyList, setPendingCopyList] = useState([]);

  // Delete modal state
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const pendingDeleteChar = useMemo(
    () => characters.find((c) => c.id === deleteConfirmId) || null,
    [characters, deleteConfirmId]
  );

  // Delete folder confirmation
  const [deleteFolderConfirm, setDeleteFolderConfirm] = useState(null);

  const loadData = useCallback(async () => {
    if (!story_id) return;
    setDataLoading(true);
    try {
      // 1. Ensure default root folder "Principal" exists for this story
      await ApiService.characterFolders.ensureDefaultFolder(story_id, setLoading);

      // 2. Fetch all story data
      const [charResult, relResult, folderResult, tagResult, archResult] = await Promise.all([
        ApiService.characters.getAll(story_id, setLoading),
        ApiService.relationships.getAll(story_id, setLoading),
        ApiService.characterFolders.getAll(story_id, setLoading),
        ApiService.characterTags.getAll(story_id, setLoading),
        ApiService.characterArchetypes.getAll(story_id, setLoading),
      ]);

      // Esta lectura solo llena los datos propios: los compartidos los carga el workspace
      setOwnCharacters(charResult.data || []);
      setOwnRelationships(relResult.data || []);
      setOwnFolders(folderResult.data || []);
      setOwnTags(tagResult.data || []);
      setOwnArchetypes(archResult.data || []);
      hasLoadedRef.current = true;
      loadedStoryRef.current = story_id;
    } catch (e) {
      console.error(e);
      setOwnCharacters([]);
      setOwnRelationships([]);
      setOwnFolders([]);
      setOwnTags([]);
      setOwnArchetypes([]);
    }
    setDataLoading(false);
  }, [story_id, setLoading]);

  useEffect(() => {
    // Si ya tenemos datos de esta misma historia, no volver a pedir al backend
    if (story_id && loadedStoryRef.current === story_id && hasLoadedRef.current) {
      return;
    }
    if (story_id) {
      loadData();
    }
  }, [story_id, loadData]);

  // En una historia nueva la carpeta Principal se crea aquí, quizá después de que el workspace leyera
  // la lista: se le entrega. Solo esa, que no se puede borrar y por tanto no puede reaparecer
  const ownMainFolder = ownFolders.find((f) => f.is_default) || null;
  useEffect(() => {
    if (!isShared || !ownMainFolder || ownMainFolder.story_id !== story_id) return;
    setSharedFolders((current) => (
      current.some((f) => f.id === ownMainFolder.id) ? current : [ownMainFolder, ...current]
    ));
  }, [isShared, ownMainFolder, story_id, setSharedFolders]);

  // Root folders (folders without parent)
  const rootFolders = useMemo(() => {
    return folders.filter((f) => !f.parent_folder_id);
  }, [folders]);

  // Default "Principal" folder
  const defaultFolder = useMemo(() => {
    return folders.find((f) => f.is_default || f.name?.toLowerCase() === 'principal') || folders[0] || null;
  }, [folders]);

  // ─── Character Operations ──────────────────────────────────────────────
  const handleDelete = async (charId) => {
    setDeleteConfirmId(charId);
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmId) return;
    const charId = deleteConfirmId;
    setDeleteConfirmId(null);
    // Si la ficha de ese personaje estaba abierta, se cierra
    if ((charModalOpen && selectedCharacter?.id === charId) || readCharacterId === charId) closeCharacterTask();
    const previousCharacters = characters;
    const previousRelationships = relationships;
    setCharacters((current) => current.filter((c) => c.id !== charId));
    setRelationships((current) => current.filter((r) => r.source_character_id !== charId && r.target_character_id !== charId));
    setSelectedCharacterIds((current) => current.filter((id) => id !== charId));
    const result = await ApiService.characters.delete(charId, setLoading);
    // Si el servidor no lo borró, vuelve a la vista en lugar de desaparecer solo en pantalla
    if (result?.error) {
      setCharacters(previousCharacters);
      setRelationships(previousRelationships);
      notify.error(tView('deleteFailed'));
    }
  };

  const toggleCharacterSelection = (characterId, event) => {
    if (!event?.ctrlKey && !event?.metaKey) {
      setSelectedCharacterIds([characterId]);
      return;
    }

    setSelectedCharacterIds((current) =>
      current.includes(characterId)
        ? current.filter((id) => id !== characterId)
        : [...current, characterId]
    );
  };

  const handleSetSelectedGlobal = async (isGlobal) => {
    if (!selectedCharacterIds.length) return;
    const previousCharacters = characters;
    const selectedIds = [...selectedCharacterIds];
    setCharacters((current) =>
      current.map((character) =>
        selectedIds.includes(character.id) ? { ...character, is_global: isGlobal } : character
      )
    );

    const results = await Promise.all(
      selectedIds.map((characterId) =>
        ApiService.characters.update(characterId, { is_global: isGlobal }, setLoading)
      )
    );

    if (results.some((result) => result.error)) {
      setCharacters(previousCharacters);
      notify.error(tView('updateFailed'));
      return;
    }

    setSelectedCharacterIds([]);
  };

  const handleCopyAsLocal = async (idsToCopy) => {
    if (!story_id || !idsToCopy?.length) return;
    const result = await ApiService.characters.copyAsLocal(idsToCopy, story_id, setLoading);
    if (!result.error && result.data?.length) {
      setCharacters((current) =>
        [...current, ...result.data].sort((a, b) => a.name.localeCompare(b.name))
      );
      setSelectedCharacterIds([]);
      setCharactersScope(0);
    }
  };

  const handleRequestCopyAsLocal = (charsOrIds) => {
    if (!charsOrIds || (Array.isArray(charsOrIds) && !charsOrIds.length)) return;
    const targetChars = Array.isArray(charsOrIds)
      ? typeof charsOrIds[0] === 'object'
        ? charsOrIds
        : characters.filter((c) => charsOrIds.includes(c.id))
      : typeof charsOrIds === 'object'
      ? [charsOrIds]
      : characters.filter((c) => c.id === charsOrIds);
    if (!targetChars.length) return;
    setPendingCopyList(targetChars);
    setConfirmCopyOpen(true);
  };

  // ─── Fichas en el panel de detalles (crear, editar, clonar y ver) ──────
  const {
    isOpen: isDetailOpen,
    isExpanded: isDetailExpanded,
    characterPanelKey,
    characterSlot,
    setCharacterPanelDirty,
    requestCharacterPanel,
    releaseCharacterPanel,
    openCatalog,
  } = useSidebarDetail();
  const ownsCharacterPanel = Boolean(characterPanelKey?.startsWith('section:'));

  const openCharacterEditor = async (char = null, isClone = false) => {
    const mode = isClone ? 'clone' : char ? 'edit' : 'create';
    const result = await requestCharacterPanel(`section:${mode}:${char?.id || 'new'}`);
    if (result !== 'open') return; // 'same': ya estaba abierta y conserva lo escrito
    setReadCharacterId(null);
    setSelectedCharacter(char);
    setIsCloneCharMode(isClone);
    // La carpeta se fija al abrir: cambiar de carpeta mientras se escribe no reinicia el formulario
    setEditorFolderId(activeFolderId !== 'all' ? activeFolderId : defaultFolder?.id);
    setCharModalOpen(true);
  };

  const openCharacterSheet = async (char) => {
    const result = await requestCharacterPanel(`section:view:${char.id}`);
    if (result !== 'open') return;
    setCharModalOpen(false);
    setReadCharacterId(char.id);
  };

  const closeCharacterTask = () => {
    setCharModalOpen(false);
    setReadCharacterId(null);
    releaseCharacterPanel('section');
  };

  const openCreateCharacter = () => openCharacterEditor();

  const handleClone = (char) => openCharacterEditor(char, true);

  // Otro acceso tomó el panel: se cierra la ficha de esta sección
  useEffect(() => {
    if (characterPanelKey && !ownsCharacterPanel) {
      setCharModalOpen(false);
      setReadCharacterId(null);
    }
  }, [characterPanelKey, ownsCharacterPanel]);

  // La ficha de lectura no tiene nada que conservar: cerrar el panel la cierra
  useEffect(() => {
    if (!isDetailOpen && readCharacterId) closeCharacterTask();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDetailOpen]);

  // Al cambiar de historia se cierra la ficha para no guardarla en otra
  const taskStoryRef = useRef(story_id);
  useEffect(() => {
    if (taskStoryRef.current === story_id) return;
    taskStoryRef.current = story_id;
    if (charModalOpen) notify.warning(tView('sheetClosed'));
    if (charModalOpen || readCharacterId) closeCharacterTask();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story_id]);

  // Si la sección se desmonta, libera el panel
  const releasePanelRef = useRef(releaseCharacterPanel);
  releasePanelRef.current = releaseCharacterPanel;
  useEffect(() => () => releasePanelRef.current('section'), []);

  const handleCloneCharacter = async (originalCharId, cloneOptions) => {
    if (!story_id) return;
    const result = await ApiService.characters.clone(
      originalCharId,
      {
        ...cloneOptions,
        targetStoryId: story_id,
      },
      setLoading
    );
    if (!result.error && result.data) {
      setCharacters((current) =>
        [...current, result.data].sort((a, b) => a.name.localeCompare(b.name))
      );
    }
    closeCharacterTask();
  };

  // Guardado optimista: el modal se cierra y la lista se actualiza al instante; si el servidor falla se revierte
  const handleSaveCharacter = async (charData) => {
    if (!story_id) return;

    // Default folder assignment if none specified
    const finalFolderId = charData.folder_id || (activeFolderId !== 'all' ? activeFolderId : defaultFolder?.id || null);
    const editing = selectedCharacter && !isCloneCharMode ? selectedCharacter : null;
    closeCharacterTask();

    if (editing) {
      const previousCharacters = characters;
      setCharacters((current) => current.map((c) => (
        c.id === editing.id ? { ...c, ...charData, folder_id: charData.folder_id } : c
      )));
      const result = await ApiService.characters.update(editing.id, { ...charData, folder_id: charData.folder_id }, null);
      if (result.error || !result.data) {
        setCharacters(previousCharacters);
        notify.error(tView('saveFailed'));
      } else {
        setCharacters((current) => current.map((c) => (c.id === editing.id ? result.data : c)));
      }
      return;
    }

    const tempId = `temp-char-${Date.now()}`;
    const optimistic = { ...charData, folder_id: finalFolderId, story_id, id: tempId, created_at: new Date().toISOString() };
    const sortByName = (list) => [...list].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    setCharacters((current) => sortByName([...current, optimistic]));

    const result = await ApiService.characters.create({ ...charData, folder_id: finalFolderId, story_id }, null);
    if (result.error || !result.data) {
      setCharacters((current) => current.filter((c) => c.id !== tempId));
      notify.error(tView('createFailed'));
    } else {
      setCharacters((current) => sortByName(current.map((c) => (c.id === tempId ? result.data : c))));
    }
  };

  const handleRoleChange = async (charId, newRole) => {
    const previousCharacters = characters;
    setCharacters((current) =>
      current.map((char) => (char.id === charId ? { ...char, role_archetype: newRole } : char))
    );

    const result = await ApiService.characters.update(charId, { role_archetype: newRole }, setLoading);
    if (result.error) {
      setCharacters(previousCharacters);
      notify.error(tView('roleFailed'));
    }
  };

  // Edición rápida de la biografía desde la carta: se ve al instante y se revierte si el servidor falla
  const handleBiographyChange = async (charId, biography) => {
    if (typeof charId === 'string' && charId.startsWith('temp-')) return; // aún se está creando
    const previousCharacters = characters;
    setCharacters((current) =>
      current.map((char) => (char.id === charId ? { ...char, biography } : char))
    );

    const result = await ApiService.characters.update(charId, { biography }, null);
    if (result.error) {
      setCharacters(previousCharacters);
      notify.error(tView('bioFailed'));
    }
  };

  // Cambio rápido de foto desde la carta: se ve al instante y se revierte si el servidor falla
  const handleAvatarChange = async (charId, avatarUrl) => {
    if (typeof charId === 'string' && charId.startsWith('temp-')) return; // aún se está creando
    const previousCharacters = characters;
    setCharacters((current) =>
      current.map((char) => (char.id === charId ? { ...char, avatar_url: avatarUrl } : char))
    );

    const result = await ApiService.characters.update(charId, { avatar_url: avatarUrl }, null);
    if (result.error) {
      setCharacters(previousCharacters);
      notify.error(tView('photoFailed'));
    }
  };

  // ─── Folder Operations ──────────────────────────────────────────────────
  const handleCommitCreateFolder = async (name, parentFolderId = null) => {
    if (!story_id || !name.trim()) return;
    const payload = {
      story_id,
      name: name.trim(),
      parent_folder_id: parentFolderId,
      color: DEFAULT_ENTITY_COLOR,
      position: folders.length,
    };
    const tempId = `temp-folder-${Date.now()}`;
    setFolders((current) => [...current, { ...payload, id: tempId }]);
    setActiveFolderId(tempId);
    setCreatingInParentId(null);
    setIsCreatingRootFolder(false);

    const result = await ApiService.characterFolders.create(payload, null);
    if (result.error || !result.data) {
      setFolders((current) => current.filter((f) => f.id !== tempId));
      setActiveFolderId((current) => (current === tempId ? 'all' : current));
      notify.error(tView('folderFailed'));
      return;
    }
    setFolders((current) => current.map((f) => (f.id === tempId ? result.data : f)));
    setActiveFolderId((current) => (current === tempId ? result.data.id : current));
  };

  const handleRenameFolder = async (folderId, newName) => {
    setFolders((current) =>
      current.map((f) => (f.id === folderId ? { ...f, name: newName } : f))
    );
    await ApiService.characterFolders.update(folderId, { name: newName }, setLoading);
  };

  const handleChangeFolderColor = async (folderId, color) => {
    setFolders((current) =>
      current.map((f) => (f.id === folderId ? { ...f, color } : f))
    );
    await ApiService.characterFolders.update(folderId, { color }, setLoading);
  };

  const handleDeleteFolder = (folder) => {
    if (folder.is_default || folder.name?.toLowerCase() === 'principal') {
      notify.warning(tView('principalLocked'));
      return;
    }
    setDeleteFolderConfirm(folder);
  };

  const handleConfirmDeleteFolder = async () => {
    if (!deleteFolderConfirm) return;
    const folderId = deleteFolderConfirm.id;
    setDeleteFolderConfirm(null);

    // Optimistically update
    setFolders((current) => current.filter((f) => f.id !== folderId));
    setCharacters((current) =>
      current.map((c) => (c.folder_id === folderId ? { ...c, folder_id: defaultFolder?.id || null } : c))
    );
    if (activeFolderId === folderId) {
      setActiveFolderId('all');
    }

    await ApiService.characterFolders.delete(folderId, story_id, setLoading);
  };

  const handleOpenMoveToFolder = (chars) => {
    const list = Array.isArray(chars) ? chars : [chars];
    if (!list.length) return;
    setTargetCharsForBatch(list);
    setMoveToFolderOpen(true);
  };

  // El movimiento pasa por el contexto: así el sidebar y esta pestaña se actualizan a la vez
  const handleConfirmMoveToFolder = (characterIds, targetFolderId) => {
    moveCharactersToFolder({ characterIds, folderId: targetFolderId });
    setSelectedCharacterIds([]);
  };

  // Cambios de carpeta hechos desde otro lugar (p. ej. arrastrando en el sidebar), incluida su reversión
  useEffect(() => {
    const onFolderChanged = (event) => {
      const changes = event.detail?.changes || {};
      setCharacters((current) => current.map((c) => (
        Object.prototype.hasOwnProperty.call(changes, c.id) ? { ...c, folder_id: changes[c.id] } : c
      )));
    };
    window.addEventListener(CHARACTER_FOLDER_EVENT, onFolderChanged);
    return () => window.removeEventListener(CHARACTER_FOLDER_EVENT, onFolderChanged);
  }, []);

  // Personajes eliminados desde el panel o el árbol lateral: se quitan de aquí y se cierra su ficha
  const openCharacterIdRef = useRef(null);
  openCharacterIdRef.current = charModalOpen ? selectedCharacter?.id : readCharacterId;
  const closeTaskRef = useRef(closeCharacterTask);
  closeTaskRef.current = closeCharacterTask;
  useEffect(() => {
    const onDeleted = (event) => {
      const charId = event.detail?.characterId;
      if (!charId) return;
      setCharacters((current) => current.filter((c) => c.id !== charId));
      setSelectedCharacterIds((current) => current.filter((id) => id !== charId));
      if (openCharacterIdRef.current === charId) closeTaskRef.current();
    };
    window.addEventListener(CHARACTER_DELETED_EVENT, onDeleted);
    return () => window.removeEventListener(CHARACTER_DELETED_EVENT, onDeleted);
  }, []);

  const handleOpenBatchTagAssign = (chars) => {
    const list = Array.isArray(chars) ? chars : [chars];
    if (!list.length) return;
    setTargetCharsForBatch(list);
    setBatchTagModalOpen(true);
  };

  const handleApplyBatchTags = async ({ addTagIds, removeTagIds, finalTagIds, characterIds }) => {
    const previousCharacters = characters;
    setCharacters((current) =>
      current.map((c) => {
        if (!characterIds.includes(c.id)) return c;
        let tagsArr = Array.isArray(c.custom_tag_ids) ? [...c.custom_tag_ids] : [];
        if (removeTagIds.length > 0) tagsArr = tagsArr.filter((t) => !removeTagIds.includes(t));
        if (addTagIds.length > 0) {
          addTagIds.forEach((t) => {
            if (!tagsArr.includes(t)) tagsArr.push(t);
          });
        }
        return { ...c, custom_tag_ids: tagsArr };
      })
    );

    const result = await ApiService.characters.assignTagsBatch(
      characterIds,
      { addTagIds, removeTagIds },
      setLoading
    );

    if (result.error) {
      setCharacters(previousCharacters);
      notify.error(tView('tagsFailed'));
      return;
    }
    setSelectedCharacterIds([]);
  };

  // Distinct roles: standard + custom archetypes + any custom character role
  const availableRoles = useMemo(() => {
    const roles = new Set(CHARACTER_ARCHETYPES);
    customArchetypes.forEach((a) => {
      if (a.name) roles.add(a.name);
    });
    characters.forEach((c) => {
      if (c.role_archetype) roles.add(c.role_archetype);
    });
    return Array.from(roles);
  }, [characters, customArchetypes]);

  // Filter & Sort Pipeline
  const processedCharacters = useMemo(() => {
    let result = [...characters];

    // Scope Filter (0=Locales, 1=Globales, 2=Todos)
    if (charactersScope === 0) {
      result = result.filter((c) => !c.is_global);
    } else if (charactersScope === 1) {
      result = result.filter((c) => c.is_global);
    }

    // Folder Filter (incluye sus subcarpetas)
    if (activeFolderId !== 'all') {
      result = getCharactersInFolder(result, folders, activeFolderId, defaultFolder?.id);
    }

    // Custom Tag Filter
    if (tagFilter !== 'all') {
      result = result.filter(
        (c) => Array.isArray(c.custom_tag_ids) && c.custom_tag_ids.includes(tagFilter)
      );
    }

    // Role Filter
    if (charactersRoleFilter !== 'all') {
      result = result.filter((c) => (c.role_archetype || 'Sin rol') === charactersRoleFilter);
    }

    // Search Query
    const effectiveSearch = (charactersSearch || '').trim().toLowerCase();
    if (effectiveSearch) {
      result = result.filter(
        (c) =>
          c.name?.toLowerCase().includes(effectiveSearch) ||
          c.role_archetype?.toLowerCase().includes(effectiveSearch) || listText('role', c.role_archetype)?.toLowerCase().includes(effectiveSearch) ||
          c.biography?.toLowerCase().includes(effectiveSearch) ||
          (Array.isArray(c.custom_tag_ids) &&
            c.custom_tag_ids.some((tid) => {
              const tagObj = tags.find((t) => t.id === tid);
              return tagObj?.name?.toLowerCase().includes(effectiveSearch);
            }))
      );
    }

    // Sorting
    result.sort((a, b) => {
      const attrA = a.attributes || {};
      const attrB = b.attributes || {};
      if (sortBy === 'name-asc') return (a.name || '').localeCompare(b.name || '');
      if (sortBy === 'name-desc') return (b.name || '').localeCompare(a.name || '');
      if (sortBy === 'recent') return new Date(b.created_at || 0) - new Date(a.created_at || 0);
      if (sortBy === 'has-image') {
        const hasA = Boolean(a.avatar_url);
        const hasB = Boolean(b.avatar_url);
        if (hasB && !hasA) return 1;
        if (hasA && !hasB) return -1;
        return (a.name || '').localeCompare(b.name || '');
      }
      if (sortBy === 'special') {
        if (attrB.is_special && !attrA.is_special) return 1;
        if (attrA.is_special && !attrB.is_special) return -1;
        return (a.name || '').localeCompare(b.name || '');
      }
      if (sortBy === 'vital') {
        const ai = CHARACTER_VITAL_STATUSES.indexOf(attrA.vital_status || 'Vivo');
        const bi = CHARACTER_VITAL_STATUSES.indexOf(attrB.vital_status || 'Vivo');
        return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      }
      if (sortBy === 'life-stage') {
        const ai = CHARACTER_LIFE_STAGES.indexOf(attrA.life_stage || '');
        const bi = CHARACTER_LIFE_STAGES.indexOf(attrB.life_stage || '');
        return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      }
      if (sortBy === 'alignment') {
        const ai = CHARACTER_ALIGNMENTS.indexOf(attrA.alignment || '');
        const bi = CHARACTER_ALIGNMENTS.indexOf(attrB.alignment || '');
        return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      }
      if (sortBy === 'gender') {
        const ai = CHARACTER_GENDERS.indexOf(attrA.gender || '');
        const bi = CHARACTER_GENDERS.indexOf(attrB.gender || '');
        return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      }
      return 0;
    });

    return result;
  }, [
    characters,
    charactersScope,
    activeFolderId,
    tagFilter,
    charactersRoleFilter,
    charactersSearch,
    sortBy,
    tags,
    folders,
    defaultFolder,
    listText,
  ]);

  const allArchetypeOrder = useMemo(() => {
    return [...CHARACTER_ARCHETYPES, ...customArchetypes.map((a) => a.name)];
  }, [customArchetypes]);

  // Group by config
  const GROUP_BY_CONFIG = useMemo(() => {
    const noRole = tView('groups.noRole');
    const undefinedValue = tView('groups.undefinedValue');
    const imageGroups = [tView('groups.withImage'), tView('groups.withoutImage')];
    const specialGroups = [tView('groups.special'), tView('groups.notSpecial')];
    const byRole = { field: (c) => c.role_archetype || noRole, order: allArchetypeOrder, label: tView('groupBy.role'), list: 'role', color: 'primary' };
    return {
      'name-asc': byRole,
      'name-desc': byRole,
      'recent': byRole,
      'has-image': { field: (c) => (c.avatar_url ? imageGroups[0] : imageGroups[1]), order: imageGroups, label: tView('groupBy.image'), color: 'info' },
      'special': { field: (c) => (c.attributes?.is_special ? specialGroups[0] : specialGroups[1]), order: specialGroups, label: tView('groupBy.special'), color: 'warning' },
      'vital': { field: (c) => c.attributes?.vital_status || undefinedValue, order: CHARACTER_VITAL_STATUSES, label: tView('groupBy.vital'), list: 'vitalStatus', color: 'success' },
      'life-stage': { field: (c) => c.attributes?.life_stage || undefinedValue, order: CHARACTER_LIFE_STAGES, label: tView('groupBy.lifeStage'), list: 'lifeStage', color: 'info' },
      'alignment': { field: (c) => c.attributes?.alignment || undefinedValue, order: CHARACTER_ALIGNMENTS, label: tView('groupBy.alignment'), list: 'alignment', color: 'secondary' },
      'gender': { field: (c) => c.attributes?.gender || undefinedValue, order: CHARACTER_GENDERS, label: tView('groupBy.gender'), list: 'gender', color: 'default' },
    };
  }, [allArchetypeOrder, tView]);

  const groupedCharacters = useMemo(() => {
    const config = GROUP_BY_CONFIG[sortBy] || GROUP_BY_CONFIG['name-asc'];
    const grouped = processedCharacters.reduce((acc, char) => {
      const key = config.field(char);
      if (!acc[key]) acc[key] = [];
      acc[key].push(char);
      return acc;
    }, {});

    const orderedKeys = [
      ...config.order.filter((k) => grouped[k]),
      ...Object.keys(grouped).filter((k) => !config.order.includes(k)),
    ];
    return Object.fromEntries(orderedKeys.map((k) => [k, grouped[k]]));
  }, [processedCharacters, sortBy, GROUP_BY_CONFIG]);

  const activeGroupLabel = (GROUP_BY_CONFIG[sortBy] || GROUP_BY_CONFIG['name-asc']).label;
  const activeGroupColor = (GROUP_BY_CONFIG[sortBy] || GROUP_BY_CONFIG['name-asc']).color;
  const activeGroupList = (GROUP_BY_CONFIG[sortBy] || GROUP_BY_CONFIG['name-asc']).list;

  // Selected folder object
  const currentActiveFolder = useMemo(() => {
    if (activeFolderId === 'all') return null;
    return folders.find((f) => f.id === activeFolderId) || null;
  }, [folders, activeFolderId]);

  // Una carpeta que ya no existe en esta historia no puede seguir filtrando
  useEffect(() => {
    if (!dataLoading && activeFolderId !== 'all' && !currentActiveFolder) setActiveFolderId('all');
  }, [dataLoading, activeFolderId, currentActiveFolder, setActiveFolderId]);

  // La carpeta activa no tiene ningún personaje (ni en sus subcarpetas), con independencia de los demás filtros
  const isEmptyFolder = Boolean(currentActiveFolder)
    && getCharactersInFolder(characters, folders, activeFolderId, defaultFolder?.id).length === 0;

  // Publica datos y acciones para la barra del WorkspaceNavbar (conteos, etiquetas, roles, modales)
  const localCount = characters.filter((c) => !c.is_global).length;
  const globalCount = characters.filter((c) => c.is_global).length;
  const totalCount = characters.length;
  const shownCount = processedCharacters.length;
  const archetypesCount = customArchetypes.length;
  useEffect(() => {
    setCharactersToolbar({
      counts: { local: localCount, global: globalCount, all: totalCount, shown: shownCount },
      tags,
      roles: availableRoles,
      folders,
      archetypesCount,
      onOpenArchetypes: () => openCatalog('archetypes'),
      onOpenTags: () => openCatalog('tags'),
      onOpenExport: () => setExportModalOpen(true),
      onCreate: openCreateCharacter,
    });
  }, [setCharactersToolbar, localCount, globalCount, totalCount, shownCount, tags, availableRoles, folders, archetypesCount, activeFolderId]);

  useEffect(() => () => setCharactersToolbar(null), [setCharactersToolbar]);

  // Al cambiar un filtro, el orden o la agrupación, las cartas vuelven a entrar
  const listRef = useRef(null);
  useFilterEntrance(
    listRef,
    '[data-character-card], [data-entrance-item]',
    [charactersScope, activeFolderId, tagFilter, charactersRoleFilter, sortBy, groupByRole].join('|'),
    (charactersSearch || '').trim().toLowerCase(),
  );

  if (authLoading || dataLoading) {
    return (
      <Box sx={{ width: '100%', height: '100%', position: 'relative', ...corkBoardSx }}>
        {/* Barra de progreso discreta en la parte superior — no bloquea la pantalla */}
        <LinearProgress
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 10,
            height: 3,
            borderRadius: 0,
          }}
        />
        {/* Espacio de contenido mientras carga: evita el salto de layout */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '60vh',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          <Box sx={{ ...boardLabelSx, py: 2 }}>
            <CustomLoading message={tView('loading')} subtitle="" size={48} />
          </Box>
        </Box>
      </Box>
    );
  }

  const gridTemplateColumns = {
    gallery: {
      xs: 'repeat(auto-fill, minmax(105px, 1fr))',
      sm: 'repeat(auto-fill, minmax(130px, 1fr))',
      md: 'repeat(auto-fill, minmax(150px, 1fr))',
      lg: 'repeat(auto-fill, minmax(165px, 1fr))',
    },
    compact: {
      xs: 'repeat(auto-fill, minmax(150px, 1fr))',
      sm: 'repeat(auto-fill, minmax(180px, 1fr))',
      md: 'repeat(auto-fill, minmax(200px, 1fr))',
      lg: 'repeat(auto-fill, minmax(220px, 1fr))',
    },
    medium: {
      xs: 'repeat(auto-fill, minmax(200px, 1fr))',
      sm: 'repeat(auto-fill, minmax(240px, 1fr))',
      md: 'repeat(auto-fill, minmax(270px, 1fr))',
      lg: 'repeat(auto-fill, minmax(290px, 1fr))',
    },
    detailed: {
      xs: '1fr',
      sm: 'repeat(auto-fill, minmax(300px, 1fr))',
      md: 'repeat(auto-fill, minmax(340px, 1fr))',
      lg: 'repeat(auto-fill, minmax(380px, 1fr))',
    },
  }[viewMode] || {
    xs: 'repeat(auto-fill, minmax(130px, 1fr))',
    md: 'repeat(auto-fill, minmax(160px, 1fr))',
  };

  return (
    <>
      <Box sx={{ display: 'flex', flexGrow: 1, height: '100%', overflow: 'hidden' }}>
        {/* ─── CONTENIDO PRINCIPAL: GESTOR DE PERSONAJES ─── */}
        <Box
          onClick={(event) => {
            // Clic fuera de las cartas y de cualquier control: limpia la selección
            if (!selectedCharacterIds.length) return;
            if (!event.currentTarget.contains(event.target)) return; // ignora portales (menús / diálogos)
            if (event.target.closest('[data-character-card], button, a, input, textarea, [role="button"], [role="menuitem"], .MuiChip-root')) return;
            setSelectedCharacterIds([]);
          }}
          sx={{ flexGrow: 1, height: '100%', overflowY: 'auto', p: { xs: 1, sm: 2.5 }, minWidth: 0, ...corkBoardSx }}
        >
          <Container ref={listRef} maxWidth="xl" disableGutters sx={{ px: { xs: 0.5, sm: 2 } }}>

            {/* La carpeta activa se avisa en los filtros del navbar; con la barra oculta se muestra aquí */}
            {hasWorkspaceNavbar && !isSubbarOpen && currentActiveFolder && (
              <Box sx={{ mb: 1.5 }}>
                <Chip
                  icon={<FolderIcon sx={{ fontSize: '13px !important', color: currentActiveFolder.color }} />}
                  label={tView('folder', { name: listText('folder', currentActiveFolder.name) })}
                  onDelete={() => setActiveFolderId('all')}
                  size="small"
                  sx={{ height: 24, fontWeight: 700, fontSize: '0.72rem', bgcolor: 'background.paper', border: '1px solid', borderColor: currentActiveFolder.color || 'divider', boxShadow: '0 3px 6px rgba(0,0,0,0.28)' }}
                />
              </Box>
            )}

            {!hasWorkspaceNavbar && (
              <>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 1.2,
                mb: 1.8,
                p: 1.2,
                bgcolor: 'background.paper',
                borderRadius: '4px',
                boxShadow: '0 3px 8px rgba(0,0,0,0.28)',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, minWidth: 0, flexShrink: 1 }}>
                <Box
                  sx={{
                    width: { xs: 32, sm: 38 },
                    height: { xs: 32, sm: 38 },
                    borderRadius: 2.5,
                    bgcolor: 'primary.main',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                  }}
                >
                  <PeopleOutlineIcon sx={{ fontSize: { xs: 18, sm: 22 } }} />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    <Typography
                      variant="h5"
                      sx={{
                        fontWeight: 800,
                        fontSize: { xs: '1.05rem', sm: '1.35rem' },
                        lineHeight: 1.2,
                      }}
                      noWrap
                    >
                      {tView('title')}
                    </Typography>
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block' }} noWrap>
                    {tView('shown', { count: processedCharacters.length })} · {activeStory?.title || tView('thisStory')}
                  </Typography>
                </Box>
              </Box>

              {/* Sin WorkspaceNavbar (página suelta) la acción de crear vive aquí */}
              {!hasWorkspaceNavbar && (
                <CustomButton
                  variant="contained"
                  color="primary"
                  size="small"
                  startIcon={<AddIcon fontSize="small" />}
                  onClick={openCreateCharacter}
                  sx={{ py: 0.6, px: 2, borderRadius: 2, flexShrink: 0 }}
                >
                  {tView('newCharacter')}
                </CustomButton>
              )}
            </Box>

              </>
            )}

            {/* ─── Controles: viven en el WorkspaceNavbar; aquí solo como respaldo en páginas sueltas ─── */}
            {!hasWorkspaceNavbar && (
              <Paper
                elevation={0}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 1,
                  mb: 2.5,
                  p: 1,
                  borderRadius: 2.5,
                  bgcolor: 'background.paper',
                  border: 1,
                  borderColor: 'divider',
                }}
              >
                <CharactersToolbar />
              </Paper>
            )}

            {/* ─── Listado de Personajes ─── */}
            {processedCharacters.length === 0 ? (
              <Box data-entrance-item sx={{ ...boardLabelSx, textAlign: 'center', py: { xs: 4, sm: 6 }, mt: 3, animation: 'soft-fade-in 420ms ease-out' }}>
                <Illustration
                  name={charactersSearch || charactersRoleFilter !== 'all' || tagFilter !== 'all' || activeFolderId !== 'all' ? 'search' : 'characters'}
                  width={{ xs: 190, sm: 250 }}
                  sx={{ mb: 1.5 }}
                />
                <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.secondary', mb: 1 }}>
                  {isEmptyFolder
                    ? tView('emptyFolder')
                    : charactersSearch || charactersRoleFilter !== 'all' || tagFilter !== 'all' || activeFolderId !== 'all'
                    ? tView('noMatch')
                    : tView('empty')}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {isEmptyFolder
                    ? tView('emptyFolderHint')
                    : charactersSearch || charactersRoleFilter !== 'all' || tagFilter !== 'all' || activeFolderId !== 'all'
                    ? tView('noMatchHint')
                    : tView('emptyHint')}
                </Typography>
                <CustomButton
                  startIcon={<AddIcon fontSize="small" />}
                  onClick={openCreateCharacter}
                >
                  {tView('create')}
                </CustomButton>
              </Box>
            ) : groupByRole ? (
              <>
                <Box sx={{ ...boardLabelSx, mx: 0, px: 1.4, py: 0.6, display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <AccountTreeOutlinedIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, fontSize: '0.72rem' }}>
                    {tView('groupingBy')}
                  </Typography>
                  <Chip
                    label={activeGroupLabel}
                    size="small"
                    color={activeGroupColor === 'default' ? undefined : activeGroupColor}
                    variant="outlined"
                    sx={{ height: 18, fontSize: '0.68rem', fontWeight: 700 }}
                  />
                </Box>

                {Object.entries(groupedCharacters).map(([groupKey, chars], groupIndex) => (
                  <Box key={groupKey} data-entrance-block sx={{ mb: 3.5, animation: `rise-in 440ms cubic-bezier(0.22, 1, 0.36, 1) ${Math.min(groupIndex, 6) * 70}ms backwards` }}>
                    {/* Rótulo del grupo: papel clavado sobre el corcho y una línea punteada */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 1.8 }}>
                      <Box sx={{ ...boardLabelSx, mx: 0, px: 1.4, py: 0.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography
                          variant="caption"
                          sx={{
                            fontWeight: 800,
                            textTransform: 'uppercase',
                            letterSpacing: '0.06em',
                            fontSize: '0.75rem',
                            color:
                              activeGroupColor === 'default' || activeGroupColor === 'primary'
                                ? 'text.secondary'
                                : `${activeGroupColor}.main`,
                          }}
                        >
                          {activeGroupList ? listText(activeGroupList, groupKey) : groupKey}
                        </Typography>
                        <Chip
                          label={chars.length}
                          size="small"
                          sx={{ height: 18, fontSize: '0.68rem', fontWeight: 700 }}
                        />
                      </Box>
                      <Divider sx={{ flexGrow: 1, borderStyle: 'dashed', borderColor: boardLineColor }} />
                    </Box>

                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: gridTemplateColumns,
                        gap: viewMode === 'gallery' ? 1 : viewMode === 'compact' ? 1.2 : 1.8,
                      }}
                    >
                      {chars.map((char) => (
                        <CharacterCard 
                          key={char.id}
                          character={char}
                          allTags={tags}
                          allFolders={folders}
                          customArchetypes={customArchetypes}
                          viewMode={viewMode}
                          showBiography={showDescriptions}
                          selectable
                          selected={selectedCharacterIds.includes(char.id)}
                          onSelect={toggleCharacterSelection}
                          onEdit={(c) => openCharacterEditor(c)}
                          onDelete={handleDelete}
                          onClone={handleClone}
                          onMakeLocalCopy={(c) => handleRequestCopyAsLocal([c])}
                          onRoleChange={handleRoleChange}
                          onBiographyChange={handleBiographyChange}
                          onAvatarChange={handleAvatarChange}
                          onView={openCharacterSheet}
                          onMoveToFolder={(c) => handleOpenMoveToFolder([c])}
                          onAssignTags={(c) => handleOpenBatchTagAssign([c])}
                        />
                      ))}
                    </Box>
                  </Box>
                ))}
              </>
            ) : (
              <Box
                data-entrance-block
                sx={{
                  display: 'grid',
                  gridTemplateColumns: gridTemplateColumns,
                  gap: viewMode === 'gallery' ? 1 : viewMode === 'compact' ? 1.2 : 1.8,
                  animation: 'rise-in 440ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {processedCharacters.map((char) => (
                  <CharacterCard 
                    key={char.id}
                    character={char}
                    allTags={tags}
                    allFolders={folders}
                    customArchetypes={customArchetypes}
                    viewMode={viewMode}
                    showBiography={showDescriptions}
                    selectable
                    selected={selectedCharacterIds.includes(char.id)}
                    onSelect={toggleCharacterSelection}
                    onEdit={(c) => openCharacterEditor(c)}
                    onDelete={handleDelete}
                    onClone={handleClone}
                    onMakeLocalCopy={(c) => handleRequestCopyAsLocal([c])}
                    onRoleChange={handleRoleChange}
                    onBiographyChange={handleBiographyChange}
                    onAvatarChange={handleAvatarChange}
                    onView={openCharacterSheet}
                    onMoveToFolder={(c) => handleOpenMoveToFolder([c])}
                    onAssignTags={(c) => handleOpenBatchTagAssign([c])}
                  />
                ))}
              </Box>
            )}
          </Container>
        </Box>
      </Box>

      {/* ─── MODALS ─── */}
      <MoveToFolderModal
        open={moveToFolderOpen}
        onClose={() => setMoveToFolderOpen(false)}
        charactersToMove={targetCharsForBatch}
        folders={folders}
        onConfirmMove={handleConfirmMoveToFolder}
      />

      <BatchTagAssignModal
        open={batchTagModalOpen}
        onClose={() => setBatchTagModalOpen(false)}
        selectedCharacters={targetCharsForBatch}
        tags={tags}
        onApplyTags={handleApplyBatchTags}
      />

      <CopyGlobalConfirmModal
        open={confirmCopyOpen}
        onClose={() => setConfirmCopyOpen(false)}
        onConfirm={() => handleCopyAsLocal(pendingCopyList.map((c) => c.id))}
        charactersToCopy={pendingCopyList}
        currentStoryId={story_id}
        currentStoryTitle={activeStory?.title || 'esta historia'}
      />

      <CharacterModal
        variant="panel"
        portalTarget={ownsCharacterPanel ? characterSlot : null}
        wide={isDetailExpanded}
        onDirtyChange={ownsCharacterPanel ? setCharacterPanelDirty : undefined}
        open={charModalOpen}
        onClose={closeCharacterTask}
        character={selectedCharacter}
        isCloneMode={isCloneCharMode}
        availableTags={tags}
        availableFolders={folders}
        customArchetypes={customArchetypes}
        defaultFolderId={editorFolderId}
        // La ficha queda apartada en el panel (sin perder lo escrito) y vuelve al pulsar «Listo»
        onOpenTagManager={() => openCatalog('tags')}
        onOpenArchetypeManager={() => openCatalog('archetypes')}
        onSave={handleSaveCharacter}
        onClone={handleCloneCharacter}
      />

      <CharacterReadModal
        variant="panel"
        portalTarget={ownsCharacterPanel ? characterSlot : null}
        wide={isDetailExpanded}
        open={Boolean(readCharacterId)}
        onClose={closeCharacterTask}
        character={characters.find((c) => c.id === readCharacterId) || null}
        availableTags={tags}
        availableFolders={folders}
        customArchetypes={customArchetypes}
        onEdit={(c) => openCharacterEditor(c)}
      />

      <CharacterExportModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        characters={characters}
        filteredCharacters={processedCharacters}
        selectedCharacterIds={selectedCharacterIds}
        relationships={relationships}
        storyTitle={activeStory?.title || tCommon('story')}
      />

      {/* Modal de confirmación para eliminar personaje */}
      <CustomModal
        open={Boolean(deleteConfirmId)}
        onClose={() => setDeleteConfirmId(null)}
        title={tView('deleteTitle')}
        subtitle={tView('irreversible')}
        icon={DeleteOutlineIcon}
        maxWidth="xs"
        actions={
          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', width: '100%' }}>
            <CustomButton
              variant="outlined"
              color="inherit"
              onClick={() => setDeleteConfirmId(null)}
            >
              {tCommon('cancel')}
            </CustomButton>
            <CustomButton
              variant="contained"
              color="error"
              onClick={handleConfirmDelete}
            >
              {tCommon('delete')}
            </CustomButton>
          </Box>
        }
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 0.5 }}>
          {pendingDeleteChar && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                p: 1.5,
                borderRadius: 2,
                bgcolor: 'action.hover',
                border: 1,
                borderColor: 'divider',
              }}
            >
              <Avatar
                src={pendingDeleteChar.avatar_url}
                sx={{ width: 44, height: 44, bgcolor: pendingDeleteChar.color_tag || 'primary.main', fontSize: '1rem', fontWeight: 700, ...characterAvatarSx(pendingDeleteChar.color_tag) }}
              >
                {pendingDeleteChar.name?.charAt(0) || 'P'}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, noWrap: true }}>
                  {pendingDeleteChar.name}
                </Typography>
                {pendingDeleteChar.role_archetype && (
                  <Typography variant="caption" color="text.secondary">
                    {listText('role', pendingDeleteChar.role_archetype)}
                  </Typography>
                )}
              </Box>
            </Box>
          )}
          <Typography variant="body2" color="text.secondary">
            {tView('deleteQuestion')}{' '}
            <strong style={{ color: 'inherit' }}>{pendingDeleteChar?.name || tView('thisCharacter')}</strong>? {tView('deleteWarning')}
          </Typography>
        </Box>
      </CustomModal>

      {/* Modal de confirmación para eliminar carpeta */}
      <CustomModal
        open={Boolean(deleteFolderConfirm)}
        onClose={() => setDeleteFolderConfirm(null)}
        title={tView('deleteFolderTitle')}
        subtitle={tView('deleteFolderSubtitle')}
        icon={DeleteOutlineIcon}
        maxWidth="xs"
        actions={
          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', width: '100%' }}>
            <CustomButton
              variant="outlined"
              color="inherit"
              onClick={() => setDeleteFolderConfirm(null)}
            >
              {tCommon('cancel')}
            </CustomButton>
            <CustomButton
              variant="contained"
              color="error"
              onClick={handleConfirmDeleteFolder}
            >
              {tView('deleteFolder')}
            </CustomButton>
          </Box>
        }
      >
        <Typography variant="body2" color="text.secondary">
          {tView.rich('deleteFolderText', { name: listText('folder', deleteFolderConfirm?.name) || '', strong: (chunks) => <strong>{chunks}</strong> })}
        </Typography>
      </CustomModal>

      {/* ─── SELECTION ACTION BAR (ACCIONES MASIVAS) ─── */}
      <SelectionActionBar
        count={selectedCharacterIds.length}
        onClear={() => setSelectedCharacterIds([])}
        actions={[
          {
            key: 'move-folder',
            label: tView('actions.move'),
            tooltip: tView('actions.moveHint'),
            icon: <DriveFileMoveOutlinedIcon fontSize="small" />,
            onClick: () => {
              const selectedChars = characters.filter((c) => selectedCharacterIds.includes(c.id));
              handleOpenMoveToFolder(selectedChars);
            },
            color: 'primary',
          },
          {
            key: 'assign-tags',
            label: tView('actions.tag'),
            tooltip: tView('actions.tagHint'),
            icon: <LocalOfferOutlinedIcon fontSize="small" />,
            onClick: () => {
              const selectedChars = characters.filter((c) => selectedCharacterIds.includes(c.id));
              handleOpenBatchTagAssign(selectedChars);
            },
            color: 'secondary',
          },
          {
            key: 'copy-local',
            label: tView('actions.copy'),
            tooltip: tView('actions.copyHint'),
            icon: <BookmarkAddOutlinedIcon fontSize="small" />,
            onClick: () => handleRequestCopyAsLocal(selectedCharacterIds),
          },
          {
            key: 'make-global',
            label: tView('actions.makeGlobal'),
            tooltip: tView('actions.makeGlobal'),
            icon: <PublicOutlinedIcon fontSize="small" />,
            onClick: () => handleSetSelectedGlobal(true),
          },
          {
            key: 'remove-global',
            label: tView('actions.removeGlobal'),
            tooltip: tView('actions.removeGlobalHint'),
            icon: <PeopleOutlineIcon fontSize="small" />,
            onClick: () => handleSetSelectedGlobal(false),
          },
        ]}
      />
    </>
  );
}
