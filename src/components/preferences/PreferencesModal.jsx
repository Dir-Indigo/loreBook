import React from 'react';
import {
  Dialog,
  Box,
  Typography,
  ButtonBase,
  Button,
  IconButton,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import CloseIcon from '@mui/icons-material/Close';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import ExploreOutlinedIcon from '@mui/icons-material/ExploreOutlined';
import { useLoreTheme } from '../../context/ThemeContext';
import { useWorkspaceView } from '../../context/WorkspaceViewContext';
import { APP_FONTS } from '../../constants/fonts';
import { useTranslations } from 'next-intl';
import LanguageSelector from '../common/LanguageSelector';

function Block({ title, description, children }) {
  return (
    <Box sx={{ py: 2, borderBottom: 1, borderColor: 'divider', '&:last-child': { borderBottom: 0 } }}>
      <Typography sx={{ fontSize: '0.92rem', fontWeight: 700 }}>{title}</Typography>
      {description && (
        <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem', mt: 0.3 }}>
          {description}
        </Typography>
      )}
      {children}
    </Box>
  );
}

// Miniatura de cada tema con sus propios colores
function ThemePicker({ themes, activeKey, onSelect }) {
  const t = useTranslations('preferences');
  return (
    <Box role="radiogroup" aria-label={t('theme')} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' }, gap: 1.2, mt: 1.2 }}>
      {Object.values(themes).map(({ id, palette }) => {
        const selected = id === activeKey;
        return (
          <ButtonBase
            key={id}
            role="radio"
            aria-checked={selected}
            onClick={() => onSelect(id)}
            sx={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', textAlign: 'left', border: '2px solid', borderColor: selected ? 'primary.main' : 'divider', borderRadius: 2.5, overflow: 'hidden', transition: 'transform 0.15s ease', '&:hover': { transform: 'translateY(-2px)' } }}
          >
            <Box sx={{ display: 'flex', gap: 0.8, height: 66, p: 1, bgcolor: palette.background.default }}>
              <Box sx={{ width: 24, borderRadius: 1, bgcolor: palette.background.sidebar }} />
              <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'flex-end', gap: 0.6, p: 0.8, borderRadius: 1, bgcolor: palette.background.paper, border: `1px solid ${palette.divider}` }}>
                <Box sx={{ width: 16, height: 16, borderRadius: '50%', bgcolor: palette.primary.main }} />
                <Box sx={{ width: 16, height: 16, borderRadius: '50%', bgcolor: palette.secondary.main }} />
              </Box>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 0.8, px: 1.2, py: 0.9 }}>
              <Typography noWrap sx={{ fontSize: '0.82rem', fontWeight: 700 }}>{t(`themes.${id}`)}</Typography>
              {selected && <CheckCircleIcon color="primary" sx={{ fontSize: 18, flexShrink: 0 }} />}
            </Box>
          </ButtonBase>
        );
      })}
    </Box>
  );
}

