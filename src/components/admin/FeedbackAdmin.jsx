import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Box, Chip, CircularProgress, MenuItem, Paper, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { useLocale, useTranslations } from 'next-intl';
import { ApiService } from '../../utils/ApiService';
import CustomButton from '../common/CustomButton';

const STATUSES = ['new', 'reviewing', 'resolved'];

/** Buzón de la administración: leer, cambiar el estado y responder sin salir de la lista. */
export default function FeedbackAdmin({ profiles }) {
  const t = useTranslations('admin.inbox');
  const tBox = useTranslations('feedbackBox');
  const locale = useLocale();

  const [items, setItems] = useState(null); // `null` mientras se cargan
  const [loadFailed, setLoadFailed] = useState(false);
  const [filter, setFilter] = useState('all');
  const [drafts, setDrafts] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    let alive = true;
    ApiService.feedback.getAll().then(({ data, error }) => {
      if (!alive) return;
      setItems(data || []);
      setLoadFailed(Boolean(error));
    });
    return () => { alive = false; };
  }, []);

  const authors = useMemo(() => new Map(profiles.map((profile) => [profile.id, profile])), [profiles]);
  const visible = (items || []).filter((item) => filter === 'all' || item.status === filter);

  const save = async (id, patch, successKey) => {
    setBusyId(id);
    setNotice(null);
    const { data, error } = await ApiService.feedback.update(id, patch);
    setBusyId(null);
    if (error || !data) {
      setNotice({ severity: 'error', key: 'saveFailed' });
      return false;
    }
    setItems((current) => current.map((item) => (item.id === id ? data : item)));
    if (successKey) setNotice({ severity: 'success', key: successKey });
    return true;
  };

  const saveReply = async (item, text) => {
    const saved = await save(item.id, { reply: text.trim() || null }, 'saved');
    if (saved) setDrafts((current) => ({ ...current, [item.id]: undefined }));
  };

  if (items === null) return <CircularProgress sx={{ alignSelf: 'center' }} />;
  if (loadFailed) return <Alert severity="warning" sx={{ borderRadius: 2 }}>{t('loadFailed')}</Alert>;

  return (
    <>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={filter}
        onChange={(_, value) => value && setFilter(value)}
        aria-label={t('filter')}
        sx={{ flexWrap: 'wrap', alignSelf: 'flex-start', bgcolor: 'background.paper' }}
      >
        {['all', ...STATUSES].map((value) => (
          <ToggleButton key={value} value={value} sx={{ textTransform: 'none', fontWeight: 700, px: 1.8 }}>
            {t(`filters.${value}`)} ({value === 'all' ? items.length : items.filter((item) => item.status === value).length})
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      {notice && <Alert severity={notice.severity} onClose={() => setNotice(null)} sx={{ borderRadius: 2 }}>{t(notice.key)}</Alert>}

      {visible.length === 0 && (
        <Typography variant="body2" color="text.secondary">{items.length ? t('emptyFilter') : t('empty')}</Typography>
      )}

      {visible.map((item) => {
        const author = authors.get(item.user_id);
        const draft = drafts[item.id] ?? item.reply ?? '';
        return (
          <Paper key={item.id} elevation={0} sx={{ p: 2.5, border: 1, borderColor: 'divider', borderRadius: 2.5 }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 800 }}>{author?.full_name || author?.email || t('unknownUser')}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', overflowWrap: 'anywhere' }}>
                  {[author?.full_name ? author.email : null, new Date(item.created_at).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })].filter(Boolean).join(' · ')}
                </Typography>
              </Box>
              <Chip size="small" color={item.kind === 'complaint' ? 'warning' : 'secondary'} label={tBox(`kind.${item.kind}`)} sx={{ fontWeight: 700 }} />
              <TextField
                select
                size="small"
                label={t('statusLabel')}
                value={item.status}
                disabled={busyId === item.id}
                onChange={(e) => save(item.id, { status: e.target.value })}
                sx={{ minWidth: 160 }}
              >
                {STATUSES.map((status) => (
                  <MenuItem key={status} value={status}>{t(`status.${status}`)}</MenuItem>
                ))}
              </TextField>
            </Box>

            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', mb: 2 }}>{item.message}</Typography>

            <TextField
              label={t('reply')}
              placeholder={t('replyPlaceholder')}
              value={draft}
              onChange={(e) => setDrafts((current) => ({ ...current, [item.id]: e.target.value }))}
              multiline
              minRows={2}
              fullWidth
              inputProps={{ maxLength: 2000 }}
            />
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1.2 }}>
              <CustomButton
                size="small"
                loading={busyId === item.id}
                disabled={draft.trim() === (item.reply || '')}
                onClick={() => saveReply(item, draft)}
              >
                {t('save')}
              </CustomButton>
            </Box>
          </Paper>
        );
      })}
    </>
  );
}
