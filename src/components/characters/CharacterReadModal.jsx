import React from 'react';
import { Box, Typography, Avatar, Chip, Divider } from '@mui/material';
import { alpha } from '@mui/material/styles';
import PersonIcon from '@mui/icons-material/Person';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import StarIcon from '@mui/icons-material/Star';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import CustomModal from '../common/CustomModal';
import CustomButton from '../common/CustomButton';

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
 */
export default function CharacterReadModal({
  open,
  onClose,
  character,
  availableTags = EMPTY_ARRAY,
  availableFolders = EMPTY_ARRAY,
  customArchetypes = EMPTY_ARRAY,
  onEdit,
}) {
  if (!character) return null;

  const attr = character.attributes || {};
  const color = character.color_tag || null;
  const customArch = customArchetypes.find((a) => a.name === character.role_archetype);
  const folder = availableFolders.find((f) => f.id === character.folder_id);
  const tagIds = Array.isArray(character.custom_tag_ids) ? character.custom_tag_ids : [];
  const charTags = availableTags.filter((t) => tagIds.includes(t.id));

  const traitChips = [
    attr.gender,
    attr.alignment,
    attr.life_stage,
    attr.vital_status && attr.vital_status !== 'Vivo' ? attr.vital_status : null,
  ].filter(Boolean);

  const hasAnyText = [character.biography, attr.goal, attr.conflict, attr.strengths, attr.flaws, attr.notes].some(
    (v) => v && String(v).trim()
  );

  return (
    <CustomModal
      open={open}
      onClose={onClose}
      title="Ficha de Personaje"
      subtitle="Modo lectura"
      icon={PersonIcon}
      maxWidth="md"
      actions={
        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', width: '100%' }}>
          <CustomButton variant="outlined" onClick={onClose}>
            Cerrar
          </CustomButton>
          {onEdit && (
            <CustomButton startIcon={<EditOutlinedIcon />} onClick={() => onEdit(character)}>
              Editar
            </CustomButton>
          )}
        </Box>
      }
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        {/* Cabecera: foto + nombre + rol */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
          <Avatar
            src={character.avatar_url}
            alt={character.name}
            variant="rounded"
            sx={{
              width: { xs: 96, sm: 128 },
              height: { xs: 96, sm: 128 },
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
                label={character.role_archetype || 'Sin rol'}
                sx={{
                  fontWeight: 700,
                  ...(customArch?.color
                    ? { bgcolor: alpha(customArch.color, 0.18), color: customArch.color }
                    : {}),
                }}
              />
              {attr.is_special && <Chip size="small" icon={<StarIcon />} label="Especial" color="warning" variant="outlined" />}
              {character.is_global && <Chip size="small" icon={<PublicOutlinedIcon />} label="Global" variant="outlined" />}
              {character.is_template && <Chip size="small" icon={<BookmarkBorderIcon />} label="Plantilla" variant="outlined" />}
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
                    label={folder.name}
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

        <ReadSection title="Biografía" text={character.biography} />
        <ReadSection title="Objetivo" text={attr.goal} />
        <ReadSection title="Conflicto" text={attr.conflict} />
        <ReadSection title="Fortalezas" text={attr.strengths} />
        <ReadSection title="Defectos" text={attr.flaws} />
        <ReadSection title="Notas" text={attr.notes} />

        {!hasAnyText && (
          <Typography variant="body2" color="text.disabled" sx={{ fontStyle: 'italic' }}>
            Este personaje aún no tiene biografía ni notas. Usa «Editar» para completar su ficha.
          </Typography>
        )}
      </Box>
    </CustomModal>
  );
}
