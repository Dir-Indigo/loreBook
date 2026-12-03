import { supabase } from '../utils/supabaseClient';

// Progreso de la cuenta. Requiere db-migrations/character-images-and-progress.sql
export const progressRepository = {
  getGoals: (userId) =>
    supabase
      .from('progress_goals')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),

  // Los días más recientes bastan para la semana y la racha
  getDays: (userId) =>
    supabase
      .from('progress_days')
      .select('day, advances')
      .eq('user_id', userId)
      .order('day', { ascending: false })
      .limit(400),

  create: (data) =>
    supabase.from('progress_goals').insert([data]).select().single(),

  update: (id, data) =>
    supabase
      .from('progress_goals')
      .update({ ...data, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single(),

  delete: (id) => supabase.from('progress_goals').delete().eq('id', id),

  advance: (id, delta, day) =>
    supabase.rpc('progress_advance', { p_goal: id, p_delta: delta, p_day: day }),
};
