import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  Typography,
  TextField,
  MenuItem,
  FormControlLabel,
  Switch,
  IconButton,
  Tooltip,
  Button,
  ButtonBase,
  Collapse,
  CircularProgress,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';
import LinkIcon from '@mui/icons-material/Link';
import CustomModal from '../common/CustomModal';
import CustomButton from '../common/CustomButton';
import ImageCropModal from '../common/ImageCropModal';
import IconAction from '../common/IconAction';
import Illustration from '../common/Illustration';
import StoryGuide from './StoryGuide';
import { useStoryGuide } from '../../hooks/useStoryGuide';
import { uploadStoryCover } from '../../services/storageService';
import { useConfirm } from '../../context/FeedbackContext';

// Portadas sin imagen: un color liso y estable por historia, con sus iniciales
const COVER_COLORS = ['#8a5a3b', '#3b6b61', '#51607f', '#7a4f68', '#80682f'];

const colorFor = (key) =>
  COVER_COLORS[Array.from(String(key)).reduce((sum, char) => sum + char.charCodeAt(0), 0) % COVER_COLORS.length];

const initialsOf = (title = '') =>
  title.trim().split(/\s+/).slice(0, 2).map((word) => word.charAt(0)).join('').toUpperCase() || '?';

const formatDate = (date) =>
  (date ? new Date(date).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

// Las portadas se recortan en proporción 2:1; se muestran igual para no cortarlas
function StoryCover({ url, title, seed, children }) {
  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        aspectRatio: '2 / 1',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'flex-start',
        background: url ? `center / cover no-repeat url(${JSON.stringify(url)})` : colorFor(seed),
      }}
    >
      {!url && (
        <Box
          aria-hidden
          sx={{
            m: 1.5,
            minWidth: 40,
            height: 40,
            px: 0.8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 1.5,
            border: '1px solid rgba(255,255,255,0.45)',
            color: '#fff',
            fontSize: '0.95rem',
            fontWeight: 800,
            letterSpacing: '0.04em',
          }}
        >
          {initialsOf(title)}
        </Box>
      )}
      {children}
    </Box>
  );
}

