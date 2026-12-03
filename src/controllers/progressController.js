import { progressRepository } from '../repositories/progressRepository';
import { createController } from './_base';

const { runQuery } = createController('Progress');

export const progressController = {
  getGoals: async (userId, setLoading) =>
    runQuery(() => progressRepository.getGoals(userId), setLoading, { fallback: [] }),

  getDays: async (userId, setLoading) =>
    runQuery(() => progressRepository.getDays(userId), setLoading, { fallback: [] }),

  create: async (data, setLoading) =>
    runQuery(() => progressRepository.create(data), setLoading),

  update: async (id, data, setLoading) =>
    runQuery(() => progressRepository.update(id, data), setLoading),

  delete: async (id, setLoading) => {
    const { error } = await runQuery(() => progressRepository.delete(id), setLoading);
    return { error };
  },

  advance: async (id, delta, day, setLoading) => {
    const { error } = await runQuery(() => progressRepository.advance(id, delta, day), setLoading);
    return { error };
  },
};
