import React, { useState } from 'react';
import {
  Box,
  Typography,
  IconButton,
  Button,
  Tooltip,
  Menu,
  MenuItem,
  ListItemIcon,
  Divider,
} from '@mui/material';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import AddIcon from '@mui/icons-material/Add';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditNoteIcon from '@mui/icons-material/EditNote';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import CreateNewFolderOutlinedIcon from '@mui/icons-material/CreateNewFolderOutlined';
import DriveFileMoveOutlinedIcon from '@mui/icons-material/DriveFileMoveOutlined';
import NoteAddOutlinedIcon from '@mui/icons-material/NoteAddOutlined';

import { useManuscriptCore } from '../../../context/ManuscriptContext';
import { useWorkspaceView, WORKSPACE_VIEW_KEYS } from '../../../context/WorkspaceViewContext';
import { useContentFolders, FOLDER_KINDS } from '../../../context/ContentFoldersContext';
import { useConfirm } from '../../../context/FeedbackContext';
import { useGoToView } from '../../../hooks/useGoToView';
import { getItemsInBranch } from '../../../utils/folderTree';
import IconAction from '../../common/IconAction';
import CustomButton from '../../common/CustomButton';
import ContentFolderTree from '../../folders/ContentFolderTree';
import FolderPickMenu from '../../folders/FolderPickMenu';
import { SidebarHeader, TOOL_BUTTON_SX } from './SidebarParts';
import { useLocale, useTranslations } from 'next-intl';
import { DEFAULT_LOCALE } from '../../../i18n/config';

