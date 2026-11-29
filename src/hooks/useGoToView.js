import { useCallback } from 'react';
import { useRouter } from 'next/router';
import { useWorkspaceView, WORKSPACE_VIEW_KEYS } from '../context/WorkspaceViewContext';

/** Lleva a una sección del espacio de trabajo desde cualquier página. */
export function useGoToView() {
  const router = useRouter();
  const { setActiveView } = useWorkspaceView();

  return useCallback((view) => {
    const onDashboard = router.pathname === '/dashboard';
    setActiveView(view);
    if (!onDashboard) {
      router.push(view === WORKSPACE_VIEW_KEYS.EVENTS ? '/dashboard' : `/dashboard?view=${view}`);
    }
  }, [router, setActiveView]);
}
