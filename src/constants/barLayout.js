/**
 * Medidas compartidas por la barra de la zona de trabajo y el panel de detalles, para que sus líneas
 * horizontales coincidan, y reglas para que la barra quepa en una fila cuando el panel le quita sitio.
 */

export const TOP_ROW_HEIGHT = 53; // fila de pestañas, con su línea inferior
export const SUB_ROW_HEIGHT = 56; // barra de herramientas o cabecera de la vista, con su línea

// Anchos de la propia barra (no de la ventana) a partir de los cuales se va compactando
const FIRST = '@container (max-width: 1240px)';
const SECOND = '@container (max-width: 1010px)';
const THIRD = '@container (max-width: 720px)';

// Botón reducido a su icono
const iconOnly = {
  minWidth: 34,
  width: 34,
  px: 0,
  '& .MuiButton-startIcon': { m: 0 },
  '& .wb-label': { display: 'none' },
};

/**
 * Clases que usan las barras:
 * `wb-group` grupo de controles, `wb-lN-hide` se oculta desde el nivel N, `wb-lN-icon` botón que
 * queda en su icono, `wb-short` texto abreviado, `wb-search` buscador y `wb-truncate` texto recortable.
 */
export const subRowCompactSx = {
  '& .wb-group': { flexWrap: { md: 'nowrap' }, flexShrink: { md: 0 } },
  '& .wb-short': { display: 'none' },
  [FIRST]: {
    '& .wb-l1-hide': { display: 'none' },
    '& .wb-short': { display: 'inline' },
    '& .wb-search': { width: 180 },
  },
  [SECOND]: {
    '& .wb-l2-hide': { display: 'none' },
    '& .wb-l2-icon': iconOnly,
    '& .wb-search': { width: 150 },
  },
  [THIRD]: {
    '& .wb-l3-hide': { display: 'none' },
    '& .wb-l3-icon': iconOnly,
    '& .wb-search': { width: 130 },
    '& .wb-truncate': { maxWidth: 96 },
  },
};

// La captura de ideas necesita sitio para escribir: en una barra muy angosta pasa a dos filas
export const subRowWrapWhenNarrowSx = {
  [THIRD]: { flexWrap: 'wrap' },
};
