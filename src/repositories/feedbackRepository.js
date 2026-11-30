import { supabase } from '../utils/supabaseClient';

// Buzón de sugerencias y quejas (db-migrations/admin-tools.sql)
export const feedbackRepository = {
  getMine: (userId) => supabase
    .from('feedback')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false }),

  create: ({ userId, kind, message }) => supabase
    .from('feedback')
    .insert({ user_id: userId, kind, message })
    .select('*')
    .single(),

  markSeen: () => supabase.rpc('mark_feedback_seen'),

  // Solo un SuperAdmin recibe los mensajes de todas las cuentas
  getAll: () => supabase
    .from('feedback')
    .select('*')
    .order('created_at', { ascending: false }),

  update: (id, patch) => supabase
    .from('feedback')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single(),
};
