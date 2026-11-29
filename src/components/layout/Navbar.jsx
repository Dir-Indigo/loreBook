import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import { darken, useTheme } from '@mui/material/styles';
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  IconButton,
  Menu,
  MenuItem,
  Chip,
  Tooltip,
  Divider,
  ListItemIcon,
  ListItemText,
  ButtonBase,
} from '@mui/material';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import LogoutIcon from '@mui/icons-material/Logout';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LayersIcon from '@mui/icons-material/Layers';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import RefreshIcon from '@mui/icons-material/Refresh';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import ExtensionOutlinedIcon from '@mui/icons-material/ExtensionOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import { useAuth } from '../../context/AuthContext';
import { useWorkspaceView, WORKSPACE_VIEW_KEYS } from '../../context/WorkspaceViewContext';
import CustomButton from '../common/CustomButton';
import BrandMark, { BrandName } from '../common/BrandMark';
import IconAction from '../common/IconAction';
import { rememberOrigin } from '../../modules/dynamics/navigation';

// Se descarga solo la primera vez que se abre
const PreferencesModal = dynamic(() => import('../preferences/PreferencesModal'), { ssr: false });

// Adapta los controles cuando la barra es oscura. Los menús van en un portal y no heredan estos estilos.
const darkBarSx = (bar) => ({
  '& .MuiDivider-root': { borderColor: bar.border },
  '& .MuiButton-outlined': {
    color: bar.text,
    borderColor: bar.border,
    bgcolor: 'transparent',
    '&:hover': { borderColor: bar.accent, bgcolor: bar.hover },
  },
  '& .MuiButton-containedSecondary': {
    color: bar.bg,
    bgcolor: bar.secondary,
    '&:hover': { bgcolor: bar.secondary },
  },
  '& .MuiIconButton-root': {
    color: bar.text,
    borderColor: bar.border,
    '&:hover': { bgcolor: bar.hover },
  },
  '& .MuiIconButton-root .MuiSvgIcon-colorAction': { color: bar.text },
  '& .MuiIconButton-root .MuiSvgIcon-colorPrimary': { color: bar.accent },
  '& .MuiChip-outlined': {
    color: bar.accent,
    borderColor: bar.border,
    '& .MuiChip-icon': { color: 'inherit' },
  },
  '& .MuiChip-filled.MuiChip-colorDefault': {
    color: bar.text,
    bgcolor: bar.hover,
    '& .MuiChip-avatar': { color: bar.text },
    '&:hover': { bgcolor: bar.border },
  },
  '& .MuiChip-filled.MuiChip-colorSecondary': {
    color: bar.bg,
    bgcolor: bar.secondary,
    '& .MuiChip-avatar': { color: bar.bg },
    '&:hover': { bgcolor: bar.secondary },
  },
});

// Título de la historia activa, al centro de la barra; al pulsarlo se cambia de historia
function ActiveStoryTitle({ story, onClick }) {
  return (
    <Tooltip title="Cambiar de historia">
      <ButtonBase
        data-tour="story"
        onClick={onClick}
        aria-label={story ? `Historia activa: ${story.title}. Cambiar de historia` : 'Seleccionar historia'}
        sx={{
          justifySelf: 'center',
          display: 'flex',
          alignItems: 'center',
          gap: 0.6,
          minWidth: 0,
          maxWidth: { xs: '100%', md: '30vw', lg: 520 },
          px: 1.5,
          py: 0.5,
          borderRadius: 1.5,
          fontFamily: 'inherit',
          '&:hover': { bgcolor: (t) => t.palette.custom.topbar?.hover || t.palette.action.hover },
          '&.Mui-focusVisible': { outline: '2px solid currentColor' },
        }}
      >
        <Typography
          component="span"
          noWrap
          sx={{ display: 'block', minWidth: 0, fontSize: { xs: '0.95rem', sm: '1.15rem' }, fontWeight: 700, lineHeight: 1.4 }}
        >
          {story ? story.title : 'Seleccionar historia'}
        </Typography>

        <ExpandMoreIcon sx={{ fontSize: 18, flexShrink: 0, opacity: 0.65 }} />
      </ButtonBase>
    </Tooltip>
  );
}

