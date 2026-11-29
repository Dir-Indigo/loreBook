import { supabase } from '../utils/supabaseClient';

export const userSettingsRepository = {
  get: (userId) => supabase
    .from('user_settings')
    .select('preferences, onboarding')
    .eq('user_id', userId)
    .maybeSingle(),

  // Combina en el servidor: solo cambian las claves enviadas (ver db-migrations/user-settings.sql)
  merge: (preferences = {}, onboarding = {}) => supabase
    .rpc('merge_user_settings', { p_preferences: preferences, p_onboarding: onboarding }),
};
