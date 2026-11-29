import { useCallback, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useUserSettings } from '../context/UserSettingsContext';

const GUIDE_KEY = 'story_selector';

const readLocal = (key) => {
  try {
    return localStorage.getItem(key) === '1';
  } catch (e) {
    return false;
  }
};

/**
 * Recuerda si la cuenta ya vio la guía del selector de historias (user_settings.onboarding).
 * localStorage evita que reaparezca en este navegador si la tabla no está disponible.
 */
export function useStoryGuide() {
  const { user } = useAuth();
  const { ready, onboarding, markOnboarding } = useUserSettings();
  const [seenNow, setSeenNow] = useState(false);
  const localKey = user ? `lorebook_story_guide_seen_${user.id}` : null;
  // user_metadata.story_guide_seen: marca de la primera versión de la guía
  const needsGuide =
    Boolean(user) && ready && !seenNow && !onboarding[GUIDE_KEY] &&
    !user.user_metadata?.story_guide_seen && !readLocal(localKey);

  const markGuideSeen = useCallback(() => {
    setSeenNow(true);
    if (!user) return;
    try {
      localStorage.setItem(localKey, '1');
    } catch (e) {
      /* almacenamiento no disponible */
    }
    markOnboarding(GUIDE_KEY);
  }, [user, localKey, markOnboarding]);

  return { needsGuide, markGuideSeen };
}
