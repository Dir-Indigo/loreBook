import React from 'react';
import { Box, LinearProgress, Typography } from '@mui/material';
import Illustration from './Illustration';

/**
 * WorkspaceSkeleton
 * Pantalla de carga de la historia: figura, título y barra de progreso centrados sobre el fondo.
 * Se anuncia como "cargando" a lectores de pantalla.
 */
export default function WorkspaceSkeleton({ storyTitle = '' }) {
  return (
    <Box
      role="status"
      aria-busy="true"
      aria-label="Cargando estudio"
      sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 3, overflow: 'hidden' }}
    >
      {/* El retraso evita un destello cuando la carga es casi instantánea */}
      <Box
        sx={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          animation: 'rise-in 420ms cubic-bezier(0.22, 1, 0.36, 1) 120ms backwards',
        }}
      >
        <Illustration name="loading" width={{ xs: 230, sm: 300 }} />
        <Typography variant="h5" noWrap sx={{ fontWeight: 800, fontSize: { xs: '1.15rem', sm: '1.4rem' }, mt: 2, maxWidth: '100%', color: 'primary.main' }}>
          {storyTitle ? `Abriendo «${storyTitle}»` : 'Preparando tu estudio'}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Ordenando escenas, personajes e ideas…
        </Typography>
        <LinearProgress aria-label="Progreso de carga" sx={{ width: '100%', maxWidth: 220, height: 4, borderRadius: 2, mt: 3 }} />
      </Box>
    </Box>
  );
}
