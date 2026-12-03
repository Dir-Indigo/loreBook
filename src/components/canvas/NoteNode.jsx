import React, { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { NodeResizer } from '@xyflow/react';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { useTranslations } from 'next-intl';
import EventColorSelector from './EventColorSelector';
import IconAction from '../common/IconAction';
import { NOTE_COLORS, isDarkNoteColor } from '../../context/QuickNotesContext';
import { useConfirm } from '../../context/FeedbackContext';

export const CANVAS_NOTE_COLOR = '#ffffff';
const PALETTE = [CANVAS_NOTE_COLOR, ...NOTE_COLORS];
const SAVE_DELAY_MS = 800;
const HANDLE_COLOR = '#29b6f2';
// El texto y el campo comparten medidas: la caja mide lo que mide lo escrito
const TEXT_SX = { minWidth: 0, fontFamily: 'inherit', fontSize: '0.76rem', lineHeight: 1.35, textAlign: 'center' };

// Nota suelta del lienzo: una caja de texto de una fila que se puede redimensionar. No tiene conectores
// ni aparece en la pizarra de ideas
function NoteNode({ id, data, selected }) {
  const t = useTranslations('canvasNotes');
  const tCommon = useTranslations('common');
  const confirm = useConfirm();
  const [draft, setDraft] = useState(data.content);
  const [editing, setEditing] = useState(Boolean(data.isNew));
  const inputRef = useRef(null);

  // El texto se guarda al pausar, al salir del campo y si la nota deja de dibujarse
  const savedRef = useRef(data.content);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const dataRef = useRef(data);
  dataRef.current = data;
  const deletedRef = useRef(false);
  const save = useRef(() => {
    if (deletedRef.current || draftRef.current === savedRef.current) return;
    savedRef.current = draftRef.current;
    dataRef.current.onUpdate(id, { content: draftRef.current });
  }).current;

  useEffect(() => {
    if (draft === savedRef.current) return undefined;
    const timer = setTimeout(save, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [draft, save]);

  useEffect(() => () => save(), [save]);

  useEffect(() => {
    if (!editing) return undefined;
    // React Flow oculta la carta nueva hasta medirla; antes de eso el campo no admite el cursor
    const timer = setTimeout(() => {
      const field = inputRef.current;
      if (!field) return;
      field.focus({ preventScroll: true });
      field.setSelectionRange(field.value.length, field.value.length);
      if (dataRef.current.isNew) dataRef.current.onFocused(id);
    }, 80);
    return () => clearTimeout(timer);
  }, [editing, id]);

  const handleDelete = async () => {
    // Una nota vacía se quita sin preguntar
    if (draftRef.current.trim()) {
      const accepted = await confirm({
        title: t('deleteTitle'),
        description: t('deleteDescription'),
        confirmText: tCommon('delete'),
        tone: 'danger',
      });
      if (!accepted) return;
    }
    deletedRef.current = true;
    data.onDelete(id);
  };

  // Mientras se arrastra manda el tamaño del arrastre; después, el guardado, sin quedar nunca bajo el texto
  const [resizing, setResizing] = useState(false);
  const handleResizeEnd = (event, size) => {
    setResizing(false);
    data.onUpdate(id, {
      pos_x: Math.round(size.x),
      pos_y: Math.round(size.y),
      width: Math.round(size.width),
      height: Math.round(size.height),
    });
  };

  const color = data.colorTag || CANVAS_NOTE_COLOR;
  // Sin tamaño propio va en una sola fila; al darle un espacio, el texto se reparte dentro de él
  const wrap = data.sized ? { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' } : { whiteSpace: 'pre' };

  return (
    <Box
      onDoubleClick={() => setEditing(true)}
      sx={{
        width: '100%',
        height: '100%',
        minWidth: 56,
        minHeight: 'fit-content',
        // El alto elegido se reserva con un hueco sin ancho; 14px son el relleno y el borde
        '&::before': { content: '""', width: 0, height: resizing ? 16 : Math.max((data.boxHeight || 30) - 14, 16) },
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: 0.8,
        py: 0.6,
        bgcolor: color,
        color: isDarkNoteColor(color) ? '#f1f5f9' : '#3a2b1f',
        border: '1px solid rgba(60,45,30,0.35)',
        '& .note-tools': { opacity: selected ? 1 : 0, pointerEvents: selected ? 'auto' : 'none' },
        '&:hover .note-tools': { opacity: 1, pointerEvents: 'auto' },
      }}
    >
      <NodeResizer
        isVisible={selected || editing}
        minWidth={56}
        minHeight={30}
        color={HANDLE_COLOR}
        lineStyle={{ borderStyle: 'dashed' }}
        handleStyle={{ width: 9, height: 9, borderRadius: '50%' }}
        onResizeStart={() => setResizing(true)}
        onResizeEnd={handleResizeEnd}
      />

      <Box sx={{ position: 'relative', width: data.sized ? '100%' : 'auto' }}>
        <Box component="span" sx={{ ...TEXT_SX, ...wrap, display: 'block', visibility: editing ? 'hidden' : 'visible', opacity: draft ? 1 : 0.5, px: '2px' }}>
          {editing ? `${draft || t('empty')}\u200b` : draft || t('empty')}
        </Box>
        {editing && (
          <Box
            component="textarea"
            ref={inputRef}
            className="nodrag nowheel nopan"
            rows={1}
            wrap={data.sized ? 'soft' : 'off'}
            value={draft}
            placeholder={t('empty')}
            aria-label={t('placeholder')}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => { save(); setEditing(false); }}
            // Intro termina la nota; con Mayús añade otra fila
            onKeyDown={(e) => {
              if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) {
                e.preventDefault();
                e.target.blur();
              }
            }}
            // Va encima del texto oculto: un campo tiene ancho propio y ensancharía la caja
            sx={{ ...TEXT_SX, ...wrap, position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', boxSizing: 'border-box', m: 0, p: 0, px: '2px', border: 0, outline: 'none', resize: 'none', overflow: 'hidden', background: 'transparent', color: 'inherit' }}
          />
        )}
      </Box>

      {/* Herramientas flotando sobre la nota, solo al señalarla o seleccionarla. El relleno evita un hueco */}
      <Box className="note-tools nodrag" sx={{ position: 'absolute', bottom: '100%', right: 0, pb: '10px', transition: 'opacity 150ms ease' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, px: 0.6, py: 0.3, bgcolor: 'background.paper', color: 'text.secondary', border: 1, borderColor: 'divider', borderRadius: 1 }}>
          <EventColorSelector
            label={t('color')}
            size={18}
            value={color}
            palette={PALETTE}
            onChange={(next) => data.onUpdate(id, { color: next })}
          />
          <IconAction label={t('delete')} size="small" onClick={handleDelete} sx={{ p: 0.2, color: 'inherit' }}>
            <DeleteOutlineIcon sx={{ fontSize: 15 }} />
          </IconAction>
        </Box>
      </Box>
    </Box>
  );
}

export default React.memo(NoteNode);