// Cada opción se muestra con su propia letra
function FontPicker({ activeKey, onSelect }) {
  const t = useTranslations('preferences');
  return (
    <Box role="radiogroup" aria-label={t('fontGroup')} sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))' }, gap: 1.2, mt: 1.2 }}>
      {Object.entries(APP_FONTS).map(([key, font]) => {
        const selected = key === activeKey;
        return (
          <ButtonBase
            key={key}
            role="radio"
            aria-checked={selected}
            onClick={() => onSelect(key)}
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 1.2, p: 1.2, minWidth: 0, textAlign: 'left', border: '2px solid', borderColor: selected ? 'primary.main' : 'divider', borderRadius: 2.5, transition: 'transform 0.15s ease', '&:hover': { transform: 'translateY(-2px)' } }}
          >
            <Typography component="span" sx={{ fontFamily: font.family, fontSize: '1.55rem', fontWeight: font.strong, lineHeight: 1, color: 'primary.main' }}>
              Aa
            </Typography>
            <Box component="span" sx={{ display: 'block', flexGrow: 1, minWidth: 0 }}>
              <Typography component="span" noWrap sx={{ display: 'block', fontFamily: font.family, fontSize: '0.88rem', fontWeight: font.strong }}>
                {t(`fonts.${key}`)}
              </Typography>
              <Typography component="span" variant="caption" color="text.secondary" noWrap sx={{ display: 'block', fontFamily: font.family }}>
                {font.name}
              </Typography>
            </Box>
            {selected && <CheckCircleIcon color="primary" sx={{ fontSize: 18, flexShrink: 0 }} />}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

// Sección en la que se empieza al abrir una historia
function StartViewPicker({ views, value, onSelect }) {
  const t = useTranslations('preferences');
  const options = [
    { id: null, label: t('automatic'), Icon: AutoAwesomeOutlinedIcon },
    ...views.map((view) => ({ id: view.id, label: t(`startOptions.${view.id}`), Icon: view.icon })),
  ];

  return (
    <Box role="radiogroup" aria-label={t('startView')} sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.2 }}>
      {options.map(({ id, label, Icon }) => {
        const selected = id === value;
        return (
          <ButtonBase
            key={id || 'auto'}
            role="radio"
            aria-checked={selected}
            onClick={() => onSelect(id)}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.8,
              px: 1.4,
              py: 0.8,
              border: '2px solid',
              borderColor: selected ? 'primary.main' : 'divider',
              borderRadius: 2.5,
              fontFamily: 'inherit',
              fontSize: '0.84rem',
              fontWeight: 700,
              color: selected ? 'primary.main' : 'text.secondary',
              transition: 'border-color 0.15s ease, color 0.15s ease, transform 0.15s ease',
              '&:hover': { transform: 'translateY(-2px)' },
            }}
          >
            <Icon sx={{ fontSize: 18 }} />
            {label}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

/**
 * Menú de preferencias: solo lo que afecta a toda la aplicación. Lo que se ajusta mientras se trabaja
 * (apariencia del editor, orden de ideas, vistas…) se cambia en su propia pantalla.
 * Los cambios se aplican al momento.
 */
export default function PreferencesModal({ open, onClose, onShowStoryGuide, onStartTour, showStartView = true }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { activeThemeKey, setThemeKey, themes, appFontKey, setAppFontKey } = useLoreTheme();
  const { views, startView, setStartView } = useWorkspaceView();
  const tLanguage = useTranslations('language');
  const t = useTranslations('preferences');

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen={isMobile}
      fullWidth
      maxWidth="sm"
      aria-labelledby="preferences-title"
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 38, height: 38, borderRadius: 2, bgcolor: 'primary.main', color: 'primary.contrastText', flexShrink: 0 }}>
          <SettingsOutlinedIcon fontSize="small" />
        </Box>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography id="preferences-title" variant="h6" sx={{ fontWeight: 800, fontSize: '1.1rem', lineHeight: 1.2 }}>
            {t('title')}
          </Typography>
        </Box>
        <IconButton aria-label={t('close')} onClick={onClose} size="small" sx={{ border: 1, borderColor: 'divider', borderRadius: 1.5 }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      <Box sx={{ overflowY: 'auto', px: { xs: 2, sm: 3 }, py: 1 }}>
        <Block title={tLanguage('label')}>
          <LanguageSelector sx={{ mt: 1.2 }} />
        </Block>
        <Block title={t('theme')}>
          <ThemePicker themes={themes} activeKey={activeThemeKey} onSelect={setThemeKey} />
        </Block>
        <Block title={t('font')}>
          <FontPicker activeKey={appFontKey} onSelect={setAppFontKey} />
        </Block>
        {showStartView && (
          <Block
            title={t('startView')}
            description={startView ? t('startViewChosen') : t('startViewAuto')}
          >
            <StartViewPicker views={views} value={startView} onSelect={setStartView} />
          </Block>
        )}
        {onStartTour && (
          <Block title={t('tour')} description={t('tourHint')}>
            <Button size="small" variant="outlined" startIcon={<ExploreOutlinedIcon />} onClick={onStartTour} sx={{ mt: 1.2, fontWeight: 700 }}>
              {t('tourButton')}
            </Button>
          </Block>
        )}
        {onShowStoryGuide && (
          <Block title={t('storyGuide')} description={t('storyGuideHint')}>
            <Button size="small" variant="outlined" startIcon={<HelpOutlineIcon />} onClick={onShowStoryGuide} sx={{ mt: 1.2, fontWeight: 700 }}>
              {t('storyGuideButton')}
            </Button>
          </Block>
        )}
      </Box>
    </Dialog>
  );
}
