import React, { useState } from 'react';
import { Box, Typography, ButtonBase, Menu, MenuItem, ListItemIcon, ListItemText } from '@mui/material';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import IconAction from '../common/IconAction';
import CustomButton from '../common/CustomButton';
import { useLocale, useTranslations } from 'next-intl';

// Hasta este número de historias se muestran grandes en lugar de en galería
export const FEW_STORIES = 2;

const HOVER_SHADOW = '0 10px 22px -14px rgba(40,25,10,0.55)';
const activeRing = (t) => `0 0 0 2px ${t.palette.background.paper}, 0 0 0 4px ${t.palette.primary.main}`;

// Las portadas se recortan en proporción 2:1; se muestran igual para no cortarlas.
// Sin imagen queda un fondo neutro con un libro
export function StoryCover({ url, children }) {
  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        aspectRatio: '2 / 1',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '8px',
        overflow: 'hidden',
        ...(url
          ? { background: `center / cover no-repeat url(${JSON.stringify(url)})` }
          : { bgcolor: 'custom.canvas', border: 1, borderColor: 'divider', color: 'primary.main' }),
      }}
    >
      {!url && <MenuBookOutlinedIcon aria-hidden sx={{ fontSize: 34 }} />}
      {children}
    </Box>
  );
}

const normalize = (text = '') => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const editedLabel = (date, t, locale) => {
  if (!date) return '';
  const value = new Date(date);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (value.toDateString() === today.toDateString()) return t('editedToday');
  if (value.toDateString() === yesterday.toDateString()) return t('editedYesterday');
  return value.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    ...(value.getFullYear() !== today.getFullYear() && { year: 'numeric' }),
  });
};

// Primer dato bajo el título: su lugar en una saga o, si va suelta, su género
const placeOf = (story, stories, t) => {
  const parts = stories.filter((item) => item.belongs_to_universe_id === story.id).length;
  if (story.is_universe_root || parts) return parts ? t('sagaCount', { count: parts + 1 }) : t('saga');
  const parent = stories.find((item) => item.id === story.belongs_to_universe_id);
  return parent ? t('inside', { title: parent.title }) : story.genre;
};

// Portada y título: al pulsarlos se abre la historia. La que está en uso lleva un contorno
function StoryButton({ story, isActive, onOpen, titleSx }) {
  const t = useTranslations('storyGallery');
  return (
    <ButtonBase
      aria-label={t('open', { title: story.title })}
      onClick={() => onOpen(story)}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        textAlign: 'left',
        fontFamily: 'inherit',
        borderRadius: '8px',
        '& .story-cover': { borderRadius: '8px', boxShadow: isActive ? activeRing : 'none', transition: 'box-shadow 0.18s ease' },
        '&:hover .story-cover, &.Mui-focusVisible .story-cover': {
          boxShadow: isActive ? (t) => `${activeRing(t)}, ${HOVER_SHADOW}` : HOVER_SHADOW,
        },
      }}
    >
      <Box className="story-cover">
        <StoryCover url={story.cover_url} />
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.6 }}>
        <Typography component="h3" noWrap sx={{ m: 0, flexGrow: 1, minWidth: 0, fontWeight: 600, lineHeight: 1.4, ...titleSx }}>
          {story.title}
        </Typography>
        {isActive && (
          <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 0.7, flexShrink: 0, fontSize: '0.75rem', fontWeight: 600, color: 'secondary.main' }}>
            <Box component="span" sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: 'secondary.main' }} />
            {t('isOpen')}
          </Box>
        )}
      </Box>
    </ButtonBase>
  );
}

