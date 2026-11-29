/**
 * Estilos de los árboles de la barra lateral (personajes y tramas): una lista plana, sin cajas.
 * Una línea fina separa las carpetas principales; la sangría y el aire muestran qué hay dentro de cada una.
 */

export const treeSectionSx = (level) => ({
  flexShrink: 0, // en una lista larga las secciones no se aplastan
  ...(level === 0 ? { py: 1, borderTop: 1, borderColor: 'divider' } : { mb: 1.2 }),
});

// Fila de una carpeta o tablero
export const treeHeaderSx = (active) => ({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  gap: 0.8,
  pl: 0.4,
  pr: 0.8,
  minHeight: 34,
  borderRadius: 1.5,
  cursor: 'pointer',
  bgcolor: active ? 'action.selected' : 'transparent',
  transition: 'background-color 0.15s ease',
  '&:hover': { bgcolor: active ? 'action.selected' : 'action.hover' },
});

// Icono de carpeta, en el color de la carpeta
export const treeIconSx = (level, color) => ({
  fontSize: level === 0 ? 20 : 18,
  flexShrink: 0,
  color,
});

export const treeTitleSx = (level) => ({
  flexGrow: 1,
  minWidth: 0,
  fontSize: level === 0 ? '0.86rem' : '0.81rem',
  fontWeight: level === 0 ? 800 : 700,
  color: 'text.primary',
  lineHeight: 1.3,
});

export const treeCountSx = {
  fontSize: '0.72rem',
  fontWeight: 700,
  color: 'text.secondary',
  flexShrink: 0,
};

// Contenido de una carpeta: queda claramente metido bajo su nombre
export const treeBodySx = { pl: 4.5, pt: 0.8 };

export const treeRowSx = {
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  gap: 1,
  px: 0.8,
  minHeight: 34,
  borderRadius: 1.5,
  transition: 'background-color 0.12s ease',
  '&:hover': { bgcolor: 'action.hover' },
};

/**
 * Acciones que aparecen encima de la información de la derecha, sin quitarle sitio al nombre.
 * En pantallas táctiles no hay cursor: ocupan su propio hueco y la información sigue visible.
 */
export const revealActionsSx = (actions, meta) => ({
  [`& .${actions}`]: {
    position: 'absolute',
    right: 6,
    top: '50%',
    transform: 'translateY(-50%)',
    display: 'flex',
    opacity: 0,
    pointerEvents: 'none',
    transition: 'opacity 0.15s',
  },
  [`&:hover .${actions}, & .${actions}:focus-within`]: { opacity: 1, pointerEvents: 'auto' },
  [`&:hover .${meta}`]: { visibility: 'hidden' },
  '@media (hover: none)': {
    [`& .${actions}`]: { position: 'static', transform: 'none', pointerEvents: 'auto' },
    [`&:hover .${meta}`]: { visibility: 'visible' },
  },
});

export const treeInlineInputSx = {
  display: 'flex',
  alignItems: 'center',
  gap: 0.8,
  flexShrink: 0,
  my: 0.5,
  px: 1.2,
  py: 0.8,
  borderRadius: 2,
  bgcolor: 'background.paper',
  border: '1px solid',
  borderColor: 'primary.main',
};
