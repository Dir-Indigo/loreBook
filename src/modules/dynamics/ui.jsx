import React, { useState } from 'react';
import { Box, Typography, Avatar, TextField, Button, ButtonBase, Chip } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import BookmarkAddOutlinedIcon from '@mui/icons-material/BookmarkAddOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SwapHorizOutlinedIcon from '@mui/icons-material/SwapHorizOutlined';
import CustomButton from '../../components/common/CustomButton';
import CharacterPicker from '../../components/characters/CharacterPicker';
import { characterAvatarSx } from '../../constants/characterAvatarStyles';
import { useTranslations } from 'next-intl';

// Piezas compartidas por las dinámicas

const PANEL_SHADOW = '0 3px 10px rgba(40,25,10,0.14)';

// Color de acento de cada dinámica, tomado de los colores del tema activo
export function useTone(index = 0) {
  const { palette } = useTheme();
  const tones = palette.custom?.tagColors || [palette.primary.main];
  return tones[index % tones.length];
}

// Velo de color sobre el papel, sin perder la opacidad del fondo
export const tint = (color, amount) => `linear-gradient(${alpha(color, amount)}, ${alpha(color, amount)})`;

export function CharacterAvatar({ character, size = 48 }) {
  return (
    <Avatar
      src={character.avatar || undefined}
      alt={character.name}
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        bgcolor: character.color || 'primary.main',
        color: '#fff',
        fontWeight: 800,
        fontSize: size * 0.4,
        ...characterAvatarSx(character.color),
      }}
    >
      {character.name.charAt(0).toUpperCase()}
    </Avatar>
  );
}

export function GamePanel({ children, sx }) {
  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'divider',
        borderRadius: 3,
        p: { xs: 1.8, sm: 2.4 },
        boxShadow: PANEL_SHADOW,
        minWidth: 0,
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}

export function SectionLabel({ children }) {
  return (
    <Typography variant="caption" sx={{ display: 'block', mb: 1, fontWeight: 800, fontSize: '0.68rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'text.secondary' }}>
      {children}
    </Typography>
  );
}

export function IconTile({ Icon, tone, size = 46 }) {
  const fallback = useTone(0);
  const color = tone || fallback;
  return (
    <Box
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 2,
        bgcolor: 'background.paper',
        backgroundImage: tint(color, 0.18),
        border: `1px solid ${alpha(color, 0.45)}`,
        color,
      }}
    >
      <Icon sx={{ fontSize: size * 0.55 }} />
    </Box>
  );
}

export function StatTile({ value, label, Icon }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, px: 1.6, py: 1, minWidth: 118, borderRadius: 2, bgcolor: 'background.paper', border: 1, borderColor: 'divider' }}>
      {Icon && <Icon sx={{ fontSize: 22, color: 'primary.main' }} />}
      <Box>
        <Typography sx={{ fontWeight: 800, fontSize: '1.3rem', lineHeight: 1.1 }}>{value}</Typography>
        <Typography variant="caption" color="text.secondary">{label}</Typography>
      </Box>
    </Box>
  );
}

// Retrato grande: franja del color del personaje, foto, nombre y papel
export function PortraitCard({ character, children }) {
  const t = useTranslations('dynamics.ui');
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', minWidth: 0, overflow: 'hidden', borderRadius: 3, bgcolor: 'background.paper', border: 1, borderColor: 'divider', boxShadow: PANEL_SHADOW }}>
      <Box sx={{ width: '100%', height: 60, backgroundImage: (t) => tint(character.color || t.palette.primary.main, 0.3) }} />
      <Box sx={{ mt: '-48px' }}>
        <CharacterAvatar character={character} size={96} />
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.8, width: '100%', flex: 1, px: 1.6, pt: 1, pb: 1.6, minWidth: 0 }}>
        <Typography variant="subtitle1" noWrap sx={{ maxWidth: '100%', fontWeight: 800, lineHeight: 1.3 }}>{character.name}</Typography>
        <Chip size="small" label={character.role || t('noRole')} sx={{ maxWidth: '100%' }} />
        {children}
      </Box>
    </Box>
  );
}

// Elegir un personaje con el mismo selector (con buscador) de las cartas de Tramas
export function CharacterSelect({ label, value, characters, onChange, compact = false }) {
  const t = useTranslations('dynamics.ui');
  const [anchor, setAnchor] = useState(null);
  const selected = characters.find((c) => c.id === value);
  const open = (e) => setAnchor(e.currentTarget);

  return (
    <>
      {compact ? (
        <Button size="small" variant="outlined" color="inherit" aria-haspopup="dialog" startIcon={<SwapHorizOutlinedIcon />} onClick={open} sx={{ borderColor: 'divider' }}>
          {t('change')}
        </Button>
      ) : (
        <ButtonBase
          aria-haspopup="dialog"
          onClick={open}
          sx={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-start',
            gap: 1.2,
            px: 1.2,
            py: 0.9,
            textAlign: 'left',
            fontFamily: 'inherit',
            border: 1,
            borderColor: 'divider',
            borderRadius: 2,
            bgcolor: 'background.paper',
            '&:hover, &.Mui-focusVisible': { borderColor: 'primary.main' },
          }}
        >
          {selected && <CharacterAvatar character={selected} size={36} />}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.3 }}>{label}</Typography>
            <Typography variant="body2" noWrap sx={{ fontWeight: 800 }}>{selected?.name || t('chooseCharacter')}</Typography>
          </Box>
          <ExpandMoreIcon sx={{ color: 'text.secondary' }} />
        </ButtonBase>
      )}
      <CharacterPicker
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        characters={characters.map((c) => c.source)}
        selectedIds={value ? [value] : []}
        onSelect={onChange}
        multiple={false}
        title={label}
      />
    </>
  );
}

// Espacio para que quien escribe responda a lo que propone la dinámica
export function AnswerField({ label, value, onChange, placeholder }) {
  return (
    <TextField
      multiline
      minRows={3}
      fullWidth
      label={label}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

// Guarda el resultado como idea; queda marcado hasta que el resultado cambie (`resultKey`)
export function SaveIdeaButton({ onSave, resultKey, label, disabled = false }) {
  const t = useTranslations('dynamics.ui');
  const [savedKey, setSavedKey] = useState(null);
  const [saving, setSaving] = useState(false);
  const saved = savedKey === resultKey;

  const handleClick = async () => {
    setSaving(true);
    const ok = await onSave();
    setSaving(false);
    if (ok) setSavedKey(resultKey);
  };

  return (
    <CustomButton
      variant="outlined"
      loading={saving}
      disabled={disabled || saved}
      startIcon={saved ? <CheckCircleOutlineIcon /> : <BookmarkAddOutlinedIcon />}
      onClick={handleClick}
    >
      {saved ? t('saved') : (label ?? t('save'))}
    </CustomButton>
  );
}
