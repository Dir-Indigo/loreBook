import { useRef } from 'react';
import { useStory } from '../context/StoryContext';
import { useLoading } from '../context/LoadingContext';
import { useNotify } from '../context/FeedbackContext';
import { useWorkspaceData, useWorkspaceActions } from '../context/WorkspaceContext';
import { useWorkspaceView } from '../context/WorkspaceViewContext';
import { ApiService } from '../utils/ApiService';
import { useTranslations } from 'next-intl';

/**
 * Etiquetas y arquetipos de la historia activa. Trabaja sobre los datos del workspace, así que los
 * cambios se ven a la vez en el panel, la barra lateral y la sección Personajes.
 */
export function useCharacterCatalog() {
  const { activeStoryId } = useStory();
  const { setLoading } = useLoading();
  const notify = useNotify();
  const tCatalog = useTranslations('catalogErrors');
  const { characters, characterTags: tags, customArchetypes } = useWorkspaceData();
  const { setCharacters, setCharacterTags, setCustomArchetypes } = useWorkspaceActions();
  const { charactersTag, setCharactersTag, charactersRoleFilter, setCharactersRoleFilter } = useWorkspaceView();

  // Una respuesta que llega después de cambiar de historia no se añade a la lista de la otra
  const activeStoryRef = useRef(activeStoryId);
  activeStoryRef.current = activeStoryId;

  // ─── Etiquetas ──────────────────────────────────────────────────────────
  const createTag = async (tagData) => {
    if (!activeStoryId) return;
    const result = await ApiService.characterTags.create({ ...tagData, story_id: activeStoryId }, setLoading);
    if (!result.error && result.data && activeStoryRef.current === activeStoryId) {
      setCharacterTags((current) => [...current, result.data]);
    }
  };

  const updateTag = async (tagId, tagData) => {
    setCharacterTags((current) => current.map((t) => (t.id === tagId ? { ...t, ...tagData } : t)));
    await ApiService.characterTags.update(tagId, tagData, setLoading);
  };

  const deleteTag = async (tagId) => {
    setCharacterTags((current) => current.filter((t) => t.id !== tagId));
    // Se quita de los personajes que la tenían
    setCharacters((current) =>
      current.map((c) => ({
        ...c,
        custom_tag_ids: Array.isArray(c.custom_tag_ids)
          ? c.custom_tag_ids.filter((id) => id !== tagId)
          : [],
      }))
    );
    if (charactersTag === tagId) setCharactersTag('all');
    await ApiService.characterTags.delete(tagId, setLoading);
  };

  // ─── Arquetipos ─────────────────────────────────────────────────────────
  const createArchetype = async (archData) => {
    if (!activeStoryId) return;
    const result = await ApiService.characterArchetypes.create({ ...archData, story_id: activeStoryId }, setLoading);
    if (!result.error && result.data && activeStoryRef.current === activeStoryId) {
      setCustomArchetypes((current) => [...current, result.data]);
    }
  };

  const updateArchetype = async (archId, archData) => {
    const oldArch = customArchetypes.find((a) => a.id === archId);
    setCustomArchetypes((current) => current.map((a) => (a.id === archId ? { ...a, ...archData } : a)));

    // Al renombrar, los personajes de esta historia que usaban el nombre anterior pasan al nuevo.
    // Los globales de otras historias no se tocan.
    const renamed = Boolean(oldArch && archData.name && oldArch.name !== archData.name);
    const affectedIds = renamed
      ? characters
          .filter((c) => c.story_id === activeStoryId && c.role_archetype === oldArch.name && !String(c.id).startsWith('temp-'))
          .map((c) => c.id)
      : [];
    const setRole = (ids, role) => setCharacters((current) =>
      current.map((c) => (ids.includes(c.id) ? { ...c, role_archetype: role } : c))
    );
    if (affectedIds.length) setRole(affectedIds, archData.name);

    const result = await ApiService.characterArchetypes.update(archId, archData, setLoading);
    if (!affectedIds.length) return;

    // Se guarda en cada personaje; los que fallen vuelven a mostrar el nombre que tienen guardado
    const results = result.error
      ? []
      : await Promise.all(affectedIds.map((id) => ApiService.characters.update(id, { role_archetype: archData.name }, null)));
    const failedIds = result.error ? affectedIds : affectedIds.filter((id, index) => results[index].error);
    if (failedIds.length) {
      setRole(failedIds, oldArch.name);
      notify.error(tCatalog('roleFailed'));
    }
  };

  const deleteArchetype = async (arch) => {
    const archId = typeof arch === 'object' ? arch.id : arch;
    const archName = typeof arch === 'object' ? arch.name : customArchetypes.find((a) => a.id === archId)?.name;

    setCustomArchetypes((current) => current.filter((a) => a.id !== archId));

    // Los personajes conservan el texto del rol (como avisa la confirmación): solo sale del catálogo
    if (archName && charactersRoleFilter === archName) setCharactersRoleFilter('all');

    await ApiService.characterArchetypes.delete(archId, setLoading);
  };

  return {
    characters,
    tags,
    customArchetypes,
    createTag,
    updateTag,
    deleteTag,
    createArchetype,
    updateArchetype,
    deleteArchetype,
  };
}
