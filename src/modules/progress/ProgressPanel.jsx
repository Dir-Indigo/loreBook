import React, { useEffect, useRef, useState } from 'react';
import { Box, Typography, TextField, Button, Chip, Collapse, ButtonBase } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import CustomButton from '../../components/common/CustomButton';
import CustomLoading from '../../components/common/CustomLoading';
import useFilterEntrance from '../../hooks/useFilterEntrance';
import { useConfirm } from '../../context/FeedbackContext';
import { useProgress } from './ProgressContext';
import { TodayCard, GoalCard, cardSx } from './parts';
import { DEFAULT_TOTAL, MAX_TOTAL, clampTotal, colorOfKind, isFinished, kindsOf } from './model';
import { useTranslations } from 'next-intl';

/** Se guarda al salir del campo (o con Enter); si el valor no sirve, vuelve el anterior. */
function DraftField({ value, onCommit, parse, ...props }) {
  const [draft, setDraft] = useState(String(value ?? ''));
  useEffect(() => { setDraft(String(value ?? '')); }, [value]);

  const commit = () => {
    const next = parse(draft);
    if (next === null || next === value) {
      setDraft(String(value ?? ''));
      return;
    }
    setDraft(String(next));
    onCommit(next);
  };

  return (
    <TextField
      size="small"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
      {...props}
    />
  );
}

function GoalItem({ goal, color, open, onToggle }) {
  const t = useTranslations('progress');
  const tCommon = useTranslations('common');
  const confirm = useConfirm();
  const { update, remove, advance } = useProgress();

  const askRemove = async () => {
    const accepted = await confirm({ title: t('deleteTitle', { name: goal.name }), description: t('deleteText'), confirmText: tCommon('delete'), tone: 'danger' });
    if (accepted) remove(goal.id);
  };

  return (
    <GoalCard goal={goal} color={color} open={open} onToggle={onToggle}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.2 }}>
        <DraftField label={t('name')} value={goal.name} parse={(text) => text.trim() || null} onCommit={(name) => update(goal.id, { name })} inputProps={{ maxLength: 120 }} sx={{ flex: '1 1 100%' }} />
        <DraftField label={t('kind')} value={goal.kind} parse={(text) => text.trim()} onCommit={(kind) => update(goal.id, { kind })} inputProps={{ maxLength: 40 }} sx={{ flex: '1 1 140px' }} />
        <DraftField label={t('total')} type="number" value={goal.total} parse={(text) => (text.trim() ? clampTotal(text, goal.done) : null)} onCommit={(total) => update(goal.id, { total })} inputProps={{ min: Math.max(1, goal.done), max: MAX_TOTAL, inputMode: 'numeric' }} sx={{ flex: '0 0 96px' }} />
        <Box sx={{ flex: '1 1 100%', display: 'flex', justifyContent: 'space-between', gap: 1 }}>
          <Button size="small" color="inherit" disabled={!goal.done} onClick={() => advance(goal, -1)}>{t('undo')}</Button>
          <Button size="small" color="error" startIcon={<DeleteOutlineIcon />} onClick={askRemove}>{t('delete')}</Button>
        </Box>
      </Box>
    </GoalCard>
  );
}

