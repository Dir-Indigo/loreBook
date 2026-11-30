import React from 'react';
import { Box, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import IconAction from '../common/IconAction';
import { submitOnShortcut } from '../../utils/formShortcuts';
import { useTranslations } from 'next-intl';

/**
 * Marco de las tareas de una escena dentro del panel de detalles:
 * cabecera con regreso, cuerpo desplazable y acciones fijas al pie.
 * Con `onSubmit`, cuerpo y pie forman un formulario.
 */
export default function EventPanelFrame({
  title,
  subtitle,
  badge,
  toolbar,
  footer,
  onBack,
  onSubmit,
  bodyProps,
  wrapTitle = false,
  children,
}) {
  const t = useTranslations('eventSheet');
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0, animation: 'detail-panel-in 260ms cubic-bezier(0.2, 0, 0, 1)' }}>
      <Box className="detail-panel-bar detail-subheader" sx={{ display: 'flex', alignItems: 'center', gap: 1.2, px: 1.5, py: 1.2, borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}>
        <IconAction label={t('back')} size="small" onClick={onBack} sx={{ border: 1, borderColor: 'divider', borderRadius: 1.5, bgcolor: 'background.paper' }}>
          <ArrowBackIcon fontSize="small" />
        </IconAction>
        {badge}
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="subtitle2"
            noWrap={!wrapTitle}
            sx={{
              fontWeight: 800,
              lineHeight: 1.3,
              // Un título largo ocupa hasta dos líneas antes de recortarse
              ...(wrapTitle && { fontSize: '1.02rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', wordBreak: 'break-word' }),
            }}
          >
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
              {subtitle}
            </Typography>
          )}
        </Box>
      </Box>

      {toolbar && (
        <Box className="detail-panel-bar" sx={{ flexShrink: 0 }}>
          {toolbar}
        </Box>
      )}

      <Box
        component={onSubmit ? 'form' : 'div'}
        onSubmit={onSubmit}
        onKeyDown={onSubmit ? submitOnShortcut : undefined}
        sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0 }}
      >
        <Box {...bodyProps} sx={{ flexGrow: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden', p: 2 }}>
          {children}
        </Box>
        {footer && (
          <Box className="detail-panel-bar" sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5, px: 2, py: 1.5, borderTop: 1, borderColor: 'divider', flexShrink: 0 }}>
            {footer}
          </Box>
        )}
      </Box>
    </Box>
  );
}
