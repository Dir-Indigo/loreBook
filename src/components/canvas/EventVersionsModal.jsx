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
  if (!open || !portalTarget) return null;

  return createPortal(
    <EventPanelFrame
      title="Historial de Versiones (Snapshots)"
      subtitle={`Copias de seguridad de: "${eventTitle || ''}"`}
      badge={<HistoryIcon color="primary" sx={{ flexShrink: 0 }} />}
      onBack={onClose}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start' }}>
          <Typography variant="body2" color="text.secondary">
            Revisa cómo estaba el evento antes. Se guardan las {APP_CONFIG.MAX_EVENT_VERSIONS} versiones más recientes.
          </Typography>
          <CustomHelpTooltip
            title="¿Qué es el historial de versiones?"
            content={
              <>
                Aquí encontrarás los estados previos guardados de este evento.
                <br /><br />
                <strong>Acción irreversible:</strong> Al presionar "Restaurar", el estado actual del evento se reemplazará por esta versión.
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
              No hay versiones históricas registradas para este evento.
            </Typography>
          </Box>
        ) : (
          <List sx={{ p: 0, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {versions.slice(0, APP_CONFIG.MAX_EVENT_VERSIONS).map((ver, idx) => {
              const snapshot = ver.snapshot_data || {};
              const isLatest = idx === 0;
              const dateStr = ver.created_at
                ? new Date(ver.created_at).toLocaleString()
                : 'Fecha no disponible';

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
                        label={isLatest ? 'Versión más reciente' : 'Versión anterior'}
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
                      Restaurar
                    </CustomButton>
                  </Box>

                  {ver.note && (
                    <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                      Nota: {ver.note}
                    </Typography>
                  )}

                  <Box sx={{ p: 1.2, borderRadius: 1.5, mt: 1, border: 1, borderColor: 'divider' }}>
                    <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }}>
                      Título: {snapshot.title || 'Sin título'}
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