export default function SidebarManuscriptSection({ story, onFolderSelected }) {
  const confirm = useConfirm();
  const t = useTranslations('sidebarChapters');
  const tCommon = useTranslations('common');
  const tStatus = useTranslations('chapterStatus');
  const tFolders = useTranslations('contentFolders');
  const locale = useLocale();
  const {
    chapters,
    activeChapterId,
    setActiveChapterId,
    createChapter,
    deleteChapter,
    moveChapterToFolder,
    totalManuscriptWords,
    isDirty,
  } = useManuscriptCore();

  const { setActiveView, chaptersFolder, setChaptersFolder } = useWorkspaceView();
  const { storyId: foldersStoryId, chapterFolders } = useContentFolders();
  const goToView = useGoToView();

  const [menuAnchor, setMenuAnchor] = useState(null);
  const [selectedMenuChapter, setSelectedMenuChapter] = useState(null);
  const [creatingIn, setCreatingIn] = useState(null); // 'root', id de la carpeta madre o null
  const [moveMenu, setMoveMenu] = useState(null);

  const selectFolder = (folderId) => {
    setChaptersFolder(folderId);
    if (folderId === 'all') return;
    // Si el capítulo abierto no es de la carpeta, se abre el primero que sí
    const inFolder = getItemsInBranch(chapters, chapterFolders, folderId);
    if (inFolder.length && !inFolder.some((c) => c.id === activeChapterId)) setActiveChapterId(inFolder[0].id);
    goToView(WORKSPACE_VIEW_KEYS.MANUSCRIPT);
    onFolderSelected?.();
  };

  const handleOpenMenu = (e, chapter) => {
    e.stopPropagation();
    setSelectedMenuChapter(chapter);
    setMenuAnchor(e.currentTarget);
  };

  const handleCloseMenu = () => {
    setMenuAnchor(null);
    setSelectedMenuChapter(null);
  };

  const handleDelete = async () => {
    if (!selectedMenuChapter) return;
    const chapter = selectedMenuChapter;
    handleCloseMenu();
    const accepted = await confirm({
      title: t('deleteTitle'),
      description: t('deleteDescription', { title: chapter.title }),
      confirmText: tCommon('delete'),
      tone: 'danger',
    });
    if (accepted) {
      await deleteChapter(chapter.id);
    }
  };

  const statusColors = {
    draft: { label: tStatus('draft'), color: 'text.disabled' },
    review: { label: tStatus('reviewShort'), color: 'warning.main' },
    done: { label: tStatus('done'), color: 'success.main' },
  };

  // En español los números siguen el formato del navegador, como hasta ahora
  const totalWords = totalManuscriptWords.toLocaleString(locale === DEFAULT_LOCALE ? undefined : locale);

  const renderChapter = (ch) => {
    const isSelected = ch.id === activeChapterId;
    const hasUnsaved = isSelected && isDirty;
    const st = statusColors[ch.status] || statusColors.draft;

    return (
      <Box
        onClick={() => {
          setActiveChapterId(ch.id);
        }}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          pl: 0.8,
          pr: 0.4,
          py: 0.9,
          borderRadius: 1.5,
          cursor: 'pointer',
          bgcolor: isSelected ? 'action.selected' : 'transparent',
          transition: 'background-color 0.15s ease',
          '&:hover': { bgcolor: isSelected ? 'action.selected' : 'action.hover' },
        }}
      >
        {/* El número es el lugar del capítulo en la obra, esté en la carpeta que esté */}
        <Typography
          component="span"
          sx={{ width: 24, flexShrink: 0, alignSelf: 'flex-start', textAlign: 'center', fontSize: '0.95rem', fontWeight: 800, lineHeight: 1.2, color: isSelected ? 'primary.main' : 'text.secondary' }}
        >
          {chapters.findIndex((c) => c.id === ch.id) + 1}
        </Typography>

        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
            <Typography noWrap sx={{ fontWeight: isSelected ? 800 : 700, fontSize: '0.84rem', lineHeight: 1.3 }}>
              {ch.title}
            </Typography>
            {hasUnsaved && (
              <Tooltip title={t('unsaved')}>
                <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'warning.main', flexShrink: 0 }} />
              </Tooltip>
            )}
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, mt: 0.5 }}>
            <Typography variant="caption" noWrap sx={{ color: 'text.secondary', fontSize: '0.68rem' }}>
              {t('words', { count: ch.word_count || 0 })}
            </Typography>
            <Box sx={{ width: 7, height: 7, ml: 0.6, flexShrink: 0, borderRadius: '50%', bgcolor: st.color }} />
            <Typography variant="caption" noWrap sx={{ color: 'text.secondary', fontSize: '0.68rem' }}>
              {st.label}
            </Typography>
          </Box>
        </Box>

        <IconAction label={t('options')}
          size="small"
          onClick={(e) => handleOpenMenu(e, ch)}
          sx={{ p: 0.4, color: 'text.secondary' }}
        >
          <MoreVertIcon sx={{ fontSize: 16 }} />
        </IconAction>
      </Box>
    );
  };

  const isEmpty = chapters.length === 0 && chapterFolders.length === 0 && creatingIn !== 'root';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, overflow: 'hidden' }}>
      {/* ── Header, con la extensión acumulada de la obra ───────────────── */}
      <SidebarHeader title={t('title')} caption={t('caption', { chapters: chapters.length, words: totalWords })}>
        <CustomButton
          variant="outlined"
          size="small"
          startIcon={<AddIcon />}
          onClick={() => createChapter()}
          sx={{ height: 34, fontSize: '0.76rem', fontWeight: 700, bgcolor: 'background.paper' }}
        >
          {tCommon('new')}
        </CustomButton>

        <Tooltip title={tFolders('newFolder')}>
          <span>
            <IconButton
              size="small"
              aria-label={tFolders('newFolder')}
              disabled={!foldersStoryId}
              onClick={() => setCreatingIn('root')}
              sx={TOOL_BUTTON_SX}
            >
              <CreateNewFolderOutlinedIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>

        <Tooltip title={t('openEditor')}>
          <IconButton
            size="small"
            aria-label={t('openEditor')}
            onClick={() => setActiveView(WORKSPACE_VIEW_KEYS.MANUSCRIPT)}
            sx={TOOL_BUTTON_SX}
          >
            <OpenInNewIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </SidebarHeader>

      {/* ── Lista de Capítulos, dentro de sus carpetas ─────────────────── */}
      <Box sx={{ flexGrow: 1, overflowY: 'auto', px: 1, pb: 1 }}>
        {isEmpty ? (
          <Box sx={{ textAlign: 'center', py: 4, px: 2 }}>
            <AutoStoriesIcon sx={{ fontSize: 36, opacity: 0.3, mb: 1 }} />
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem', mb: 1.5 }}>
              {t('empty')}
            </Typography>
            <Button
              size="small"
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => createChapter(t('firstChapterName'))}
              sx={{ fontSize: '0.75rem', fontWeight: 700, borderRadius: 2 }}
            >
              {t('createFirst')}
            </Button>
          </Box>
        ) : (
          <ContentFolderTree
            kind={FOLDER_KINDS.CHAPTERS}
            folders={chapterFolders}
            items={chapters}
            renderItem={renderChapter}
            dragType="application/novelian-chapter"
            onMoveItem={moveChapterToFolder}
            activeFolderId={chaptersFolder}
            onSelectFolder={selectFolder}
            creatingIn={creatingIn}
            onCreatingChange={setCreatingIn}
            createItemLabel={tFolders('createChapterHere')}
            createItemIcon={<NoteAddOutlinedIcon fontSize="small" />}
            onCreateItem={(folder) => createChapter(undefined, folder.id)}
          />
        )}
      </Box>

      {/* Menú contextual de opciones de capítulo */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleCloseMenu}
        PaperProps={{ sx: { minWidth: 140, borderRadius: 2 } }}
      >
        <MenuItem
          onClick={() => {
            if (selectedMenuChapter) setActiveChapterId(selectedMenuChapter.id);
            setActiveView(WORKSPACE_VIEW_KEYS.MANUSCRIPT);
            handleCloseMenu();
          }}
          sx={{ fontSize: '0.78rem' }}
        >
          <ListItemIcon>
            <EditNoteIcon fontSize="small" color="primary" />
          </ListItemIcon>
          {t('editOnCanvas')}
        </MenuItem>

        {chapterFolders.length > 0 && (
          <MenuItem
            onClick={() => {
              setMoveMenu({ anchor: menuAnchor, chapter: selectedMenuChapter });
              handleCloseMenu();
            }}
            sx={{ fontSize: '0.78rem' }}
          >
            <ListItemIcon>
              <DriveFileMoveOutlinedIcon fontSize="small" />
            </ListItemIcon>
            {tFolders('moveToFolder')}
          </MenuItem>
        )}

        <Divider sx={{ my: 0.5 }} />

        <MenuItem onClick={handleDelete} sx={{ fontSize: '0.78rem', color: 'error.main' }}>
          <ListItemIcon>
            <DeleteOutlineIcon fontSize="small" color="error" />
          </ListItemIcon>
          {tCommon('delete')}
        </MenuItem>
      </Menu>

      <FolderPickMenu
        kind={FOLDER_KINDS.CHAPTERS}
        anchorEl={moveMenu?.anchor || null}
        onClose={() => setMoveMenu(null)}
        folders={chapterFolders}
        value={moveMenu?.chapter?.folder_id}
        onPick={(folderId) => moveChapterToFolder(moveMenu.chapter.id, folderId)}
      />
    </Box>
  );
}