/** Anotar algo nuevo, con cada campo a la vista. Sin `onCancel` es el primer paso de quien empieza. */
function NewGoalForm({ kinds, onAdded, onCancel, submitLabel }) {
  const t = useTranslations('progress');
  const tCommon = useTranslations('common');
  const { add } = useProgress();
  const [name, setName] = useState('');
  const [kind, setKind] = useState('');
  const [total, setTotal] = useState(String(DEFAULT_TOTAL));
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    const ok = await add({ name: name.trim(), kind: kind.trim(), total: (total.trim() && clampTotal(total)) || DEFAULT_TOTAL });
    setSaving(false);
    if (!ok) return;
    setName('');
    setKind('');
    setTotal(String(DEFAULT_TOTAL));
    onAdded();
  };

  return (
    <Box component="form" onSubmit={submit} sx={{ display: 'flex', flexDirection: 'column', gap: 1.4 }}>
      <TextField size="small" fullWidth autoFocus={Boolean(onCancel)} label={t('newName')} placeholder={t('startPlaceholder')} value={name} onChange={(e) => setName(e.target.value)} inputProps={{ maxLength: 120 }} />
      <Box sx={{ display: 'flex', gap: 1 }}>
        <TextField size="small" type="number" label={t('total')} value={total} onChange={(e) => setTotal(e.target.value)} inputProps={{ min: 1, max: MAX_TOTAL, inputMode: 'numeric' }} sx={{ width: 96, flexShrink: 0 }} />
        <TextField size="small" label={t('kind')} placeholder={t('kindPlaceholder')} value={kind} onChange={(e) => setKind(e.target.value)} inputProps={{ maxLength: 40 }} sx={{ flex: 1, minWidth: 0 }} />
      </Box>
      {kinds.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6 }}>
          {kinds.map((item) => <Chip key={item} size="small" variant={kind === item ? 'filled' : 'outlined'} label={item} onClick={() => setKind(item)} />)}
        </Box>
      )}
      <Typography variant="caption" color="text.secondary">{t('totalHint')}</Typography>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
        {onCancel && <CustomButton variant="outlined" onClick={onCancel}>{tCommon('cancel')}</CustomButton>}
        <CustomButton type="submit" fullWidth={!onCancel} disabled={!name.trim()} loading={saving}>{submitLabel}</CustomButton>
      </Box>
    </Box>
  );
}

/** Quien aún no tiene nada ve para qué sirve y cómo se usa, con el formulario ahí mismo. */
function Welcome({ onAdded }) {
  const t = useTranslations('progress');

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, py: 1 }}>
      <Box>
        <Typography component="h3" sx={{ m: 0, fontSize: '1.12rem', fontWeight: 800, lineHeight: 1.3 }}>{t('introTitle')}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.8, lineHeight: 1.6 }}>{t('introText')}</Typography>
      </Box>
      <Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 1.2 }}>
        {['introStep1', 'introStep2', 'introStep3'].map((key, index) => (
          <Box component="li" key={key} sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
            <Box aria-hidden sx={{ flexShrink: 0, width: 28, height: 28, borderRadius: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'primary.main', color: 'primary.contrastText', fontSize: '0.8rem', fontWeight: 800 }}>{index + 1}</Box>
            <Typography variant="body2" sx={{ lineHeight: 1.45 }}>{t(key)}</Typography>
          </Box>
        ))}
      </Box>
      <Box sx={{ ...cardSx, p: 1.8, pt: 2.2 }}>
        <NewGoalForm kinds={[]} onAdded={onAdded} submitLabel={t('start')} />
      </Box>
    </Box>
  );
}

