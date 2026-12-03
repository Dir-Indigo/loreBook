import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Box, Typography, Avatar, Chip, Divider } from '@mui/material';
import { alpha } from '@mui/material/styles';
import PersonIcon from '@mui/icons-material/Person';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import StarIcon from '@mui/icons-material/Star';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import CharacterImageComposer from './CharacterImageComposer';
import CharacterGallery from './CharacterGallery';
import CustomModal from '../common/CustomModal';
import CustomButton from '../common/CustomButton';
import IconAction from '../common/IconAction';
import { useTranslations } from 'next-intl';
import { useListLabel } from '../../i18n/lists';

const EMPTY_ARRAY = [];

// Bloque de texto largo (biografía / psicología / notas) con saltos de línea respetados
function ReadSection({ title, text }) {
  if (!text || !String(text).trim()) return null;
  return (
    <Box>
      <Typography
        variant="overline"
        sx={{ display: 'block', fontWeight: 800, letterSpacing: '0.08em', color: 'text.secondary', lineHeight: 1.6, mb: 0.4 }}
      >
        {title}
      </Typography>
      <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7, fontSize: '0.98rem', color: 'text.primary' }}>
        {text}
      </Typography>
    </Box>
  );
}

/**
 * CharacterReadModal — Vista de solo lectura de la ficha de un personaje.
 * El botón "Editar" delega en onEdit (que abre el CharacterModal de edición existente).
 * `variant="modal"` la muestra en un diálogo; `variant="panel"` la monta en `portalTarget` (panel de detalles).
 */
