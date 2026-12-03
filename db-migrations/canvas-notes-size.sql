-- Tamaño propio de las notas del lienzo. Requiere haber ejecutado canvas-notes.sql.
-- Ejecutar en el editor SQL de Supabase. Se puede repetir; solo añade columnas y no borra datos.
-- Sin valor, la nota se ajusta a su texto.

alter table public.canvas_notes
  add column if not exists width double precision,
  add column if not exists height double precision;
