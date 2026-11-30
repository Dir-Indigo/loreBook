import { EVENT_IMPORTANCE, normalizeImportance } from '../constants/constants';

// Los textos salen del apartado `exportDoc` de los mensajes. Las funciones reciben `i18n`:
// { t: traductor de ese apartado, label: nombres de las listas guardadas, locale: idioma elegido }
const CHAPTER_STATUSES = ['draft', 'review', 'done'];
const NOTE_STATUS_SECTIONS = ['idea', 'pending', 'done', 'discarded'];

// Registros creados de forma optimista y aún sin confirmar por el servidor
const isConfirmed = (item) => !(typeof item?.id === 'string' && item.id.startsWith('temp-'));

const heading = (level, text) => `${'#'.repeat(level)} ${text}\n`;

const countWords = (text) => (text || '').trim().split(/\s+/).filter(Boolean).length;

const formatDate = (value, locale) => (
  value ? new Date(value).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) : null
);

// Cita multilínea en Markdown
const quote = (text) => text.split('\n').map((line) => `> ${line}`).join('\n');

/** personaje id -> [{ withName, type, description }] (ambos lados de cada relación) */
export const buildRelationshipsByChar = (characters = [], relationships = [], fallbackName = '') => {
  const names = new Map(characters.map((c) => [c.id, c.name]));
  const map = {};
  relationships.forEach((rel) => {
    const sourceName = names.get(rel.source_character_id) || fallbackName;
    const targetName = names.get(rel.target_character_id) || fallbackName;
    (map[rel.source_character_id] ||= []).push({ withName: targetName, type: rel.relationship_type, description: rel.description });
    (map[rel.target_character_id] ||= []).push({ withName: sourceName, type: rel.relationship_type, description: rel.description });
  });
  return map;
};

/**
 * Ficha de un personaje en Markdown. La comparten la exportación de personajes y la de la historia.
 * `level` es el nivel del título del personaje; sus secciones usan level + 1.
 */
export const renderCharacterMarkdown = (char, {
  index,
  relsByChar = {},
  include = {},
  level = 2,
  tagsById = null,
  foldersById = null,
  i18n,
}) => {
  const { t, label } = i18n;
  const { bio = true, psychology = true, relationships = true, notes = true } = include;
  const attr = char.attributes || {};
  const charRels = relsByChar[char.id] || [];
  const sub = level + 1;

  let doc = heading(level, `${index}. ${char.name}`);
  doc += `- **${t('role')}:** ${char.role_archetype ? label('role', char.role_archetype) : t('noRole')}\n`;
  doc += `- **${t('scope')}:** ${char.is_global ? t('scopeGlobal') : t('scopeLocal')}\n`;

  if (foldersById && char.folder_id && foldersById.get(char.folder_id)) {
    doc += `- **${t('folder')}:** ${label('folder', foldersById.get(char.folder_id))}\n`;
  }
  if (tagsById && Array.isArray(char.custom_tag_ids) && char.custom_tag_ids.length > 0) {
    const names = char.custom_tag_ids.map((id) => tagsById.get(id)).filter(Boolean);
    if (names.length) doc += `- **${t('tags')}:** ${names.join(', ')}\n`;
  }

  if (bio && char.biography) {
    doc += `\n${heading(sub, t('biography'))}${char.biography}\n`;
  }

  if (psychology && (attr.goal || attr.conflict || attr.strengths || attr.flaws)) {
    doc += `\n${heading(sub, t('psychology'))}`;
    if (attr.goal) doc += `- **${t('goal')}:** ${attr.goal}\n`;
    if (attr.conflict) doc += `- **${t('conflict')}:** ${attr.conflict}\n`;
    if (attr.strengths) doc += `- **${t('strengths')}:** ${attr.strengths}\n`;
    if (attr.flaws) doc += `- **${t('flaws')}:** ${attr.flaws}\n`;
  }

  if (relationships && charRels.length > 0) {
    doc += `\n${heading(sub, t('relationships'))}`;
    charRels.forEach((rel) => {
      doc += `- **${label('relationship', rel.type)}** ${t('with')} *${rel.withName}*${rel.description ? `: ${rel.description}` : ''}\n`;
    });
  }

  if (notes && attr.notes) {
    doc += `\n${heading(sub, t('notes'))}${quote(attr.notes)}\n`;
  }

  return doc;
};

