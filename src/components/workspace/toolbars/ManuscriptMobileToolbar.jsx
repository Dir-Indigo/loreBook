import React, { useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Divider,
  FormControl,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Select,
  Typography,
} from '@mui/material';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import CheckIcon from '@mui/icons-material/Check';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import BookmarkAddOutlinedIcon from '@mui/icons-material/BookmarkAddOutlined';
import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined';
import HistoryIcon from '@mui/icons-material/History';
import DifferenceIcon from '@mui/icons-material/Difference';

import { useManuscriptCore } from '../../../context/ManuscriptContext';
import WritingToolbar from '../../manuscript/WritingToolbar';
import { useTranslations } from 'next-intl';

const controlSx = {
  height: 36,
  borderRadius: 1.8,
  bgcolor: 'background.paper',
  fontSize: '0.8rem',
  fontWeight: 700,
  textTransform: 'none',
};

const optionTextProps = {
  primaryTypographyProps: { fontSize: '0.86rem', fontWeight: 700 },
  secondaryTypographyProps: { fontSize: '0.72rem' },
};

/**
 * Barra de Capítulos en el teléfono, en dos filas: capítulo y estado arriba; formato, copia de
 * seguridad y un menú con el resto de acciones abajo.
 */
export default function ManuscriptMobileToolbar({ statuses }) {
  const t = useTranslations('workspaceBar');
  const {
    chapters = [],
    activeChapter,
    activeChapterId,
    setActiveChapterId,
    workingStatus,
    setWorkingStatus,
    reviewMode,
    setReviewMode,
    wordCount,
    isDirty,
    diffSummary,
    requestSaveCopy,
    maxVersions,
    writingPrefs,
    updateWritingPrefs,
    resetWritingPrefs,
    editorApiRef,
    setIsHistoryDrawerOpen,
    setIsDiffModalOpen,
  } = useManuscriptCore();

  const [chapterAnchor, setChapterAnchor] = useState(null);
  const [moreAnchor, setMoreAnchor] = useState(null);

  const runMore = (action) => {
    setMoreAnchor(null);
    action();
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.8, width: '100%', minWidth: 0 }}>
      {/* Capítulo activo y su estado */}
      <Box sx={{ display: 'flex', gap: 0.8 }}>
        {chapters.length > 0 && (
          <Button
            variant="outlined"
            color="inherit"
            onClick={(e) => setChapterAnchor(e.currentTarget)}
            aria-haspopup="menu"
            aria-expanded={Boolean(chapterAnchor)}
            startIcon={<AutoStoriesIcon sx={{ fontSize: '17px !important', color: 'primary.main' }} />}
            endIcon={<KeyboardArrowDownIcon />}
            sx={{ ...controlSx, flex: 1, minWidth: 0, px: 1.2, borderColor: 'divider', justifyContent: 'flex-start', '& .MuiButton-endIcon': { ml: 'auto', pl: 0.5 } }}
          >
            <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {activeChapter ? activeChapter.title : t('selectChapter')}
            </Box>
          </Button>
        )}

        <FormControl size="small" sx={{ flexShrink: 0 }}>
          <Select
            value={workingStatus || 'draft'}
            onChange={(e) => setWorkingStatus(e.target.value)}
            SelectDisplayProps={{ 'aria-label': t('chapterStatusLabel') }}
            sx={{ ...controlSx, fontWeight: 600, '& .MuiSelect-select': { py: 0, pl: 1.2, display: 'flex', alignItems: 'center' } }}
          >
            {statuses.map((status) => (
              <MenuItem key={status.value} value={status.value} sx={{ fontSize: '0.85rem' }}>
                <Box component="span" sx={{ width: 8, height: 8, mr: 1, borderRadius: '50%', flexShrink: 0, bgcolor: status.color }} />
                {status.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {/* Formato, copia de seguridad y más acciones */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
        <WritingToolbar
          compact
          onBold={() => editorApiRef.current?.toggleBold()}
          prefs={writingPrefs}
          onChangePrefs={updateWritingPrefs}
          onResetPrefs={resetWritingPrefs}
        />

        <Button
          variant="contained"
          disableElevation
          disabled={!isDirty}
          onClick={requestSaveCopy}
          aria-label={t('createBackup')}
          startIcon={<BookmarkAddOutlinedIcon sx={{ fontSize: '17px !important' }} />}
          sx={{ ...controlSx, flex: 1, minWidth: 0, px: 1, whiteSpace: 'nowrap', overflow: 'hidden', bgcolor: 'primary.main', '&.Mui-disabled': { bgcolor: 'action.disabledBackground' } }}
        >
          {t('createBackupShort')}
        </Button>

        <IconButton
          aria-label={isDirty ? t('moreOptionsDirty') : t('moreOptions')}
          aria-haspopup="menu"
          aria-expanded={Boolean(moreAnchor)}
          onClick={(e) => setMoreAnchor(e.currentTarget)}
          sx={{ width: 36, height: 36, flexShrink: 0, border: 1, borderColor: reviewMode ? 'success.main' : 'divider', borderRadius: 1.8, bgcolor: 'background.paper', color: reviewMode ? 'success.main' : 'text.primary' }}
        >
          {/* El punto avisa de cambios desde la última copia */}
          <Badge variant="dot" color="warning" invisible={!isDirty}>
            <MoreVertIcon sx={{ fontSize: 20 }} />
          </Badge>
        </IconButton>
      </Box>

      <Menu
        anchorEl={chapterAnchor}
        open={Boolean(chapterAnchor)}
        onClose={() => setChapterAnchor(null)}
        PaperProps={{ sx: { minWidth: 220, maxWidth: 'calc(100vw - 32px)', borderRadius: 2 } }}
      >
        <Box sx={{ px: 2, py: 0.5, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary' }}>
            {t('chaptersHeading', { count: chapters.length })}
          </Typography>
        </Box>
        {chapters.map((chapter, index) => (
          <MenuItem
            key={chapter.id}
            selected={chapter.id === activeChapterId}
            onClick={() => {
              setActiveChapterId(chapter.id);
              setChapterAnchor(null);
            }}
            sx={{ gap: 1.2, py: 1.1 }}
          >
            <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', width: 16 }}>
              {index + 1}
            </Typography>
            <Typography variant="body2" noWrap sx={{ fontWeight: chapter.id === activeChapterId ? 800 : 500, flexGrow: 1 }}>
              {chapter.title}
            </Typography>
            {chapter.id === activeChapterId && <CheckIcon fontSize="small" color="primary" />}
          </MenuItem>
        ))}
      </Menu>

      <Menu
        anchorEl={moreAnchor}
        open={Boolean(moreAnchor)}
        onClose={() => setMoreAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{ sx: { width: 272, maxWidth: 'calc(100vw - 32px)', borderRadius: 2 } }}
      >
        <Box sx={{ px: 2, pt: 0.5, pb: 1 }}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary' }}>
            {t('wordsInChapter', { count: wordCount })}
          </Typography>
        </Box>
        <Divider />
        <MenuItem onClick={() => runMore(() => setIsDiffModalOpen(true))} sx={{ py: 1.1 }}>
          <ListItemIcon sx={{ color: isDirty ? 'custom.status.warning' : 'custom.status.success' }}>
            <DifferenceIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText
            {...optionTextProps}
            primary={t('seeChanges')}
            secondary={isDirty ? t('changesSince', { added: diffSummary?.addedLines || 0, removed: diffSummary?.removedLines || 0 }) : t('backupCurrent')}
          />
        </MenuItem>
        <MenuItem onClick={() => runMore(() => setReviewMode((prev) => !prev))} sx={{ py: 1.1 }}>
          <ListItemIcon sx={{ color: reviewMode ? 'success.main' : 'inherit' }}>
            <RateReviewOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText
            {...optionTextProps}
            primary={t('reviewMode')}
            secondary={reviewMode ? t('reviewActiveHint') : t('reviewHint')}
          />
          {reviewMode && <CheckIcon fontSize="small" color="success" />}
        </MenuItem>
        <MenuItem onClick={() => runMore(() => setIsHistoryDrawerOpen(true))} sx={{ py: 1.1 }}>
          <ListItemIcon>
            <HistoryIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText {...optionTextProps} primary={t('savedBackups')} secondary={t('keptMax', { max: maxVersions })} />
        </MenuItem>
      </Menu>
    </Box>
  );
}
