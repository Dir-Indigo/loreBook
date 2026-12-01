import React, { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../../context/AuthContext';
import CustomLoading from '../common/CustomLoading';
import SuspendedScreen from '../account/SuspendedScreen';
import AdminLayout from './AdminLayout';

// Páginas que se ven igual con cualquier cuenta
const PUBLIC_PAGES = ['/', '/login', '/404'];

/**
 * Separa la administración del espacio de escritura. `children` es la aplicación del escritor y solo se
 * monta cuando corresponde, así que en la administración no se cargan historias ni nada de ese lado.
 * Una cuenta SuperAdmin que intente entrar al espacio de escritura vuelve a /admin.
 */
export default function AccountGate({ adminPage, children }) {
  const router = useRouter();
  const { user, isSuperAdmin, isSuspended, loading, profileResolved } = useAuth();

  const isPublicPage = PUBLIC_PAGES.includes(router.pathname);
  const isAdminPage = router.pathname.startsWith('/admin');
  // Hasta saber la sesión y el rol no se dibuja ninguna de las dos partes
  const waiting = !isPublicPage && (loading || !profileResolved);
  const mustSignIn = !isPublicPage && !loading && !user;
  const mustLeave = !isPublicPage && !isAdminPage && !waiting && !mustSignIn && isSuperAdmin;

  useEffect(() => {
    if (mustSignIn) router.replace('/login');
    else if (mustLeave) router.replace('/admin');
  }, [mustSignIn, mustLeave, router]);

  if (isPublicPage) return children;
  if (waiting || mustSignIn || mustLeave) return <CustomLoading fullscreen />;
  if (isAdminPage) return <AdminLayout>{adminPage}</AdminLayout>;
  if (isSuspended) return <SuspendedScreen />;
  return children;
}
