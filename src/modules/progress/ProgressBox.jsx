import React, { useState } from 'react';
import { Box, Typography, Popover, ButtonBase, IconButton, TextField, LinearProgress, Tooltip, CircularProgress } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CustomButton from '../../components/common/CustomButton';
import IconAction from '../../components/common/IconAction';
import { useSidebarDetail, DETAIL_VIEWS } from '../../context/SidebarDetailContext';
import { useProgress } from './ProgressContext';
import { DEFAULT_TOTAL, advancesOn, colorOfKind, isFinished, kindsOf, streakOf } from './model';
import { useTranslations } from 'next-intl';

const BOX_ITEMS = 4;
const CIRCLE = 2 * Math.PI * 10;
const TOOLBOX_PATH = 'M3 9h18v10H3zM9 9V6h6v3M3 13h18';

/**
 * Icono del Taller. Sin avances hoy es solo la caja de herramientas; con avances la rodea un anillo que
 * se va llenando, y al cumplir la meta el anillo se cierra con una marca. Sin números.
 */
function WorkshopIcon({ done, goal, color, doneColor, size }) {
  const stroke = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };

  if (!done) {
    return (
      <svg width={size - 4} height={size - 4} viewBox="0 0 24 24" aria-hidden="true">
        <path {...stroke} d={TOOLBOX_PATH} stroke={color} strokeWidth="1.8" />
      </svg>
    );
  }

  const reached = done >= goal;
  const ink = reached ? doneColor : color;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {!reached && <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />}
      <circle cx="12" cy="12" r="10" fill="none" stroke={ink} strokeWidth="2.5" strokeDasharray={`${(Math.min(done, goal) / goal) * CIRCLE} ${CIRCLE}`} transform="rotate(-90 12 12)" style={{ transition: 'stroke-dasharray 0.35s ease' }} />
      {reached
        ? <path {...stroke} d="M7.5 12.5l3 3 6-6.5" stroke={ink} strokeWidth="2.2" />
        : <path {...stroke} d="M7 10h10v6H7zM10 10V8h4v2" stroke={ink} strokeWidth="1.4" />}
    </svg>
  );
}

function Bar({ value, color, height }) {
  return (
    <LinearProgress
      variant="determinate"
      value={value}
      aria-hidden
      sx={{ height, borderRadius: height, bgcolor: 'divider', '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: height } }}
    />
  );
}

/** Una meta en la caja: nombre, cuánto lleva, barra y un +1 discreto. El nombre abre Progreso. */
function BoxGoal({ goal, color, onOpen }) {
  const t = useTranslations('progress');
  const theme = useTheme();
  const { advance } = useProgress();

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75 }}>
      <ButtonBase onClick={onOpen} sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 0.75, textAlign: 'left', fontFamily: 'inherit', borderRadius: 1, '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 3 } }}>
        <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 1 }}>
          <Typography component="span" sx={{ fontSize: '0.875rem', fontWeight: 700, lineHeight: 1.3, overflowWrap: 'anywhere' }}>{goal.name}</Typography>
          <Typography component="span" variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>{t('count', { done: goal.done, total: goal.total })}</Typography>
        </Box>
        <Bar value={(goal.done / goal.total) * 100} color={color} height={6} />
      </ButtonBase>
      <ButtonBase
        onClick={() => advance(goal, 1)}
        aria-label={t('advance', { name: goal.name })}
        sx={{ flexShrink: 0, width: 38, height: 38, borderRadius: '10px', border: '1px solid', borderColor: theme.palette.custom.node?.border || 'divider', bgcolor: 'background.paper', color: 'primary.main', fontFamily: 'inherit', fontWeight: 800, fontSize: '0.875rem', transition: 'transform 0.12s ease, background-color 0.18s ease', '&:hover': { bgcolor: 'action.hover', borderColor: 'primary.main' }, '&:active': { transform: 'scale(0.92)' }, '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 } }}
      >
        +1
      </ButtonBase>
    </Box>
  );
}

