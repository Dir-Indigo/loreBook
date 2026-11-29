import { eventRepository } from '../repositories/eventRepository';
import { APP_CONFIG } from '../constants/constants';

// Lo que una copia devuelve al restaurarla; la posición, el tablero y los cables no se tocan
const RESTORABLE_FIELDS = ['title', 'summary', 'details', 'importance_level', 'color_tag'];

export const eventService = {
  getTree: async (storyId) => {
    const { data, error } = await eventRepository.getTree(storyId);
    if (error) throw error;
    return data;
  },
  getAll: async (storyId, boardId, includeVersions = false) => {
    const { data, error } = await eventRepository.getAll(storyId, boardId, includeVersions);
    if (error) throw error;
    return data;
  },
  getById: async (eventId, includeVersions = false) => {
    const { data, error } = await eventRepository.getById(eventId, includeVersions);
    if (error) throw error;
    return data;
  },
  create: async (eventData, characterIds, boardId) => {
    const payload = boardId ? { ...eventData, board_id: boardId } : eventData;
    const { data: newEvent, error: eventErr } = await eventRepository.create(payload);
    if (eventErr) throw eventErr;
    const normalizedCharacterIds = Array.isArray(characterIds)
      ? characterIds.map((charId) => (typeof charId === 'object' ? charId.id : charId)).filter(Boolean)
      : [];
    if (normalizedCharacterIds.length > 0) {
        const { error: characterLinkError } = await eventRepository.createEventCharacterLink(
          normalizedCharacterIds.map((charId) => ({ event_id: newEvent.id, character_id: charId }))
        );
        if (characterLinkError) throw characterLinkError;
    }
    await eventRepository.createVersion({ event_id: newEvent.id, version_number: 1, snapshot_data: { ...newEvent, characterIds: normalizedCharacterIds }, note: 'Versión inicial' });
    return newEvent;
  },
  update: async (id, data, characterIds, createBackup, backupNote) => {
    if (createBackup) {
      // La copia guarda el estado anterior. Si falla, el guardado continúa para no perder lo escrito
      try {
        await eventService.createBackup(id, backupNote);
      } catch (backupError) {
        console.warn('[eventService] No se pudo crear la copia previa:', backupError);
      }
    }
    const { data: updated, error } = await eventRepository.update(id, data);
    if (error) throw error;
    if (characterIds) {
        const normalizedCharacterIds = characterIds
          .map((charId) => (typeof charId === 'object' ? charId.id : charId))
          .filter(Boolean);
        const { error: deleteLinksError } = await eventRepository.deleteEventCharacters(id);
        if (deleteLinksError) throw deleteLinksError;
        if (normalizedCharacterIds.length > 0) {
          const { error: characterLinkError } = await eventRepository.createEventCharacterLink(
            normalizedCharacterIds.map((charId) => ({ event_id: id, character_id: charId }))
          );
          if (characterLinkError) throw characterLinkError;
        }
    }
    return updated;
  },
  delete: async (id) => {
    const { error } = await eventRepository.delete(id);
    if (error) throw error;
    return true;
  },
  savePosition: async (id, pos) => {
    const { data, error } = await eventRepository.savePosition(id, pos);
    if (error) throw error;
    return data;
  },
  getVersions: async (eventId) => {
    const { data, error } = await eventRepository.getVersions(eventId);
    if (error) throw error;
    return data;
  },
  createBackup: async (eventId, note) => {
    const { data: event, error: eventError } = await eventRepository.getById(eventId);
    if (eventError) throw eventError;
    const { data: versions, error: versionsError } = await eventRepository.getVersions(eventId);
    if (versionsError) throw versionsError;

    const { event_characters: links, ...fields } = event;
    const characterIds = (links || []).map((link) => link.character?.id).filter(Boolean);
    const { data: version, error } = await eventRepository.createVersion({
      event_id: eventId,
      version_number: (versions?.[0]?.version_number || 0) + 1,
      snapshot_data: { ...fields, characterIds },
      note: note?.trim() || 'Guardada a mano',
    });
    if (error) throw error;

    // Conserva solo las copias más recientes: se eliminan las antiguas después de crear la nueva,
    // para no perder nada si la creación falla
    const keepOld = Math.max(0, APP_CONFIG.MAX_EVENT_VERSIONS - 1);
    const staleIds = (versions || []).slice(keepOld).map((v) => v.id);
    if (staleIds.length > 0) {
      const { error: pruneError } = await eventRepository.deleteVersions(staleIds);
      if (pruneError) console.warn('[eventService] No se pudieron eliminar copias antiguas:', pruneError);
    }
    return version;
  },
  restoreVersion: async (versionId) => {
    const { data: version, error } = await eventRepository.getVersionById(versionId);
    if (error) throw error;
    const snapshot = version?.snapshot_data || {};
    if (!snapshot.title) throw new Error('La copia no tiene datos para restaurar');

    const content = {};
    RESTORABLE_FIELDS.forEach((key) => {
      if (snapshot[key] !== undefined) content[key] = snapshot[key];
    });

    // Solo se vuelven a vincular los personajes que todavía existen
    let characterIds;
    if (Array.isArray(snapshot.characterIds)) {
      characterIds = [];
      if (snapshot.characterIds.length > 0) {
        const { data: existing, error: charactersError } = await eventRepository.getExistingCharacterIds(snapshot.characterIds);
        if (charactersError) throw charactersError;
        characterIds = (existing || []).map((character) => character.id);
      }
    }

    const updated = await eventService.update(version.event_id, content, characterIds, false);
    return { ...updated, characterIds };
  },
  getConnections: async (storyId) => {
    const { data, error } = await eventRepository.getEventConnections(storyId);
    if (error) throw error;
    return data;
  },
  createConnection: async (storyId, sourceId, targetId) => {
    const { data, error } = await eventRepository.createConnection({ story_id: storyId, source_event_id: sourceId, target_event_id: targetId });
    if (error) throw error;
    return data;
  },
  deleteConnectionByNodes: async (storyId, sourceId, targetId) => {
    const { error } = await eventRepository.deleteConnectionByNodes(storyId, sourceId, targetId);
    if (error) throw error;
    return true;
  }
};
