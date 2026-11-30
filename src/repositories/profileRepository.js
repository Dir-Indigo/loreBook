import { supabase } from '../utils/supabaseClient';

const countRows = (table) => supabase.from(table).select('id', { count: 'exact', head: true });

export const profileRepository = {
  getAll: () => supabase
    .from('profiles')
    .select('*') // incluye suspended_at cuando la base ya lo tiene
    .order('created_at', { ascending: false }),

  // Funciones de la base de datos reservadas a SuperAdmin (db-migrations/admin-tools.sql)
  getActivity: () => supabase.rpc('admin_user_activity'),
  getMetrics: () => supabase.rpc('admin_metrics'),
  setSuspended: (id, suspended) => supabase.rpc('admin_set_suspended', { p_user: id, p_suspended: suspended }),

  // .select() devuelve las filas realmente modificadas: vacío significa que RLS no permitió el cambio
  updateRole: (id, role) => supabase
    .from('profiles')
    .update({ role })
    .eq('id', id)
    .select('id, role'),

  countProfiles: () => countRows('profiles'),
  countStories: () => countRows('stories'),
  countCharacters: () => countRows('characters'),
  countEvents: () => countRows('timeline_events'),
};
