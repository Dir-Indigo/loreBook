import React, { useEffect, useState } from 'react';
import { Alert, Box, CircularProgress, Paper, Tooltip, Typography } from '@mui/material';
import { useLocale, useTranslations } from 'next-intl';
import { ApiService } from '../../utils/ApiService';

const FUNNEL_STEPS = ['story', 'character', 'event', 'writing'];

const cardSx = { p: 2.5, border: 1, borderColor: 'divider', borderRadius: 2.5, bgcolor: 'background.paper' };
const percent = (part, total) => (total ? Math.round((part / total) * 100) : 0);
// Las fechas sin hora se leen como días locales, no como medianoche UTC
const asDay = (value) => new Date(`${value}T00:00:00`);

function Tile({ label, value, hint }) {
  return (
    <Paper elevation={0} sx={cardSx}>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontWeight: 700 }}>{label}</Typography>
      <Typography sx={{ fontSize: '1.9rem', fontWeight: 800, lineHeight: 1.25 }}>{value}</Typography>
      {hint && <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{hint}</Typography>}
    </Paper>
  );
}

function Panel({ title, hint, children }) {
  return (
    <Paper elevation={0} sx={cardSx}>
      <Typography component="h2" sx={{ fontWeight: 800, fontSize: '0.95rem' }}>{title}</Typography>
      {hint && <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{hint}</Typography>}
      <Box sx={{ mt: 2 }}>{children}</Box>
    </Paper>
  );
}

// Barras horizontales de una sola serie, con el valor escrito al lado
function BarList({ rows }) {
  return (
    <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 1.6 }}>
      {rows.map(({ id, label, detail, ratio }) => (
        <Tooltip key={id} title={`${label}: ${detail}`} placement="top">
          <Box component="li">
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mb: 0.6 }}>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>{label}</Typography>
              <Typography variant="body2" color="text.secondary">{detail}</Typography>
            </Box>
            <Box sx={{ height: 10, borderRadius: '0 4px 4px 0', bgcolor: 'action.hover' }}>
              <Box sx={{ height: '100%', width: `${ratio}%`, minWidth: ratio ? 4 : 0, borderRadius: '0 4px 4px 0', bgcolor: 'primary.main' }} />
            </Box>
          </Box>
        </Tooltip>
      ))}
    </Box>
  );
}

// Registros por semana; solo se rotulan la semana más alta y la actual
function WeekColumns({ weeks, label, formatDay }) {
  const max = Math.max(1, ...weeks.map((week) => week.total));
  const highest = weeks.findIndex((week) => week.total === max);
  return (
    <Box sx={{ display: 'flex', alignItems: 'stretch', gap: 0.5 }}>
      {weeks.map((week, index) => {
        const description = label(formatDay(week.week), week.total);
        const showValue = index === highest || index === weeks.length - 1;
        return (
          <Tooltip key={week.week} title={description} placement="top">
            <Box role="img" aria-label={description} sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <Box sx={{ height: 130, width: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', borderBottom: 1, borderColor: 'divider' }}>
                {showValue && <Typography variant="caption" sx={{ fontWeight: 800 }}>{week.total}</Typography>}
                <Box sx={{ width: '100%', maxWidth: 26, height: `${(week.total / max) * 82}%`, minHeight: week.total ? 4 : 0, borderRadius: '4px 4px 0 0', bgcolor: 'primary.main' }} />
              </Box>
              <Typography variant="caption" color="text.secondary" noWrap sx={{ mt: 0.6, fontSize: '0.65rem' }}>{formatDay(week.week)}</Typography>
            </Box>
          </Tooltip>
        );
      })}
    </Box>
  );
}

/** Cómo va la etapa de pruebas: registros, activación, retorno y uso por sección. Solo cuenta escritores. */
export default function MetricsPanel() {
  const t = useTranslations('admin.metrics');
  const locale = useLocale();
  const [state, setState] = useState({ data: null, failed: false });

  useEffect(() => {
    let alive = true;
    ApiService.getAdminMetrics().then(({ data, error }) => {
      if (alive) setState({ data, failed: Boolean(error || !data) });
    });
    return () => { alive = false; };
  }, []);

  if (state.failed) return <Alert severity="warning" sx={{ borderRadius: 2 }}>{t('loadFailed')}</Alert>;
  const { data } = state;
  if (!data) return <CircularProgress sx={{ alignSelf: 'center' }} />;

  const { writers, activated, retention, funnel } = data;
  const formatDay = (value) => asDay(value).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  const countOf = (value) => t('shareOf', { count: value, percent: percent(value, writers) });

  return (
    <>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 2 }}>
        <Tile label={t('newWeek')} value={data.new_7d} />
        <Tile label={t('activeWeek')} value={data.active_7d} hint={t('activeMonth', { count: data.active_30d })} />
        <Tile label={t('activation')} value={`${percent(activated, writers)} %`} hint={t('activationHint', { count: activated, total: writers })} />
        <Tile
          label={t('retention')}
          value={retention.cohort ? `${percent(retention.returned, retention.cohort)} %` : '—'}
          hint={retention.cohort ? t('retentionHint', { count: retention.returned, total: retention.cohort }) : t('retentionPending')}
        />
        <Tile label={t('pendingMessages')} value={data.feedback_new} />
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2, alignItems: 'start' }}>
        <Panel title={t('funnelTitle')} hint={t('funnelHint', { total: writers })}>
          <BarList
            rows={FUNNEL_STEPS.map((step) => ({
              id: step,
              label: t(`funnel.${step}`),
              detail: countOf(funnel[step] || 0),
              ratio: percent(funnel[step] || 0, writers),
            }))}
          />
        </Panel>

        <Panel title={t('signupsTitle')} hint={t('signupsHint')}>
          <WeekColumns weeks={data.signups || []} formatDay={formatDay} label={(date, count) => t('signupsWeek', { date, count })} />
        </Panel>

        <Panel
          title={t('sectionsTitle')}
          hint={data.tracking_since ? t('sectionsHint', { date: formatDay(data.tracking_since) }) : undefined}
        >
          {data.sections?.length ? (
            <BarList
              rows={data.sections.map((row) => ({
                id: row.section,
                label: t(`sections.${row.section}`),
                detail: t('sectionUse', { users: row.users, visits: row.visits }),
                ratio: percent(row.users, data.sections[0].users),
              }))}
            />
          ) : (
            <Typography variant="body2" color="text.secondary">{t('noData')}</Typography>
          )}
        </Panel>
      </Box>
    </>
  );
}
