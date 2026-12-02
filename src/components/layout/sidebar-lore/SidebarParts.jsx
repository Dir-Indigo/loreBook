import React from 'react';
import { Box, Typography, ButtonBase } from '@mui/material';
import { treeRowSx } from '../../../constants/treeStyles';

// Botones cuadrados de las cabeceras y del buscador
export const TOOL_BUTTON_SX = {
  width: 34,
  height: 34,
  flexShrink: 0,
  border: 1,
  borderColor: 'divider',
  borderRadius: 2,
  bgcolor: 'background.paper',
  '&:hover': { borderColor: 'primary.main', bgcolor: 'background.paper' },
};

// Botones secundarios del pie de una pestaña
export const FOOTER_BUTTON_SX = {
  height: 32,
  fontSize: '0.74rem',
  fontWeight: 700,
  px: 0.5,
  '&:hover': { bgcolor: 'action.hover' },
};

// El pie comparte el fondo de la barra: solo una línea marca dónde termina lo que se desplaza
export const FOOTER_SX = {
  flexShrink: 0,
  px: 1,
  py: 0.8,
  display: 'flex',
  flexDirection: 'column',
  gap: 0.8,
  borderTop: 1,
  borderColor: 'divider',
};

// Cabecera de una pestaña de la barra lateral: título, resumen y acciones
export function SidebarHeader({ title, caption, children }) {
  return (
    <Box sx={{ flexShrink: 0, px: 1.6, py: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, borderBottom: 1, borderColor: 'divider' }}>
      <Box sx={{ minWidth: 0 }}>
        <Typography noWrap sx={{ fontWeight: 800, fontSize: '0.86rem', lineHeight: 1.3 }}>
          {title}
        </Typography>
        {caption && (
          <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', fontSize: '0.68rem', lineHeight: 1.3 }}>
            {caption}
          </Typography>
        )}
      </Box>
      {children && <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, flexShrink: 0 }}>{children}</Box>}
    </Box>
  );
}

/**
 * Grupo de la lista plana: un rótulo y, metido bajo él, su contenido. Una línea fina separa los grupos.
 * Dentro de un contenedor desplazable el primero no lleva línea.
 */
export function SidebarGroup({ label, children }) {
  return (
    <Box sx={{ flexShrink: 0, py: 1.4, borderTop: 1, borderColor: 'divider', '&:first-of-type': { borderTop: 0 } }}>
      {label && (
        <Typography sx={{ px: 0.8, pb: 0.8, fontSize: '0.84rem', fontWeight: 800 }}>
          {label}
        </Typography>
      )}
      <Box sx={{ pl: 2 }}>{children}</Box>
    </Box>
  );
}

// Fila de un grupo: marca, nombre (con detalle opcional) y dato a la derecha. Con `onClick` es un botón
export function SidebarRow({ marker, label, hint, value, onClick }) {
  const Row = onClick ? ButtonBase : Box;
  return (
    <Row
      onClick={onClick}
      sx={{
        ...treeRowSx,
        width: '100%',
        justifyContent: 'flex-start',
        textAlign: 'left',
        fontFamily: 'inherit',
        ...(!onClick && { '&:hover': { bgcolor: 'transparent' } }),
      }}
    >
      {marker}
      <Box component="span" sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography component="span" noWrap sx={{ display: 'block', fontSize: '0.81rem', fontWeight: 600 }}>
          {label}
        </Typography>
        {hint && (
          <Typography component="span" noWrap sx={{ display: 'block', fontSize: '0.67rem', color: 'text.secondary' }}>
            {hint}
          </Typography>
        )}
      </Box>
      {value !== undefined && (
        <Typography component="span" sx={{ fontSize: '0.8rem', fontWeight: 800, flexShrink: 0 }}>
          {value}
        </Typography>
      )}
    </Row>
  );
}
