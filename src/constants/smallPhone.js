/**
 * Teléfonos angostos (360–400 px, como el Galaxy S10). Desde 412 px (Note 9 y similares)
 * hay sitio de sobra y no se compacta nada.
 */
export const SMALL_PHONE_QUERY = '(max-width: 409.95px)';

// La misma condición como clave de `sx`
export const SMALL_PHONE = `@media ${SMALL_PHONE_QUERY}`;
