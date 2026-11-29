import { useMemo } from 'react';
import { useStory } from '../../context/StoryContext';
import { useWorkspaceData } from '../../context/WorkspaceContext';
import { useEventOrder } from '../../hooks/useEventOrder';

const clean = (value) => (typeof value === 'string' ? value.trim() : '');

// Ficha resumida: las dinámicas no necesitan saber cómo se guarda cada dato
const toProfile = (character, tagNames) => {
  const attributes = character.attributes || {};
  return {
    id: character.id,
    name: clean(character.name) || 'Sin nombre',
    role: clean(character.role_archetype),
    color: character.color_tag || null,
    avatar: character.avatar_url || '',
    biography: clean(character.biography),
    goal: clean(attributes.goal),
    conflict: clean(attributes.conflict),
    strengths: clean(attributes.strengths),
    flaws: clean(attributes.flaws),
    gender: clean(attributes.gender),
    alignment: clean(attributes.alignment),
    lifeStage: clean(attributes.life_stage),
    vitalStatus: clean(attributes.vital_status),
    tags: (character.custom_tag_ids || []).map((id) => tagNames.get(id)).filter(Boolean),
    source: character,
  };
};

/**
 * Datos de la historia activa preparados para jugar: elenco, vínculos y eventos.
 * Es la única puerta de las dinámicas a los datos y solo lee.
 */
export function useCast() {
  const { activeStory, activeStoryId } = useStory();
  const {
    characters,
    relationships,
    allEvents,
    eventConnections,
    boards,
    characterTags,
    dataLoading,
    settledStoryId,
  } = useWorkspaceData();
  const order = useEventOrder(allEvents, eventConnections);

  const data = useMemo(() => {
    const tagNames = new Map((characterTags || []).map((tag) => [tag.id, tag.name]));
    // Los mismos personajes que muestra la barra lateral
    const cast = (characters || [])
      .filter((c) => c.story_id === activeStoryId || (c.is_global && (!c.story_id || c.story_id === activeStoryId)))
      .map((c) => toProfile(c, tagNames));
    const byId = new Map(cast.map((c) => [c.id, c]));

    const bonds = (relationships || [])
      .filter((r) => byId.has(r.source_character_id) && byId.has(r.target_character_id) && r.source_character_id !== r.target_character_id)
      .map((r) => ({
        id: r.id,
        sourceId: r.source_character_id,
        targetId: r.target_character_id,
        type: clean(r.relationship_type) || 'Vínculo',
        description: clean(r.description),
      }));

    const boardNames = new Map((boards || []).map((board) => [board.id, board.name]));
    const events = (allEvents || [])
      .map((event) => ({
        id: event.id,
        title: clean(event.title) || 'Evento sin título',
        number: order.get(event.id) ?? Math.round(Number(event.order_index) || 1),
        boardName: boardNames.get(event.board_id) || '',
        characterIds: [...new Set(
          (event.event_characters || [])
            .map((link) => link.character?.id || link.character_id)
            .filter((id) => byId.has(id))
        )],
      }))
      .sort((a, b) => a.boardName.localeCompare(b.boardName) || a.number - b.number);
    const eventsById = new Map(events.map((event) => [event.id, event]));

    // Eventos enlazados en el lienzo: anteriores y siguientes
    const linked = (eventId, from, to) => (eventConnections || [])
      .filter((connection) => connection[from] === eventId)
      .map((connection) => eventsById.get(connection[to]))
      .filter(Boolean);
    events.forEach((event) => {
      event.next = linked(event.id, 'source_event_id', 'target_event_id');
      event.previous = linked(event.id, 'target_event_id', 'source_event_id');
    });

    return {
      characters: cast,
      byId,
      relationships: bonds,
      events,
      eventsById,
      relationsOf: (id) => bonds
        .filter((bond) => bond.sourceId === id || bond.targetId === id)
        .map((bond) => ({ ...bond, other: byId.get(bond.sourceId === id ? bond.targetId : bond.sourceId) })),
      relationsBetween: (a, b) => bonds.filter(
        (bond) => (bond.sourceId === a && bond.targetId === b) || (bond.sourceId === b && bond.targetId === a)
      ),
      eventsOf: (id) => events.filter((event) => event.characterIds.includes(id)),
      sharedEvents: (a, b) => events.filter((event) => event.characterIds.includes(a) && event.characterIds.includes(b)),
    };
  }, [characters, relationships, allEvents, eventConnections, boards, characterTags, activeStoryId, order]);

  return {
    ...data,
    storyId: activeStoryId,
    storyTitle: activeStory?.title || '',
    loading: Boolean(activeStoryId) && (dataLoading || settledStoryId !== activeStoryId),
  };
}
