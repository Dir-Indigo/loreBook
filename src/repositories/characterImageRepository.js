import { supabase } from '../utils/supabaseClient';

// Galería de cada personaje. Requiere db-migrations/character-images-and-progress.sql
export const characterImageRepository = {
  getAll: (characterId) =>
    supabase
      .from('character_images')
      .select('*')
      .eq('character_id', characterId)
      .order('created_at', { ascending: true }),

  create: (data) =>
    supabase.from('character_images').insert([data]).select().single(),

  update: (id, data) =>
    supabase.from('character_images').update(data).eq('id', id).select().single(),

  delete: (id) => supabase.from('character_images').delete().eq('id', id),
};
