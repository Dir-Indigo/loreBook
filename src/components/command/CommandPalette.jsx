import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { Box, Typography, Popover, InputBase, ButtonBase, Avatar } from '@mui/material';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import PersonAddAlt1OutlinedIcon from '@mui/icons-material/PersonAddAlt1Outlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import ViewSidebarOutlinedIcon from '@mui/icons-material/ViewSidebarOutlined';
import ExtensionOutlinedIcon from '@mui/icons-material/ExtensionOutlined';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import ExploreOutlinedIcon from '@mui/icons-material/ExploreOutlined';
import AddIcon from '@mui/icons-material/Add';
import BookmarkAddOutlinedIcon from '@mui/icons-material/BookmarkAddOutlined';
import { useStory } from '../../context/StoryContext';
import { useWorkspaceData } from '../../context/WorkspaceContext';
import { useManuscriptCore } from '../../context/ManuscriptContext';
import { useQuickNotes } from '../../context/QuickNotesContext';
import { useSidebarDetail, DETAIL_VIEWS } from '../../context/SidebarDetailContext';
import { useGlobalActions } from '../../context/GlobalActionsContext';
import { useCharacterDrawer } from '../../context/CharacterDrawerContext';
import { useWorkspaceView, WORKSPACE_VIEW_KEYS } from '../../context/WorkspaceViewContext';
import { useNotify } from '../../context/FeedbackContext';
import { useGoToView } from '../../hooks/useGoToView';
import { focusWhenReady, IDEA_CAPTURE_ID } from '../../utils/focusWhenReady';
import { rememberOrigin } from '../../modules/dynamics/navigation';
import { characterAvatarSx } from '../../constants/characterAvatarStyles';
import { useTranslations } from 'next-intl';
import { useListLabel } from '../../i18n/lists';

const GROUP_LIMIT = 5;

