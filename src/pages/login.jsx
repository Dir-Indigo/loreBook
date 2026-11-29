import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Box,
  Typography,
  TextField,
  // MenuItem, // Dev-only: role selector removed
  Alert,
  Tabs,
  Tab,
  Button,
  IconButton,
  InputAdornment,
} from '@mui/material';
import LoginIcon from '@mui/icons-material/Login';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useAuth } from '../context/AuthContext';
import CustomButton from '../components/common/CustomButton';
import BrandMark, { BrandName } from '../components/common/BrandMark';
import { NoteSheet, PortraitCard, SceneCard } from '../components/marketing/BoardPieces';
import { corkBoardSx, boardLabelSx } from '../constants/corkStyles';

const fieldIcon = (Icon) => (
  <InputAdornment position="start">
    <Icon sx={{ fontSize: 20, color: 'text.secondary' }} />
  </InputAdornment>
);

// Marca y descripción, tanto sobre el corcho como en el teléfono
function BrandHeader({ onClick }) {
  return (
    <Box onClick={onClick} sx={{ display: 'flex', alignItems: 'center', gap: 1.4, cursor: 'pointer', userSelect: 'none' }}>
      <BrandMark size={40} />
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontWeight: 800, fontSize: '1.15rem', lineHeight: 1.25 }}>
          <BrandName />
        </Typography>
        <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', lineHeight: 1.35 }}>
          Plataforma de Worldbuilding y Líneas de Tiempo Secuenciales
        </Typography>
      </Box>
    </Box>
  );
}

