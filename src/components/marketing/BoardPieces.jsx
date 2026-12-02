import React from 'react';
import { Box, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { SMALL_PHONE } from '../../constants/smallPhone';

/**
 * Piezas decorativas del tablero para la presentación y el acceso: hojas de ideas, cartas de
 * personaje y de escena con el mismo aspecto que dentro de la app. No tienen datos ni acciones.
 */

const PIECE_SHADOW = '0 1px 2px rgba(40,25,10,0.14), 0 10px 18px -12px rgba(40,25,10,0.45)';
const NOTE_INK = '#3a2b1f';

// Hoja de idea sujeta con cinta
export function NoteSheet({ tag = 'Idea', dot = '#8c6d53', color = '#f5e6c8', tilt = 0, children, sx }) {
  return (
    <Box
      sx={{
        position: 'relative',
        p: 1.6,
        pt: 2,
        bgcolor: color,
        color: NOTE_INK,
        border: '1px solid rgba(90,65,30,0.16)',
        borderRadius: '4px',
        boxShadow: PIECE_SHADOW,
        transform: `rotate(${tilt}deg)`,
        ...sx,
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          top: -8,
          left: '50%',
          width: 64,
          height: 17,
          transform: `translateX(-50%) rotate(${tilt * -2}deg)`,
          bgcolor: 'rgba(255,250,225,0.65)',
          borderLeft: '1px dashed rgba(120,95,50,0.35)',
          borderRight: '1px dashed rgba(120,95,50,0.35)',
          boxShadow: '0 1px 2px rgba(0,0,0,0.12)',
        }}
      />
      <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.6, px: 0.9, py: 0.1, mb: 0.8, borderRadius: 1, bgcolor: 'rgba(122,86,45,0.12)' }}>
        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: dot }} />
        <Typography component="span" sx={{ fontSize: '0.66rem', fontWeight: 700 }}>{tag}</Typography>
      </Box>
      <Typography sx={{ fontSize: '0.82rem', lineHeight: 1.45 }}>{children}</Typography>
    </Box>
  );
}

// Carta de personaje del mosaico: retrato con su color y el nombre al pie
export function PortraitCard({ name, color, sx }) {
  return (
    <Box sx={{ overflow: 'hidden', borderRadius: 2.5, bgcolor: 'background.paper', border: `1px solid ${alpha(color, 0.45)}`, boxShadow: PIECE_SHADOW, ...sx }}>
      <Box sx={{ aspectRatio: '1 / 1', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: alpha(color, 0.3), color, fontWeight: 800, fontSize: '1.9rem' }}>
        {name.charAt(0)}
      </Box>
      <Typography noWrap sx={{ py: 0.7, px: 0.8, textAlign: 'center', fontSize: '0.76rem', fontWeight: 800, color: 'text.primary', borderTop: 1, borderColor: 'divider' }}>
        {name}
      </Typography>
    </Box>
  );
}

// Carta de escena del lienzo de tramas
export function SceneCard({ number, title, color, sx }) {
  return (
    <Box sx={{ p: 1.2, borderRadius: 2, bgcolor: 'background.paper', color: 'text.primary', border: 1, borderColor: 'divider', borderTop: `4px solid ${color}`, boxShadow: PIECE_SHADOW, ...sx }}>
      {/* En un teléfono angosto el número va sobre el título: al lado, las palabras largas se salían */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.7, minWidth: 0, [SMALL_PHONE]: { flexDirection: 'column', alignItems: 'flex-start', gap: 0.4 } }}>
        <Box component="span" sx={{ px: 0.6, borderRadius: 1, bgcolor: 'custom.sidebar', fontSize: '0.66rem', fontWeight: 700, color: 'text.secondary', flexShrink: 0 }}>#{number}</Box>
        <Typography component="span" sx={{ fontSize: { xs: '0.7rem', md: '0.8rem' }, fontWeight: 700, lineHeight: 1.25, [SMALL_PHONE]: { fontSize: '0.66rem', maxWidth: '100%', overflowWrap: 'break-word' } }}>{title}</Typography>
      </Box>
      <Box sx={{ mt: 0.9, display: 'flex' }}>
        {[1, 0.7, 0.45].map((strength, index) => (
          <Box key={strength} sx={{ width: 16, height: 16, borderRadius: '50%', border: '2px solid', borderColor: 'background.paper', bgcolor: alpha(color, strength), ml: index ? -0.6 : 0 }} />
        ))}
      </Box>
    </Box>
  );
}
