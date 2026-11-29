import { WORKSPACE_VIEW_KEYS } from '../../context/WorkspaceViewContext';

/**
 * Pasos del recorrido inicial.
 * - `kind`: 'welcome' | 'info' (se avanza con un botón) | 'action' (espera a que la persona lo haga) | 'end'.
 * - `target`: selector del elemento señalado (normalmente `data-tour`), o una función de `data` que lo devuelve.
 * - `baseline(data)` guarda cómo estaba todo al entrar y `done(data, baseline)` dice si ya se logró.
 * - `editHint`: al crear algo, recuerda que luego se puede editar.
 * - `assist`: atajo opcional («Llévame») para quien no encuentre el sitio.
 * `data`: { activeStoryId, activeView, onDashboard, isPanelOpen, isMobile, notes, characters, events }
 */

const idsOf = (list) => new Set(list.map((item) => item.id));
const hasNewItem = (list, known) => list.some((item) => !known.has(item.id));

const goToSection = (view, id, title, body) => ({
  id,
  kind: 'action',
  title,
  body,
  target: `[data-tour="tab-${view}"]`,
  done: (data) => data.onDashboard && data.activeView === view,
  alreadyText: 'Ya estás en esta sección.',
  doneText: '¡Bien! Ya estás aquí.',
  skipWarning: 'No practicarás cómo moverte entre secciones.',
  assist: { label: 'Llévame', run: (api) => api.goToView(view) },
});

// Los pasos de creación necesitan una historia y estar en la sección adecuada
const createIn = (view, config) => ({
  kind: 'action',
  needsStory: true,
  view,
  ...config,
  assist: {
    label: 'Llévame',
    when: (data) => !data.onDashboard || data.activeView !== view,
    run: (api) => api.goToView(view),
  },
});