export default function StoryModal({
  open,
  onClose,
  stories = [],
  activeStoryId,
  onSelectStory,
  onCreateStory,
  onUpdateStory,
  onDeleteStory,
  loading = false,
  guideRequest = 0,
}) {
  const confirm = useConfirm();
  const { needsGuide, markGuideSeen } = useStoryGuide();
  const [replayGuide, setReplayGuide] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [editingStoryId, setEditingStoryId] = useState(null);

  // Form State
  const [title, setTitle] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [genre, setGenre] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [belongsToUniverseId, setBelongsToUniverseId] = useState('');
  const [isUniverseRoot, setIsUniverseRoot] = useState(false);

  // Cover upload & cropping state
  const [coverMode, setCoverMode] = useState('upload'); // 'upload' | 'url'
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [rawCoverImageSrc, setRawCoverImageSrc] = useState(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const coverFileInputRef = useRef(null);

  // Progressive disclosure
  const [showAdvanced, setShowAdvanced] = useState(false);

  const resetForm = () => {
    setTitle('');
    setSynopsis('');
    setGenre('');
    setCoverUrl('');
    setBelongsToUniverseId('');
    setIsUniverseRoot(false);
    setShowAdvanced(false);
    setIsCreating(false);
    setEditingStoryId(null);
    setCoverMode('upload');
    setCropModalOpen(false);
    setRawCoverImageSrc(null);
    setUploadingCover(false);
  };

  const handleStartCreate = () => {
    resetForm();
    setIsCreating(true);
  };

  const handleStartEdit = (story) => {
    setEditingStoryId(story.id);
    setTitle(story.title || '');
    setSynopsis(story.synopsis || '');
    setGenre(story.genre || '');
    setCoverUrl(story.cover_url || '');
    setBelongsToUniverseId(story.belongs_to_universe_id || '');
    setIsUniverseRoot(Boolean(story.is_universe_root));
    setShowAdvanced(Boolean(story.is_universe_root || story.belongs_to_universe_id));
    setCoverMode(story.cover_url && !story.cover_url.includes('supabase.co/storage') && story.cover_url.startsWith('http') ? 'url' : 'upload');
    setIsCreating(true);
  };

  const handleCoverFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setRawCoverImageSrc(reader.result);
      setCropModalOpen(true);
      e.target.value = '';
    };
    reader.readAsDataURL(file);
  };

  const handleCropComplete = async (optimizedBlob, previewUrl) => {
    setUploadingCover(true);
    try {
      const result = await uploadStoryCover(optimizedBlob, editingStoryId || 'new');
      if (result?.url) {
        setCoverUrl(result.url);
      } else {
        setCoverUrl(previewUrl);
      }
    } catch (err) {
      console.error('Error uploading story cover:', err);
      setCoverUrl(previewUrl);
    } finally {
      setUploadingCover(false);
    }
  };

  const handleRemoveCover = () => {
    setCoverUrl('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    const payload = {
      title: title.trim(),
      synopsis: synopsis.trim(),
      genre: genre.trim(),
      cover_url: coverUrl.trim() || null,
      belongs_to_universe_id: isUniverseRoot ? null : (belongsToUniverseId || null),
      is_universe_root: isUniverseRoot,
    };

    if (editingStoryId) {
      await onUpdateStory(editingStoryId, payload);
    } else {
      await onCreateStory(payload);
    }
    resetForm();
  };

  const handleDelete = async () => {
    const storyName = (stories.find((item) => item.id === editingStoryId)?.title || '').trim();
    const accepted = await confirm({
      title: 'Eliminar historia',
      description: 'Se eliminarán la historia y el contenido vinculado a ella, como sus eventos. Esta acción no se puede deshacer.',
      confirmText: 'Eliminar historia',
      tone: 'danger',
      requireText: storyName,
    });
    if (accepted) {
      onDeleteStory(editingStoryId);
      resetForm();
    }
  };

  const finishGuide = () => {
    setReplayGuide(false);
    markGuideSeen();
  };

  // Preferencias pide volver a ver la guía: se muestra sobre la biblioteca de historias
  useEffect(() => {
    if (!guideRequest) return;
    resetForm();
    setReplayGuide(true);
    // Solo debe reaccionar a una petición nueva
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guideRequest]);

  // Potential parent universe stories (exclude current story being edited)
  const potentialUniverses = stories.filter(
    (s) => s.id !== editingStoryId && (s.is_universe_root || !s.belongs_to_universe_id)
  );

  // La historia activa encabeza la biblioteca; el resto conserva su orden
  const libraryStories = [...stories].sort((a, b) => Number(b.id === activeStoryId) - Number(a.id === activeStoryId));
  const showGuide = needsGuide || replayGuide;
  const universeTitle = (id) => stories.find((s) => s.id === id)?.title;
  const universeSummary = isUniverseRoot
    ? 'Universo principal'
    : universeTitle(belongsToUniverseId)
    ? `Parte de ${universeTitle(belongsToUniverseId)}`
    : 'Historia independiente';

  return (
    <CustomModal
      open={open}
      onClose={() => {
        resetForm();
        setReplayGuide(false);
        onClose();
      }}
      title="Historias y proyectos"
      subtitle="Elige en qué trabajar, crea una historia nueva u organiza tus sagas"
      icon={AutoStoriesIcon}
      maxWidth="md"
    >
      {/* Hidden File Input for Story Cover Selection */}
      <input
        ref={coverFileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        style={{ display: 'none' }}
        onChange={handleCoverFileChange}
      />

      <ImageCropModal
        open={cropModalOpen}
        imageSrc={rawCoverImageSrc}
        aspectRatio="panoramic"
        shape="rounded"
        title="Recortar y Optimizar Portada"
        onClose={() => setCropModalOpen(false)}
        onCropComplete={handleCropComplete}
      />

      {/* ─── FORMULARIO DE CREACIÓN / EDICIÓN ─────────────────────────── */}
      {isCreating ? (
        <Box
          key="form"
          component="form"
          onSubmit={handleSubmit}
          sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, animation: 'detail-panel-in 260ms cubic-bezier(0.2, 0, 0, 1)' }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
            <IconAction label="Volver a tus historias" size="small" onClick={resetForm} sx={{ border: 1, borderColor: 'divider', borderRadius: 1.5 }}>
              <ArrowBackIcon fontSize="small" />
            </IconAction>
            <Typography component="h3" sx={{ m: 0, fontWeight: 800, fontSize: '1.05rem' }}>
              {editingStoryId ? 'Editar historia' : 'Nueva historia'}
            </Typography>
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '320px 1fr' }, gap: 2.5, alignItems: 'start' }}>
            {/* Portada */}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2 }}>
              <Box sx={{ borderRadius: '10px', overflow: 'hidden', border: 1, borderColor: 'divider' }}>
                <StoryCover url={coverUrl} title={title || 'Tu historia'} seed={editingStoryId || 'nueva'}>
                  {coverUrl && (
                    <Tooltip title="Quitar portada">
                      <IconButton
                        size="small"
                        aria-label="Quitar portada"
                        onClick={handleRemoveCover}
                        sx={{ position: 'absolute', top: 6, right: 6, bgcolor: 'rgba(58,43,31,0.78)', color: '#fff', '&:hover': { bgcolor: 'error.main' } }}
                      >
                        <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Tooltip>
                  )}
                </StoryCover>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                  Portada panorámica
                </Typography>
                <Box sx={{ display: 'flex', gap: 0.25, p: '2px', borderRadius: '8px', border: 1, borderColor: 'divider' }}>
                  {[
                    { mode: 'upload', label: 'Subir', Icon: FileUploadOutlinedIcon },
                    { mode: 'url', label: 'URL', Icon: LinkIcon },
                  ].map(({ mode, label, Icon }) => (
                    <Button
                      key={mode}
                      size="small"
                      color="inherit"
                      aria-pressed={coverMode === mode}
                      onClick={() => setCoverMode(mode)}
                      startIcon={<Icon sx={{ fontSize: '15px !important' }} />}
                      sx={{
                        minWidth: 0,
                        px: 1.2,
                        py: 0.2,
                        borderRadius: '6px',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        color: coverMode === mode ? 'primary.contrastText' : 'text.secondary',
                        bgcolor: coverMode === mode ? 'primary.main' : 'transparent',
                        '&:hover': { bgcolor: coverMode === mode ? 'primary.main' : 'action.hover' },
                      }}
                    >
                      {label}
                    </Button>
                  ))}
                </Box>
              </Box>

              {coverMode === 'upload' ? (
                <CustomButton
                  variant="outlined"
                  fullWidth
                  size="small"
                  startIcon={uploadingCover ? <CircularProgress size={16} /> : <FileUploadOutlinedIcon fontSize="small" />}
                  onClick={() => coverFileInputRef.current?.click()}
                  disabled={uploadingCover}
                >
                  {uploadingCover ? 'Subiendo y optimizando...' : 'Elegir imagen'}
                </CustomButton>
              ) : (
                <TextField
                  label="URL de la portada"
                  placeholder="https://…"
                  value={coverUrl}
                  onChange={(e) => setCoverUrl(e.target.value)}
                  fullWidth
                  size="small"
                />
              )}
            </Box>

            {/* Datos principales */}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                label="Título de la Historia *"
                placeholder="Ej: Crónicas del Alba, El Secreto de Dunwich…"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                fullWidth
                autoFocus
                InputProps={{ sx: { fontSize: '1.05rem', fontWeight: 700 } }}
              />
              <TextField
                label="Género Literario"
                placeholder="Ej: Fantasía Épica, Ciencia Ficción, Thriller…"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                fullWidth
                size="small"
              />
              <TextField
                label="Sinopsis / Resumen General"
                placeholder="Premisa, conflicto central y protagonistas…"
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                multiline
                rows={4}
                fullWidth
                InputProps={{ sx: { fontSize: '0.9rem' } }}
              />
            </Box>
          </Box>

          {/* Sagas y universos */}
          <Box sx={{ borderTop: 1, borderColor: 'divider' }}>
            <ButtonBase
              type="button"
              aria-expanded={showAdvanced}
              onClick={() => setShowAdvanced(!showAdvanced)}
              sx={{ width: '100%', display: 'flex', alignItems: 'center', gap: 1, py: 1.5, px: 0.5, textAlign: 'left', borderRadius: 1, '&:hover': { bgcolor: 'action.hover' } }}
            >
              <Typography component="span" sx={{ flexGrow: 1, fontSize: '0.88rem', fontWeight: 700 }}>
                Sagas y universos
              </Typography>
              <Typography component="span" variant="caption" color="text.secondary">
                {universeSummary}
              </Typography>
              <ExpandMoreIcon sx={{ fontSize: 20, color: 'text.secondary', transform: showAdvanced ? 'rotate(180deg)' : 'none', transition: 'transform 0.22s ease' }} />
            </ButtonBase>

            <Collapse in={showAdvanced} timeout={220} unmountOnExit>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.8, pt: 0.5, pb: 1.5, px: 0.5 }}>
                <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.5 }}>
                  Para trilogías, series o historias que ocurren en el mismo mundo.
                </Typography>

                {/* Es Saga / Universo Matriz Switch */}
                <FormControlLabel
                  control={
                    <Switch
                      checked={isUniverseRoot}
                      onChange={(e) => {
                        setIsUniverseRoot(e.target.checked);
                        if (e.target.checked) setBelongsToUniverseId('');
                      }}
                      color="primary"
                      size="small"
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        Esta historia es una Saga / Universo Principal
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Actívalo si este proyecto es el contenedor central de varios libros o spin-offs.
                      </Typography>
                    </Box>
                  }
                />

                {/* Vincular a Universo existente */}
                {!isUniverseRoot && potentialUniverses.length > 0 && (
                  <TextField
                    select
                    size="small"
                    label="Vincular como parte de una Saga existente"
                    value={belongsToUniverseId}
                    onChange={(e) => setBelongsToUniverseId(e.target.value)}
                    fullWidth
                    helperText="Selecciona a qué universo pertenece esta historia (por defecto: Historia independiente)"
                  >
                    <MenuItem value="">
                      <em>Ninguna (Historia Independiente)</em>
                    </MenuItem>
                    {potentialUniverses.map((univ) => (
                      <MenuItem key={univ.id} value={univ.id}>
                        {univ.title} {univ.is_universe_root ? '(Saga / Universo)' : ''}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              </Box>
            </Collapse>
          </Box>

          {/* Acciones */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, pt: 2, borderTop: 1, borderColor: 'divider' }}>
            {editingStoryId && onDeleteStory ? (
              <CustomButton variant="text" color="error" size="small" startIcon={<DeleteOutlineIcon fontSize="small" />} onClick={handleDelete}>
                Eliminar Historia
              </CustomButton>
            ) : <Box />}

            <Box sx={{ display: 'flex', gap: 1.5, ml: 'auto' }}>
              <CustomButton variant="outlined" color="inherit" onClick={resetForm} disabled={loading}>
                Cancelar
              </CustomButton>
              <CustomButton type="submit" loading={loading}>
                {editingStoryId ? 'Guardar Cambios' : 'Crear Historia'}
              </CustomButton>
            </Box>
          </Box>
        </Box>
      ) : (
        /* ─── BIBLIOTECA DE HISTORIAS ─────────────────────────────────── */
        <Box key="library" sx={{ display: 'flex', flexDirection: 'column', gap: 2, animation: 'detail-fade-in 240ms ease-out' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
            <Typography component="h3" sx={{ m: 0, fontWeight: 800, fontSize: '1.05rem' }}>
              Tu biblioteca
              <Box component="span" sx={{ ml: 1, px: 1, borderRadius: '10px', fontSize: '0.75rem', lineHeight: '20px', display: 'inline-block', verticalAlign: 'middle', bgcolor: 'action.hover', color: 'text.secondary' }}>
                {stories.length}
              </Box>
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto' }}>
              {!showGuide && (
                <Button size="small" color="inherit" startIcon={<HelpOutlineIcon />} onClick={() => setReplayGuide(true)} sx={{ color: 'text.secondary' }}>
                  ¿Cómo funciona?
                </Button>
              )}
              <CustomButton size="small" startIcon={<AddIcon fontSize="small" />} onClick={handleStartCreate}>
                Nueva historia
              </CustomButton>
            </Box>
          </Box>

          {showGuide && <StoryGuide hasStories={stories.length > 0} onFinish={finishGuide} onCreate={handleStartCreate} />}

          {stories.length === 0 ? (
            <Box sx={{ p: { xs: 3, sm: 5 }, textAlign: 'center', borderRadius: '12px', border: '2px dashed', borderColor: 'divider' }}>
              <Illustration name="library" width={{ xs: 190, sm: 240 }} sx={{ mb: 1.5 }} />
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
                Aún no tienes historias
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5, maxWidth: 320, mx: 'auto' }}>
                Crea tu primer proyecto para empezar a organizar personajes, escenas y líneas de tiempo.
              </Typography>
              <CustomButton startIcon={<AddIcon fontSize="small" />} onClick={handleStartCreate}>
                Crear mi primera historia
              </CustomButton>
            </Box>
          ) : (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
                gap: 2,
                maxHeight: { xs: '58vh', sm: showGuide ? '38vh' : '54vh' },
                overflowY: 'auto',
                p: 0.5,
              }}
            >
              {libraryStories.map((story) => {
                const isActive = story.id === activeStoryId;
                const universe = universeTitle(story.belongs_to_universe_id);
                // Una sola línea bajo el título: género y lugar dentro de la saga
                const meta = [story.genre, story.is_universe_root ? 'Saga' : universe && `Parte de ${universe}`]
                  .filter(Boolean)
                  .join(' · ');
                const updated = formatDate(story.updated_at || story.created_at);

                return (
                  <Box
                    key={story.id}
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      borderRadius: '10px',
                      overflow: 'hidden',
                      border: 1,
                      borderColor: isActive ? 'primary.main' : 'divider',
                      boxShadow: isActive ? (t) => `0 0 0 1px ${t.palette.primary.main}` : '0 1px 3px rgba(40,25,10,0.08)',
                      bgcolor: 'background.paper',
                      transition: 'box-shadow 0.2s ease, border-color 0.2s ease',
                      '&:hover': {
                        borderColor: 'primary.main',
                        boxShadow: isActive
                          ? (t) => `0 0 0 1px ${t.palette.primary.main}, 0 10px 22px -14px rgba(40,25,10,0.55)`
                          : '0 10px 22px -14px rgba(40,25,10,0.55)',
                      },
                    }}
                  >
                    <ButtonBase
                      aria-label={`Abrir ${story.title}`}
                      onClick={() => { onSelectStory(story.id); onClose(); }}
                      sx={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start', flexGrow: 1, textAlign: 'left', fontFamily: 'inherit' }}
                    >
                      <StoryCover url={story.cover_url} title={story.title} seed={story.id} />
                      <Box sx={{ px: 1.6, pt: 1.3, pb: 1.4 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                          <Typography noWrap sx={{ flexGrow: 1, minWidth: 0, fontWeight: 800, fontSize: '0.95rem', lineHeight: 1.35 }}>
                            {story.title}
                          </Typography>
                          {isActive && (
                            <Box component="span" sx={{ flexShrink: 0, px: 0.9, borderRadius: '10px', fontSize: '0.66rem', fontWeight: 800, lineHeight: '20px', bgcolor: 'primary.main', color: 'primary.contrastText' }}>
                              Activa
                            </Box>
                          )}
                        </Box>
                        <Typography noWrap sx={{ fontSize: '0.72rem', fontWeight: 700, color: 'primary.main', minHeight: '1.5em', lineHeight: 1.5 }}>
                          {meta}
                        </Typography>
                        <Typography
                          sx={{
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            minHeight: '3em',
                            mt: 0.6,
                            fontSize: '0.78rem',
                            lineHeight: 1.5,
                            color: story.synopsis ? 'text.secondary' : 'text.disabled',
                          }}
                        >
                          {story.synopsis || 'Sin sinopsis'}
                        </Typography>
                      </Box>
                    </ButtonBase>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, pl: 1.6, pr: 0.8, minHeight: 42, borderTop: 1, borderColor: 'divider' }}>
                      <Typography noWrap sx={{ minWidth: 0, fontSize: '0.7rem', color: 'text.secondary' }}>
                        {updated && `Actualizada ${updated}`}
                      </Typography>
                      <IconAction label="Editar historia" size="small" onClick={() => handleStartEdit(story)} sx={{ ml: 'auto', flexShrink: 0 }}>
                        <EditOutlinedIcon sx={{ fontSize: 18 }} />
                      </IconAction>
                    </Box>
                  </Box>
                );
              })}
            </Box>
          )}
        </Box>
      )}
    </CustomModal>
  );
}