export default function CharacterReadModal({
  open,
  onClose,
  character,
  availableTags = EMPTY_ARRAY,
  availableFolders = EMPTY_ARRAY,
  customArchetypes = EMPTY_ARRAY,
  onEdit,
  variant = 'modal',
  portalTarget = null,
  wide = false,
}) {
  const t = useTranslations('characterSheet');
  const tCommon = useTranslations('common');
  const listText = useListLabel();
  // Personaje cuya ficha se está preparando como imagen; con otro se vuelve a la lectura
  const [imageFor, setImageFor] = useState(null);
  if (!character) return null;
  const asImage = imageFor === character.id;
  const isPanel = variant === 'panel';
  const narrow = isPanel && !wide;

  const attr = character.attributes || {};
  const color = character.color_tag || null;
  const customArch = customArchetypes.find((a) => a.name === character.role_archetype);
  const folder = availableFolders.find((f) => f.id === character.folder_id);
  const tagIds = Array.isArray(character.custom_tag_ids) ? character.custom_tag_ids : [];
  const charTags = availableTags.filter((t) => tagIds.includes(t.id));

  const traitChips = [
    listText('gender', attr.gender),
    listText('alignment', attr.alignment),
    listText('lifeStage', attr.life_stage),
    attr.vital_status && attr.vital_status !== 'Vivo' ? listText('vitalStatus', attr.vital_status) : null,
  ].filter(Boolean);

  const hasAnyText = [character.biography, attr.goal, attr.conflict, attr.strengths, attr.flaws, attr.notes].some(
    (v) => v && String(v).trim()
  );

  const close = () => {
    setImageFor(null);
    onClose?.();
  };

  // Convierte la ficha en una imagen para compartir; no es una acción de la ficha, así que va aparte
  const imageButton = (
    <CustomButton
      variant="outlined"
      size="small"
      startIcon={asImage ? <DescriptionOutlinedIcon /> : <ImageOutlinedIcon />}
      onClick={() => setImageFor(asImage ? null : character.id)}
      sx={{ flexShrink: 0, whiteSpace: 'nowrap', bgcolor: 'background.paper' }}
    >
      {asImage ? t('backToSheet') : t('createImage')}
    </CustomButton>
  );

  const actions = (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, justifyContent: 'flex-end', width: '100%' }}>
      {!isPanel && <Box sx={{ mr: 'auto' }}>{imageButton}</Box>}
      <CustomButton variant="outlined" onClick={close}>
        {tCommon('close')}
      </CustomButton>
      {onEdit && !asImage && (
        <CustomButton startIcon={<EditOutlinedIcon />} onClick={() => onEdit(character)}>
          {t('edit')}
        </CustomButton>
      )}
    </Box>
  );

  const content = asImage ? (
      <CharacterImageComposer
        key={character.id}
        name={character.name || ''}
        role={listText('role', character.role_archetype) || ''}
        chips={[...traitChips, ...charTags.map((tag) => tag.name)]}
        // Las notas quedan fuera: suelen guardar secretos que no se quieren publicar
        sections={[
          { key: 'biography', title: t('biography'), text: character.biography },
          { key: 'goal', title: t('goal'), text: attr.goal },
          { key: 'conflict', title: t('conflict'), text: attr.conflict },
          { key: 'strengths', title: t('strengths'), text: attr.strengths },
          { key: 'flaws', title: t('flaws'), text: attr.flaws },
        ].filter((section) => section.text && String(section.text).trim())}
        avatarUrl={character.avatar_url}
        color={color}
      />
  ) : (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        {/* Cabecera: foto + nombre + rol */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
          <Avatar
            src={character.avatar_url}
            alt={character.name}
            variant="rounded"
            sx={{
              width: narrow ? 88 : { xs: 96, sm: 128 },
              height: narrow ? 88 : { xs: 96, sm: 128 },
              borderRadius: 3,
              bgcolor: color || 'primary.main',
              color: '#ffffff',
              fontSize: '2.8rem',
              fontWeight: 800,
              flexShrink: 0,
              border: '2px solid',
              borderColor: color ? alpha(color, 0.6) : 'divider',
              boxShadow: color ? `0 6px 20px ${alpha(color, 0.3)}` : '0 4px 14px rgba(0,0,0,0.12)',
            }}
          >
            {character.name?.charAt(0)?.toUpperCase()}
          </Avatar>

          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 800, lineHeight: 1.2, wordBreak: 'break-word' }}>
              {character.name}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.7, mt: 1 }}>
              <Chip
                size="small"
                label={listText('role', character.role_archetype) || t('noRole')}
                sx={{
                  fontWeight: 700,
                  ...(customArch?.color
                    ? { bgcolor: alpha(customArch.color, 0.18), color: customArch.color }
                    : {}),
                }}
              />
              {attr.is_special && <Chip size="small" icon={<StarIcon />} label={t('special')} color="warning" variant="outlined" />}
              {character.is_global && <Chip size="small" icon={<PublicOutlinedIcon />} label={t('global')} variant="outlined" />}
              {character.is_template && <Chip size="small" icon={<BookmarkBorderIcon />} label={t('template')} variant="outlined" />}
              {traitChips.map((t) => (
                <Chip key={t} size="small" label={t} variant="outlined" />
              ))}
            </Box>
            {(folder || charTags.length > 0) && (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.7, mt: 1 }}>
                {folder && (
                  <Chip
                    size="small"
                    variant="outlined"
                    icon={<FolderOutlinedIcon sx={{ color: `${folder.color || 'inherit'} !important` }} />}
                    label={listText('folder', folder.name)}
                  />
                )}
                {charTags.map((t) => (
                  <Chip
                    key={t.id}
                    size="small"
                    label={t.name}
                    sx={t.color ? { bgcolor: alpha(t.color, 0.18), color: t.color, fontWeight: 600 } : undefined}
                  />
                ))}
              </Box>
            )}
          </Box>
        </Box>

        <Divider />

        <CharacterGallery key={character.id} characterId={character.id} characterName={character.name} color={color} />

        <ReadSection title={t('biography')} text={character.biography} />
        <ReadSection title={t('goal')} text={attr.goal} />
        <ReadSection title={t('conflict')} text={attr.conflict} />
        <ReadSection title={t('strengths')} text={attr.strengths} />
        <ReadSection title={t('flaws')} text={attr.flaws} />
        <ReadSection title={t('notes')} text={attr.notes} />

        {!hasAnyText && (
          <Typography variant="body2" color="text.disabled" sx={{ fontStyle: 'italic' }}>
            {t('empty')}
          </Typography>
        )}
      </Box>
  );

  if (isPanel) {
    if (!open || !portalTarget) return null;
    return createPortal(
      // La clave cambia con el personaje: así se repite la animación al pasar de una ficha a otra
      <Box key={character.id} sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0, animation: 'detail-panel-in 260ms cubic-bezier(0.2, 0, 0, 1)' }}>
        <Box className="detail-panel-bar detail-subheader" sx={{ display: 'flex', alignItems: 'center', gap: 1.2, px: 1.5, py: 1.2, borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}>
          <IconAction label={t('back')} size="small" onClick={asImage ? () => setImageFor(null) : close} sx={{ border: 1, borderColor: 'divider', borderRadius: 1.5, bgcolor: 'background.paper' }}>
            <ArrowBackIcon fontSize="small" />
          </IconAction>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography component="h2" noWrap sx={{ m: 0, fontWeight: 800, fontSize: '0.95rem', lineHeight: 1.3 }}>
              {t(asImage ? 'imageTitle' : 'title')}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', lineHeight: 1.3 }}>
              {t(asImage ? 'imageHint' : 'readMode')}
            </Typography>
          </Box>
          {/* Dentro de la imagen basta la flecha para volver */}
          {!asImage && imageButton}
        </Box>
        <Box sx={{ flexGrow: 1, minHeight: 0, overflowY: 'auto', p: 2 }}>{content}</Box>
        <Box className="detail-panel-bar" sx={{ px: 2, py: 1.5, borderTop: 1, borderColor: 'divider', flexShrink: 0 }}>{actions}</Box>
      </Box>,
      portalTarget
    );
  }

  return (
    <CustomModal
      open={open}
      onClose={close}
      title={t('title')}
      subtitle={t('readMode')}
      icon={PersonIcon}
      maxWidth="md"
      actions={actions}
    >
      {content}
    </CustomModal>
  );
}