/** Anotar algo nuevo sin salir de la caja. El tipo y la meta se ajustan luego en Progreso. */
function QuickGoal() {
  const t = useTranslations('progress');
  const { add } = useProgress();
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    const ok = await add({ name: name.trim(), kind: '', total: DEFAULT_TOTAL });
    setSaving(false);
    if (ok) setName('');
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Box>
        <Typography component="h2" sx={{ fontWeight: 800, fontSize: '1.06rem', lineHeight: 1.3 }}>{t('newName')}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, fontSize: '0.82rem', lineHeight: 1.5 }}>{t('startHint')}</Typography>
      </Box>
      <Box component="form" onSubmit={submit} sx={{ display: 'flex', gap: 1 }}>
        <TextField size="small" fullWidth placeholder={t('startPlaceholder')} value={name} onChange={(e) => setName(e.target.value)} inputProps={{ maxLength: 120, 'aria-label': t('newName') }} />
        <IconAction label={t('add')} type="submit" disabled={!name.trim() || saving} sx={{ flexShrink: 0, width: 40, height: 40, borderRadius: '10px', bgcolor: 'primary.main', color: 'primary.contrastText', '&:hover': { bgcolor: 'primary.dark' }, '&.Mui-disabled': { bgcolor: 'action.disabledBackground' } }}>
          <AddIcon fontSize="small" />
        </IconAction>
      </Box>
    </Box>
  );
}

/**
 * El «Taller», siempre a la vista en la barra superior: su icono dice cómo va el día y al pulsarlo se abre
 * una caja, como la de avisos, para sumar sin salir de la pantalla. Ahí también están las Dinámicas.
 * `compact` es el botón del teléfono.
 */
