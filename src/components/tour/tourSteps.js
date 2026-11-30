import { WORKSPACE_VIEW_KEYS } from '../../context/WorkspaceViewContext';

/**
 * Pasos del recorrido inicial.
 * - `kind`: 'welcome' | 'info' (se avanza con un botón) | 'action' (espera a que la persona lo haga) | 'end'.
 * - `target`: selector del elemento señalado (normalmente `data-tour`), o una función de `data` que lo devuelve.
 * - `baseline(data)` guarda cómo estaba todo al entrar y `done(data, baseline)` dice si ya se logró.
 * - `editHint`: al crear algo, recuerda que luego se puede editar.
 * - `assist`: atajo opcional («Llévame») para quien no encuentre el sitio.
 * `data`: { activeStoryId, activeView, onDashboard, isPanelOpen, isMobile, notes, characters, events }
  * Los textos son claves del apartado `tour` de los mensajes; AppTour las traduce al mostrarlas.
 */

const idsOf = (list) => new Set(list.map((item) => item.id));
const hasNewItem = (list, known) => list.some((item) => !known.has(item.id));

const goToSection = (view, id) => ({
  id,
  kind: 'action',
  title: `steps.${id}.title`,
  body: `steps.${id}.body`,
  target: `[data-tour="tab-${view}"]`,
  done: (data) => data.onDashboard && data.activeView === view,
  alreadyText: 'common.alreadyHere',
  doneText: 'common.doneHere',
  skipWarning: 'common.skipSections',
  assist: { label: 'common.takeMe', run: (api) => api.goToView(view) },
});

// Los pasos de creación necesitan una historia y estar en la sección adecuada
const createIn = (view, config) => ({
  kind: 'action',
  needsStory: true,
  view,
  ...config,
  assist: {
    label: 'common.takeMe',
    when: (data) => !data.onDashboard || data.activeView !== view,
    run: (api) => api.goToView(view),
  },
});

export const TOUR_STEPS = [
  {
    id: 'welcome',
    kind: 'welcome',
    title: 'steps.welcome.title',
    body: 'steps.welcome.body',
  },
  {
    id: 'story',
    kind: 'action',
    title: 'steps.story.title',
    body: (data) => (data.activeStoryId ? 'steps.story.bodyActive' : 'steps.story.bodyEmpty'),
    target: '[data-tour="story"]',
    done: (data) => Boolean(data.activeStoryId),
    alreadyText: '',
    doneText: 'steps.story.done',
    editHint: 'steps.story.editHint',
    skipWarning: 'steps.story.skip',
    assist: { label: 'common.openStories', when: (data) => !data.activeStoryId, run: (api) => api.openStories() },
  },
  {
    id: 'sidebar',
    kind: 'info',
    title: 'steps.sidebar.title',
    body: (data) => (data.isMobile ? 'steps.sidebar.bodyMobile' : 'steps.sidebar.body'),
    target: '[data-tour="sidebar"]',
  },
  goToSection(WORKSPACE_VIEW_KEYS.IDEAS, 'open-ideas'),
  createIn(WORKSPACE_VIEW_KEYS.IDEAS, {
    id: 'create-idea',
    title: 'steps.create-idea.title',
    body: 'steps.create-idea.body',
    target: '[data-tour="idea-capture"]',
    baseline: (data) => ({ known: idsOf(data.notes), since: Date.now() - 60000 }),
    done: (data, start) => data.notes.some((note) => !start.known.has(note.id) && new Date(note.created_at).getTime() >= start.since),
    doneText: 'steps.create-idea.done',
    editHint: 'steps.create-idea.editHint',
    skipWarning: 'steps.create-idea.skip',
  }),
  goToSection(WORKSPACE_VIEW_KEYS.CHARACTERS, 'open-characters'),
  createIn(WORKSPACE_VIEW_KEYS.CHARACTERS, {
    id: 'create-character',
    title: 'steps.create-character.title',
    body: 'steps.create-character.body',
    target: '[data-tour="primary-action"]',
    baseline: (data) => idsOf(data.characters),
    done: (data, known) => hasNewItem(data.characters, known),
    doneText: 'steps.create-character.done',
    editHint: 'steps.create-character.editHint',
    skipWarning: 'steps.create-character.skip',
  }),
  goToSection(WORKSPACE_VIEW_KEYS.EVENTS, 'open-events'),
  createIn(WORKSPACE_VIEW_KEYS.EVENTS, {
    id: 'create-event',
    title: 'steps.create-event.title',
    body: 'steps.create-event.body',
    target: '[data-tour="primary-action"]',
    baseline: (data) => idsOf(data.events),
    done: (data, known) => hasNewItem(data.events, known),
    doneText: 'steps.create-event.done',
    editHint: 'steps.create-event.editHint',
    skipWarning: 'steps.create-event.skip',
  }),
  {
    id: 'detail-panel',
    kind: 'action',
    title: 'steps.detail-panel.title',
    // Crear un evento suele dejarlo abierto: entonces se explica, sin pedir que se abra
    body: (data) => {
      if (data.isPanelOpen) return 'steps.detail-panel.bodyOpen';
      return data.isMobile ? 'steps.detail-panel.bodyMobile' : 'steps.detail-panel.body';
    },
    // Abierto, se señala su selector de secciones: el botón de la barra lateral lo cerraría
    target: (data) => (data.isPanelOpen ? '[data-tour="panel-sections"]' : '[data-tour="open-panel"]'),
    done: (data) => data.isPanelOpen,
    alreadyText: 'steps.detail-panel.already',
    doneText: 'steps.detail-panel.done',
    skipWarning: 'steps.detail-panel.skip',
    assist: { label: 'steps.detail-panel.assist', run: (api) => api.openPanel() },
    // En el teléfono el panel tapa la pantalla: se cierra antes de seguir
    leave: (api, data) => { if (data.isMobile) api.closePanel(); },
  },
  {
    id: 'manuscript',
    kind: 'info',
    title: 'steps.manuscript.title',
    body: 'steps.manuscript.body',
    target: `[data-tour="tab-${WORKSPACE_VIEW_KEYS.MANUSCRIPT}"]`,
  },
  {
    id: 'end',
    kind: 'end',
    title: 'steps.end.title',
    body: 'steps.end.body',
    target: '[data-tour~="preferences"]',
  },
];
