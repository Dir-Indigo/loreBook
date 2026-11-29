/**
 * Retrato de personaje: cuadrado de esquinas redondeadas con borde de su color,
 * igual que en la ficha de lectura.
 */
import { alpha } from '@mui/material/styles';

// En porcentaje para que la forma sea la misma en todos los tamaños
export const CHARACTER_AVATAR_RADIUS = '30%';

export const characterAvatarSx = (color, borderWidth = 2) => ({
  borderRadius: CHARACTER_AVATAR_RADIUS,
  border: `${borderWidth}px solid`,
  borderColor: color ? alpha(color, 0.6) : 'divider',
});