const buildStorySheet = ({ story, characters, boards, events, notes, chapters, totalWords, i18n }) => {
  const { t, locale } = i18n;
  let doc = heading(2, t('sheet'));
  if (story?.universe?.title) doc += `- **${t('universe')}:** ${story.universe.title}\n`;
  if (story?.genre) doc += `- **${t('genre')}:** ${story.genre}\n`;
  const created = formatDate(story?.created_at, locale);
  const updated = formatDate(story?.updated_at, locale);
  if (created) doc += `- **${t('created')}:** ${created}\n`;
  if (updated) doc += `- **${t('updated')}:** ${updated}\n`;
  const counts = t('counts', {
    characters: characters.length,
    boards: boards.length,
    events: events.length,
    ideas: notes.length,
    chapters: chapters.length,
    words: totalWords.toLocaleString(locale),
  });
  doc += `- **${t('contents')}:** ${counts}\n`;

  doc += `\n${heading(3, t('synopsis'))}${story?.synopsis || `*${t('noSynopsis')}*`}\n`;
  return doc;
};

const buildCharactersSection = ({ characters, relationships, folders, tags, include, i18n }) => {
  const { t } = i18n;
  let doc = heading(2, t('characters'));
  if (!characters.length) return `${doc}\n*${t('noCharacters')}*\n`;

  const relsByChar = buildRelationshipsByChar(characters, relationships, t('character'));
  const tagsById = new Map(tags.map((tag) => [tag.id, tag.name]));
  const foldersById = new Map(folders.map((f) => [f.id, f.name]));

  doc += '\n';
  characters.forEach((char, i) => {
    doc += `${renderCharacterMarkdown(char, { index: i + 1, relsByChar, include, level: 3, tagsById, foldersById, i18n })}\n`;
  });
  return doc;
};

const buildStructureSection = ({ boards, events, connections, i18n }) => {
  const { t, label } = i18n;
  let doc = heading(2, t('structure'));
  if (!events.length) return `${doc}\n*${t('noEvents')}*\n`;

  const importanceValues = new Set(EVENT_IMPORTANCE.map((i) => i.value));
  const eventsById = new Map(events.map((e) => [e.id, e]));
  const sortedBoards = [...boards].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  const boardsById = new Map(boards.map((b) => [b.id, b]));

  const groups = sortedBoards.map((board) => ({ board, items: events.filter((e) => e.board_id === board.id) }));
  const orphans = events.filter((e) => !e.board_id || !boardsById.has(e.board_id));
  if (orphans.length) groups.push({ board: { id: null, name: t('noBoard') }, items: orphans });

  groups.filter((g) => g.items.length > 0).forEach(({ board, items }) => {
    const parent = board.parent_board_id ? boardsById.get(board.parent_board_id) : null;
    const inside = parent ? ` ${t('inside', { name: label('board', parent.name) })}` : '';
    doc += `\n${heading(3, `${t('board', { name: label('board', board.name) })}${inside}`)}`;

    [...items].sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)).forEach((event, i) => {
      doc += `\n${heading(4, `${i + 1}. ${event.title || t('untitledEvent')}`)}`;
      if (event.importance_level) {
        const importance = normalizeImportance(event.importance_level);
        doc += `- **${t('importance')}:** ${importanceValues.has(importance) ? t(`importanceLevels.${importance}`) : event.importance_level}\n`;
      }

      const people = (event.event_characters || []).map((ec) => ec.character?.name).filter(Boolean);
      if (people.length) doc += `- **${t('characters')}:** ${people.join(', ')}\n`;

      const from = connections.filter((c) => c.target_event_id === event.id).map((c) => eventsById.get(c.source_event_id)?.title).filter(Boolean);
      const to = connections.filter((c) => c.source_event_id === event.id).map((c) => eventsById.get(c.target_event_id)?.title).filter(Boolean);
      if (from.length) doc += `- **${t('comesFrom')}:** ${from.join(', ')}\n`;
      if (to.length) doc += `- **${t('leadsTo')}:** ${to.join(', ')}\n`;

      if (event.summary) doc += `\n${event.summary}\n`;
      if (event.details) doc += `\n${event.details}\n`;
    });
  });
  return doc;
};

