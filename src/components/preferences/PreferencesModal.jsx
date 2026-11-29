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
import CloudDoneOutlinedIcon from '@mui/icons-material/CloudDoneOutlined';
import CloudOffOutlinedIcon from '@mui/icons-material/CloudOffOutlined';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import ExploreOutlinedIcon from '@mui/icons-material/ExploreOutlined';
import { useLoreTheme } from '../../context/ThemeContext';
import { useWorkspaceView, WORKSPACE_VIEW_KEYS } from '../../context/WorkspaceViewContext';
import { useUserSettings } from '../../context/UserSettingsContext';
import { APP_FONTS } from '../../constants/fonts';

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
  return (
    <Box role="radiogroup" aria-label="Tema de color" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' }, gap: 1.2, mt: 1.2 }}>
      {Object.values(themes).map(({ id, name, palette }) => {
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
              <Typography noWrap sx={{ fontSize: '0.82rem', fontWeight: 700 }}>{name}</Typography>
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
  return (
    <Box role="radiogroup" aria-label="Fuente de la aplicación" sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))' }, gap: 1.2, mt: 1.2 }}>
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
                {font.label}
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

const START_VIEW_LABELS = {
  [WORKSPACE_VIEW_KEYS.IDEAS]: 'Ideas',
  [WORKSPACE_VIEW_KEYS.CHARACTERS]: 'Personajes',
  [WORKSPACE_VIEW_KEYS.EVENTS]: 'Tramas',
  [WORKSPACE_VIEW_KEYS.MANUSCRIPT]: 'Capítulos',
};

// Sección en la que se empieza al abrir una historia
function StartViewPicker({ views, value, onSelect }) {
  const options = [
    { id: null, label: 'Automático', Icon: AutoAwesomeOutlinedIcon },
    ...views.map((view) => ({ id: view.id, label: START_VIEW_LABELS[view.id] || view.shortLabel, Icon: view.icon })),
  ];

  return (
    <Box role="radiogroup" aria-label="Sección al abrir una historia" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.2 }}>
      {options.map(({ id, label, Icon }) => {
        const selected = id === value;
        return (
          <ButtonBase
            key={label}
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
export default function PreferencesModal({ open, onClose, onShowStoryGuide, onStartTour }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { activeThemeKey, setThemeKey, themes, appFontKey, setAppFontKey } = useLoreTheme();
  const { ready, available } = useUserSettings();
  const { views, startView, setStartView } = useWorkspaceView();
  const SyncIcon = ready && !available ? CloudOffOutlinedIcon : CloudDoneOutlinedIcon;
  const syncText = !ready
    ? 'Comprobando tu cuenta…'
    : available
    ? 'Se guardan en tu cuenta.'
    : 'Por ahora se guardan solo en este navegador.';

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
            Preferencias
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
            <SyncIcon sx={{ fontSize: 14 }} /> {syncText}
          </Typography>
        </Box>
        <IconButton aria-label="Cerrar preferencias" onClick={onClose} size="small" sx={{ border: 1, borderColor: 'divider', borderRadius: 1.5 }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      <Box sx={{ overflowY: 'auto', px: { xs: 2, sm: 3 }, py: 1 }}>
        <Block title="Tema de color">
          <ThemePicker themes={themes} activeKey={activeThemeKey} onSelect={setThemeKey} />
        </Block>
        <Block title="Fuente" description="Se usa en toda la aplicación, también en las notas de ideas.">
          <FontPicker activeKey={appFontKey} onSelect={setAppFontKey} />
        </Block>
        <Block
          title="Sección al abrir una historia"
          description={startView
            ? 'Empezarás ahí al abrir el estudio o cambiar de historia.'
            : 'Automático: entras en Tramas y, al cambiar de historia, sigues en la sección donde estabas.'}
        >
          <StartViewPicker views={views} value={startView} onSelect={setStartView} />
        </Block>
        {onStartTour && (
          <Block title="Tutorial" description="Recorre las funciones principales y practica creando una idea, un personaje y un evento.">
            <Button size="small" variant="outlined" startIcon={<ExploreOutlinedIcon />} onClick={onStartTour} sx={{ mt: 1.2, fontWeight: 700 }}>
              Ver el tutorial
            </Button>
          </Block>
        )}
        {onShowStoryGuide && (
          <Block title="Guía de historias" description="Vuelve a ver el recorrido por el selector de historias.">
            <Button size="small" variant="outlined" startIcon={<HelpOutlineIcon />} onClick={onShowStoryGuide} sx={{ mt: 1.2, fontWeight: 700 }}>
              Ver la guía
            </Button>
          </Block>
        )}
      </Box>
    </Dialog>
  );
}
