import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from '../utils/supabaseClient';
import { ApiService } from '../utils/ApiService';
import { useNotify } from './FeedbackContext';
import { useTranslations } from 'next-intl';

const AuthContext = createContext({
  user: null,
  profile: null,
  isSuperAdmin: false,
  isSuspended: false,
  profileResolved: false,
  loading: true,
  signInWithPassword: async () => {},
  signUp: async () => {},
  signOut: async () => {},
  refreshProfile: async () => {},
});

const EMAIL_IN_USE_MESSAGE = 'Ese correo ya está en uso. Inicia sesión con él o regístrate con otro.';
// El código permite mostrar cada error en el idioma de la persona
const authError = (code, message) => Object.assign(new Error(message), { code });
const isAuthError = (error) =>
  error?.status === 401 ||
  error?.code === 'PGRST301' ||
  /jwt|token.*expired|invalid claim/i.test(error?.message || '');

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileFailedFor, setProfileFailedFor] = useState(null); // cuenta cuyo perfil no se pudo leer
  const notify = useNotify();
  const notifyRef = useRef(notify);
  notifyRef.current = notify;
  const t = useTranslations('auth');
  const translateRef = useRef(t);
  translateRef.current = t;
  const manualSignOutRef = useRef(false); // distingue cierre voluntario de sesión expirada
  const hadSessionRef = useRef(false);
  const currentProfileIdRef = useRef(null); // ID cuyo perfil ya se cargó
  const profileRef = useRef(null); // último perfil, para que fetchProfile no dependa del estado
  profileRef.current = profile;

  const fetchProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      setProfileFailedFor(null);
      currentProfileIdRef.current = null;
      return null;
    }
    // Evitar peticiones HTTP duplicadas para el mismo usuario
    if (currentProfileIdRef.current === userId) {
      return profileRef.current;
    }
    currentProfileIdRef.current = userId;
    const queryProfile = () => supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

    let { data, error } = await queryProfile();
    let authFailed = false;
    if (error && isAuthError(error)) {
      const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
      if (!refreshError && refreshData?.session?.user) {
        ({ data, error } = await queryProfile());
        authFailed = Boolean(error && isAuthError(error));
      } else if (!refreshError || !refreshError.status || refreshError.status >= 400) {
        authFailed = refreshError?.name !== 'AuthRetryableFetchError';
      }
    }

    if (!error && data) {
      setProfileFailedFor(null);
      setProfile(data);
      return data;
    }

    currentProfileIdRef.current = null; // Resetear en caso de fallo
    if (authFailed) {
      await supabase.auth.signOut({ scope: 'local' });
      return null;
    }
    setProfileFailedFor(userId);
    return null;
  }, []);

  useEffect(() => {
    let mounted = true;

    async function initSession() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (mounted) {
          if (session?.user) {
            hadSessionRef.current = true;
            setUser(session.user);
            await fetchProfile(session.user.id);
          } else {
            setUser(null);
            setProfile(null);
          }
        }
      } catch (e) {
        console.error('Error initializing auth session:', e);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initSession();

    // IMPORTANTE: este callback corre dentro del lock interno de Supabase. Hacer `await` de otra
    // llamada de supabase aquí (p. ej. el perfil) puede bloquear la renovación del token y dejar
    // las consultas siguientes con un token vencido (401). Por eso el trabajo async se difiere.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        hadSessionRef.current = true;
        setUser(session.user);
        if (currentProfileIdRef.current !== session.user.id) {
          setTimeout(() => {
            if (mounted) fetchProfile(session.user.id);
          }, 0);
        }
      } else {
        if (event === 'SIGNED_OUT' && hadSessionRef.current && !manualSignOutRef.current) {
          notifyRef.current?.warning?.(translateRef.current('sessionExpired'));
        }
        hadSessionRef.current = false;
        manualSignOutRef.current = false;
        setUser(null);
        setProfile(null);
        setProfileFailedFor(null);
        currentProfileIdRef.current = null;
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, [fetchProfile]);

  const signInWithPassword = useCallback(async (email, password) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      if (data?.user) {
        setUser(data.user);
        await fetchProfile(data.user.id);
      }
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    } finally {
      setLoading(false);
    }
  }, [fetchProfile]);

  const signUp = useCallback(async (email, password, fullName, role = 'writer') => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            role: role,
          },
        },
      });
      if (error) {
        const alreadyUsed =
          ['user_already_exists', 'email_exists'].includes(error.code) || /already (been )?registered/i.test(error.message || '');
        throw alreadyUsed ? authError('email_in_use', EMAIL_IN_USE_MESSAGE) : error;
      }
      // Con la confirmación por correo activa, Supabase no da error si el correo ya existe:
      // responde con un usuario sin identidades
      if (data?.user?.identities?.length === 0) throw authError('email_in_use', EMAIL_IN_USE_MESSAGE);

      // Ensure a persistent session exists in localStorage across tabs
      if (!data?.session) {
        const loginRes = await supabase.auth.signInWithPassword({ email, password });
        if (!loginRes.error && loginRes.data?.user) {
          setUser(loginRes.data.user);
          await fetchProfile(loginRes.data.user.id);
          return { data: loginRes.data, error: null };
        }
        // Sin sesión no se da a nadie por conectado: todas sus peticiones saldrían como anónimas
        const pendingConfirmation =
          loginRes.error?.code === 'email_not_confirmed' || /not confirmed/i.test(loginRes.error?.message || '');
        throw pendingConfirmation
          ? authError('email_not_confirmed', 'Confirma tu cuenta desde el correo que te enviamos y después inicia sesión.')
          : authError('session_not_started', 'La cuenta se registró, pero no se pudo iniciar la sesión. Prueba a entrar desde «Iniciar Sesión».');
      }

      if (data?.user) {
        setUser(data.user);
        await fetchProfile(data.user.id);
      }
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    } finally {
      setLoading(false);
    }
  }, [fetchProfile]);

  const signOut = useCallback(async () => {
    setLoading(true);
    manualSignOutRef.current = true;
    try {
      await supabase.auth.signOut();
      setUser(null);
      setProfile(null);
    } catch (error) {
      console.error('Error signing out:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user?.id) {
      return await fetchProfile(user.id);
    }
    return null;
  }, [user?.id, fetchProfile]);

  const isSuperAdmin = profile?.role === 'superadmin';
  // Ya se sabe el rol: no hay sesión, llegó el perfil o falló su lectura
  const profileResolved = !user || profile?.id === user.id || profileFailedFor === user.id;
  const isSuspended = Boolean(profile?.suspended_at);

  const value = useMemo(() => ({
    user,
    profile,
    isSuperAdmin,
    isSuspended,
    profileResolved,
    loading,
    signInWithPassword,
    signUp,
    signOut,
    refreshProfile,
  }), [user, profile, isSuperAdmin, isSuspended, profileResolved, loading, signInWithPassword, signUp, signOut, refreshProfile]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
