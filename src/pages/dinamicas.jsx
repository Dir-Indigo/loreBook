import React, { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../context/AuthContext';
import DynamicsHub from '../modules/dynamics/DynamicsHub';

export default function DynamicsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  // Misma protección que el espacio de trabajo
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    }
  }, [user, authLoading, router]);

  return <DynamicsHub ready={!authLoading && Boolean(user)} />;
}
