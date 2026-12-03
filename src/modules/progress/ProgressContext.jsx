import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/FeedbackContext';
import { ApiService } from '../../utils/ApiService';
import { SYNCED_PREFERENCES, savePreference, onPreferencesSynced } from '../../utils/preferences';
import { DEFAULT_DAILY_GOAL, MAX_DAILY_GOAL, dayKey } from './model';
import { useTranslations } from 'next-intl';

const GOAL_KEY = SYNCED_PREFERENCES.progress_daily_goal;
const clampGoal = (value) => Math.min(MAX_DAILY_GOAL, Math.max(1, Math.round(Number(value)) || DEFAULT_DAILY_GOAL));
const readGoal = () => {
  try {
    return clampGoal(localStorage.getItem(GOAL_KEY));
  } catch (e) {
    return DEFAULT_DAILY_GOAL;
  }
};

const ProgressContext = createContext(null);

/**
 * Progreso de la cuenta, compartido por la caja del Taller y el apartado Progreso. Cada cambio se ve al
 * instante y se guarda en orden; si el servidor no lo acepta, se avisa y se vuelve a leer lo guardado.
 */
export function ProgressProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id || null;
  const notify = useNotify();
  const t = useTranslations('progress');
  const [goals, setGoals] = useState([]);
  const [days, setDays] = useState({}); // 'AAAA-MM-DD' → avances
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'failed'
  const [dailyGoal, setDailyGoalState] = useState(DEFAULT_DAILY_GOAL);
  const queueRef = useRef(Promise.resolve());

  const load = useCallback(async () => {
    if (!userId) return;
    const [goalsResult, daysResult] = await Promise.all([
      ApiService.progress.getGoals(userId),
      ApiService.progress.getDays(userId),
    ]);
    if (goalsResult.error || daysResult.error) {
      // Lo que ya se veía no se borra por un fallo al refrescar
      setStatus((current) => (current === 'ready' ? current : 'failed'));
      return;
    }
    setGoals(goalsResult.data || []);
    setDays(Object.fromEntries((daysResult.data || []).map((row) => [row.day, row.advances])));
    setStatus('ready');
  }, [userId]);

  useEffect(() => {
    setStatus('loading');
    load();
  }, [load]);

  // Al volver a la pestaña puede haber cambiado el día o haber avances hechos en otro equipo
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      queueRef.current = queueRef.current.then(load).catch(() => {});
    };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [load]);

  useEffect(() => {
    setDailyGoalState(readGoal());
    return onPreferencesSynced(() => setDailyGoalState(readGoal()));
  }, []);

  const setDailyGoal = useCallback((value) => {
    const next = clampGoal(value);
    setDailyGoalState(next);
    savePreference(GOAL_KEY, String(next));
  }, []);

  const enqueue = useCallback((task) => {
    queueRef.current = queueRef.current.then(async () => {
      const { error } = await task();
      if (!error) return;
      notify.error(t('saveFailed'));
      await load();
    }).catch(() => notify.error(t('saveFailed')));
  }, [load, notify, t]);

  const add = useCallback(async (data) => {
    const result = await ApiService.progress.create(data);
    if (result.error || !result.data) {
      notify.error(t('saveFailed'));
      return false;
    }
    setGoals((current) => [result.data, ...current]);
    return true;
  }, [notify, t]);

  const update = useCallback((id, patch) => {
    setGoals((current) => current.map((goal) => (goal.id === id ? { ...goal, ...patch } : goal)));
    enqueue(() => ApiService.progress.update(id, patch));
  }, [enqueue]);

  const remove = useCallback((id) => {
    setGoals((current) => current.filter((goal) => goal.id !== id));
    enqueue(() => ApiService.progress.delete(id));
  }, [enqueue]);

  /** Suma (1) o quita (-1) un avance. */
  const advance = useCallback((goal, delta) => {
    const done = Math.min(goal.total, Math.max(0, goal.done + delta));
    if (done === goal.done) return;
    const today = dayKey();
    setGoals((current) => current.map((item) => (item.id === goal.id ? { ...item, done, updated_at: new Date().toISOString() } : item)));
    setDays((current) => ({ ...current, [today]: Math.max(0, (current[today] || 0) + delta) }));
    if (done === goal.total) notify.success(t('completed', { name: goal.name }));
    enqueue(() => ApiService.progress.advance(goal.id, delta, today));
  }, [enqueue, notify, t]);

  const value = useMemo(
    () => ({ goals, days, status, dailyGoal, setDailyGoal, add, update, remove, advance, reload: load }),
    [goals, days, status, dailyGoal, setDailyGoal, add, update, remove, advance, load]
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export const useProgress = () => useContext(ProgressContext);
