/**
 * Idiomas de la aplicación. El español es el original y no lleva prefijo en la dirección; el inglés
 * vive en /en. La lista debe coincidir con `i18n` de next.config.js.
 */
import es from './messages/es.json';
import en from './messages/en.json';

export const DEFAULT_LOCALE = 'es';

export const LANGUAGES = [
  { locale: 'es', short: 'ES', label: 'Español' },
  { locale: 'en', short: 'EN', label: 'English' },
];

export const MESSAGES = { es, en };

export const isSupportedLocale = (locale) => LANGUAGES.some((item) => item.locale === locale);

// Quita el prefijo de idioma de una ruta tomada de la barra de direcciones («/en/dashboard» → «/dashboard»)
export const stripLocale = (path = '') => {
  const prefix = LANGUAGES.find(({ locale }) => locale !== DEFAULT_LOCALE && (path === `/${locale}` || path.startsWith(`/${locale}/`)));
  return prefix ? path.slice(prefix.locale.length + 1) || '/' : path;
};