const buildIdeasSection = ({ notes, i18n }) => {
  const { t } = i18n;
  let doc = heading(2, t('ideas'));
  if (!notes.length) return `${doc}\n*${t('noIdeas')}*\n`;

  NOTE_STATUS_SECTIONS.forEach((key) => {
    const items = notes.filter((n) => (n.status || 'idea') === key);
    if (!items.length) return;
    doc += `\n${heading(3, `${t(`ideaGroups.${key}`)} (${items.length})`)}`;
    items.forEach((note) => {
      const [first, ...rest] = (note.content || '').split('\n');
      doc += `- ${note.is_pinned ? '📌 ' : ''}${first}${rest.length ? `\n${rest.map((l) => `  ${l}`).join('\n')}` : ''}\n`;
    });
  });
  return doc;
};

const buildManuscriptSection = ({ chapters, totalWords, i18n }) => {
  const { t, locale } = i18n;
  let doc = heading(2, t('manuscript'));
  if (!chapters.length) return `${doc}\n*${t('noChapters')}*\n`;

  doc += `*${t('manuscriptTotals', { chapters: chapters.length, words: totalWords.toLocaleString(locale) })}*\n`;
  chapters.forEach((chapter, i) => {
    doc += `\n${heading(3, t('chapterHeading', { number: i + 1, title: chapter.title || t('untitled') }))}`;
    const status = CHAPTER_STATUSES.includes(chapter.status) ? chapter.status : 'draft';
    doc += `*${t(`chapterStatuses.${status}`)} · ${t('words', { words: countWords(chapter.content).toLocaleString(locale) })}*\n`;
    if (chapter.summary) doc += `\n${quote(chapter.summary)}\n`;
    doc += `\n${chapter.content?.trim() || `*${t('emptyChapter')}*`}\n`;
  });
  return doc;
};

/**
 * Documento Markdown con toda la información de una historia.
 * `include` activa/desactiva secciones: { sheet, characters, structure, ideas, manuscript }
 * y los campos de personaje: { bio, psychology, relationships, notes }.
 */
export const buildStoryMarkdown = ({
  story,
  characters = [],
  relationships = [],
  folders = [],
  tags = [],
  boards = [],
  events = [],
  connections = [],
  notes = [],
  chapters = [],
  include = {},
  i18n,
}) => {
  const data = {
    story,
    characters: characters.filter(isConfirmed),
    relationships: relationships.filter(isConfirmed),
    folders: folders.filter(isConfirmed),
    tags: tags.filter(isConfirmed),
    boards: boards.filter(isConfirmed),
    events: events.filter(isConfirmed),
    connections: connections.filter(isConfirmed),
    notes: notes.filter(isConfirmed),
    chapters: [...chapters].filter(isConfirmed).sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)),
    include,
    i18n,
  };
  data.totalWords = data.chapters.reduce((sum, c) => sum + countWords(c.content), 0);

  const { t, locale } = i18n;
  const sections = [];
  sections.push(`# ${(story?.title || t('story')).toUpperCase()}\n*${t('exportedWith')} · ${formatDate(new Date(), locale)}*\n`);

  const { sheet = true, characters: withCharacters = true, structure = true, ideas = true, manuscript = true } = include;
  if (sheet) sections.push(buildStorySheet(data));
  if (withCharacters) sections.push(buildCharactersSection(data));
  if (structure) sections.push(buildStructureSection(data));
  if (ideas) sections.push(buildIdeasSection(data));
  if (manuscript) sections.push(buildManuscriptSection(data));

  return sections.join('\n---\n\n').trimEnd() + '\n';
};
