import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import { darken, useTheme } from '@mui/material/styles';
import { AppBar, Toolbar, Typography, Box, IconButton, Menu, MenuItem, Chip, Tooltip, Divider, ListItemIcon, ListItemText } from '@mui/material';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import LogoutIcon from '@mui/icons-material/Logout';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { useTranslations } from 'next-intl';
import { useAuth } from '../../context/AuthContext';
import BrandMark, { BrandName } from '../common/BrandMark';
import LanguageSelector from '../common/LanguageSelector';
import AdminSidebar from './AdminSidebar';

// Se descarga solo la primera vez que se abre
const PreferencesModal = dynamic(() => import('../preferences/PreferencesModal'), { ssr: false });

/**
 * Estructura de la administración, separada de la del escritor: sin historias, barras laterales,
 * lienzo ni buscador. Solo preferencias y cierre de sesión.
 */
export default function AdminLayout({ children }) {
  const router = useRouter();
  const t = useTranslations('navbar');
  const { topbar } = useTheme().palette.custom;
  const { user, profile, isSuperAdmin, signOut } = useAuth();

  const [userAnchorEl, setUserAnchorEl] = useState(null);
  // `null` hasta la primera apertura; así el menú no se descarga si nunca se usa
  const [preferencesOpen, setPreferencesOpen] = useState(null);

  const handleOpenPreferences = () => {
    setUserAnchorEl(null);
    setPreferencesOpen(true);
  };

  const handleSignOut = async () => {
    setUserAnchorEl(null);
    await signOut();
    router.push('/login');
  };

  // Sin permiso no se dibuja la estructura: la página redirige a quien no es SuperAdmin
  if (!isSuperAdmin) {
    return <Box sx={{ height: '100dvh' }}>{children}</Box>;
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100dvh', overflow: 'hidden' }}>
      <AppBar
        position="static"
        elevation={0}
        sx={{
          bgcolor: topbar ? topbar.bg : (theme) => darken(theme.palette.custom.sidebar, theme.palette.mode === 'dark' ? 0.3 : 0.07),
          color: topbar ? topbar.text : 'text.primary',
          boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
        }}
      >
        <Toolbar variant="dense" sx={{ minHeight: 52, px: { xs: 1, sm: 2 }, gap: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, flexGrow: 1, minWidth: 0, userSelect: 'none' }}>
            <BrandMark size={32} />
            <Typography variant="subtitle1" noWrap sx={{ fontWeight: 700, letterSpacing: '-0.01em' }}>
              <BrandName />
            </Typography>
          </Box>

          <Tooltip title={t('preferences')}>
            <IconButton
              onClick={handleOpenPreferences}
              size="small"
              color="inherit"
              aria-label={t('preferences')}
              aria-haspopup="dialog"
              sx={{ border: 1, borderColor: topbar ? topbar.border : 'divider', borderRadius: 1.5, p: 0.8 }}
            >
              <SettingsOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Chip
            avatar={<AccountCircleIcon fontSize="small" />}
            label="SuperAdmin"
            size="small"
            color="secondary"
            onClick={(event) => setUserAnchorEl(event.currentTarget)}
            sx={{
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.75rem',
              height: 28,
              ...(topbar && {
                color: topbar.bg,
                bgcolor: topbar.secondary,
                '& .MuiChip-avatar': { color: topbar.bg },
                '&:hover': { bgcolor: topbar.secondary },
              }),
            }}
          />
        </Toolbar>
      </AppBar>

      <Menu
        anchorEl={userAnchorEl}
        open={Boolean(userAnchorEl)}
        onClose={() => setUserAnchorEl(null)}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        PaperProps={{ sx: { minWidth: 220, borderRadius: 2, p: 0.5 } }}
      >
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
            {profile?.full_name || t('user')}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
            {user?.email}
          </Typography>
        </Box>
        <Divider sx={{ my: 0.5 }} />
        <MenuItem onClick={handleOpenPreferences}>
          <ListItemIcon>
            <SettingsOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary={t('preferences')} />
        </MenuItem>
        <MenuItem onClick={handleSignOut} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'inherit' }}>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary={t('signOut')} />
        </MenuItem>
      </Menu>

      <Box sx={{ flexGrow: 1, minHeight: 0, display: 'flex', flexDirection: { xs: 'column', md: 'row' } }}>
        <AdminSidebar />
        <Box component="main" sx={{ flexGrow: 1, minWidth: 0, minHeight: 0 }}>
          {children}
        </Box>
      </Box>

      <LanguageSelector compact corner />

      {preferencesOpen !== null && (
        <PreferencesModal open={preferencesOpen} onClose={() => setPreferencesOpen(false)} showStartView={false} />
      )}
    </Box>
  );
}
