import React, { useState, useRef } from 'react';
import { useRouter } from 'next/router';
import {
  Box,
  ButtonBase,
  IconButton,
  Tooltip,
  TextField,
  Typography,
  CircularProgress,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import { darken } from '@mui/material/styles';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import CreateNewFolderOutlinedIcon from '@mui/icons-material/CreateNewFolderOutlined';
import DriveFileMoveOutlinedIcon from '@mui/icons-material/DriveFileMoveOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditNoteIcon from '@mui/icons-material/EditNote';
import SendIcon from '@mui/icons-material/Send';
import PushPinIcon from '@mui/icons-material/PushPin';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import { useIdeaCelebration, ideaBounceSx, TypingMirror } from '../../common/IdeaSendBurst';
import { useSidebarDetail, DETAIL_VIEWS } from '../../../context/SidebarDetailContext';
import { useQuickNotes, NOTE_COLORS, NOTE_STATUSES, isDarkNoteColor } from '../../../context/QuickNotesContext';
import { useWorkspaceView, WORKSPACE_VIEW_KEYS } from '../../../context/WorkspaceViewContext';
import { useContentFolders, FOLDER_KINDS } from '../../../context/ContentFoldersContext';
import { useGoToView } from '../../../hooks/useGoToView';
import { useSelectedFolder } from '../../../hooks/useSelectedFolder';
import { toStoredFolderId } from '../../../utils/folderTree';
import ContentFolderTree from '../../folders/ContentFolderTree';
import FolderPickMenu from '../../folders/FolderPickMenu';
import IconAction from '../../common/IconAction';
import { treeRowSx, revealActionsSx } from '../../../constants/treeStyles';
import { FOOTER_SX } from './SidebarParts';
import { useTranslations } from 'next-intl';

// El filo de cada idea lleva su color, un tono más intenso para que se distinga sobre el fondo
const edgeColor = (color) => {
  const base = /^#[0-9a-f]{6}$/i.test(color || '') ? color : NOTE_COLORS[0];
  return isDarkNoteColor(base) ? base : darken(base, 0.24);
};

const FOOTER_GRID_SX = { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', columnGap: 0.8 };

// Un acceso del pie: marca, nombre y, si se conoce, cuántas ideas tiene
function FooterFilter({ marker, label, count, onClick }) {
  return (
    <ButtonBase
      onClick={onClick}
      // Filas planas, como las del resto de la barra
      sx={{ ...treeRowSx, justifyContent: 'flex-start', gap: 0.8, minWidth: 0, fontFamily: 'inherit', fontSize: '0.78rem', fontWeight: 600 }}
    >
      {marker}
      <Box component="span" sx={{ flexGrow: 1, minWidth: 0, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {label}
      </Box>
      {count !== undefined && (
        <Box component="span" sx={{ flexShrink: 0, fontWeight: 800, color: count ? 'text.primary' : 'text.secondary' }}>
          {count}
        </Box>
      )}
    </ButtonBase>
  );
}

export default function SidebarIdeasSection({ story, storyNotes = [], onFolderSelected }) {
  const router = useRouter();
  const t = useTranslations('sidebarIdeas');
  const tCommon = useTranslations('common');
  const tStatus = useTranslations('noteStatus');
  const { activeView, isOpen, openDetail } = useSidebarDetail();
  const tFolders = useTranslations('contentFolders');
  const { ideasFolder, setIdeasFolder, setIdeasStoryFilter } = useWorkspaceView();
  const {
    notes, scopeFilter, setStatusFilter, setScopeFilter, createNote, updateNote, deleteNote,
    storyIdeas, storyIdeasLoading, openedNoteId, setOpenedNoteId,
  } = useQuickNotes();
  const { storyId: foldersStoryId, ideaFolders } = useContentFolders();
  const goToView = useGoToView();
  const captureRef = useRef(null);
  const [creatingIn, setCreatingIn] = useState(null); // 'root', id de la carpeta madre o null
  const [ideaMenu, setIdeaMenu] = useState(null);
  const [moveMenu, setMoveMenu] = useState(null);
  // Las carpetas son de la historia activa
  const showFolders = Boolean(story?.id) && story.id === foldersStoryId;
  const chosenFolder = useSelectedFolder(FOLDER_KINDS.IDEAS, ideasFolder);
  const selectedFolder = showFolders ? chosenFolder : null;
  const [quickText, setQuickText] = useState('');
  const mirrorRef = useRef(null);
  const { celebration, celebrate } = useIdeaCelebration();

  const handleQuickCreate = async () => {
    const text = quickText.trim();
    if (!text) return;
    setQuickText('');
    celebrate();
    let ok = false;
    try {
      const result = await createNote({ content: text, story_id: story?.id || null, status: 'idea', folder_id: toStoredFolderId(selectedFolder?.id) });
      ok = Boolean(result && !result.error && result.data);
    } catch (e) {
      ok = false;
    }
    // Si el servicio falla, se devuelve lo escrito (antes de lo que se haya tecleado mientras tanto)
    if (!ok) setQuickText((current) => (current.trim() ? `${text}\n${current}` : text));
  };

  const isDetailOpen = isOpen && activeView === DETAIL_VIEWS.NOTES;

  // Breakdown counts: con todas las ideas de la historia a mano, los números coinciden con los de las carpetas
  const countedNotes = showFolders && storyIdeas.length ? storyIdeas : storyNotes;
  const statusCounts = NOTE_STATUSES.map((st) => ({
    ...st,
    count: countedNotes.filter((n) => n.status === st.value).length,
  }));

  const handleFilterClick = (statusValue) => {
    openDetail(DETAIL_VIEWS.NOTES, { statusFilter: statusValue });
  };

  const openScope = (scope) => {
    setScopeFilter(scope);
    openDetail(DETAIL_VIEWS.NOTES);
  };

  const selectFolder = (folderId) => {
    setIdeasFolder(folderId);
    if (folderId === 'all') return;
    setIdeasStoryFilter(null); // el muro tiene que estar en esta historia para mostrar la carpeta
    goToView(WORKSPACE_VIEW_KEYS.IDEAS);
    onFolderSelected?.();
  };

  const writeIdeaIn = (folder) => {
    if (ideaFolders.length) setIdeasFolder(folder.id);
    setTimeout(() => captureRef.current?.focus(), 60);
  };

  const moveIdea = (noteId, folderId) => {
    const note = storyIdeas.find((n) => n.id === noteId);
    if (note && (note.folder_id || null) !== folderId) updateNote(noteId, { folder_id: folderId });
  };

  // La idea se abre en el panel, sin cambiar de sección
  const openIdea = (note) => {
    setOpenedNoteId(note.id);
    openDetail(DETAIL_VIEWS.NOTES);
  };

  const renderIdea = (note) => {
    const isOpened = isDetailOpen && openedNoteId === note.id;
    const firstLine = (note.content || '').trim().split('\n')[0];
    return (
      <Box
        onClick={() => openIdea(note)}
        sx={{
          ...treeRowSx,
          alignItems: 'stretch',
          gap: 1.2,
          py: 0.8,
          cursor: 'pointer',
          ...(isOpened && { bgcolor: 'action.selected', '&:hover': { bgcolor: 'action.selected' } }),
          ...revealActionsSx('idea-actions', 'idea-meta'),
        }}
      >
        <Box sx={{ width: 4, flexShrink: 0, borderRadius: 2, bgcolor: edgeColor(note.color) }} />

        <Box sx={{ flexGrow: 1, minWidth: 0, alignSelf: 'center' }}>
          <Typography
            sx={{
              display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere',
              fontSize: '0.81rem', fontWeight: 700, lineHeight: 1.35,
              ...(!firstLine && { color: 'text.secondary', fontStyle: 'italic' }),
            }}
          >
            {firstLine || tFolders('emptyIdea')}
          </Typography>
        </Box>

        {note.is_pinned && <PushPinIcon className="idea-meta" sx={{ alignSelf: 'center', fontSize: 14, flexShrink: 0, color: 'error.main' }} />}
        <Box className="idea-actions" sx={{ alignSelf: 'center', bgcolor: 'background.paper', borderRadius: 1.5, flexShrink: 0 }}>
          <IconAction
            label={tCommon('options')}
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              setIdeaMenu({ anchor: e.currentTarget, note });
            }}
            sx={{ p: 0.3, color: 'text.secondary' }}
          >
            <MoreVertIcon sx={{ fontSize: 14 }} />
          </IconAction>
        </Box>
      </Box>
    );
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, overflow: 'hidden' }}>
      {/* ─── Cuerpo: captura rápida y carpetas ─────────────────────────────── */}
      <Box sx={{ flexGrow: 1, overflowY: 'auto', px: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Captura rápida de idea */}
        <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 0.6, position: 'relative', flexShrink: 0, pt: 1.4, pb: 1.4, ...ideaBounceSx(celebration) }}>
          <TextField
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            inputRef={captureRef}
            placeholder={selectedFolder ? tFolders('writeIn', { name: selectedFolder.name }) : t('placeholder')}
            multiline
            minRows={2}
            maxRows={10}
            fullWidth
            size="small"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleQuickCreate();
              }
            }}
            inputProps={{
              onScroll: (e) => {
                if (mirrorRef.current) mirrorRef.current.scrollTop = e.target.scrollTop;
              },
            }}
            InputProps={{
              startAdornment: <TypingMirror ref={mirrorRef} value={quickText} />,
              sx: {
                borderRadius: 2,
                bgcolor: 'background.paper',
                fontSize: '0.84rem',
                '& textarea': { color: 'transparent', caretColor: (t) => t.palette.text.primary },
                '& textarea::placeholder': { color: 'text.secondary', opacity: 0.75 },
              },
            }}
          />
          <Tooltip title={t('save')}>
            <span>
              <IconButton
                size="small"
                color="primary"
                aria-label={t('save')}
                disabled={!quickText.trim()}
                onClick={handleQuickCreate}
                sx={{ transition: 'transform 0.2s ease-out', transform: quickText.trim() ? 'scale(1.06)' : 'none' }}
              >
                <SendIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Box>

        {/* Carpetas de ideas, con sus ideas dentro */}
        {showFolders && (
          <Box sx={{ flexShrink: 0, py: 1.2, borderTop: 1, borderColor: 'divider' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 0.8, pb: 0.6 }}>
              <Typography sx={{ flexGrow: 1, fontSize: '0.84rem', fontWeight: 800 }}>
                {tFolders('folders')}
              </Typography>
              {storyIdeasLoading && <CircularProgress size={14} />}
              <IconAction
                label={tFolders('newFolder')}
                size="small"
                onClick={() => setCreatingIn('root')}
                sx={{ p: 0.5, color: 'text.secondary', '&:hover': { color: 'primary.main' } }}
              >
                <CreateNewFolderOutlinedIcon sx={{ fontSize: 18 }} />
              </IconAction>
            </Box>
            <ContentFolderTree
              kind={FOLDER_KINDS.IDEAS}
              folders={ideaFolders}
              items={storyIdeas}
              renderItem={renderIdea}
              itemLimit={6}
              dragType="application/novelian-idea"
              onMoveItem={moveIdea}
              activeFolderId={ideasFolder}
              onSelectFolder={selectFolder}
              creatingIn={creatingIn}
              onCreatingChange={setCreatingIn}
              createItemLabel={tFolders('writeIdeaHere')}
              createItemIcon={<EditNoteIcon fontSize="small" />}
              onCreateItem={writeIdeaIn}
            />
          </Box>
        )}
      </Box>

      {/* ─── Pie: ver las ideas en el panel por estado o por ámbito, siempre a mano ─── */}
      <Box sx={{ ...FOOTER_SX, gap: 0.4 }}>
        <Box role="group" aria-label={t('byStatus')} sx={FOOTER_GRID_SX}>
          {statusCounts.map((st) => (
            <FooterFilter
              key={st.value}
              marker={<Box component="span" sx={{ width: 9, height: 9, flexShrink: 0, borderRadius: '50%', bgcolor: st.color }} />}
              label={tStatus(st.value)}
              count={st.count}
              onClick={() => handleFilterClick(st.value)}
            />
          ))}
        </Box>
        <Box role="group" aria-label={t('scope')} sx={FOOTER_GRID_SX}>
          <FooterFilter
            marker={<MenuBookOutlinedIcon sx={{ fontSize: 16, flexShrink: 0, color: 'primary.main' }} />}
            label={t('inStory', { title: story?.title || t('thisStory') })}
            count={countedNotes.length}
            onClick={() => openScope('story')}
          />
          <FooterFilter
            marker={<PublicOutlinedIcon sx={{ fontSize: 16, flexShrink: 0, color: 'secondary.main' }} />}
            label={tCommon('global')}
            // Con solo la historia cargada no se conoce el total de globales
            count={scopeFilter === 'story' ? undefined : notes.filter((n) => !n.story_id).length}
            onClick={() => openScope('global')}
          />
        </Box>
      </Box>

      <Menu
        anchorEl={ideaMenu?.anchor || null}
        open={Boolean(ideaMenu)}
        onClose={() => setIdeaMenu(null)}
        PaperProps={{ sx: { borderRadius: 2, minWidth: 180 } }}
      >
        <MenuItem
          dense
          onClick={() => {
            setMoveMenu(ideaMenu);
            setIdeaMenu(null);
          }}
        >
          <ListItemIcon><DriveFileMoveOutlinedIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary={tFolders('moveToFolder')} />
        </MenuItem>
        <MenuItem
          dense
          sx={{ color: 'error.main' }}
          onClick={() => {
            const { note } = ideaMenu;
            setIdeaMenu(null);
            deleteNote(note.id); // el aviso permite deshacerlo
          }}
        >
          <ListItemIcon><DeleteOutlineIcon fontSize="small" color="error" /></ListItemIcon>
          <ListItemText primary={tCommon('delete')} />
        </MenuItem>
      </Menu>

      <FolderPickMenu
        kind={FOLDER_KINDS.IDEAS}
        anchorEl={moveMenu?.anchor || null}
        onClose={() => setMoveMenu(null)}
        folders={ideaFolders}
        value={moveMenu?.note?.folder_id}
        onPick={(folderId) => moveIdea(moveMenu.note.id, folderId)}
      />
    </Box>
  );
}
