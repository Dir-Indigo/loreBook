import { supabase } from '../utils/supabaseClient';

// Registro de uso por cuenta, día y sección (db-migrations/admin-tools.sql)
export const usageRepository = {
  track: (section) => supabase.rpc('track_usage', { p_section: section }),
};
