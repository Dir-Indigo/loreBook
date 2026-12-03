import { characterController } from '../controllers/characterController';
import { characterFolderController } from '../controllers/characterFolderController';
import { characterTagController } from '../controllers/characterTagController';
import { characterArchetypeController } from '../controllers/characterArchetypeController';
import { storyController } from '../controllers/storyController';
import { boardController } from '../controllers/boardController';
import { eventController } from '../controllers/eventController';
import { relationshipController } from '../controllers/relationshipController';
import { quickNoteController } from '../controllers/quickNoteController';
import { chapterController } from '../controllers/chapterController';
import { adminController } from '../controllers/adminController';
import { feedbackController } from '../controllers/feedbackController';
import { contentFolderController } from '../controllers/contentFolderController';
import { canvasNoteController } from '../controllers/canvasNoteController';
import { characterImageController } from '../controllers/characterImageController';
import { progressController } from '../controllers/progressController';

/**
 * ApiService Facade (RF-5.1, RF-5.2)
 * Centralizes UI access to domain-specific controllers and provides unified logging.
 */

const IS_DEV = process.env.NODE_ENV !== 'production';

// Solo en desarrollo y sin payload: el contenido (capítulos, perfiles) no debe llegar a la consola de producción
const logRequest = (action, endpoint) => {
  if (!IS_DEV) return;
  console.groupCollapsed(
    `%c[ApiService REQ] %c${action} %c${endpoint}`,
    'background: #8c6d53; color: #fff; font-weight: bold; padding: 2px 6px; border-radius: 4px;',
    'color: #0d9488; font-weight: bold;',
    'color: #6366f1;'
  );
  console.groupEnd();
};

const bridge = async (action, endpoint, controllerMethod, setLoading, ...args) => {
  logRequest(action, endpoint);
  return await controllerMethod(...args, setLoading);
};

