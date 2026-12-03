import { supabase } from '../utils/supabaseClient';

// Notas del lienzo de tramas. Requiere db-migrations/canvas-notes.sql
export const canvasNoteRepository = {
  // Todas las de la historia: así cambiar de tablero no vuelve a consultar
  getAll: (storyId) =>
    supabase
      .from('canvas_notes')
      .select('*')
      .eq('story_id', storyId)
      .order('created_at', { ascending: true }),

  create: (data) =>
    supabase.from('canvas_notes').insert([data]).select().single(),

  update: (id, data) =>
    supabase
      .from('canvas_notes')
      .update({ ...data, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single(),

  delete: (id) => supabase.from('canvas_notes').delete().eq('id', id),
};
