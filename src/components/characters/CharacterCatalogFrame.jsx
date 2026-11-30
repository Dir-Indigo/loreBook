import React from 'react';
import { Box, Typography } from '@mui/material';
import CustomButton from '../common/CustomButton';
import { useTranslations } from 'next-intl';

/**
 * Marco de un catálogo de personajes (arquetipos o etiquetas) en su pestaña del panel de detalles:
 * descripción y cuerpo desplazable. Con `onBack` añade al pie el regreso a la ficha apartada.
 */
export default function CharacterCatalogFrame({ open, description, onBack, children }) {
  const t = useTranslations('catalog');
  if (!open) return null;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0, animation: 'detail-fade-in 220ms ease-out' }}>
      <Box sx={{ flexGrow: 1, minHeight: 0, overflowY: 'auto', p: 2 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2, fontSize: '0.8rem' }}>
          {description}
        </Typography>
        {children}
      </Box>
      {onBack && (
        <Box className="detail-panel-bar" sx={{ display: 'flex', justifyContent: 'flex-end', px: 2, py: 1.5, borderTop: 1, borderColor: 'divider', flexShrink: 0 }}>
          <CustomButton onClick={onBack} variant="contained">
            {t('back')}
          </CustomButton>
        </Box>
      )}
    </Box>
  );
}
