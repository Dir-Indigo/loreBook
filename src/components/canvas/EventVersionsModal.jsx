import React from 'react';
import { createPortal } from 'react-dom';
import {
  Box,
  Typography,
  List,
  Paper,
  Chip,
  CircularProgress,
} from '@mui/material';
import HistoryIcon from '@mui/icons-material/History';
import RestoreIcon from '@mui/icons-material/Restore';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import CustomButton from '../common/CustomButton';
import CustomHelpTooltip from '../common/CustomHelpTooltip';
import EventPanelFrame from './EventPanelFrame';
import { APP_CONFIG } from '../../constants/constants';
import { useLocale, useTranslations } from 'next-intl';
import { DEFAULT_LOCALE } from '../../i18n/config';
import { useListLabel } from '../../i18n/lists';

/** Historial de versiones de un evento. Se monta en `portalTarget` (el panel de detalles). */
export default function EventVersionsModal({
  open,
  onClose,
  eventId,
  eventTitle,
  versions = [],
  onRestoreVersion,
  loading = false,
  portalTarget = null,
}) {
  const t = useTranslations('eventVersions');
  const listText = useListLabel();
  const locale = useLocale();
  if (!open || !portalTarget) return null;

  return createPortal(
    <EventPanelFrame
      title={t('title')}
      subtitle={t('subtitle', { title: eventTitle || '' })}
      badge={<HistoryIcon color="primary" sx={{ flexShrink: 0 }} />}
      onBack={onClose}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start' }}>
          <Typography variant="body2" color="text.secondary">
            {t('intro', { max: APP_CONFIG.MAX_EVENT_VERSIONS })}
          </Typography>
          <CustomHelpTooltip
            title={t('helpTitle')}
            content={
              <>
                {t('helpText')}
                <br /><br />
                <strong>{t('irreversible')}</strong> {t('irreversibleText')}
              </>
            }
          />
        </Box>

        {loading ? (
          <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }}>
            <CircularProgress size={32} />
          </Box>
        ) : versions.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center', bgcolor: 'action.hover', borderRadius: 2 }}>
            <HistoryIcon sx={{ fontSize: 36, color: 'text.disabled', mb: 1 }} />
            <Typography variant="body2" color="text.secondary">
              {t('empty')}
            </Typography>
          </Box>
        ) : (
          <List sx={{ p: 0, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {versions.slice(0, APP_CONFIG.MAX_EVENT_VERSIONS).map((ver, idx) => {
              const snapshot = ver.snapshot_data || {};
              const isLatest = idx === 0;
              const dateStr = ver.created_at
                ? new Date(ver.created_at).toLocaleString(locale === DEFAULT_LOCALE ? undefined : locale)
                : t('noDate');

              return (
                <Paper
                  key={ver.id}
                  elevation={0}
                  sx={{
                    p: 1.5,
                    border: 1,
                    borderColor: isLatest ? 'primary.main' : 'divider',
                    borderRadius: 2,
                    bgcolor: 'background.paper',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1, minWidth: 0 }}>
                      <Chip
                        icon={<BookmarkIcon fontSize="inherit" />}
                        label={isLatest ? t('latest') : t('older')}
                        size="small"
                        color={isLatest ? 'primary' : 'default'}
                        sx={{ fontWeight: 700 }}
                      />
                      <Typography variant="caption" color="text.secondary">
                        {dateStr}
                      </Typography>
                    </Box>

                    <CustomButton
                      size="small"
                      variant="outlined"
                      color="primary"
                      startIcon={<RestoreIcon fontSize="small" />}
                      onClick={() => onRestoreVersion(ver.id)}
                    >
                      {t('restore')}
                    </CustomButton>
                  </Box>

                  {ver.note && (
                    <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                      {t('note', { note: listText('versionNote', ver.note) })}
                    </Typography>
                  )}

                  <Box sx={{ p: 1.2, borderRadius: 1.5, mt: 1, border: 1, borderColor: 'divider' }}>
                    <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }}>
                      {t('versionTitle', { title: snapshot.title || t('untitled') })}
                    </Typography>
                    {snapshot.summary && (
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.3 }}>
                        {snapshot.summary}
                      </Typography>
                    )}
                  </Box>
                </Paper>
              );
            })}
          </List>
        )}
      </Box>
    </EventPanelFrame>,
    portalTarget
  );
}
