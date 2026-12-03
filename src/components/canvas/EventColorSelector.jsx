import React, { useState } from 'react';
import { Box, Typography, Popover, ButtonBase, Tooltip, Button } from '@mui/material';
import { getLuminance } from '@mui/material/styles';
import CheckIcon from '@mui/icons-material/Check';
import AddIcon from '@mui/icons-material/Add';
import { useTranslations } from 'next-intl';

const sameColor = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();

// Sobre colores claros la marca de elegido va en café para que se vea
const checkColor = (color) => (getLuminance(color) > 0.5 ? '#5c3a1c' : '#fff');

const swatchSx = {
  width: 30,
  height: 30,
  borderRadius: '50%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'transform 0.12s ease',
  '&:hover': { transform: 'scale(1.12)' },
};

/**
 * Círculo con el color elegido. Al pulsarlo se elige entre los colores propuestos o uno propio,
 * y se puede dejar el elegido como color por defecto de lo que se cree después.
 * Lo usan eventos, personajes e ideas. Sin `value` muestra `fallbackColor`; con `onClear` se puede quitar el color.
 */
export default function EventColorSelector({
  value,
  palette = [],
  defaultColor,
  onChange,
  onSetDefault,
  onClear,
  fallbackColor,
  label: givenLabel,
  size = 40,
}) {
  const t = useTranslations('colorPicker');
  const label = givenLabel ?? t('eventColor');
  const [anchor, setAnchor] = useState(null);
  const shown = value || fallbackColor;
  // El color por defecto y el actual siempre aparecen en la lista, aunque no estén entre los propuestos
  const options = [defaultColor, ...palette, value]
    .filter(Boolean)
    .filter((color, index, list) => list.findIndex((other) => sameColor(other, color)) === index);
  const isDefault = Boolean(value) && sameColor(value, defaultColor);

  return (
    <>
      <Tooltip title={label}>
        <ButtonBase
          type="button"
          aria-label={label}
          aria-haspopup="dialog"
          onClick={(e) => setAnchor(e.currentTarget)}
          sx={{
            ...swatchSx,
            width: size,
            height: size,
            flexShrink: 0,
            bgcolor: shown,
            border: '3px solid',
            borderColor: 'background.paper',
            outline: '1px solid',
            outlineColor: 'divider',
          }}
        />
      </Tooltip>

      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{ sx: { mt: 1, p: 1.5, width: 252, borderRadius: 2.5, border: 1, borderColor: 'divider' } }}
      >
        <Typography variant="caption" sx={{ display: 'block', mb: 1.2, fontWeight: 800, fontSize: '0.68rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'text.secondary' }}>
          {t('colors')}
        </Typography>

        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 1, justifyItems: 'center' }}>
          {options.map((color) => (
            <ButtonBase
              key={color}
              type="button"
              aria-label={t('color', { color })}
              aria-pressed={sameColor(color, value)}
              onClick={() => onChange(color)}
              sx={{ ...swatchSx, bgcolor: color }}
            >
              {sameColor(color, value) && <CheckIcon sx={{ fontSize: 17, color: checkColor(color) }} />}
            </ButtonBase>
          ))}

          {/* Selector libre del navegador, bajo un círculo multicolor */}
          <Tooltip title={t('custom')}>
            <Box
              component="label"
              sx={{ ...swatchSx, position: 'relative', cursor: 'pointer', background: 'conic-gradient(#e5736b, #e8b04b, #8bb963, #52b3a8, #6f8fd8, #b07cc6, #e5736b)' }}
            >
              <AddIcon sx={{ fontSize: 18, color: '#fff', pointerEvents: 'none' }} />
              <Box
                component="input"
                type="color"
                aria-label={t('custom')}
                value={shown}
                onChange={(e) => onChange(e.target.value)}
                sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
              />
            </Box>
          </Tooltip>
        </Box>

        {(onSetDefault || (onClear && value)) && <Box sx={{ mt: 1.5, pt: 1.2, borderTop: 1, borderColor: 'divider' }}>
          {onSetDefault && <Button
            type="button"
            fullWidth
            size="small"
            variant="outlined"
            disabled={!value}
            startIcon={isDefault ? <CheckIcon /> : null}
            onClick={() => onSetDefault(isDefault ? null : value)}
            sx={{ fontWeight: 700, fontSize: '0.78rem' }}
          >
            {isDefault ? t('removeDefault') : t('setDefault')}
          </Button>}
          {onClear && value && (
            <Button type="button" fullWidth size="small" color="inherit" onClick={onClear} sx={{ mt: 0.6, fontSize: '0.76rem', color: 'text.secondary' }}>
              {t('noColor')}
            </Button>
          )}
        </Box>}
      </Popover>
    </>
  );
}