export const ApiService = {
  // Alias directos en la raíz para compatibilidad con AuthContext y StoryContext
  getStories: (userId, setLoading) => bridge('GET_STORIES', 'public.stories', storyController.getAll, setLoading, userId),

  // Administración de la plataforma (usadas por pages/admin)
  getAllProfilesForAdmin: (setLoading) => bridge('ADMIN_GET_PROFILES', 'public.profiles', adminController.getProfiles, setLoading),
  getPlatformStats: (setLoading) => bridge('ADMIN_GET_STATS', 'public.profiles', adminController.getPlatformStats, setLoading),
  updateProfileRole: (profileId, role, setLoading) => bridge('ADMIN_UPDATE_ROLE', 'public.profiles', adminController.updateProfileRole, setLoading, profileId, role),
  getUserActivity: (setLoading) => bridge('ADMIN_GET_ACTIVITY', 'rpc.admin_user_activity', adminController.getUserActivity, setLoading),
  getAdminMetrics: (setLoading) => bridge('ADMIN_GET_METRICS', 'rpc.admin_metrics', adminController.getMetrics, setLoading),
  setUserSuspended: (profileId, suspended, setLoading) => bridge('ADMIN_SET_SUSPENDED', 'rpc.admin_set_suspended', adminController.setUserSuspended, setLoading, profileId, suspended),

  feedback: {
    getMine: (userId, setLoading) => bridge('GET_MY_FEEDBACK', 'public.feedback', feedbackController.getMine, setLoading, userId),
    send: (entry, setLoading) => bridge('SEND_FEEDBACK', 'public.feedback', feedbackController.send, setLoading, entry),
    markSeen: (setLoading) => bridge('SEEN_FEEDBACK', 'rpc.mark_feedback_seen', feedbackController.markSeen, setLoading),
    getAll: (setLoading) => bridge('ADMIN_GET_FEEDBACK', 'public.feedback', feedbackController.getAll, setLoading),
    update: (id, patch, setLoading) => bridge('ADMIN_UPDATE_FEEDBACK', 'public.feedback', feedbackController.update, setLoading, id, patch),
  },

  characters: {
    getAll: (storyId, setLoading) => bridge('GET_CHARS', 'public.characters', characterController.getAll, setLoading, storyId),
    create: (data, setLoading) => bridge('CREATE_CHAR', 'public.characters', characterController.create, setLoading, data),
    update: (id, data, setLoading) => bridge('UPDATE_CHAR', 'public.characters', characterController.update, setLoading, id, data),
    delete: (id, setLoading) => bridge('DELETE_CHAR', 'public.characters', characterController.delete, setLoading, id),
    moveToFolder: (ids, folderId, setLoading) => bridge('MOVE_CHARS_FOLDER', 'public.characters', characterController.moveToFolder, setLoading, ids, folderId),
    assignTagsBatch: (ids, options, setLoading) => bridge('ASSIGN_TAGS_BATCH', 'public.characters', characterController.assignTagsBatch, setLoading, ids, options),
    clone: (id, options, setLoading) => bridge('CLONE_CHAR', 'public.characters', characterController.clone, setLoading, id, options),
    copyAsLocal: (ids, targetStoryId, setLoading) => bridge('COPY_LOCAL_CHARS', 'public.characters', characterController.copyAsLocal, setLoading, ids, targetStoryId),
  },

  characterFolders: {
    getAll: (storyId, setLoading) => bridge('GET_CHAR_FOLDERS', 'public.character_folders', characterFolderController.getAll, setLoading, storyId),
    create: (data, setLoading) => bridge('CREATE_CHAR_FOLDER', 'public.character_folders', characterFolderController.create, setLoading, data),
    update: (id, data, setLoading) => bridge('UPDATE_CHAR_FOLDER', 'public.character_folders', characterFolderController.update, setLoading, id, data),
    delete: (id, storyId, setLoading) => bridge('DELETE_CHAR_FOLDER', 'public.character_folders', characterFolderController.delete, setLoading, id, storyId),
    ensureDefaultFolder: (storyId, setLoading) => bridge('ENSURE_DEFAULT_CHAR_FOLDER', 'public.character_folders', characterFolderController.ensureDefaultFolder, setLoading, storyId),
  },

  contentFolders: {
    getAll: (storyId, setLoading) => bridge('GET_CONTENT_FOLDERS', 'public.content_folders', contentFolderController.getAll, setLoading, storyId),
    create: (data, setLoading) => bridge('CREATE_CONTENT_FOLDER', 'public.content_folders', contentFolderController.create, setLoading, data),
    update: (id, data, setLoading) => bridge('UPDATE_CONTENT_FOLDER', 'public.content_folders', contentFolderController.update, setLoading, id, data),
    delete: (id, setLoading) => bridge('DELETE_CONTENT_FOLDER', 'public.content_folders', contentFolderController.delete, setLoading, id),
  },

  characterImages: {
    getAll: (characterId, setLoading) => bridge('GET_CHAR_IMAGES', 'public.character_images', characterImageController.getAll, setLoading, characterId),
    create: (data, setLoading) => bridge('CREATE_CHAR_IMAGE', 'public.character_images', characterImageController.create, setLoading, data),
    update: (id, data, setLoading) => bridge('UPDATE_CHAR_IMAGE', 'public.character_images', characterImageController.update, setLoading, id, data),
    delete: (id, setLoading) => bridge('DELETE_CHAR_IMAGE', 'public.character_images', characterImageController.delete, setLoading, id),
  },

  progress: {
    getGoals: (userId, setLoading) => bridge('GET_PROGRESS', 'public.progress_goals', progressController.getGoals, setLoading, userId),
    getDays: (userId, setLoading) => bridge('GET_PROGRESS_DAYS', 'public.progress_days', progressController.getDays, setLoading, userId),
    create: (data, setLoading) => bridge('CREATE_PROGRESS', 'public.progress_goals', progressController.create, setLoading, data),
    update: (id, data, setLoading) => bridge('UPDATE_PROGRESS', 'public.progress_goals', progressController.update, setLoading, id, data),
    delete: (id, setLoading) => bridge('DELETE_PROGRESS', 'public.progress_goals', progressController.delete, setLoading, id),
    advance: (id, delta, day, setLoading) => bridge('ADVANCE_PROGRESS', 'rpc.progress_advance', progressController.advance, setLoading, id, delta, day),
  },

  canvasNotes: {
    getAll: (storyId, setLoading) => bridge('GET_CANVAS_NOTES', 'public.canvas_notes', canvasNoteController.getAll, setLoading, storyId),
    create: (data, setLoading) => bridge('CREATE_CANVAS_NOTE', 'public.canvas_notes', canvasNoteController.create, setLoading, data),
    update: (id, data, setLoading) => bridge('UPDATE_CANVAS_NOTE', 'public.canvas_notes', canvasNoteController.update, setLoading, id, data),
    delete: (id, setLoading) => bridge('DELETE_CANVAS_NOTE', 'public.canvas_notes', canvasNoteController.delete, setLoading, id),
  },

  characterTags: {
    getAll: (storyId, setLoading) => bridge('GET_CHAR_TAGS', 'public.character_tags', characterTagController.getAll, setLoading, storyId),
    create: (data, setLoading) => bridge('CREATE_CHAR_TAG', 'public.character_tags', characterTagController.create, setLoading, data),
    update: (id, data, setLoading) => bridge('UPDATE_CHAR_TAG', 'public.character_tags', characterTagController.update, setLoading, id, data),
    delete: (id, setLoading) => bridge('DELETE_CHAR_TAG', 'public.character_tags', characterTagController.delete, setLoading, id),
  },

  characterArchetypes: {
    getAll: (storyId, setLoading) => bridge('GET_CHAR_ARCHETYPES', 'public.character_archetypes', characterArchetypeController.getAll, setLoading, storyId),
    create: (data, setLoading) => bridge('CREATE_CHAR_ARCHETYPE', 'public.character_archetypes', characterArchetypeController.create, setLoading, data),
    update: (id, data, setLoading) => bridge('UPDATE_CHAR_ARCHETYPE', 'public.character_archetypes', characterArchetypeController.update, setLoading, id, data),
    delete: (id, setLoading) => bridge('DELETE_CHAR_ARCHETYPE', 'public.character_archetypes', characterArchetypeController.delete, setLoading, id),
  },

  stories: {
    getAll: (userId, setLoading) => bridge('GET_STORIES', 'public.stories', storyController.getAll, setLoading, userId),
    getById: (id, setLoading) => bridge('GET_STORY', 'public.stories', storyController.getById, setLoading, id),
    create: (data, setLoading) => bridge('CREATE_STORY', 'public.stories', storyController.create, setLoading, data),
    update: (id, data, setLoading) => bridge('UPDATE_STORY', 'public.stories', storyController.update, setLoading, id, data),
    delete: (id, setLoading) => bridge('DELETE_STORY', 'public.stories', storyController.delete, setLoading, id),
  },
  boards: {
    getAll: (storyId, setLoading) => bridge('GET_BOARDS', 'public.narrative_boards', boardController.getAll, setLoading, storyId),
    create: (data, setLoading) => bridge('CREATE_BOARD', 'public.narrative_boards', boardController.create, setLoading, data),
    update: (id, data, setLoading) => bridge('UPDATE_BOARD', 'public.narrative_boards', boardController.update, setLoading, id, data),
    delete: (id, setLoading) => bridge('DELETE_BOARD', 'public.narrative_boards', boardController.delete, setLoading, id),
  },
  events: {
    getTree: (storyId, setLoading) => bridge('GET_EVENT_TREE', 'public.timeline_events', eventController.getTree, setLoading, storyId),
    getAll: (storyId, boardId, setLoading) => bridge('GET_EVENTS', 'public.timeline_events', eventController.getAll, setLoading, storyId, boardId),
    getById: (id, setLoading) => bridge('GET_EVENT', 'public.timeline_events', eventController.getById, setLoading, id),
    create: (data, chars, boardId, setLoading) => bridge('CREATE_EVENT', 'public.timeline_events', eventController.create, setLoading, data, chars, boardId),
    update: (id, data, charIds, backup, note, setLoading) => bridge('UPDATE_EVENT', 'public.timeline_events', eventController.update, setLoading, id, data, charIds, backup, note),
    delete: (id, setLoading) => bridge('DELETE_EVENT', 'public.timeline_events', eventController.delete, setLoading, id),
    savePosition: (id, pos, setLoading) => bridge('SAVE_POS', 'public.timeline_events', eventController.savePosition, setLoading, id, pos),
    getVersions: (eventId, setLoading) => bridge('GET_VERSIONS', 'public.event_versions', eventController.getVersions, setLoading, eventId),
    createBackup: (eventId, note, setLoading) => bridge('CREATE_BACKUP', 'public.event_versions', eventController.createBackup, setLoading, eventId, note),
    restoreVersion: (vId, setLoading) => bridge('RESTORE_VERSION', 'public.event_versions', eventController.restoreVersion, setLoading, vId),
    createConnection: (sId, src, tgt, setLoading) => bridge('CREATE_CONN', 'public.event_connections', eventController.createConnection, setLoading, sId, src, tgt),
    deleteConnection: (nodes, setLoading) => bridge('DEL_CONN', 'public.event_connections', eventController.deleteConnectionByNodes, setLoading, nodes.storyId, nodes.source, nodes.target),
    getConnections: (sId, setLoading) => bridge('GET_CONN', 'public.event_connections', eventController.getConnections, setLoading, sId),
  },
  relationships: {
    getAll: (sId, setLoading) => bridge('GET_RELS', 'public.character_relationships', relationshipController.getAll, setLoading, sId),
    create: (data, setLoading) => bridge('CREATE_REL', 'public.character_relationships', relationshipController.create, setLoading, data),
    delete: (id, setLoading) => bridge('DELETE_REL', 'public.character_relationships', relationshipController.delete, setLoading, id),
  },
  quickNotes: {
    getAll: (userId, storyId, options, setLoading) => {
      let opts = options;
      let sl = setLoading;
      if (typeof options === 'function') {
        sl = options;
        opts = {};
      }
      return bridge('GET_NOTES', 'public.quick_notes', quickNoteController.getAll, sl, userId, storyId, opts);
    },
    create: (data, setLoading) => bridge('CREATE_NOTE', 'public.quick_notes', quickNoteController.create, setLoading, data),
    update: (id, patch, setLoading) => bridge('UPDATE_NOTE', 'public.quick_notes', quickNoteController.update, setLoading, id, patch),
    delete: (id, setLoading) => bridge('DELETE_NOTE', 'public.quick_notes', quickNoteController.delete, setLoading, id),
  },
  chapters: {
    getAll: (storyId, setLoading) => bridge('GET_CHAPTERS', 'public.chapters', chapterController.getAll, setLoading, storyId),
    getById: (id, setLoading) => bridge('GET_CHAPTER', 'public.chapters', chapterController.getById, setLoading, id),
    create: (data, setLoading) => bridge('CREATE_CHAPTER', 'public.chapters', chapterController.create, setLoading, data),
    updateDraft: (id, patch, setLoading) => bridge('UPDATE_CHAPTER_DRAFT', 'public.chapters', chapterController.updateDraft, setLoading, id, patch),
    delete: (id, setLoading) => bridge('DELETE_CHAPTER', 'public.chapters', chapterController.delete, setLoading, id),
    getVersions: (chapterId, setLoading) => bridge('GET_CHAPTER_VERSIONS', 'public.chapter_versions', chapterController.getVersions, setLoading, chapterId),
    createCommit: (chapterId, commitMessage, title, content, authorId, setLoading) =>
      bridge('CREATE_CHAPTER_COMMIT', 'public.chapter_versions', chapterController.createCommit, setLoading, chapterId, commitMessage, title, content, authorId),
    restoreVersion: (chapterId, version, setLoading) =>
      bridge('RESTORE_CHAPTER_VERSION', 'public.chapter_versions', chapterController.restoreVersion, setLoading, chapterId, version),
  },
};