// Lado derecho en escritorio: un tablero con piezas como las del estudio
function BoardShowcase({ onHome }) {
  return (
    <Box sx={{ display: { xs: 'none', md: 'flex' }, flexDirection: 'column', gap: 4, p: { md: 4, lg: 5 }, borderLeft: 1, borderColor: 'divider', ...corkBoardSx }}>
      <Box sx={{ ...boardLabelSx, mx: 0, px: 2, py: 1.4 }}>
        <BrandHeader onClick={onHome} />
      </Box>

      <Box aria-hidden sx={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3.5, alignItems: 'start', width: '100%', maxWidth: 470, animation: 'rise-in 520ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5 }}>
            <SceneCard number={1} title="El primer día" color="#a06c9c" />
            <NoteSheet tilt={-1.2}>Mara guarda una carta que nadie más ha leído.</NoteSheet>
            <SceneCard number={2} title="Juramento de venganza" color="#8d5c58" sx={{ '@media (max-height: 720px)': { display: 'none' } }} />
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, pt: 4 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
              <PortraitCard name="Mara" color="#b4533c" />
              <PortraitCard name="Kael" color="#7356a8" />
            </Box>
            <NoteSheet tag="Pendiente" dot="#ed6c02" color="#fde8d8" tilt={1}>¿Y si Kael ya conoce el final?</NoteSheet>
          </Box>
        </Box>
      </Box>

      <Box sx={{ ...boardLabelSx, mx: 0, px: 2.2, py: 1.6, maxWidth: 440 }}>
        <Typography sx={{ fontWeight: 800, fontSize: '1.25rem', lineHeight: 1.3, letterSpacing: '-0.01em' }}>
          Planifica, construye y escribe tus historias en un solo lugar
        </Typography>
      </Box>
    </Box>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { user, signInWithPassword, signUp, loading: authLoading } = useAuth();

  const [tabIndex, setTabIndex] = useState(0); // 0: Login, 1: Register
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  // const [role, setRole] = useState('writer'); // Dev-only: superadmin role selector
  const role = 'writer'; // Always register as standard writer
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (user && !authLoading) {
      router.replace('/dashboard');
    }
  }, [user, authLoading, router]);

  const changeTab = (index) => {
    setTabIndex(index);
    setErrorMsg('');
    setSuccessMsg('');
    setShowPassword(false);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const { data, error } = await signInWithPassword(email.trim(), password);
      if (error) {
        setErrorMsg(error.message || 'Error al iniciar sesión. Verifica tus credenciales.');
      } else {
        router.push('/dashboard');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Ocurrió un error inesperado');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!email.trim() || !password) return;

    setSubmitting(true);
    try {
      const { data, error } = await signUp(
        email.trim(),
        password,
        fullName.trim() || email.split('@')[0],
        role
      );

      if (error) {
        setErrorMsg(error.message || 'Error al registrar la cuenta');
      } else {
        setSuccessMsg('¡Cuenta creada e iniciada exitosamente!');
        router.push('/dashboard');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Ocurrió un error inesperado');
    } finally {
      setSubmitting(false);
    }
  };

  const isLogin = tabIndex === 0;
  const passwordInputProps = {
    startAdornment: fieldIcon(LockOutlinedIcon),
    endAdornment: (
      <InputAdornment position="end">
        <IconButton
          size="small"
          edge="end"
          aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={showPassword}
          onClick={() => setShowPassword((value) => !value)}
        >
          {showPassword ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
        </IconButton>
      </InputAdornment>
    ),
  };

  return (
    <Box
      sx={{
        // La app bloquea el scroll del body: la página tiene el suyo para pantallas bajas
        height: '100%',
        overflowY: 'auto',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1fr 1.1fr' },
        gridAutoRows: 'minmax(100%, auto)',
        bgcolor: 'background.paper',
        color: 'text.primary',
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', px: { xs: 2.5, sm: 4 }, py: 3 }}>
        {/* Margen automático: centra el formulario sin recortarlo cuando no cabe */}
        <Box sx={{ width: '100%', maxWidth: 390, my: 'auto' }}>
          <Box sx={{ display: { xs: 'block', md: 'none' }, mb: 4 }}>
            <BrandHeader onClick={() => router.push('/')} />
          </Box>

          <Typography component="h1" sx={{ fontWeight: 800, fontSize: '1.75rem', lineHeight: 1.2, letterSpacing: '-0.02em' }}>
            {isLogin ? 'Qué bueno verte de nuevo' : 'Crea tu cuenta'}
          </Typography>
          <Typography sx={{ mt: 0.8, mb: 3, color: 'text.secondary' }}>
            {isLogin ? 'Entra para seguir construyendo tu historia.' : 'Empieza a dar forma a tu mundo.'}
          </Typography>

          {/* Selector segmentado entre entrar y registrarse */}
          <Tabs
            value={tabIndex}
            onChange={(e, val) => changeTab(val)}
            variant="fullWidth"
            sx={{ mb: 3, minHeight: 44, p: '4px', borderRadius: 2.5, bgcolor: 'custom.sidebar', '& .MuiTabs-indicator': { display: 'none' } }}
          >
            {[
              { label: 'Iniciar Sesión', Icon: LoginIcon },
              { label: 'Registrarse', Icon: PersonAddIcon },
            ].map(({ label, Icon }) => (
              <Tab
                key={label}
                icon={<Icon fontSize="small" />}
                iconPosition="start"
                label={label}
                sx={{
                  minHeight: 36,
                  py: 0,
                  borderRadius: 2,
                  fontWeight: 700,
                  textTransform: 'none',
                  color: 'text.secondary',
                  '&.Mui-selected': { bgcolor: 'background.paper', color: 'primary.main', boxShadow: '0 1px 3px rgba(40,25,10,0.18)' },
                }}
              />
            ))}
          </Tabs>

          {errorMsg && (
            <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2 }}>
              {errorMsg}
            </Alert>
          )}

          {successMsg && (
            <Alert severity="success" sx={{ mb: 2.5, borderRadius: 2 }}>
              {successMsg}
            </Alert>
          )}

          {isLogin ? (
            /* Login Form */
            <Box key="login" component="form" onSubmit={handleLogin} sx={{ display: 'flex', flexDirection: 'column', gap: 2, animation: 'detail-fade-in 260ms ease-out' }}>
              <TextField
                size="medium"
                label="Correo Electrónico"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                fullWidth
                autoComplete="email"
                autoFocus
                InputProps={{ startAdornment: fieldIcon(MailOutlineIcon) }}
              />
              <TextField
                size="medium"
                label="Contraseña"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                fullWidth
                autoComplete="current-password"
                InputProps={passwordInputProps}
              />
              <CustomButton
                type="submit"
                size="large"
                fullWidth
                loading={submitting}
                startIcon={<LoginIcon fontSize="small" />}
                sx={{ mt: 1, py: 1.3, fontWeight: 700 }}
              >
                Entrar al Estudio
              </CustomButton>
            </Box>
          ) : (
            /* Register Form */
            <Box key="register" component="form" onSubmit={handleRegister} sx={{ display: 'flex', flexDirection: 'column', gap: 2, animation: 'detail-fade-in 260ms ease-out' }}>
              <TextField
                size="medium"
                label="Nombre Completo o Seudónimo"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                fullWidth
                InputProps={{ startAdornment: fieldIcon(PersonOutlineIcon) }}
              />
              <TextField
                size="medium"
                label="Correo Electrónico"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                fullWidth
                autoComplete="email"
                InputProps={{ startAdornment: fieldIcon(MailOutlineIcon) }}
              />
              <TextField
                size="medium"
                label="Contraseña"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                fullWidth
                autoComplete="new-password"
                InputProps={passwordInputProps}
              />
              {/* Dev-only: role selector hidden in all environments
              <TextField
                select
                label="Rol Inicial en la Plataforma"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                fullWidth
              >
                <MenuItem value="writer">Escritor (Usuario Estándar)</MenuItem>
                <MenuItem value="superadmin">SuperAdmin (Administrador General)</MenuItem>
              </TextField>
              */}
              <CustomButton
                type="submit"
                size="large"
                fullWidth
                loading={submitting}
                startIcon={<PersonAddIcon fontSize="small" />}
                sx={{ mt: 1, py: 1.3, fontWeight: 700 }}
              >
                Crear Cuenta
              </CustomButton>
            </Box>
          )}

          <Typography variant="body2" sx={{ mt: 2.5, textAlign: 'center', color: 'text.secondary' }}>
            {isLogin ? '¿Aún no tienes cuenta? ' : '¿Ya tienes cuenta? '}
            <Button
              type="button"
              onClick={() => changeTab(isLogin ? 1 : 0)}
              sx={{ p: 0, minWidth: 0, verticalAlign: 'baseline', fontWeight: 700, fontSize: 'inherit', textTransform: 'none', '&:hover': { bgcolor: 'transparent', textDecoration: 'underline' } }}
            >
              {isLogin ? 'Regístrate' : 'Inicia sesión'}
            </Button>
          </Typography>

          <Box sx={{ mt: 3, pt: 2, borderTop: 1, borderColor: 'divider', textAlign: 'center' }}>
            <Button
              type="button"
              color="inherit"
              startIcon={<ArrowBackIcon fontSize="small" />}
              onClick={() => router.push('/')}
              sx={{ textTransform: 'none', fontWeight: 600, color: 'text.secondary' }}
            >
              Volver al inicio
            </Button>
          </Box>
        </Box>
      </Box>

      <BoardShowcase onHome={() => router.push('/')} />
    </Box>
  );
}
