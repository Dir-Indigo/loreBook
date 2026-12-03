import React, { useEffect, useRef, useState } from 'react';
import { Box, Typography, ButtonBase, InputBase, CircularProgress } from '@mui/material';
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import CloseIcon from '@mui/icons-material/Close';
import IconAction from '../common/IconAction';
import { useNotify, useConfirm } from '../../context/FeedbackContext';
import { ApiService } from '../../utils/ApiService';
import { uploadCharacterImage, deleteStoredImage } from '../../services/storageService';
import { shrinkImage } from '../../utils/shrinkImage';
import { useTranslations } from 'next-intl';

export const MAX_CHARACTER_IMAGES = 3; // el mismo límite que impone la base de datos
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const THUMB_SIZE = 84;

const thumbSx = { width: THUMB_SIZE, height: THUMB_SIZE, flexShrink: 0, borderRadius: 2, overflow: 'hidden' };
// Botones que flotan sobre la imagen abierta: llevan fondo propio para verse con cualquier foto
const overlaySx = { width: 34, height: 34, border: 1, borderColor: 'divider', bgcolor: 'background.paper', boxShadow: '0 2px 8px rgba(36,29,24,0.2)', '&:hover': { bgcolor: 'background.paper', borderColor: 'currentColor' } };

// El pie se escribe justo bajo la imagen, sin caja de formulario; se guarda al salir o con Enter
function CaptionField({ image, onSave, label, placeholder }) {
  const [draft, setDraft] = useState(image.caption || '');
  const commit = () => {
    if (draft.trim() !== (image.caption || '')) onSave(image, draft.trim());
  };
  return (
    <Box component="label" sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, px: 1.5, py: 1.2, borderTop: 1, borderColor: 'divider', cursor: 'text', '&:focus-within': { bgcolor: 'custom.subtle' } }}>
      <EditOutlinedIcon aria-hidden sx={{ fontSize: 17, mt: '2px', color: 'text.secondary' }} />
      <InputBase
        fullWidth
        multiline
        maxRows={3}
        placeholder={placeholder}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }}
        inputProps={{ maxLength: 120, 'aria-label': label }}
        sx={{ p: 0, fontSize: '0.875rem', lineHeight: 1.5 }}
      />
    </Box>
  );
}

