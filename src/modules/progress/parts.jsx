import React from 'react';
import { Box, Typography, Button, ButtonBase, Chip, Collapse, LinearProgress } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import CheckIcon from '@mui/icons-material/Check';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import IconAction from '../../components/common/IconAction';
import { useProgress } from './ProgressContext';
import { MAX_DAILY_GOAL, advancesOn, isFinished, streakOf, weekOf } from './model';
import { useLocale, useTranslations } from 'next-intl';

// Piezas del apartado Progreso

export const cardSx = { border: 1, borderColor: 'divider', borderRadius: '14px', bgcolor: 'background.paper' };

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

/** La semana en curso: una casilla por día, marcada si hubo algún avance. */
function Week() {
  const t = useTranslations('progress');
  const locale = useLocale();
  const { days } = useProgress();

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.6 }}>
      {weekOf(days).map((day) => {
        const name = day.date.toLocaleDateString(locale, { weekday: 'long' });
        return (
          <Box key={day.key} role="img" aria-label={t(day.active ? 'dayActive' : 'dayIdle', { day: name })} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.4 }}>
            <Typography component="span" sx={{ fontSize: '0.68rem', fontWeight: day.today ? 800 : 600, textTransform: 'uppercase', color: day.today ? 'text.primary' : 'text.secondary' }}>
              {day.date.toLocaleDateString(locale, { weekday: 'narrow' })}
            </Typography>
            <Box
              sx={{
                width: 28, height: 28, borderRadius: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', border: day.today ? 2 : 1,
                borderColor: day.active ? 'primary.main' : day.today ? 'text.primary' : 'divider',
                bgcolor: day.active ? 'primary.main' : 'transparent',
                color: 'primary.contrastText',
              }}
            >
              {day.active && <CheckIcon sx={{ fontSize: 17 }} />}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

/** Resumen del día: cuánto llevas, qué falta, la racha de la semana y la meta diaria, que se ajusta ahí. */
export function TodayCard() {
  const t = useTranslations('progress');
  const { days, dailyGoal, setDailyGoal } = useProgress();
  const done = advancesOn(days, new Date());
  const streak = streakOf(days);
  const reached = done >= dailyGoal;

  return (
    <Box sx={{ ...cardSx, display: 'flex', flexDirection: 'column', gap: 1.6, p: 1.8 }}>
      <Box>
        <Typography component="h3" sx={{ m: 0, mb: 1, fontSize: '1.06rem', fontWeight: 800 }}>{t('todayCount', { done, goal: dailyGoal })}</Typography>
        <Bar value={(Math.min(done, dailyGoal) / dailyGoal) * 100} color={reached ? 'secondary.main' : 'primary.main'} height={9} />
        <Typography variant="caption" sx={{ display: 'block', mt: 0.8, fontWeight: 700, color: reached ? 'secondary.main' : 'text.secondary' }}>
          {reached ? t('goalMet') : t('goalLeft', { count: dailyGoal - done })}
        </Typography>
      </Box>

      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, mb: 0.8 }}>
          <LocalFireDepartmentIcon sx={{ fontSize: 18, color: streak ? 'primary.main' : 'text.disabled' }} />
          <Typography sx={{ fontSize: '0.82rem', fontWeight: 800 }}>{t('streak', { count: streak })}</Typography>
        </Box>
        <Week />
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, pt: 1.2, borderTop: 1, borderColor: 'divider' }}>
        <Typography sx={{ fontSize: '0.82rem', fontWeight: 700 }}>{t('dailyGoal')}</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
          <IconAction label={t('goalLower')} size="small" disabled={dailyGoal <= 1} onClick={() => setDailyGoal(dailyGoal - 1)} sx={{ p: 0.5, border: 1, borderColor: 'divider', borderRadius: 1 }}>
            <RemoveIcon sx={{ fontSize: 16 }} />
          </IconAction>
          <Typography aria-live="polite" sx={{ minWidth: 62, textAlign: 'center', fontSize: '0.82rem', fontWeight: 800 }}>{t('stepsUnit', { count: dailyGoal })}</Typography>
          <IconAction label={t('goalRaise')} size="small" disabled={dailyGoal >= MAX_DAILY_GOAL} onClick={() => setDailyGoal(dailyGoal + 1)} sx={{ p: 0.5, border: 1, borderColor: 'divider', borderRadius: 1 }}>
            <AddIcon sx={{ fontSize: 16 }} />
          </IconAction>
        </Box>
      </Box>
    </Box>
  );
}

/**
 * Una meta: nombre, tipo, barra, cuánto falta y el botón de sumar un paso. El lápiz (o el nombre) abre
 * los campos para corregirla, que llegan como `children`.
 */
export function GoalCard({ goal, color, open, onToggle, children }) {
  const t = useTranslations('progress');
  const theme = useTheme();
  const { advance } = useProgress();
  const finished = isFinished(goal);
  const solid = color.startsWith('#') ? color : theme.palette.primary.main;

  return (
    <Box data-goal sx={{ ...cardSx, p: 1.5, mb: 1, borderColor: open ? 'primary.main' : 'divider', transition: 'border-color 0.18s ease' }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
        <ButtonBase onClick={onToggle} tabIndex={-1} sx={{ flex: 1, minWidth: 0, display: 'block', textAlign: 'left', fontFamily: 'inherit' }}>
          <Typography sx={{ fontSize: '0.94rem', fontWeight: 800, lineHeight: 1.3, overflowWrap: 'anywhere' }}>{goal.name}</Typography>
          {goal.kind && <Typography variant="caption" sx={{ display: 'block', fontWeight: 700, color: solid }}>{goal.kind}</Typography>}
        </ButtonBase>
        <IconAction label={t('edit', { name: goal.name })} size="small" aria-expanded={open} onClick={onToggle} sx={{ p: 0.5, mt: -0.4, mr: -0.4, color: open ? 'primary.main' : 'text.secondary' }}>
          <EditOutlinedIcon sx={{ fontSize: 18 }} />
        </IconAction>
      </Box>

      <Box sx={{ my: 1 }}>
        <Bar value={(goal.done / goal.total) * 100} color={solid} height={8} />
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, minHeight: 34 }}>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>{t('progressLine', { done: goal.done, total: goal.total, left: goal.total - goal.done })}</Typography>
        {finished ? (
          <Chip size="small" color="secondary" icon={<CheckIcon />} label={t('isDone')} sx={{ fontWeight: 700 }} />
        ) : (
          <Button
            variant="contained"
            disableElevation
            size="small"
            onClick={() => advance(goal, 1)}
            aria-label={t('advance', { name: goal.name })}
            sx={{ flexShrink: 0, height: 34, px: 1.6, fontWeight: 800, textTransform: 'none', whiteSpace: 'nowrap', bgcolor: solid, color: theme.palette.getContrastText(solid), '&:hover': { bgcolor: solid, filter: 'brightness(0.92)' }, '&:active': { transform: 'scale(0.95)' } }}
          >
            {t('addStep')}
          </Button>
        )}
      </Box>

      <Collapse in={open} timeout="auto" unmountOnExit>
        <Box sx={{ mt: 1.4, pt: 1.6, borderTop: 1, borderColor: 'divider' }}>{children}</Box>
      </Collapse>
    </Box>
  );
}
