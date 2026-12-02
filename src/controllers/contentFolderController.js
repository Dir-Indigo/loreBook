import { contentFolderRepository } from '../repositories/contentFolderRepository';
import { createController } from './_base';

const { runQuery } = createController('ContentFolder');

export const contentFolderController = {
  getAll: async (storyId, setLoading) =>
    runQuery(() => contentFolderRepository.getAll(storyId), setLoading, { fallback: [] }),

  create: async (data, setLoading) =>
    runQuery(() => contentFolderRepository.create(data), setLoading),

  update: async (id, data, setLoading) =>
    runQuery(() => contentFolderRepository.update(id, data), setLoading),

  delete: async (id, setLoading) => {
    const { error } = await runQuery(() => contentFolderRepository.delete(id), setLoading);
    return { error };
  },
};