export const TOUR_STEPS = [
  {
    id: 'welcome',
    kind: 'welcome',
    title: 'Te damos la bienvenida',
    body: 'En un par de minutos recorrerás lo esencial y crearás tu primera idea, un personaje y un evento.',
  },
  {
    id: 'story',
    kind: 'action',
    title: 'Tu historia',
    body: (data) => (data.activeStoryId
      ? 'Todo vive dentro de una historia. Esta es la activa: púlsala para cambiar o crear otra.'
      : 'Todo vive dentro de una historia. Crea la primera para continuar.'),
    target: '[data-tour="story"]',
    done: (data) => Boolean(data.activeStoryId),
    alreadyText: '',
    doneText: '¡Historia lista!',
    editHint: 'Podrás cambiar su nombre y sus datos cuando quieras.',
    skipWarning: 'Sin una historia no podrás crear personajes ni eventos.',
    assist: { label: 'Abrir mis historias', when: (data) => !data.activeStoryId, run: (api) => api.openStories() },
  },
  {
    id: 'sidebar',
    kind: 'info',
    title: 'La estructura, a la izquierda',
    body: (data) => (data.isMobile
      ? 'Esta barra reúne ideas, personajes, tramas, capítulos y la ficha de la historia. Tócala para desplegarla.'
      : 'Aquí está la estructura de tu historia: ideas, personajes, tramas, capítulos y su ficha.'),
    target: '[data-tour="sidebar"]',
  },
  goToSection(WORKSPACE_VIEW_KEYS.IDEAS, 'open-ideas', 'La pizarra de ideas', 'Pulsa la pestaña «Ideas». Es el lugar para soltar lo que se te ocurra.'),
  createIn(WORKSPACE_VIEW_KEYS.IDEAS, {
    id: 'create-idea',
    title: 'Tu primera idea',
    body: 'Escribe cualquier cosa en el campo de captura y pulsa Enter.',
    target: '[data-tour="idea-capture"]',
    baseline: (data) => ({ known: idsOf(data.notes), since: Date.now() - 60000 }),
    done: (data, start) => data.notes.some((note) => !start.known.has(note.id) && new Date(note.created_at).getTime() >= start.since),
    doneText: '¡Idea guardada! Quedó clavada en la pizarra.',
    editHint: 'Podrás volver a editarla cuando quieras.',
    skipWarning: 'No practicarás cómo capturar ideas.',
  }),
  goToSection(WORKSPACE_VIEW_KEYS.CHARACTERS, 'open-characters', 'Tu elenco', 'Ahora pulsa la pestaña «Personajes».'),
  createIn(WORKSPACE_VIEW_KEYS.CHARACTERS, {
    id: 'create-character',
    title: 'Un personaje',
    body: 'Pulsa «Nuevo Personaje», ponle nombre en el panel y guarda.',
    target: '[data-tour="primary-action"]',
    baseline: (data) => idsOf(data.characters),
    done: (data, known) => hasNewItem(data.characters, known),
    doneText: '¡Ya forma parte de tu historia!',
    editHint: 'Podrás volver a editar su ficha cuando quieras.',
    skipWarning: 'No practicarás cómo crear un personaje.',
  }),
  goToSection(WORKSPACE_VIEW_KEYS.EVENTS, 'open-events', 'La trama', 'Pulsa la pestaña de estructura narrativa. Allí se ordena lo que pasa.'),
  createIn(WORKSPACE_VIEW_KEYS.EVENTS, {
    id: 'create-event',
    title: 'Un evento',
    body: 'Pulsa «Nueva Escena» y guarda, o haz doble clic en el lienzo.',
    target: '[data-tour="primary-action"]',
    baseline: (data) => idsOf(data.events),
    done: (data, known) => hasNewItem(data.events, known),
    doneText: '¡Tu trama ha empezado! Une eventos arrastrando sus círculos.',
    editHint: 'Podrás volver a editar el evento cuando quieras.',
    skipWarning: 'No practicarás cómo crear un evento.',
  }),
  {
    id: 'detail-panel',
    kind: 'action',
    title: 'El panel de detalles',
    // Crear un evento suele dejarlo abierto: entonces se explica, sin pedir que se abra
    body: (data) => {
      if (data.isPanelOpen) return 'Este es el panel de detalles: ideas, personajes y tramas a mano sin salir de donde estás. Aquí también se crean y editan.';
      return data.isMobile
        ? 'Ideas, personajes y tramas a mano sin cambiar de sección. Ábrelo desde la barra lateral o con el botón de abajo.'
        : 'Pulsa «Abrir panel»: ideas, personajes y tramas a mano sin salir de donde estás.';
    },
    // Abierto, se señala su selector de secciones: el botón de la barra lateral lo cerraría
    target: (data) => (data.isPanelOpen ? '[aria-label="Sección del panel"]' : '[data-tour="open-panel"]'),
    done: (data) => data.isPanelOpen,
    alreadyText: 'Ya está abierto: cambia de sección desde su parte superior.',
    doneText: '¡Eso es! Cambia de sección desde la parte superior del panel.',
    skipWarning: 'No verás el panel de detalles.',
    assist: { label: 'Abrir el panel', run: (api) => api.openPanel() },
    // En el teléfono el panel tapa la pantalla: se cierra antes de seguir
    leave: (api, data) => { if (data.isMobile) api.closePanel(); },
  },
  {
    id: 'manuscript',
    kind: 'info',
    title: 'Donde se escribe',
    body: 'En «Capítulos» redactas tu historia. Se guarda sola y puedes crear copias de seguridad.',
    target: `[data-tour="tab-${WORKSPACE_VIEW_KEYS.MANUSCRIPT}"]`,
  },
  {
    id: 'end',
    kind: 'end',
    title: '¡Listo para crear!',
    body: 'Ya conoces lo esencial. Puedes repetir este recorrido cuando quieras desde Preferencias.',
    target: '[data-tour~="preferences"]',
  },
];
