import { feedbackRepository } from '../repositories/feedbackRepository';
import { createController } from './_base';

const { runQuery } = createController('Feedback');

export const feedbackController = {
  getMine: (userId, setLoading) => runQuery(() => feedbackRepository.getMine(userId), setLoading, { fallback: [] }),
  send: (entry, setLoading) => runQuery(() => feedbackRepository.create(entry), setLoading),
  markSeen: (setLoading) => runQuery(() => feedbackRepository.markSeen(), setLoading),
  getAll: (setLoading) => runQuery(() => feedbackRepository.getAll(), setLoading, { fallback: [] }),
  update: (id, patch, setLoading) => runQuery(() => feedbackRepository.update(id, patch), setLoading),
};
