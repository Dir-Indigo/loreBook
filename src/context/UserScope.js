import React, { useEffect, useLayoutEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { announcePreferencesSynced } from '../utils/preferences';
import { adoptAccountStorage } from '../utils/accountStorage';

// En el servidor no hay navegador que preparar
const useBrowserLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Al cerrar sesión o cambiar de cuenta vuelve a montar todo lo que está dentro: así nada de lo que
 * había en memoria (historias, personajes, tramas, capítulos, paneles abiertos…) pasa a la sesión siguiente.
 * Los ajustes guardados en el navegador también cambian con la cuenta.
 */
export default function UserScope({ children }) {
  const { user } = useAuth();
  const userId = user?.id || null;
  const [scope, setScope] = useState({ userId, session: 0 });

  // Iniciar sesión desde cero no reinicia nada; salir de una cuenta o pasar a otra, sí.
  // Se ajusta durante el render para que nada llegue a dibujarse con los datos anteriores.
  if (scope.userId !== userId) {
    setScope({ userId, session: scope.userId ? scope.session + 1 : scope.session });
  }

  // Si entra una cuenta distinta a la última, se ponen sus ajustes antes de que se vea la pantalla
  useBrowserLayoutEffect(() => {
    if (!userId || !adoptAccountStorage(userId)) return;
    announcePreferencesSynced(); // el tema y la fuente viven fuera de aquí y vuelven a leerse
    setScope((current) => ({ ...current, session: current.session + 1 }));
  }, [userId]);

  return <React.Fragment key={scope.session}>{children}</React.Fragment>;
}
