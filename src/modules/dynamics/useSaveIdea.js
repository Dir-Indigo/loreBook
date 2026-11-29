import { useCallback } from 'react';
import { useQuickNotes } from '../../context/QuickNotesContext';
import { useWorkspaceView } from '../../context/WorkspaceViewContext';
import { useNotify } from '../../context/FeedbackContext';

/**
 * Convierte el resultado de una dinámica en una idea de la historia (lo único que las dinámicas escriben).
 * Devuelve `true` si quedó guardada. La primera línea se ve como encabezado en la pizarra.
 */
export function useSaveIdea(storyId) {
  const { createNote } = useQuickNotes();
  const { defaultNoteColor } = useWorkspaceView();
  const notify = useNotify();

  return useCallback(async (title, lines) => {
    const content = [title, ...lines].filter(Boolean).join('\n');
    try {
      const result = await createNote({ content, color: defaultNoteColor || undefined, story_id: storyId, status: 'idea' });
      if (!result || result.error || !result.data) throw new Error('save');
      notify.success('Guardado en tus ideas.');
      return true;
    } catch (e) {
      notify.error('No se pudo guardar la idea.');
      return false;
    }
  }, [createNote, defaultNoteColor, notify, storyId]);
}
