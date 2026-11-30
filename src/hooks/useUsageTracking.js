import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../context/AuthContext';
import { useWorkspaceView, WORKSPACE_VIEW_KEYS } from '../context/WorkspaceViewContext';
import { usageRepository } from '../repositories/usageRepository';

const VIEW_SECTIONS = {
  [WORKSPACE_VIEW_KEYS.IDEAS]: 'ideas',
  [WORKSPACE_VIEW_KEYS.CHARACTERS]: 'characters',
  [WORKSPACE_VIEW_KEYS.EVENTS]: 'plots',
  [WORKSPACE_VIEW_KEYS.MANUSCRIPT]: 'chapters',
};
// Estar menos de esto en una sección no cuenta como usarla
const MIN_STAY_MS = 3000;
// Una vez por sección y día mientras la página siga abierta
const alreadySent = new Set();

const sectionOf = (pathname, view) => {
  if (pathname === '/dashboard') return VIEW_SECTIONS[view] || null;
  if (pathname.startsWith('/characters')) return 'characters';
  if (pathname === '/dinamicas') return 'dynamics';
  if (pathname === '/help') return 'help';
  return null;
};

/** Registra qué secciones usa cada cuenta, para las métricas de la administración. */
export function useUsageTracking() {
  const { pathname } = useRouter();
  const { activeView } = useWorkspaceView();
  const { user } = useAuth();
  const userId = user?.id;
  const section = sectionOf(pathname, activeView);

  useEffect(() => {
    if (!userId || !section) return undefined;
    const key = `${userId}:${new Date().toDateString()}:${section}`;
    if (alreadySent.has(key)) return undefined;
    const timer = setTimeout(() => {
      alreadySent.add(key);
      // Si falla no se avisa: no afecta a lo que la persona está haciendo
      usageRepository.track(section).then(() => {}, () => {});
    }, MIN_STAY_MS);
    return () => clearTimeout(timer);
  }, [userId, section]);
}