/** Imágenes de un personaje además de su foto: referencias, vestuarios, expresiones o fanarts con su crédito. */
export default function CharacterGallery({ characterId, characterName, color }) {
  const t = useTranslations('characterGallery');
  const tCommon = useTranslations('common');
  const notify = useNotify();
  const confirm = useConfirm();
  const [images, setImages] = useState([]);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'failed'
  const [uploading, setUploading] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    let active = true;
    setStatus('loading');
    ApiService.characterImages.getAll(characterId).then(({ data, error }) => {
      if (!active) return;
      setImages(data || []);
      setStatus(error ? 'failed' : 'ready');
    });
    return () => { active = false; };
  }, [characterId]);

  const selected = images.find((image) => image.id === selectedId) || null;

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > MAX_FILE_BYTES) {
      notify.error(t('invalidFile'));
      return;
    }
    setUploading(true);
    let stored = null;
    try {
      const blob = await shrinkImage(file);
      stored = await uploadCharacterImage(blob, characterId);
      if (!stored.url) throw new Error('upload');
      const { data, error } = await ApiService.characterImages.create({ character_id: characterId, url: stored.url, storage_path: stored.path });
      if (error || !data) throw error || new Error('save');
      setImages((current) => [...current, data]);
      setSelectedId(data.id);
    } catch (err) {
      // Sin registro, el archivo subido no serviría de nada
      if (stored?.path) deleteStoredImage(stored.path);
      notify.error(String(err?.message || '').includes('character_image_limit') ? t('limit', { max: MAX_CHARACTER_IMAGES }) : t('uploadFailed'));
    } finally {
      setUploading(false);
    }
  };

  const saveCaption = async (image, caption) => {
    setImages((current) => current.map((item) => (item.id === image.id ? { ...item, caption } : item)));
    const { error } = await ApiService.characterImages.update(image.id, { caption });
    if (!error) return;
    setImages((current) => current.map((item) => (item.id === image.id ? { ...item, caption: image.caption } : item)));
    notify.error(t('saveFailed'));
  };

  const remove = async (image) => {
    const accepted = await confirm({ title: t('deleteTitle'), description: t('deleteText'), confirmText: tCommon('delete'), tone: 'danger' });
    if (!accepted) return;
    const { error } = await ApiService.characterImages.delete(image.id);
    if (error) {
      notify.error(t('saveFailed'));
      return;
    }
    setImages((current) => current.filter((item) => item.id !== image.id));
    setSelectedId(null);
    if (image.storage_path) deleteStoredImage(image.storage_path);
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 1, mb: 0.8 }}>
        <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: '0.08em', color: 'text.secondary', lineHeight: 1.6 }}>
          {t('title')}
        </Typography>
        {status === 'ready' && (
          <Typography variant="caption" color="text.secondary">{t('count', { count: images.length, max: MAX_CHARACTER_IMAGES })}</Typography>
        )}
      </Box>

      {status === 'loading' && <CircularProgress size={20} />}
      {status === 'failed' && <Typography variant="body2" color="text.secondary">{t('loadFailed')}</Typography>}

      {status === 'ready' && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {images.map((image, index) => (
            <ButtonBase
              key={image.id}
              aria-label={image.caption || t('imageOf', { position: index + 1, name: characterName })}
              aria-expanded={selectedId === image.id}
              onClick={() => setSelectedId((current) => (current === image.id ? null : image.id))}
              sx={{ ...thumbSx, border: 2, borderColor: selectedId === image.id ? 'primary.main' : 'divider' }}
            >
              <Box component="img" src={image.url} alt="" loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </ButtonBase>
          ))}
          {images.length < MAX_CHARACTER_IMAGES && (
            <ButtonBase
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              sx={{ ...thumbSx, flexDirection: 'column', gap: 0.4, border: '2px dashed', borderColor: 'divider', fontFamily: 'inherit', color: 'text.secondary', '&:hover': { borderColor: color || 'primary.main', color: 'text.primary' } }}
            >
              {uploading ? <CircularProgress size={20} /> : <AddPhotoAlternateOutlinedIcon fontSize="small" />}
              <Typography component="span" sx={{ fontSize: '0.68rem', fontWeight: 700 }}>{uploading ? t('uploading') : t('add')}</Typography>
            </ButtonBase>
          )}
          <input ref={inputRef} type="file" accept="image/*" hidden onChange={handleFile} />
        </Box>
      )}

      {/* Una sola ficha: la imagen, sus acciones encima y el pie debajo */}
      {selected && (
        <Box sx={{ mt: 1.4, border: 1, borderColor: 'divider', borderRadius: '14px', overflow: 'hidden', bgcolor: 'background.paper' }}>
          <Box sx={{ position: 'relative', bgcolor: 'custom.subtle' }}>
            <Box component="img" src={selected.url} alt={selected.caption || characterName} sx={{ display: 'block', width: '100%', minHeight: 120, maxHeight: 420, objectFit: 'contain' }} />
            <Box sx={{ position: 'absolute', top: 8, right: 8, display: 'flex', gap: 0.8 }}>
              <IconAction label={t('delete')} onClick={() => remove(selected)} sx={{ ...overlaySx, color: 'error.main' }}>
                <DeleteOutlineIcon sx={{ fontSize: 19 }} />
              </IconAction>
              <IconAction label={tCommon('close')} onClick={() => setSelectedId(null)} sx={{ ...overlaySx, color: 'text.primary' }}>
                <CloseIcon sx={{ fontSize: 19 }} />
              </IconAction>
            </Box>
          </Box>
          <CaptionField key={selected.id} image={selected} onSave={saveCaption} label={t('caption')} placeholder={t('addCaption')} />
        </Box>
      )}
    </Box>
  );
}
