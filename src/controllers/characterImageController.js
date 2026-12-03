import { characterImageRepository } from '../repositories/characterImageRepository';
import { createController } from './_base';

const { runQuery } = createController('CharacterImage');

export const characterImageController = {
  getAll: async (characterId, setLoading) =>
    runQuery(() => characterImageRepository.getAll(characterId), setLoading, { fallback: [] }),

  create: async (data, setLoading) =>
    runQuery(() => characterImageRepository.create(data), setLoading),

  update: async (id, data, setLoading) =>
    runQuery(() => characterImageRepository.update(id, data), setLoading),

  delete: async (id, setLoading) => {
    const { error } = await runQuery(() => characterImageRepository.delete(id), setLoading);
    return { error };
  },
};
