/**
 * Elección de idioma: lo elegido por la persona manda y viaja con su cuenta; sin elección, se respeta
 * el idioma del navegador.
 */
import { useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { DEFAULT_LOCALE, isSupportedLocale } from './config';
import { savePreference, onPreferencesSynced, SYNCED_PREFERENCES } from '../utils/preferences';

const readSavedLanguage = () => {
  try {
    const saved = localStorage.getItem(SYNCED_PREFERENCES.language);
    return isSupportedLocale(saved) ? saved : null;
  } catch (e) {
    return null;
  }
};

// El primero de los idiomas del navegador que la aplicación conoce
const prefersEnglish = () => {
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language || ''];
  const known = languages.find((language) => /^(es|en)\b/i.test(language));
  return Boolean(known) && known.toLowerCase().startsWith('en');
};

// Next lee esta cookie al entrar por la dirección principal
const rememberInCookie = (locale) => {
  document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=31536000; SameSite=Lax`;
};

const showIn = (router, locale) => {
  const { pathname, query, asPath } = router;
  router.replace({ pathname, query }, asPath, { locale, scroll: false });
};

export function useChangeLanguage() {
  const router = useRouter();
  return useCallback((locale) => {
    if (!isSupportedLocale(locale)) return;
    savePreference(SYNCED_PREFERENCES.language, locale);
    rememberInCookie(locale);
    if (locale !== router.locale) showIn(router, locale);
  }, [router]);
}

/** Lleva la página al idioma que corresponde al entrar y cuando llegan las preferencias de la cuenta. */
export function LanguageSync() {
  const router = useRouter();
  const routerRef = useRef(router);
  routerRef.current = router;

  useEffect(() => {
    if (!router.isReady) return undefined;
    const apply = () => {
      const current = routerRef.current.locale;
      const saved = readSavedLanguage();
      // Sin elección propia solo se cambia la dirección sin prefijo: «/en» ya es una petición clara
      const wanted = saved || (current === DEFAULT_LOCALE && prefersEnglish() ? 'en' : null);
      if (saved) rememberInCookie(saved);
      if (wanted && wanted !== current) showIn(routerRef.current, wanted);
    };
    apply();
    return onPreferencesSynced(apply);
  }, [router.isReady]);

  return null;
}
