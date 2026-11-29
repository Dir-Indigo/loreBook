import React from 'react';
import { Box, SvgIcon } from '@mui/material';

/**
 * Isotipo de Lorebook Studio ("Libro marcado"): libro abierto con marcapáginas sobre su sello.
 * Usa los colores de marca de la barra superior; los temas que no los definen usan su color principal.
 * El mismo dibujo está en public/favicon.svg y public/favicon.ico: si cambia aquí, hay que actualizar ambos.
 */
export default function BrandMark({ size = 32, sx }) {
  return (
    <Box
      aria-hidden="true"
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '23%',
        bgcolor: (t) => t.palette.custom.topbar?.accent || t.palette.primary.main,
        color: (t) => t.palette.custom.topbar?.accentText || t.palette.primary.contrastText,
        ...sx,
      }}
    >
      <SvgIcon sx={{ fontSize: Math.round(size * 0.68) }}>
        <path
          d="M3 5.5c3-1.2 6-.8 9 1.5 3-2.3 6-2.7 9-1.5V19c-3-1.2-6-.8-9 1.5C9 18.2 6 17.8 3 19Z M15 6v7l2-1.6 2 1.6V5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </SvgIcon>
    </Box>
  );
}

/** Nombre de la marca, con "Studio" en un peso más ligero. */
export function BrandName() {
  return (
    <>
      Lorebook <Box component="span" sx={{ fontWeight: 500, opacity: 0.75 }}>Studio</Box>
    </>
  );
}
