import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { Box, useMediaQuery, useTheme } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useAuth } from '../../context/AuthContext';
import { useUserSettings } from '../../context/UserSettingsContext';
import { useStory } from '../../context/StoryContext';
import { useWorkspaceData } from '../../context/WorkspaceContext';
import { useQuickNotes } from '../../context/QuickNotesContext';
import { useWorkspaceView } from '../../context/WorkspaceViewContext';
import { useSidebarDetail, DETAIL_VIEWS } from '../../context/SidebarDetailContext';
import { useConfirm } from '../../context/FeedbackContext';
import { useStoryGuide } from '../../hooks/useStoryGuide';
import { useGoToView } from '../../hooks/useGoToView';
import { TOUR_STEPS } from './tourSteps';
import { useTargetRect } from './useTargetRect';
import TourCard from './TourCard';
import { useTranslations } from 'next-intl';

const TOUR_KEY = 'app_tour'; // marca en user_settings.onboarding
const NEW_ACCOUNT_MS = 14 * 24 * 60 * 60 * 1000;
const ADVANCE_AFTER_MS = 1800;
const ADVANCE_WITH_HINT_MS = 4000; // deja tiempo para leer que lo creado se puede editar
const progressKey = (userId) => `lorebook_app_tour_${userId}`;

const readProgress = (userId) => {
  try {
    return JSON.parse(localStorage.getItem(progressKey(userId)) || 'null');
  } catch (e) {
    return null;
  }
};

const writeProgress = (userId, progress) => {
  try {
    localStorage.setItem(progressKey(userId), JSON.stringify(progress));
  } catch (e) {
    /* almacenamiento no disponible */
  }
};

// Los dos primeros y el último no cuentan como «paso» en la numeración
const NUMBERED = TOUR_STEPS.filter((step) => step.kind !== 'welcome' && step.kind !== 'end');

/**
 * Recorrido inicial: aparece solo para cuentas nuevas y puede repetirse desde Preferencias.
 * Señala cada zona, espera a que la persona haga las acciones y recuerda por dónde iba.
 */
