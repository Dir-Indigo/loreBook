import { canvasNoteRepository } from '../repositories/canvasNoteRepository';
import { createController } from './_base';

const { runQuery } = createController('CanvasNote');

export const canvasNoteController = {
  getAll: async (storyId, setLoading) =>
    runQuery(() => canvasNoteRepository.getAll(storyId), setLoading, { fallback: [] }),

  create: async (data, setLoading) =>
    runQuery(() => canvasNoteRepository.create(data), setLoading),

  update: async (id, data, setLoading) =>
    runQuery(() => canvasNoteRepository.update(id, data), setLoading),

  delete: async (id, setLoading) => {
    const { error } = await runQuery(() => canvasNoteRepository.delete(id), setLoading);
    return { error };
  },
};
