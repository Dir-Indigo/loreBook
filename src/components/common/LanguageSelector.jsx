import React from 'react';
import { useRouter } from 'next/router';
import { Box, Button } from '@mui/material';
import { useTranslations } from 'next-intl';
import { LANGUAGES } from '../../i18n/config';
import { useChangeLanguage } from '../../i18n/language';

// Posición fija en la esquina inferior izquierda de la pantalla
const CORNER_SX = { position: 'fixed', left: 16, bottom: 16, zIndex: 20, boxShadow: 1 };

/** Selector de idioma. Con `compact` muestra las siglas; con `corner` queda en la esquina inferior izquierda. */
export default function LanguageSelector({ compact = false, corner = false, sx }) {
  const { locale } = useRouter();
  const changeLanguage = useChangeLanguage();
  const t = useTranslations('language');

  return (
    <Box
      role="group"
      aria-label={t('label')}
      sx={{ display: 'inline-flex', flexShrink: 0, gap: 0.25, p: '3px', height: 36, borderRadius: 2, border: 1, borderColor: 'divider', bgcolor: 'background.paper', ...(corner && CORNER_SX), ...sx }}
    >
      {LANGUAGES.map((language) => {
        const active = locale === language.locale;
        return (
          <Button
            key={language.locale}
            color="inherit"
            lang={language.locale}
            title={language.label}
            aria-pressed={active}
            onClick={() => changeLanguage(language.locale)}
            sx={{
              minWidth: 0,
              py: 0,
              px: compact ? 1 : 1.6,
              borderRadius: 1.5,
              textTransform: 'none',
              fontSize: '0.78rem',
              fontWeight: 700,
              color: active ? 'primary.contrastText' : 'text.secondary',
              bgcolor: active ? 'primary.main' : 'transparent',
              '&:hover': { bgcolor: active ? 'primary.main' : 'action.hover' },
            }}
          >
            {compact ? language.short : language.label}
          </Button>
        );
      })}
    </Box>
  );
}