export default function AppTour({ startRequest = 0, onOpenStorySelector }) {
  const t = useTranslations('tour');
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user } = useAuth();
  const { ready, onboarding, markOnboarding } = useUserSettings();
  const { markGuideSeen } = useStoryGuide();
  const { stories, activeStoryId, storiesLoading } = useStory();
  const { characters, allEvents, dataLoading, settledStoryId } = useWorkspaceData();
  const { notes, notesLoading } = useQuickNotes();
  const { activeView } = useWorkspaceView();
  const { isOpen: isPanelOpen, openDetail, closeDetail } = useSidebarDetail();
  const goToView = useGoToView();
  const confirm = useConfirm();

  const [stepId, setStepId] = useState(null);
  // Cómo estaba todo al entrar en el paso, para saber qué se ha hecho desde entonces
  const [entry, setEntry] = useState(null);
  const [completedId, setCompletedId] = useState(null);
  const [asking, setAsking] = useState(false);
  const autoCheckedRef = useRef(null);

  const stepIndex = TOUR_STEPS.findIndex((item) => item.id === stepId);
  const step = user && stepIndex >= 0 ? TOUR_STEPS[stepIndex] : null;

  const data = {
    activeStoryId,
    activeView,
    onDashboard: router.pathname === '/dashboard',
    isPanelOpen,
    isMobile,
    notes,
    characters,
    events: allEvents,
  };
  // Mientras llegan datos no se compara nada: lo que carga no es algo recién creado
  const loading = storiesLoading || notesLoading || dataLoading || Boolean(activeStoryId && settledStoryId !== activeStoryId);

  const begin = useCallback((id) => {
    setEntry(null);
    setCompletedId(null);
    setStepId(id);
    if (user) writeProgress(user.id, { status: 'active', step: id });
  }, [user]);

  const finish = useCallback((status) => {
    setStepId(null);
    if (!user) return;
    writeProgress(user.id, { status });
    markOnboarding(TOUR_KEY);
  }, [user, markOnboarding]);

  // Inicio automático: cuentas nuevas (o sin historias) que aún no lo vieron; o continuar donde quedó
  useEffect(() => {
    if (!user || !ready || storiesLoading || router.pathname !== '/dashboard') return;
    if (autoCheckedRef.current === user.id) return;
    autoCheckedRef.current = user.id;
    if (onboarding[TOUR_KEY]) return;
    const saved = readProgress(user.id);
    if (saved?.status === 'active' && TOUR_STEPS.some((item) => item.id === saved.step)) {
      begin(saved.step);
      return;
    }
    if (saved) return;
    const isNewAccount = Date.now() - new Date(user.created_at).getTime() < NEW_ACCOUNT_MS;
    if (stories.length === 0 || isNewAccount) {
      markGuideSeen(); // no se solapa con la guía del selector de historias
      begin(TOUR_STEPS[0].id);
    }
  }, [user, ready, storiesLoading, stories.length, onboarding, router.pathname, begin, markGuideSeen]);

  // Petición manual desde Preferencias
  const handledRequestRef = useRef(0);
  useEffect(() => {
    if (!startRequest || handledRequestRef.current === startRequest) return;
    handledRequestRef.current = startRequest;
    markGuideSeen();
    begin(TOUR_STEPS[0].id);
  }, [startRequest, begin, markGuideSeen]);

  // Foto de partida del paso (se rehace si cambia la historia)
  useEffect(() => {
    if (!step || loading) return;
    if (entry?.id === step.id && entry.storyId === activeStoryId) return;
    const start = step.baseline ? step.baseline(data) : null;
    // Las acciones que ya estaban logradas al llegar se muestran como hechas, sin avanzar solas
    const already = step.kind === 'action' && !step.baseline && step.done(data, start);
    setEntry({ id: step.id, storyId: activeStoryId, start, already });
    // Los datos del paso se leen en el momento de entrar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step?.id, loading, activeStoryId]);

  const entered = Boolean(step && entry?.id === step.id);
  const reached = entered && !entry.already && !loading && step.kind === 'action' && step.done(data, entry.start);

  useEffect(() => {
    if (reached) setCompletedId(step.id);
  }, [reached, step?.id]);

  const done = Boolean(step && completedId === step.id);

  const goNext = useCallback(() => {
    if (!step) return;
    step.leave?.({ closePanel: closeDetail }, { isMobile });
    const next = TOUR_STEPS[stepIndex + 1];
    if (next) begin(next.id);
    else finish('done');
  }, [step, stepIndex, closeDetail, isMobile, begin, finish]);

  // Tras lograr una acción se pasa solo al siguiente paso, dejando ver la confirmación
  const goNextRef = useRef(goNext);
  goNextRef.current = goNext;
  useEffect(() => {
    if (!done || asking) return undefined;
    const timer = setTimeout(() => goNextRef.current(), step?.editHint ? ADVANCE_WITH_HINT_MS : ADVANCE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [done, asking, step?.editHint]);

  const ask = async (options) => {
    setAsking(true);
    const accepted = await confirm(options);
    setAsking(false);
    return accepted;
  };

  const exit = async () => {
    if (step?.kind === 'end') {
      finish('done');
      return;
    }
    const accepted = await ask({
      title: step?.kind === 'welcome' ? t('askSkip') : t('askExit'),
      description: t('askExitText'),
      confirmText: step?.kind === 'welcome' ? t('skip') : t('leave'),
      cancelText: t('keepGoing'),
    });
    if (accepted) finish('dismissed');
  };

  const skipStep = async () => {
    const accepted = await ask({
      title: t('askSkipStep'),
      description: t(step.skipWarning),
      confirmText: t('skipStepConfirm'),
      cancelText: t('backToStep'),
    });
    if (accepted) goNextRef.current();
  };

  const target = typeof step?.target === 'function' ? step.target(data) : step?.target;
  const { rect, hasOverlay } = useTargetRect(target, Boolean(step) && !asking);

  if (!step || asking) return null;

  const api = {
    goToView,
    openStories: onOpenStorySelector,
    openPanel: () => openDetail(DETAIL_VIEWS.NOTES),
  };
  const assistAvailable = step.assist && (!step.assist.when || step.assist.when(data));
  const missingStory = step.needsStory && !activeStoryId;
  const assist = missingStory
    ? { label: t('common.openStories'), run: onOpenStorySelector }
    : assistAvailable
    ? { label: t(step.assist.label), run: () => step.assist.run(api) }
    : null;
  const status = step.kind !== 'action' ? null : entry?.already && entered ? 'already' : done ? 'done' : 'waiting';
  // En los pasos de acción no se oscurece la pantalla: hay que poder usarla entera
  const dim = step.kind !== 'action';
  // Los textos de cada paso se traducen aquí; lo que no tiene texto se deja como está
  const translated = (key) => (key ? t(key) : key);
  const shownStep = {
    ...step,
    title: translated(step.title),
    doneText: translated(step.doneText),
    alreadyText: translated(step.alreadyText),
    editHint: translated(step.editHint),
  };

  return (
    <>
      {step.kind === 'welcome' && (
        <Box sx={{ position: 'fixed', inset: 0, zIndex: 1250, bgcolor: 'rgba(43,30,18,0.5)', animation: 'soft-fade-in 300ms ease-out' }} />
      )}
      {rect && step.kind !== 'welcome' && (
        <Box
          aria-hidden
          sx={{
            position: 'fixed',
            zIndex: 1250,
            top: rect.top - 4,
            left: rect.left - 4,
            width: rect.width + 8,
            height: rect.height + 8,
            borderRadius: 2,
            pointerEvents: 'none',
            border: '3px solid',
            borderColor: 'primary.main',
            transition: 'top 320ms ease, left 320ms ease, width 320ms ease, height 320ms ease',
            boxShadow: (t) => (dim && !hasOverlay
              ? '0 0 0 200vmax rgba(43,30,18,0.42)'
              : `0 0 0 5px ${alpha(t.palette.primary.main, 0.28)}`),
            '@keyframes tour-pulse': {
              '0%, 100%': { outline: '2px solid transparent', outlineOffset: '2px' },
              '50%': { outline: '2px solid currentColor', outlineOffset: '7px' },
            },
            color: 'primary.main',
            animation: !dim && !done ? 'tour-pulse 1.6s ease-in-out infinite' : 'none',
          }}
        />
      )}
      <TourCard
        step={shownStep}
        body={t(typeof step.body === 'function' ? step.body(data) : step.body)}
        position={NUMBERED.indexOf(step) + 1 || NUMBERED.length}
        total={NUMBERED.length}
        rect={rect}
        isMobile={isMobile}
        hasOverlay={hasOverlay}
        status={status}
        note={missingStory ? t('needStory') : null}
        assist={assist}
        onNext={goNext}
        onSkipStep={skipStep}
        onExit={exit}
      />
    </>
  );
}
