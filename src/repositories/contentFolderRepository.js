import { supabase } from '../utils/supabaseClient';

// Carpetas de capítulos y de ideas (columna `kind`). Requiere db-migrations/content-folders.sql
export const contentFolderRepository = {
  getAll: (storyId) =>
    supabase
      .from('content_folders')
      .select('*')
      .eq('story_id', storyId)
      .order('position', { ascending: true })
      .order('created_at', { ascending: true }),

  create: (data) =>
    supabase.from('content_folders').insert([data]).select().single(),

  update: (id, data) =>
    supabase
      .from('content_folders')
      .update({ ...data, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single(),

  // La base de datos borra las subcarpetas en cascada y deja sin carpeta lo que había dentro
  delete: (id) => supabase.from('content_folders').delete().eq('id', id),
};
