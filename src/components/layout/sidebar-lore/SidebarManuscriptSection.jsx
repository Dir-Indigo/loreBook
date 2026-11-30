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

import { useManuscriptCore } from '../../../context/ManuscriptContext';
import { useWorkspaceView, WORKSPACE_VIEW_KEYS } from '../../../context/WorkspaceViewContext';
import { useConfirm } from '../../../context/FeedbackContext';
import IconAction from '../../common/IconAction';
import CustomButton from '../../common/CustomButton';
import { SidebarHeader, TOOL_BUTTON_SX } from './SidebarParts';
import { useLocale, useTranslations } from 'next-intl';
import { DEFAULT_LOCALE } from '../../../i18n/config';

export default function SidebarManuscriptSection({ story }) {
  const confirm = useConfirm();
  const t = useTranslations('sidebarChapters');
  const tCommon = useTranslations('common');
  const tStatus = useTranslations('chapterStatus');
  const locale = useLocale();
  const {
    chapters,
    activeChapterId,
    setActiveChapterId,
    createChapter,
    deleteChapter,
    totalManuscriptWords,
    isDirty,
  } = useManuscriptCore();

  const { setActiveView } = useWorkspaceView();

  const [menuAnchor, setMenuAnchor] = useState(null);
  const [selectedMenuChapter, setSelectedMenuChapter] = useState(null);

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

      {/* ── Lista de Capítulos ──────────────────────────────────────────── */}
      <Box sx={{ flexGrow: 1, overflowY: 'auto', px: 1, pb: 1 }}>
        {chapters.length === 0 ? (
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
          chapters.map((ch, idx) => {
            const isSelected = ch.id === activeChapterId;
            const hasUnsaved = isSelected && isDirty;
            const st = statusColors[ch.status] || statusColors.draft;

            return (
              // Una línea fina separa un capítulo del siguiente
              <Box key={ch.id} sx={{ py: 0.5, borderTop: 1, borderColor: 'divider', '&:first-of-type': { borderTop: 0 } }}>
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
                  <Typography
                    component="span"
                    sx={{ width: 24, flexShrink: 0, alignSelf: 'flex-start', textAlign: 'center', fontSize: '0.95rem', fontWeight: 800, lineHeight: 1.2, color: isSelected ? 'primary.main' : 'text.secondary' }}
                  >
                    {idx + 1}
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
              </Box>
            );
          })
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

        <Divider sx={{ my: 0.5 }} />

        <MenuItem onClick={handleDelete} sx={{ fontSize: '0.78rem', color: 'error.main' }}>
          <ListItemIcon>
            <DeleteOutlineIcon fontSize="small" color="error" />
          </ListItemIcon>
          {tCommon('delete')}
        </MenuItem>
      </Menu>
    </Box>
  );
}