// Sin tildes ni mayúsculas: «leon» encuentra «León»
const normalize = (value) => String(value || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const firstLine = (text) => String(text || '').trim().split('\n')[0];

/**
 * Buscador rápido (Ctrl/⌘ + K): salta a personajes, eventos, capítulos, ideas e historias,
 * lanza las acciones frecuentes y guarda lo escrito como idea sin cambiar de pantalla.
 */
export default function CommandPalette({ open, onClose, onOpenStories, onStartTour }) {
  const t = useTranslations('search');
  const listText = useListLabel();
  const router = useRouter();
  const notify = useNotify();
  const goToView = useGoToView();
  const { stories, activeStoryId, changeActiveStory } = useStory();
  const { characters, allEvents, boards, activeBoardId } = useWorkspaceData();
  const { chapters = [], setActiveChapterId, createChapter } = useManuscriptCore();
  const { notes, createNote } = useQuickNotes();
  const { openDetail } = useSidebarDetail();
  const { requestEventPanel, openCreateEvent, openCreateChar } = useGlobalActions();
  const { prepareCreateChar } = useCharacterDrawer();
  const { setIdeasSearch, setIdeasStoryFilter, defaultNoteColor } = useWorkspaceView();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const activeRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
  }, [open]);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const saveAsIdea = async (content) => {
    const result = await createNote({ content, color: defaultNoteColor || undefined, story_id: activeStoryId || null, status: 'idea' });
    if (result?.error || !result?.data) notify.error(t('saveFailed'));
    else notify.success(t('saved'));
  };

  const buildResults = () => {
    const text = query.trim();
    const term = normalize(text);
    const matches = (...values) => values.some((value) => normalize(value).includes(term));
    const hasStory = Boolean(activeStoryId);

    const actions = [
      { id: 'new-idea', label: t('newIdea.label'), words: t('newIdea.words'), Icon: LightbulbOutlinedIcon, run: () => { goToView(WORKSPACE_VIEW_KEYS.IDEAS); focusWhenReady(IDEA_CAPTURE_ID); } },
      hasStory && { id: 'new-character', label: t('newCharacter.label'), words: t('newCharacter.words'), Icon: PersonAddAlt1OutlinedIcon, run: () => { prepareCreateChar(); openCreateChar(); } },
      hasStory && { id: 'new-event', label: t('newEvent.label'), words: t('newEvent.words'), Icon: AddIcon, run: () => openCreateEvent(activeBoardId) },
      hasStory && { id: 'new-chapter', label: t('newChapter.label'), words: t('newChapter.words'), Icon: AutoStoriesIcon, run: () => { goToView(WORKSPACE_VIEW_KEYS.MANUSCRIPT); createChapter(); } },
      { id: 'go-ideas', label: t('goIdeas.label'), words: t('goIdeas.words'), Icon: LightbulbOutlinedIcon, run: () => goToView(WORKSPACE_VIEW_KEYS.IDEAS) },
      { id: 'go-characters', label: t('goCharacters.label'), words: t('goCharacters.words'), Icon: PeopleOutlineIcon, run: () => goToView(WORKSPACE_VIEW_KEYS.CHARACTERS) },
      { id: 'go-events', label: t('goPlots.label'), words: t('goPlots.words'), Icon: AccountTreeOutlinedIcon, run: () => goToView(WORKSPACE_VIEW_KEYS.EVENTS) },
      { id: 'go-chapters', label: t('goChapters.label'), words: t('goChapters.words'), Icon: AutoStoriesIcon, run: () => goToView(WORKSPACE_VIEW_KEYS.MANUSCRIPT) },
      { id: 'panel', label: t('panel.label'), words: t('panel.words'), Icon: ViewSidebarOutlinedIcon, run: () => openDetail(DETAIL_VIEWS.NOTES) },
      { id: 'dynamics', label: t('dynamics.label'), words: t('dynamics.words'), Icon: ExtensionOutlinedIcon, run: () => { rememberOrigin(); router.push('/dinamicas'); } },
      { id: 'progress', label: t('progress.label'), words: t('progress.words'), Icon: TimelineOutlinedIcon, run: () => openDetail(DETAIL_VIEWS.PROGRESS) },
      onOpenStories && { id: 'stories', label: t('stories.label'), words: t('stories.words'), Icon: LayersOutlinedIcon, run: onOpenStories },
      onStartTour && { id: 'tour', label: t('tour.label'), words: t('tour.words'), Icon: ExploreOutlinedIcon, run: onStartTour },
    ].filter((action) => action && (!term || matches(action.label, action.words)))
      .map((action) => ({ ...action, group: t('groups.actions') }));

    if (!term) return actions;

    const boardNames = new Map((boards || []).map((board) => [board.id, listText('board', board.name)]));
    const found = [
      ...characters
        .filter((c) => (c.story_id === activeStoryId || c.is_global) && matches(c.name, c.role_archetype, listText('role', c.role_archetype)))
        .slice(0, GROUP_LIMIT)
        .map((c) => ({ id: `char-${c.id}`, group: t('groups.characters'), label: c.name, hint: listText('role', c.role_archetype), character: c, run: () => openDetail(DETAIL_VIEWS.CHARACTERS, { characterId: c.id }) })),
      ...(allEvents || [])
        .filter((e) => matches(e.title))
        .slice(0, GROUP_LIMIT)
        .map((e) => ({ id: `event-${e.id}`, group: t('groups.events'), label: e.title, hint: boardNames.get(e.board_id), Icon: AccountTreeOutlinedIcon, run: () => requestEventPanel({ type: 'view', event: e }) })),
      ...chapters
        .filter((chapter) => matches(chapter.title))
        .slice(0, GROUP_LIMIT)
        .map((chapter) => ({ id: `chapter-${chapter.id}`, group: t('groups.chapters'), label: chapter.title, Icon: AutoStoriesIcon, run: () => { setActiveChapterId(chapter.id); goToView(WORKSPACE_VIEW_KEYS.MANUSCRIPT); } })),
      ...notes
        .filter((note) => matches(note.content))
        .slice(0, GROUP_LIMIT)
        .map((note) => ({
          id: `note-${note.id}`,
          group: t('groups.ideas'),
          label: firstLine(note.content),
          Icon: LightbulbOutlinedIcon,
          // La pizarra se abre mostrando esa idea
          run: () => {
            setIdeasStoryFilter(note.story_id || 'global');
            setIdeasSearch(firstLine(note.content).slice(0, 40));
            goToView(WORKSPACE_VIEW_KEYS.IDEAS);
          },
        })),
      ...stories
        .filter((story) => story.id !== activeStoryId && matches(story.title))
        .slice(0, GROUP_LIMIT)
        .map((story) => ({ id: `story-${story.id}`, group: t('groups.stories'), label: story.title, Icon: LayersOutlinedIcon, run: () => changeActiveStory(story.id) })),
    ];

    const capture = { id: 'capture', group: t('groups.capture'), label: t('saveAsIdea', { text }), Icon: BookmarkAddOutlinedIcon, run: () => saveAsIdea(text) };
    return [...actions, ...found, capture];
  };

  const results = open ? buildResults() : [];
  const selected = Math.min(activeIndex, Math.max(0, results.length - 1));

  const run = (item) => {
    if (!item) return;
    onClose();
    item.run();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!results.length) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((selected + step + results.length) % results.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      run(results[selected]);
    }
  };

  const width = typeof window === 'undefined' ? 600 : window.innerWidth;

  return (
    <Popover
      open={open}
      onClose={onClose}
      anchorReference="anchorPosition"
      anchorPosition={{ top: 60, left: width / 2 }}
      transformOrigin={{ vertical: 'top', horizontal: 'center' }}
      disableRestoreFocus
      PaperProps={{
        role: 'dialog',
        'aria-label': t('title'),
        sx: { width: 'min(580px, calc(100vw - 24px))', maxHeight: 'min(560px, calc(100dvh - 80px))', display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: 3, border: 1, borderColor: 'divider', boxShadow: '0 24px 60px -16px rgba(43,30,18,0.45)' },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, px: 2, py: 1.2, borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}>
        <SearchOutlinedIcon color="primary" />
        <InputBase
          autoFocus
          fullWidth
          value={query}
          placeholder={t('placeholder')}
          inputProps={{ 'aria-label': t('inputLabel'), enterKeyHint: 'go' }}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
          sx={{ fontSize: '1rem' }}
        />
      </Box>

      <Box role="listbox" sx={{ flex: 1, minHeight: 0, overflowY: 'auto', p: 1 }}>
        {results.map((item, index) => {
          const header = item.group !== results[index - 1]?.group;
          const isActive = index === selected;
          return (
            <React.Fragment key={item.id}>
              {header && (
                <Typography variant="caption" sx={{ display: 'block', px: 1, pt: index ? 1.2 : 0.4, pb: 0.4, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', fontSize: '0.66rem', color: 'text.secondary' }}>
                  {item.group}
                </Typography>
              )}
              <ButtonBase
                ref={isActive ? activeRef : undefined}
                role="option"
                aria-selected={isActive}
                tabIndex={-1}
                onClick={() => run(item)}
                onMouseMove={() => setActiveIndex(index)}
                sx={{ width: '100%', display: 'flex', justifyContent: 'flex-start', alignItems: 'center', gap: 1.4, px: 1.2, py: 0.9, borderRadius: 2, textAlign: 'left', fontFamily: 'inherit', bgcolor: isActive ? 'action.selected' : 'transparent' }}
              >
                {item.character ? (
                  <Avatar
                    src={item.character.avatar_url || undefined}
                    alt=""
                    sx={{ width: 28, height: 28, fontSize: '0.76rem', fontWeight: 800, color: '#fff', bgcolor: item.character.color_tag || 'primary.main', ...characterAvatarSx(item.character.color_tag, 1.5) }}
                  >
                    {item.label?.charAt(0)}
                  </Avatar>
                ) : (
                  <Box sx={{ width: 28, display: 'flex', justifyContent: 'center', flexShrink: 0, color: 'primary.main' }}>
                    <item.Icon sx={{ fontSize: 20 }} />
                  </Box>
                )}
                <Typography variant="body2" noWrap sx={{ flex: 1, minWidth: 0, fontWeight: 700 }}>{item.label}</Typography>
                {item.hint && (
                  <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: '40%' }}>{item.hint}</Typography>
                )}
              </ButtonBase>
            </React.Fragment>
          );
        })}
      </Box>

      <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' }, px: 2, py: 0.8, borderTop: 1, borderColor: 'divider', flexShrink: 0 }}>
        {t('keys')}
      </Typography>
    </Popover>
  );
}
