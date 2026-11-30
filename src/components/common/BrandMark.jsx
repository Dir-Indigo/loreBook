import React from 'react';
import { Box } from '@mui/material';

/**
 * Isotipo de Novelian ("N marcapáginas"): la inicial en crema sobre cobre, con el trazo derecho
 * convertido en cinta de lectura. Sus colores son fijos: la marca no cambia con el tema.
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
        borderRadius: '22%', // el mismo redondeo del dibujo, para que la sombra lo siga
        ...sx,
      }}
    >
      <Box component="svg" viewBox="0 0 32 32" focusable="false" sx={{ width: '100%', height: '100%' }}>
        <rect width="32" height="32" rx="7" fill="#9c4f24" />
        <path d="M7 6h5.6L21 17.6V26h-1.2L12 15.2V26H7Z" fill="#fff6ec" />
        <path d="M20 4.5h5V28l-2.5-2.7L20 28Z" fill="#f2c9a8" />
      </Box>
    </Box>
  );
}

/** Nombre de la marca. */
export function BrandName() {
  return <>Novelian</>;
}
