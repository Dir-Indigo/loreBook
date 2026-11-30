import React, { useEffect, useState } from 'react';
import { Alert, Box, Chip, CircularProgress, Drawer, IconButton, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import { useLocale, useTranslations } from 'next-intl';
import { useAuth } from '../../context/AuthContext';
import { ApiService } from '../../utils/ApiService';
import { isUnreadReply } from '../../hooks/useFeedbackUnread';
import CustomButton from '../common/CustomButton';

const MAX_LENGTH = 2000;
const STATUS_COLORS = { new: 'default', reviewing: 'warning', resolved: 'success' };

/** Buzón de sugerencias y quejas: enviar un mensaje y leer las respuestas. Se abre como panel lateral. */
export default function FeedbackDrawer({ open, onClose, onSeen }) {
  const t = useTranslations('feedbackBox');
  const locale = useLocale();
  const { user } = useAuth();
  const userId = user?.id;

  const [kind, setKind] = useState('suggestion');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState(null);
  const [items, setItems] = useState(null); // `null` mientras se cargan
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    if (!open || !userId) return undefined;
    let alive = true;
    ApiService.feedback.getMine(userId).then(({ data, error }) => {
      if (!alive) return;
      setItems(data || []);
      setLoadFailed(Boolean(error));
      if ((data || []).some(isUnreadReply)) {
        ApiService.feedback.markSeen();
        onSeen?.();
      }
    });
    return () => { alive = false; };
  }, [open, userId, onSeen]);

  const trimmed = message.trim();

  const handleSend = async (event) => {
    event.preventDefault();
    if (trimmed.length < 3 || sending) return;
    setSending(true);
    setNotice(null);
    const { data, error } = await ApiService.feedback.send({ userId, kind, message: trimmed });
    setSending(false);
    if (error || !data) {
      setNotice({ severity: 'error', key: 'sendFailed' });
      return;
    }
    setItems((current) => [data, ...(current || [])]);
    setMessage('');
    setNotice({ severity: 'success', key: 'sent' });
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      // Por encima de la barra superior
      sx={{ zIndex: (theme) => theme.zIndex.modal }}
      PaperProps={{ role: 'dialog', 'aria-labelledby': 'feedback-title', sx: { width: { xs: '100%', sm: 420 } } }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2.5, py: 1.8, borderBottom: 1, borderColor: 'divider' }}>
        <Typography id="feedback-title" variant="h6" sx={{ flexGrow: 1, fontWeight: 800, fontSize: '1.1rem' }}>
          {t('title')}
        </Typography>
        <IconButton aria-label={t('close')} onClick={onClose} size="small" sx={{ border: 1, borderColor: 'divider', borderRadius: 1.5 }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      <Box sx={{ flexGrow: 1, overflowY: 'auto', px: 2.5, py: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box component="form" onSubmit={handleSend} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Typography variant="body2" color="text.secondary">{t('intro')}</Typography>
          <ToggleButtonGroup
            exclusive
            fullWidth
            size="small"
            value={kind}
            onChange={(_, value) => value && setKind(value)}
            aria-label={t('kindLabel')}
          >
            {['suggestion', 'complaint'].map((value) => (
              <ToggleButton key={value} value={value} sx={{ textTransform: 'none', fontWeight: 700 }}>
                {t(`kind.${value}`)}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <TextField
            label={t('message')}
            placeholder={t(`placeholder.${kind}`)}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            multiline
            minRows={4}
            maxRows={10}
            fullWidth
            inputProps={{ maxLength: MAX_LENGTH }}
            helperText={`${message.length} / ${MAX_LENGTH}`}
            FormHelperTextProps={{ sx: { textAlign: 'right' } }}
          />
          <CustomButton
            type="submit"
            loading={sending}
            disabled={trimmed.length < 3}
            startIcon={<SendOutlinedIcon fontSize="small" />}
          >
            {t('send')}
          </CustomButton>
          {notice && <Alert severity={notice.severity} onClose={() => setNotice(null)}>{t(notice.key)}</Alert>}
        </Box>

        <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Typography sx={{ fontSize: '0.92rem', fontWeight: 800 }}>{t('mine')}</Typography>
          {items === null && <CircularProgress size={22} sx={{ alignSelf: 'center' }} />}
          {loadFailed && <Alert severity="warning">{t('loadFailed')}</Alert>}
          {items?.length === 0 && !loadFailed && <Typography variant="body2" color="text.secondary">{t('empty')}</Typography>}
          {items?.map((item) => (
            <Box key={item.id} sx={{ p: 1.5, border: 1, borderColor: 'divider', borderRadius: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.8 }}>
                <Typography variant="caption" sx={{ fontWeight: 800 }}>{t(`kind.${item.kind}`)}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ flexGrow: 1 }}>
                  {new Date(item.created_at).toLocaleDateString(locale)}
                </Typography>
                <Chip size="small" color={STATUS_COLORS[item.status]} label={t(`status.${item.status}`)} sx={{ height: 22, fontSize: '0.7rem', fontWeight: 700 }} />
              </Box>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.message}</Typography>
              {item.reply && (
                <Box sx={{ mt: 1.2, p: 1.2, borderRadius: 1.5, bgcolor: 'action.hover' }}>
                  <Typography variant="caption" sx={{ display: 'block', fontWeight: 800, color: 'primary.main' }}>{t('reply')}</Typography>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.reply}</Typography>
                </Box>
              )}
            </Box>
          ))}
        </Box>
      </Box>
    </Drawer>
  );
}
