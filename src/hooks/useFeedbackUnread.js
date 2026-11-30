import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ApiService } from '../utils/ApiService';

/** Respuesta del equipo que la persona todavía no ha abierto. */
export const isUnreadReply = (item) =>
  Boolean(item.replied_at) &&
  (!item.seen_by_user_at || new Date(item.seen_by_user_at) < new Date(item.replied_at));

/** Cuántas respuestas sin ver hay en el buzón, y cómo darlas por vistas. */
export function useFeedbackUnread() {
  const { user } = useAuth();
  const userId = user?.id;
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!userId) return undefined;
    let alive = true;
    ApiService.feedback.getMine(userId).then(({ data }) => {
      if (alive) setUnread((data || []).filter(isUnreadReply).length);
    });
    return () => { alive = false; };
  }, [userId]);

  const clear = useCallback(() => setUnread(0), []);
  return [unread, clear];
}