/** Apartado «Progreso» del panel de detalles: meta del día, racha y las metas que cada quien define. */
export default function ProgressPanel() {
  const t = useTranslations('progress');
  const theme = useTheme();
  const { goals, status, reload } = useProgress();
  const [openId, setOpenId] = useState(null);
  const [filter, setFilter] = useState('');
  const [showDone, setShowDone] = useState(false);
  const [adding, setAdding] = useState(false);
  const listRef = useRef(null);

  const kinds = kindsOf(goals);
  const open = goals.filter((goal) => !isFinished(goal));
  const finished = goals.filter(isFinished);
  const usedKinds = kinds.filter((kind) => open.some((goal) => goal.kind === kind));
  const activeFilter = usedKinds.includes(filter) ? filter : '';
  const visible = open.filter((goal) => !activeFilter || goal.kind === activeFilter);
  useFilterEntrance(listRef, '[data-goal]', activeFilter);

  // Al terminar una meta se abre su apartado, para ver a dónde se fue
  const finishedCountRef = useRef(null);
  useEffect(() => {
    if (status !== 'ready') return;
    if (finishedCountRef.current !== null && finished.length > finishedCountRef.current) setShowDone(true);
    finishedCountRef.current = finished.length;
  }, [status, finished.length]);

  const started = goals.length > 0;
  const added = () => {
    setFilter('');
    setAdding(false);
  };

  const item = (goal) => (
    <GoalItem
      key={goal.id}
      goal={goal}
      color={colorOfKind(theme, kinds, goal.kind)}
      open={openId === goal.id}
      onToggle={() => setOpenId((current) => (current === goal.id ? null : goal.id))}
    />
  );

  return (
    <>
      <Box ref={listRef} sx={{ flexGrow: 1, minHeight: 0, overflowY: 'auto', px: 1.5, py: 1.5 }}>
        {status === 'loading' && <CustomLoading message={t('loading')} subtitle="" size={40} />}
        {status === 'failed' && (
          <Box sx={{ py: 3, textAlign: 'center' }}>
            <Typography variant="body2" sx={{ mb: 1.4 }}>{t('loadFailed')}</Typography>
            <CustomButton variant="outlined" onClick={reload}>{t('retry')}</CustomButton>
          </Box>
        )}
        {status === 'ready' && !started && <Welcome onAdded={added} />}
        {status === 'ready' && started && (
          <>
            <TodayCard />
            {open.length > 0 && (
              <Typography variant="overline" component="h3" sx={{ display: 'block', mt: 1.8, mb: 0.6, fontWeight: 800, letterSpacing: '0.08em', color: 'text.secondary', lineHeight: 1.6 }}>
                {t('inProgress', { count: open.length })}
              </Typography>
            )}
            {usedKinds.length > 1 && (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6, pb: 1 }}>
                {['', ...usedKinds].map((kind) => (
                  <Chip key={kind || 'all'} size="small" label={kind || t('all')} variant={activeFilter === kind ? 'filled' : 'outlined'} color={activeFilter === kind ? 'primary' : 'default'} aria-pressed={activeFilter === kind} onClick={() => setFilter(kind)} />
                ))}
              </Box>
            )}
            {visible.map(item)}
            {!open.length && <Typography variant="body2" color="text.secondary" sx={{ py: 2.5, textAlign: 'center' }}>{t('empty')}</Typography>}
            {finished.length > 0 && (
              <Box sx={{ pt: 1 }}>
                <ButtonBase onClick={() => setShowDone((value) => !value)} aria-expanded={showDone} sx={{ display: 'flex', alignItems: 'center', gap: 0.4, py: 0.6, borderRadius: 1, fontFamily: 'inherit' }}>
                  <ExpandMoreIcon sx={{ fontSize: 18, color: 'secondary.main', transform: showDone ? 'none' : 'rotate(-90deg)', transition: 'transform 0.18s ease' }} />
                  <Typography component="span" variant="caption" sx={{ fontWeight: 800, color: 'secondary.main' }}>{t('finished', { count: finished.length })}</Typography>
                </ButtonBase>
                <Collapse in={showDone} timeout="auto" unmountOnExit>
                  {finished.map(item)}
                </Collapse>
              </Box>
            )}
          </>
        )}
      </Box>

      {status === 'ready' && started && (
        <Box className="detail-panel-bar" sx={{ flexShrink: 0, maxHeight: '70%', overflowY: 'auto', px: 1.5, py: 1.2, borderTop: 1, borderColor: 'divider' }}>
          <Collapse in={adding} timeout="auto" unmountOnExit>
            <Box sx={{ pt: 0.8 }}>
              <NewGoalForm kinds={kinds} onAdded={added} onCancel={() => setAdding(false)} submitLabel={t('create')} />
            </Box>
          </Collapse>
          {!adding && <CustomButton fullWidth startIcon={<AddIcon />} onClick={() => setAdding(true)}>{t('newButton')}</CustomButton>}
        </Box>
      )}
    </>
  );
}