export default function ProgressBox({ compact = false, dynamicsActive = false, onOpenDynamics }) {
  const t = useTranslations('progress');
  const tNav = useTranslations('navbar');
  const theme = useTheme();
  const { topbar } = theme.palette.custom;
  const { goals, days, status, dailyGoal, reload } = useProgress();
  const { openDetail, activeView } = useSidebarDetail();
  const [anchor, setAnchor] = useState(null);
  // El orden se fija al abrir: sumar un avance no debe mover la fila que se está pulsando
  const [order, setOrder] = useState([]);

  const ready = status === 'ready';
  const done = advancesOn(days, new Date());
  const streak = streakOf(days);
  const active = dynamicsActive || activeView === DETAIL_VIEWS.PROGRESS;
  const accent = topbar?.accent || theme.palette.primary.main;
  const doneColor = topbar?.secondary || theme.palette.secondary.main;
  const label = ready ? t('workshopAria', { done, goal: dailyGoal }) : t('workshopAriaPlain');

  const kinds = kindsOf(goals);
  const open = goals.filter((goal) => !isFinished(goal));
  const rank = (goal) => {
    const index = order.indexOf(goal.id);
    return index < 0 ? -1 : index; // lo creado con la caja abierta va primero
  };
  const listed = [...open].sort((a, b) => rank(a) - rank(b)).slice(0, BOX_ITEMS);

  const openBox = (event) => {
    setAnchor(event.currentTarget);
    setOrder([...goals].sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at))).map((goal) => goal.id));
    if (status === 'failed') reload();
  };
  const close = () => setAnchor(null);
  const openProgress = () => {
    close();
    openDetail(DETAIL_VIEWS.PROGRESS);
  };

  const buttonProps = { onClick: openBox, 'aria-label': label, 'aria-haspopup': 'dialog', 'aria-expanded': Boolean(anchor) };
  // Sobre el botón relleno (apartado abierto) todo va en el color del texto
  const icon = (size) => (
    <WorkshopIcon
      done={ready ? done : 0}
      goal={dailyGoal}
      color={active && !compact ? 'currentColor' : accent}
      doneColor={active && !compact ? 'currentColor' : doneColor}
      size={size}
    />
  );

  return (
    <>
      <Tooltip title={compact ? '' : t('workshop')}>
        {compact ? (
          <IconButton {...buttonProps} size="small" sx={{ width: 30, height: 30, p: 0, border: 1, borderColor: 'divider', borderRadius: 1.5, flexShrink: 0, bgcolor: active ? 'action.selected' : 'transparent' }}>
            {icon(22)}
          </IconButton>
        ) : (
          <CustomButton
            {...buttonProps}
            data-tour="dynamics"
            variant={active ? 'contained' : 'outlined'}
            color="secondary"
            size="small"
            sx={{ height: 34, py: 0, px: 1.3, minWidth: 0, gap: 0.9, fontWeight: 700 }}
          >
            {icon(22)}
            <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>{t('workshop')}</Box>
          </CustomButton>
        )}
      </Tooltip>

      <Popover
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={close}
        anchorOrigin={{ horizontal: compact ? 'left' : 'right', vertical: 'bottom' }}
        transformOrigin={{ horizontal: compact ? 'left' : 'right', vertical: 'top' }}
        marginThreshold={8}
        PaperProps={{ 'aria-label': t('workshop'), role: 'dialog', sx: { width: 'min(340px, calc(100vw - 16px))', mt: 1, borderRadius: '16px', border: 1, borderColor: 'divider', boxShadow: '0 14px 34px rgba(36,29,24,0.16)' } }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, p: 2.25 }}>
          {status === 'loading' && <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}><CircularProgress size={22} aria-label={t('loading')} /></Box>}
          {status === 'failed' && (
            <Box sx={{ textAlign: 'center', py: 1 }}>
              <Typography variant="body2" sx={{ mb: 1 }}>{t('loadFailed')}</Typography>
              <CustomButton size="small" variant="outlined" onClick={reload}>{t('retry')}</CustomButton>
            </Box>
          )}
          {ready && (
            <>
              {goals.length > 0 && (
                <Box>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 1, mb: 0.9 }}>
                    <Typography component="h2" sx={{ fontWeight: 800, fontSize: '1.06rem' }}>{t('todayCount', { done, goal: dailyGoal })}</Typography>
                    {streak > 0 && <Typography variant="caption" color="text.secondary">{t('streakShort', { count: streak })}</Typography>}
                  </Box>
                  <Bar value={(Math.min(done, dailyGoal) / dailyGoal) * 100} color={done >= dailyGoal ? 'secondary.main' : 'primary.main'} height={8} />
                </Box>
              )}
              {listed.map((goal) => (
                <BoxGoal key={goal.id} goal={goal} color={colorOfKind(theme, kinds, goal.kind)} onOpen={openProgress} />
              ))}
              {!open.length && <QuickGoal />}
              {goals.length > 0 && (
                <ButtonBase onClick={openProgress} sx={{ alignSelf: 'flex-start', gap: 0.25, borderRadius: 1, color: 'primary.main', fontFamily: 'inherit', fontSize: '0.82rem', fontWeight: 700, '&:hover': { textDecoration: 'underline' }, '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 3 } }}>
                  {t('seeAll')}
                  <ChevronRightIcon sx={{ fontSize: 18 }} />
                </ButtonBase>
              )}
            </>
          )}
        </Box>

        <ButtonBase onClick={() => { close(); onOpenDynamics(); }} sx={{ display: 'flex', width: '100%', alignItems: 'center', justifyContent: 'space-between', gap: 1.2, px: 2.25, py: 1.5, borderTop: '1px solid', borderColor: 'divider', bgcolor: 'custom.subtle', textAlign: 'left', fontFamily: 'inherit', '&:hover': { bgcolor: 'action.hover' } }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: '0.875rem', fontWeight: 700, lineHeight: 1.3 }}>{tNav('dynamics')}</Typography>
            <Typography variant="caption" color="text.secondary">{t('dynamicsHint')}</Typography>
          </Box>
          <ChevronRightIcon fontSize="small" sx={{ color: 'text.secondary' }} />
        </ButtonBase>
      </Popover>
    </>
  );
}
