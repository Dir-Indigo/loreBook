import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useTranslations } from 'next-intl';
import LanguageSelector from '../components/common/LanguageSelector';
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
  const t = useTranslations('login');
  return (
    <Box onClick={onClick} sx={{ display: 'flex', alignItems: 'center', gap: 1.4, cursor: 'pointer', userSelect: 'none' }}>
      <BrandMark size={40} />
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontWeight: 800, fontSize: '1.15rem', lineHeight: 1.25 }}>
          <BrandName />
        </Typography>
        <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', lineHeight: 1.35 }}>
          {t('tagline')}
        </Typography>
      </Box>
    </Box>
  );
}

// Lado derecho en escritorio: un tablero con piezas como las del estudio
function BoardShowcase({ onHome }) {
  const t = useTranslations('login');
  const tMock = useTranslations('landing.mock');
  return (
    <Box sx={{ display: { xs: 'none', md: 'flex' }, flexDirection: 'column', gap: 4, p: { md: 4, lg: 5 }, borderLeft: 1, borderColor: 'divider', ...corkBoardSx }}>
      <Box sx={{ ...boardLabelSx, mx: 0, px: 2, py: 1.4 }}>
        <BrandHeader onClick={onHome} />
      </Box>

      <Box aria-hidden sx={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3.5, alignItems: 'start', width: '100%', maxWidth: 470, animation: 'rise-in 520ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5 }}>
            <SceneCard number={1} title={tMock('scenes.firstDay')} color="#a06c9c" />
            <NoteSheet tag={tMock('tagIdea')} tilt={-1.2}>{t('notes.letter')}</NoteSheet>
            <SceneCard number={2} title={tMock('scenes.oath')} color="#8d5c58" sx={{ '@media (max-height: 720px)': { display: 'none' } }} />
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, pt: 4 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
              <PortraitCard name="Mara" color="#b4533c" />
              <PortraitCard name="Kael" color="#7356a8" />
            </Box>
            <NoteSheet tag={tMock('tagPending')} dot="#ed6c02" color="#fde8d8" tilt={1}>{t('notes.ending')}</NoteSheet>
          </Box>
        </Box>
      </Box>

      <Box sx={{ ...boardLabelSx, mx: 0, px: 2.2, py: 1.6, maxWidth: 440 }}>
        <Typography sx={{ fontWeight: 800, fontSize: '1.25rem', lineHeight: 1.3, letterSpacing: '-0.01em' }}>
          {t('showcaseTitle')}
        </Typography>
      </Box>
    </Box>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { user, signInWithPassword, signUp, loading: authLoading } = useAuth();
  const t = useTranslations('login');
  const tAuth = useTranslations('auth.errors');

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

  const describeError = (error, fallback) => {
    const code = error?.code || (/invalid login credentials/i.test(error?.message || '') ? 'invalid_credentials' : null);
    return code && tAuth.has(code) ? tAuth(code) : error?.message || t(fallback);
  };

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
        setErrorMsg(describeError(error, 'signInFailed'));
      } else {
        router.push('/dashboard');
      }
    } catch (err) {
      setErrorMsg(describeError(err, 'unexpected'));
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
        setErrorMsg(describeError(error, 'signUpFailed'));
      } else {
        setSuccessMsg(t('created'));
        router.push('/dashboard');
      }
    } catch (err) {
      setErrorMsg(describeError(err, 'unexpected'));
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
          aria-label={showPassword ? t('hidePassword') : t('showPassword')}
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
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', px: { xs: 2.5, sm: 4 }, pt: 3, pb: 9 }}>
        <LanguageSelector compact corner />
        {/* Margen automático: centra el formulario sin recortarlo cuando no cabe */}
        <Box sx={{ width: '100%', maxWidth: 390, my: 'auto' }}>
          <Box sx={{ display: { xs: 'block', md: 'none' }, mb: 4 }}>
            <BrandHeader onClick={() => router.push('/')} />
          </Box>

          <Typography component="h1" sx={{ fontWeight: 800, fontSize: '1.75rem', lineHeight: 1.2, letterSpacing: '-0.02em' }}>
            {isLogin ? t('welcomeBack') : t('createTitle')}
          </Typography>
          <Typography sx={{ mt: 0.8, mb: 3, color: 'text.secondary' }}>
            {isLogin ? t('welcomeBackHint') : t('createHint')}
          </Typography>

          {/* Selector segmentado entre entrar y registrarse */}
          <Tabs
            value={tabIndex}
            onChange={(e, val) => changeTab(val)}
            variant="fullWidth"
            sx={{ mb: 3, minHeight: 44, p: '4px', borderRadius: 2.5, bgcolor: 'custom.sidebar', '& .MuiTabs-indicator': { display: 'none' } }}
          >
            {[
              { id: 'signIn', label: t('tabSignIn'), Icon: LoginIcon },
              { id: 'signUp', label: t('tabSignUp'), Icon: PersonAddIcon },
            ].map(({ id, label, Icon }) => (
              <Tab
                key={id}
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
                label={t('email')}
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
                label={t('password')}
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
                {t('enter')}
              </CustomButton>
            </Box>
          ) : (
            /* Register Form */
            <Box key="register" component="form" onSubmit={handleRegister} sx={{ display: 'flex', flexDirection: 'column', gap: 2, animation: 'detail-fade-in 260ms ease-out' }}>
              <TextField
                size="medium"
                label={t('fullName')}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                fullWidth
                InputProps={{ startAdornment: fieldIcon(PersonOutlineIcon) }}
              />
              <TextField
                size="medium"
                label={t('email')}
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
                label={t('password')}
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
                {t('create')}
              </CustomButton>
            </Box>
          )}

          <Typography variant="body2" sx={{ mt: 2.5, textAlign: 'center', color: 'text.secondary' }}>
            {isLogin ? t('noAccount') : t('haveAccount')}{' '}
            <Button
              type="button"
              onClick={() => changeTab(isLogin ? 1 : 0)}
              sx={{ p: 0, minWidth: 0, verticalAlign: 'baseline', fontWeight: 700, fontSize: 'inherit', textTransform: 'none', '&:hover': { bgcolor: 'transparent', textDecoration: 'underline' } }}
            >
              {isLogin ? t('register') : t('signIn')}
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
              {t('back')}
            </Button>
          </Box>
        </Box>
      </Box>

      <BoardShowcase onHome={() => router.push('/')} />
    </Box>
  );
}
