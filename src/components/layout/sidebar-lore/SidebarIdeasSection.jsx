import React, { useState, useRef } from 'react';
import { useRouter } from 'next/router';
import {
  Box,
  IconButton,
  Tooltip,
  TextField,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PushPinIcon from '@mui/icons-material/PushPin';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import ViewSidebarOutlinedIcon from '@mui/icons-material/ViewSidebarOutlined';
import { useIdeaCelebration, ideaBounceSx, TypingMirror } from '../../common/IdeaSendBurst';
import { useSidebarDetail, DETAIL_VIEWS } from '../../../context/SidebarDetailContext';
import { useQuickNotes, NOTE_STATUSES } from '../../../context/QuickNotesContext';
import { useWorkspaceView, WORKSPACE_VIEW_KEYS } from '../../../context/WorkspaceViewContext';
import CustomButton from '../../common/CustomButton';
import { SidebarHeader, SidebarGroup, SidebarRow, TOOL_BUTTON_SX } from './SidebarParts';
import { useTranslations } from 'next-intl';

export default function SidebarIdeasSection({ story, storyNotes = [] }) {
  const router = useRouter();
  const t = useTranslations('sidebarIdeas');
  const tCommon = useTranslations('common');
  const tStatus = useTranslations('noteStatus');
  const { activeView, isOpen, openDetail, closeDetail } = useSidebarDetail();
  const { setActiveView } = useWorkspaceView();
  const { notes, scopeFilter, setStatusFilter, setScopeFilter, createNote } = useQuickNotes();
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
      const result = await createNote({ content: text, story_id: story?.id || null, status: 'idea' });
      ok = Boolean(result && !result.error && result.data);
    } catch (e) {
      ok = false;
    }
    // Si el servicio falla, se devuelve lo escrito (antes de lo que se haya tecleado mientras tanto)
    if (!ok) setQuickText((current) => (current.trim() ? `${text}\n${current}` : text));
  };

  const isDetailOpen = isOpen && activeView === DETAIL_VIEWS.NOTES;

  // Breakdown counts
  const totalNotes = storyNotes.length;
  const pinnedNotes = storyNotes.filter((n) => n.is_pinned);
  const statusCounts = NOTE_STATUSES.map((st) => ({
    ...st,
    count: storyNotes.filter((n) => n.status === st.value).length,
  }));

  const handleFilterClick = (statusValue) => {
    openDetail(DETAIL_VIEWS.NOTES, { statusFilter: statusValue });
  };

  const handleToggleDetail = () => {
    if (isDetailOpen) {
      closeDetail();
    } else {
      openDetail(DETAIL_VIEWS.NOTES);
    }
  };

  const openScope = (scope) => {
    setScopeFilter(scope);
    openDetail(DETAIL_VIEWS.NOTES);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, overflow: 'hidden' }}>
      {/* ─── Header ──────────────────────────────────────────────────────── */}
      <SidebarHeader title={t('title')} caption={t('count', { count: totalNotes })}>
        <CustomButton
          size="small"
          variant={isDetailOpen ? 'contained' : 'outlined'}
          startIcon={<ViewSidebarOutlinedIcon />}
          aria-pressed={isDetailOpen}
          onClick={handleToggleDetail}
          sx={{ height: 34, fontSize: '0.76rem', fontWeight: 700, ...(!isDetailOpen && { bgcolor: 'background.paper' }) }}
        >
          {isDetailOpen ? tCommon('closePanel') : t('seeNotes')}
        </CustomButton>

        <Tooltip title={t('openBoard')}>
          <IconButton
            size="small"
            aria-label={t('openBoard')}
            onClick={() => setActiveView(WORKSPACE_VIEW_KEYS.IDEAS)}
            sx={TOOL_BUTTON_SX}
          >
            <OpenInNewIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </SidebarHeader>

      {/* ─── Body: Structural Overview & Metrics ──────────────────────────── */}
      <Box sx={{ flexGrow: 1, overflowY: 'auto', px: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Captura rápida de idea */}
        <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 0.6, position: 'relative', flexShrink: 0, pt: 1.4, pb: 1.4, ...ideaBounceSx(celebration) }}>
          <TextField
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            placeholder={t('placeholder')}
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

        {/* La caja aparte hace que la primera sección conserve su línea de separación con la captura */}
        <Box sx={{ borderTop: 1, borderColor: 'divider' }}>
          {/* Desglose por Estados (Filtros Interactivos) */}
          <SidebarGroup label={t('byStatus')}>
            {statusCounts.map((st) => (
              <SidebarRow
                key={st.value}
                marker={<Box component="span" sx={{ width: 10, height: 10, flexShrink: 0, borderRadius: '50%', bgcolor: st.color }} />}
                label={tStatus(st.value)}
                value={st.count}
                onClick={() => handleFilterClick(st.value)}
              />
            ))}
          </SidebarGroup>

          {/* Ámbito de Ideas */}
          <SidebarGroup label={t('scope')}>
            <SidebarRow
              marker={<MenuBookOutlinedIcon sx={{ fontSize: 18, color: 'primary.main' }} />}
              label={t('inStory', { title: story?.title || t('thisStory') })}
              value={storyNotes.length}
              onClick={() => openScope('story')}
            />
            <SidebarRow
              marker={<PublicOutlinedIcon sx={{ fontSize: 18, color: 'secondary.main' }} />}
              label={tCommon('global')}
              // Con solo la historia cargada no se conoce el total de globales
              value={scopeFilter === 'story' ? '—' : notes.filter((n) => !n.story_id).length}
              onClick={() => openScope('global')}
            />
          </SidebarGroup>

          {/* Ideas Destacadas / Fijadas (Mini lista representativa, no duplicada) */}
          {pinnedNotes.length > 0 && (
            <SidebarGroup label={t('pinned', { count: pinnedNotes.length })}>
              {pinnedNotes.slice(0, 3).map((n) => (
                <SidebarRow
                  key={n.id}
                  marker={<PushPinIcon sx={{ fontSize: 15, color: 'error.main', flexShrink: 0 }} />}
                  label={n.content}
                  value={<Box component="span" sx={{ display: 'block', width: 12, height: 12, borderRadius: '3px', border: 1, borderColor: 'divider', bgcolor: n.color || 'transparent' }} />}
                  onClick={() => openDetail(DETAIL_VIEWS.NOTES)}
                />
              ))}
            </SidebarGroup>
          )}
        </Box>
      </Box>

    </Box>
  );
}
