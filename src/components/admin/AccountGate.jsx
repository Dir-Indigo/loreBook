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
  const { isSuperAdmin, isSuspended, loading, profileResolved } = useAuth();

  const isPublicPage = PUBLIC_PAGES.includes(router.pathname);
  const isAdminPage = router.pathname.startsWith('/admin');
  // Hasta saber el rol no se dibuja ninguna de las dos partes
  const waiting = !isPublicPage && (loading || !profileResolved);
  const mustLeave = !isPublicPage && !isAdminPage && !waiting && isSuperAdmin;

  useEffect(() => {
    if (mustLeave) router.replace('/admin');
  }, [mustLeave, router]);

  if (isPublicPage) return children;
  if (waiting || mustLeave) return <CustomLoading fullscreen />;
  if (isAdminPage) return <AdminLayout>{adminPage}</AdminLayout>;
  if (isSuspended) return <SuspendedScreen />;
  return children;
}
