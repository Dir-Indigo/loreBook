import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiService } from '../utils/ApiService';

// El id se genera aquí para pintar la nota al instante. crypto.randomUUID no existe fuera de https
const newId = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
  const random = crypto.getRandomValues(new Uint8Array(1))[0] % 16;
  return (char === 'x' ? random : (random % 4) + 8).toString(16);
});

/**
 * Notas del lienzo del tablero activo. Se piden todas las de la historia de una vez, sin esperar a saber
 * el tablero; los cambios se ven al instante y se guardan en segundo plano. `onError` avisa si alguno falla.
 */
export function useCanvasNotes(storyId, boardId, onError) {
  const [state, setState] = useState({ storyId: null, list: [] });
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  // Los guardados de una misma nota van en fila: no se puede modificar antes de que termine de crearse
  const queuesRef = useRef(new Map());
  const listRef = useRef([]);
  listRef.current = state.list;

  const enqueue = useCallback((id, task, onFail) => {
    const previous = queuesRef.current.get(id) || Promise.resolve();
    const next = previous.then(task).then((result) => {
      if (!result?.error) return;
      onFail?.();
      onErrorRef.current?.();
    });
    queuesRef.current.set(id, next);
  }, []);

  const setList = useCallback((change) => {
    setState((prev) => ({ ...prev, list: change(prev.list) }));
  }, []);

  // Historia ya pedida. Si la consulta falla se olvida, y se reintenta al cambiar de tablero
  const requestedRef = useRef(null);
  useEffect(() => {
    if (!storyId || requestedRef.current === storyId) return;
    requestedRef.current = storyId;
    setState((prev) => (prev.storyId === storyId ? prev : { storyId, list: [] }));
    ApiService.canvasNotes.getAll(storyId).then(({ data, error }) => {
      if (requestedRef.current !== storyId) return;
      if (error) {
        requestedRef.current = null;
        return;
      }
      // Se conserva lo que se haya creado mientras llegaba la respuesta
      setList((list) => [...data.filter((note) => !list.some((item) => item.id === note.id)), ...list]);
    });
  }, [storyId, boardId, setList]);

  const notes = useMemo(
    () => (state.storyId === storyId ? state.list.filter((note) => note.board_id === boardId) : []),
    [state, storyId, boardId]
  );

  const addNote = useCallback(({ x, y, color }) => {
    const note = { id: newId(), story_id: storyId, board_id: boardId, content: '', color, pos_x: x, pos_y: y };
    setList((list) => [...list, { ...note, isNew: true }]);
    enqueue(note.id, () => ApiService.canvasNotes.create(note), () => {
      setList((list) => list.filter((item) => item.id !== note.id));
    });
  }, [storyId, boardId, enqueue, setList]);

  // Si falla no se revierte, para no borrar lo que se acaba de escribir
  const updateNote = useCallback((id, patch) => {
    setList((list) => list.map((note) => (note.id === id ? { ...note, ...patch } : note)));
    enqueue(id, () => ApiService.canvasNotes.update(id, patch));
  }, [enqueue, setList]);

  const deleteNote = useCallback((id) => {
    const removed = listRef.current.find((note) => note.id === id);
    setList((list) => list.filter((note) => note.id !== id));
    enqueue(id, () => ApiService.canvasNotes.delete(id), () => {
      if (removed) setList((list) => [...list, { ...removed, isNew: false }]);
    });
  }, [enqueue, setList]);

  // La nota nueva pide el cursor una sola vez
  const clearNewNote = useCallback((id) => {
    setList((list) => list.map((note) => (note.id === id ? { ...note, isNew: false } : note)));
  }, [setList]);

  return {
    notes,
    addNote,
    updateNote,
    deleteNote,
    clearNewNote,
  };
}