function Navbar({ activeStory, onOpenStorySelector, onShowStoryGuide, onStartTour, onOpenSearch }) {
  const router = useRouter();
  const { topbar } = useTheme().palette.custom;
  const { activeView, setActiveView } = useWorkspaceView();
  const { user, profile, isSuperAdmin, signOut } = useAuth();

  const [userAnchorEl, setUserAnchorEl] = useState(null);
  const [mobileMenuAnchorEl, setMobileMenuAnchorEl] = useState(null);
  // `null` hasta la primera apertura; así el menú no se descarga si nunca se usa
  const [preferencesOpen, setPreferencesOpen] = useState(null);
  const handleOpenPreferences = () => {
    setUserAnchorEl(null);
    setMobileMenuAnchorEl(null);
    setPreferencesOpen(true);
  };

  const handleOpenUserMenu = (event) => setUserAnchorEl(event.currentTarget);
  const handleCloseUserMenu = () => setUserAnchorEl(null);

  const handleOpenMobileMenu = (event) => setMobileMenuAnchorEl(event.currentTarget);
  const handleCloseMobileMenu = () => setMobileMenuAnchorEl(null);

  const handleSignOut = async () => {
    handleCloseUserMenu();
    handleCloseMobileMenu();
    await signOut();
    router.push('/login');
  };

  const isAdminPage = router.pathname.startsWith('/admin');
  const isDynamicsPage = router.pathname === '/dinamicas';
  const handleOpenDynamics = () => {
    rememberOrigin(); // para el botón «Volver» del módulo
    router.push('/dinamicas');
  };

  return (
    <AppBar
      position="static"
      elevation={0}
      sx={{
        // Más oscuro que el sidebar para jerarquizar la barra superior
        bgcolor: topbar ? topbar.bg : (t) => darken(t.palette.custom.sidebar, t.palette.mode === 'dark' ? 0.3 : 0.07),
        color: topbar ? topbar.text : 'text.primary',
        // Borde inferior un tono más oscuro + sombra suave para asentar la barra sobre el resto
        borderBottom: '1px solid',
        borderColor: topbar ? topbar.bg : (t) => darken(t.palette.custom.sidebar, t.palette.mode === 'dark' ? 0.5 : 0.2),
        boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
        zIndex: (theme) => theme.zIndex.drawer + 1,
        ...(topbar && darkBarSx(topbar)),
      }}
    >
      <Toolbar
        variant="dense"
        sx={{
          minHeight: 52,
          px: { xs: 1, sm: 2 },
          display: 'grid',
          // En escritorio las columnas laterales miden lo mismo: la historia queda en el centro real
          gridTemplateColumns: { xs: 'auto minmax(0, 1fr) auto', md: 'minmax(max-content, 1fr) auto minmax(max-content, 1fr)' },
          alignItems: 'center',
          columnGap: { xs: 1, sm: 1.5 },
        }}
      >
        <Box sx={{ justifySelf: 'start', display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 1.5 }, minWidth: 0 }}>
          {/* Brand */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.2,
              cursor: 'pointer',
              userSelect: 'none',
              flexShrink: 0,
            }}
            onClick={() => router.push('/dashboard')}
          >
            <BrandMark size={32} />
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: 700,
                letterSpacing: '-0.01em',
                display: { xs: 'none', sm: 'block' },
              }}
            >
              <BrandName />
            </Typography>
          </Box>

          {/* Universe Context */}
          {activeStory?.universe && (
            <>
              <Divider orientation="vertical" sx={{ height: 36, display: { xs: 'none', md: 'block' } }} />
              <Chip
                size="small"
                icon={<LayersIcon fontSize="inherit" />}
                label={`Universo: ${activeStory.universe.title}`}
                variant="outlined"
                sx={{
                  fontSize: '0.75rem',
                  height: 24,
                  maxWidth: { md: 200, lg: 280 },
                  borderColor: 'primary.light',
                  color: 'primary.main',
                  display: { xs: 'none', md: 'flex' },
                }}
              />
            </>
          )}
        </Box>

        <ActiveStoryTitle story={activeStory} onClick={onOpenStorySelector} />

        {/* Desktop Action Controls (sm and up) */}
        <Box sx={{ justifySelf: 'end', display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 1 }}>
          <Tooltip title="Buscar y crear rápido (Ctrl + K)">
            <IconButton
              onClick={onOpenSearch}
              size="small"
              aria-label="Buscar"
              aria-haspopup="dialog"
              sx={{ border: 1, borderColor: 'divider', borderRadius: 1.5, p: 0.8 }}
            >
              <SearchOutlinedIcon fontSize="small" color="action" />
            </IconButton>
          </Tooltip>

          {/* Módulo de dinámicas; el nombre se muestra cuando hay ancho de sobra */}
          <Tooltip title="Dinámicas creativas con tu historia">
            <CustomButton
              data-tour="dynamics"
              variant={isDynamicsPage ? 'contained' : 'outlined'}
              color="secondary"
              size="small"
              aria-label="Dinámicas"
              startIcon={<ExtensionOutlinedIcon fontSize="small" />}
              onClick={handleOpenDynamics}
              sx={{ py: 0.5, px: { xs: 1, lg: 1.5 }, minWidth: 0, '& .MuiButton-startIcon': { ml: 0, mr: { xs: 0, lg: 0.8 } } }}
            >
              <Box component="span" sx={{ display: { xs: 'none', lg: 'inline' } }}>Dinámicas</Box>
            </CustomButton>
          </Tooltip>

          {/* Admin Switcher */}
          {isSuperAdmin && (
            <Tooltip title={isAdminPage ? 'Ir al Lienzo' : 'Panel de Administración (SuperAdmin)'}>
              <CustomButton
                variant={isAdminPage ? 'contained' : 'outlined'}
                color="secondary"
                size="small"
                startIcon={isAdminPage ? <DashboardIcon fontSize="small" /> : <AdminPanelSettingsIcon fontSize="small" />}
                onClick={() => router.push(isAdminPage ? '/dashboard' : '/admin')}
                sx={{ py: 0.5, px: 1.5 }}
              >
                {isAdminPage ? 'Lienzo' : 'Admin'}
              </CustomButton>
            </Tooltip>
          )}

          <Tooltip title="Ayuda y guía de uso">
            <IconButton
              onClick={() => router.push('/help')}
              size="small"
              sx={{
                border: 1,
                borderColor: 'divider',
                borderRadius: 1.5,
                p: 0.8,
                color: router.pathname === '/help' ? 'primary.main' : 'inherit',
                bgcolor: router.pathname === '/help' ? 'action.selected' : 'transparent',
              }}
            >
              <HelpOutlineIcon fontSize="small" color={router.pathname === '/help' ? 'primary' : 'action'} />
            </IconButton>
          </Tooltip>

          <Tooltip title="Preferencias">
            <IconButton
              data-tour="preferences"
              onClick={handleOpenPreferences}
              size="small"
              aria-label="Preferencias"
              aria-haspopup="dialog"
              sx={{
                border: 1,
                borderColor: 'divider',
                borderRadius: 1.5,
                p: 0.8,
              }}
            >
              <SettingsOutlinedIcon fontSize="small" color="action" />
            </IconButton>
          </Tooltip>

          {/* User Profile / RBAC */}
          <Chip
            avatar={<AccountCircleIcon fontSize="small" />}
            label={profile?.role === 'superadmin' ? 'SuperAdmin' : 'Escritor'}
            size="small"
            color={profile?.role === 'superadmin' ? 'secondary' : 'default'}
            onClick={handleOpenUserMenu}
            sx={{
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.75rem',
              height: 28,
            }}
          />
        </Box>

        {/* Mobile Action Controls (xs only) */}
        <Box sx={{ justifySelf: 'end', display: { xs: 'flex', sm: 'none' }, alignItems: 'center', gap: 0.6 }}>
          <IconAction label="Buscar y crear rápido"
            onClick={onOpenSearch}
            size="small"
            sx={{ border: 1, borderColor: 'divider', borderRadius: 1.5, p: 0.6 }}
          >
            <SearchOutlinedIcon fontSize="small" />
          </IconAction>

          {/* Mobile Menu Dropdown */}
          {/* En el teléfono las Dinámicas y las Preferencias viven en este menú (lo señala el recorrido) */}
          <IconAction label="Abrir menú de navegación"
            data-tour="dynamics preferences"
            onClick={handleOpenMobileMenu}
            size="small"
            sx={{
              border: 1,
              borderColor: 'divider',
              borderRadius: 1.5,
              p: 0.6,
              bgcolor: Boolean(mobileMenuAnchorEl) ? 'action.selected' : 'transparent',
            }}
          >
            <MoreVertIcon fontSize="small" />
          </IconAction>
        </Box>

        {/* Mobile Dropdown Menu */}
        <Menu
          anchorEl={mobileMenuAnchorEl}
          open={Boolean(mobileMenuAnchorEl)}
          onClose={handleCloseMobileMenu}
          transformOrigin={{ horizontal: 'right', vertical: 'top' }}
          anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          PaperProps={{
            sx: { minWidth: 230, borderRadius: 2.5, p: 0.5, boxShadow: '0 8px 24px rgba(0,0,0,0.18)' },
          }}
        >
          <Box sx={{ px: 2, py: 1 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              {profile?.full_name || 'Usuario'}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
              {user?.email} ({profile?.role === 'superadmin' ? 'SuperAdmin' : 'Escritor'})
            </Typography>
          </Box>
          <Divider sx={{ my: 0.5 }} />

          <MenuItem onClick={() => { handleCloseMobileMenu(); setActiveView(WORKSPACE_VIEW_KEYS.EVENTS); if (router.pathname !== '/dashboard') router.push('/dashboard'); }} selected={activeView === WORKSPACE_VIEW_KEYS.EVENTS}>
            <ListItemIcon>
              <DashboardIcon fontSize="small" color={activeView === WORKSPACE_VIEW_KEYS.EVENTS ? 'primary' : 'inherit'} />
            </ListItemIcon>
            <ListItemText primary="Lienzo de Eventos" />
          </MenuItem>

          <MenuItem onClick={() => { handleCloseMobileMenu(); setActiveView(WORKSPACE_VIEW_KEYS.IDEAS); if (router.pathname !== '/dashboard') router.push('/dashboard'); }} selected={activeView === WORKSPACE_VIEW_KEYS.IDEAS}>
            <ListItemIcon>
              <LightbulbOutlinedIcon fontSize="small" color={activeView === WORKSPACE_VIEW_KEYS.IDEAS ? 'primary' : 'inherit'} />
            </ListItemIcon>
            <ListItemText primary="Pizarra de Ideas" />
          </MenuItem>

          {activeStory && (
            <MenuItem onClick={() => { handleCloseMobileMenu(); setActiveView(WORKSPACE_VIEW_KEYS.CHARACTERS); if (router.pathname !== '/dashboard') router.push('/dashboard'); }} selected={activeView === WORKSPACE_VIEW_KEYS.CHARACTERS}>
              <ListItemIcon>
                <PeopleOutlineIcon fontSize="small" color={activeView === WORKSPACE_VIEW_KEYS.CHARACTERS ? 'primary' : 'inherit'} />
              </ListItemIcon>
              <ListItemText primary="Personajes" />
            </MenuItem>
          )}

          <MenuItem onClick={() => { handleCloseMobileMenu(); handleOpenDynamics(); }} selected={isDynamicsPage}>
            <ListItemIcon>
              <ExtensionOutlinedIcon fontSize="small" color={isDynamicsPage ? 'primary' : 'inherit'} />
            </ListItemIcon>
            <ListItemText primary="Dinámicas" />
          </MenuItem>

          <MenuItem onClick={() => { handleCloseMobileMenu(); router.push('/help'); }} selected={router.pathname === '/help'}>
            <ListItemIcon>
              <HelpOutlineIcon fontSize="small" color={router.pathname === '/help' ? 'primary' : 'inherit'} />
            </ListItemIcon>
            <ListItemText primary="Ayuda y Guía" />
          </MenuItem>

          {isSuperAdmin && (
            <MenuItem onClick={() => { handleCloseMobileMenu(); router.push('/admin'); }} selected={router.pathname.startsWith('/admin')}>
              <ListItemIcon>
                <AdminPanelSettingsIcon fontSize="small" color="secondary" />
              </ListItemIcon>
              <ListItemText primary="Panel de Administración" />
            </MenuItem>
          )}

          <Divider sx={{ my: 0.5 }} />

          <MenuItem onClick={handleOpenPreferences}>
            <ListItemIcon>
              <SettingsOutlinedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Preferencias" />
          </MenuItem>

          <MenuItem onClick={handleSignOut} sx={{ color: 'error.main' }}>
            <ListItemIcon sx={{ color: 'inherit' }}>
              <LogoutIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Cerrar Sesión" />
          </MenuItem>
        </Menu>

        {/* Desktop User Profile Menu */}
        <Menu
          anchorEl={userAnchorEl}
          open={Boolean(userAnchorEl)}
          onClose={handleCloseUserMenu}
          transformOrigin={{ horizontal: 'right', vertical: 'top' }}
          anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          PaperProps={{
            sx: { minWidth: 220, borderRadius: 2, p: 0.5 },
          }}
        >
          <Box sx={{ px: 2, py: 1 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
              {profile?.full_name || 'Usuario'}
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
            <ListItemText primary="Preferencias" />
          </MenuItem>
          {isSuperAdmin && (
            <MenuItem onClick={() => { handleCloseUserMenu(); router.push('/admin'); }}>
              <ListItemIcon>
                <AdminPanelSettingsIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary="Panel de Administración" />
            </MenuItem>
          )}
          <MenuItem onClick={handleSignOut} sx={{ color: 'error.main' }}>
            <ListItemIcon sx={{ color: 'inherit' }}>
              <LogoutIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Cerrar Sesión" />
          </MenuItem>
        </Menu>

        {preferencesOpen !== null && (
          <PreferencesModal
            open={preferencesOpen}
            onClose={() => setPreferencesOpen(false)}
            onShowStoryGuide={onShowStoryGuide && (() => {
              setPreferencesOpen(false);
              onShowStoryGuide();
            })}
            onStartTour={onStartTour && (() => {
              setPreferencesOpen(false);
              onStartTour();
            })}
          />
        )}
      </Toolbar>
    </AppBar>
  );
}

export default React.memo(Navbar);