// Con una o dos historias hay sitio para la sinopsis y los botones a la vista
function FeaturedStory({ story, meta, isActive, onOpen, onEdit }) {
  const t = useTranslations('storyGallery');
  return (
    <Box component="article" sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
      <StoryButton story={story} isActive={isActive} onOpen={onOpen} titleSx={{ fontSize: '1.25rem', letterSpacing: '-0.01em' }} />
      <Typography sx={{ fontSize: '0.84rem', color: 'text.secondary' }}>{meta}</Typography>
      <Typography
        sx={{
          mt: 1.2,
          mb: 2,
          display: '-webkit-box',
          WebkitLineClamp: 3,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          minHeight: '4.8em',
          fontSize: '0.9rem',
          lineHeight: 1.6,
          color: story.synopsis ? 'text.primary' : 'text.secondary',
        }}
      >
        {story.synopsis || t('noSynopsis')}
      </Typography>
      <Box sx={{ display: 'flex', gap: 1.2, mt: 'auto' }}>
        <CustomButton
          variant={isActive ? 'contained' : 'outlined'}
          endIcon={<ArrowForwardIcon fontSize="small" />}
          onClick={() => onOpen(story)}
          sx={{ height: 40, px: 2.2 }}
        >
          {isActive ? t('continue') : t('openStory')}
        </CustomButton>
        <CustomButton
          variant="outlined"
          color="inherit"
          startIcon={<EditOutlinedIcon fontSize="small" />}
          onClick={() => onEdit(story)}
          sx={{ height: 40, borderColor: 'divider' }}
        >
          {t('edit')}
        </CustomButton>
      </Box>
    </Box>
  );
}

/**
 * Historias del selector. Con pocas se muestran grandes; con más, en una galería donde la portada
 * manda y los datos van debajo, sin cajas.
 */
export default function StoryGallery({ stories, activeStoryId, query = '', onOpen, onEdit }) {
  const t = useTranslations('storyGallery');
  const locale = useLocale();
  const [menu, setMenu] = useState(null); // { anchor, story }
  const featured = stories.length <= FEW_STORIES;
  const search = featured ? '' : normalize(query.trim()); // con pocas no hay buscador

  // La historia abierta va primero; el resto conserva su orden
  const visible = stories
    .filter((story) => !search || normalize(`${story.title} ${story.genre || ''} ${story.synopsis || ''}`).includes(search))
    .sort((a, b) => Number(b.id === activeStoryId) - Number(a.id === activeStoryId));

  const metaOf = (story) =>
    [placeOf(story, stories, t), editedLabel(story.updated_at || story.created_at, t, locale)].filter(Boolean).join(' · ');

  const runFromMenu = (action) => {
    const { story } = menu;
    setMenu(null);
    action(story);
  };

  if (!visible.length) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', px: 3, py: 6 }}>
        {t('noMatch')}
      </Typography>
    );
  }

  if (featured) {
    return (
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: `repeat(${visible.length}, minmax(0, 1fr))` }, gap: 3.5, p: { xs: 2, sm: 3.5 } }}>
        {visible.map((story) => (
          <FeaturedStory
            key={story.id}
            story={story}
            meta={metaOf(story)}
            isActive={story.id === activeStoryId}
            onOpen={onOpen}
            onEdit={onEdit}
          />
        ))}
      </Box>
    );
  }

  return (
    <>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', columnGap: 2.5, rowGap: 3.5, p: { xs: 2, sm: 3.5 } }}>
        {visible.map((story) => (
          <Box key={story.id} component="article" sx={{ display: 'flex', flexDirection: 'column', gap: 0.25, minWidth: 0 }}>
            <StoryButton story={story} isActive={story.id === activeStoryId} onOpen={onOpen} titleSx={{ fontSize: '0.94rem' }} />
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
              <Typography noWrap sx={{ minWidth: 0, fontSize: '0.81rem', color: 'text.secondary' }}>
                {metaOf(story)}
              </Typography>
              <IconAction
                label={t('options', { title: story.title })}
                size="small"
                onClick={(e) => setMenu({ anchor: e.currentTarget, story })}
                sx={{ py: 0.2, color: 'text.secondary', flexShrink: 0 }}
              >
                <MoreHorizIcon fontSize="small" />
              </IconAction>
            </Box>
          </Box>
        ))}
      </Box>

      <Menu anchorEl={menu?.anchor} open={Boolean(menu)} onClose={() => setMenu(null)} PaperProps={{ sx: { minWidth: 190, borderRadius: '8px' } }}>
        <MenuItem dense onClick={() => runFromMenu(onOpen)}>
          <ListItemIcon><ArrowForwardIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary={t('openStory')} />
        </MenuItem>
        <MenuItem dense onClick={() => runFromMenu(onEdit)}>
          <ListItemIcon><EditOutlinedIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary={t('editStory')} />
        </MenuItem>
      </Menu>
    </>
  );
}
