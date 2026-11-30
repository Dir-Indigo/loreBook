import React from 'react';
import { useRouter } from 'next/router';
import { Box, ButtonBase } from '@mui/material';
import { useTranslations } from 'next-intl';
import { ADMIN_SECTIONS, adminSectionFrom } from './sections';

/** Menú propio de la administración: columna lateral en escritorio y fila de pestañas en el teléfono. */
export default function AdminSidebar() {
  const router = useRouter();
  const t = useTranslations('admin');
  const active = adminSectionFrom(router.query);

  const open = (id) => {
    const query = id === ADMIN_SECTIONS[0].id ? {} : { section: id };
    router.push({ pathname: '/admin', query }, undefined, { shallow: true });
  };

  return (
    <Box
      component="nav"
      aria-label={t('nav.label')}
      sx={{
        flexShrink: 0,
        width: { md: 232 },
        display: 'flex',
        flexDirection: { xs: 'row', md: 'column' },
        gap: 0.75,
        p: { xs: 1, md: 1.5 },
        pt: { md: 2.5 },
        overflowX: 'auto',
        bgcolor: 'custom.sidebar',
        borderRight: { md: 1 },
        borderBottom: { xs: 1, md: 0 },
        borderColor: 'divider',
      }}
    >
      {ADMIN_SECTIONS.map(({ id, Icon }) => {
        const selected = id === active;
        return (
          <ButtonBase
            key={id}
            aria-current={selected ? 'page' : undefined}
            onClick={() => open(id)}
            sx={{
              flexShrink: 0,
              justifyContent: 'flex-start',
              gap: 1.4,
              px: 1.6,
              py: 1.1,
              borderRadius: 2,
              fontFamily: 'inherit',
              fontSize: '0.9rem',
              fontWeight: 700,
              color: selected ? 'primary.main' : 'text.secondary',
              bgcolor: selected ? 'background.paper' : 'transparent',
              '&:hover': { bgcolor: selected ? 'background.paper' : 'action.hover' },
              '&.Mui-focusVisible': { outline: '2px solid currentColor' },
            }}
          >
            <Icon sx={{ fontSize: 20 }} />
            {t(`nav.${id}`)}
          </ButtonBase>
        );
      })}
    </Box>
  );
}
