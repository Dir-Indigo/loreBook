import React, { useState } from 'react';
import {
  Box,
  Typography,
  Avatar,
  Chip,
  Popover,
  TextField,
  InputAdornment,
  Checkbox,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import SearchIcon from '@mui/icons-material/Search';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import CheckIcon from '@mui/icons-material/Check';
import { characterAvatarSx } from '../../constants/characterAvatarStyles';
import { useTranslations } from 'next-intl';
import { useListLabel } from '../../i18n/lists';

/**
 * Selector de personajes con buscador, en un desplegable. Nació en las cartas de Tramas.
 * `multiple` marca y desmarca varios; si es `false` se elige uno y el desplegable se cierra.
 * Recibe los personajes tal como vienen de la base (name, role_archetype, avatar_url, color_tag).
 * `className` llega al desplegable y al buscador (el lienzo lo usa para no arrastrar las cartas).
 */
export default function CharacterPicker({
  anchorEl,
  onClose,
  characters = [],
  selectedIds = [],
  onSelect,
  multiple = true,
  title: givenTitle,
  className,
}) {
  const t = useTranslations('characterPicker');
  const listText = useListLabel();
  const title = givenTitle ?? t('title');
  const [search, setSearch] = useState('');

  const filtered = characters.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return c.name?.toLowerCase().includes(q) || c.role_archetype?.toLowerCase().includes(q) || listText('role', c.role_archetype)?.toLowerCase().includes(q);
  });

  const close = (e) => {
    e?.stopPropagation();
    setSearch('');
    onClose();
  };

  const select = (e, charId) => {
    e.stopPropagation();
    onSelect(charId);
    if (!multiple) close();
  };

  return (
    <Popover
      open={Boolean(anchorEl)}
      anchorEl={anchorEl}
      onClose={close}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      transformOrigin={{ vertical: 'top', horizontal: 'left' }}
      className={className}
      onClick={(e) => e.stopPropagation()}
      PaperProps={{
        sx: {
          width: 280,
          maxHeight: 360,
          borderRadius: 2.5,
          p: 1.2,
          boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
          border: 1,
          borderColor: 'divider',
          display: 'flex',
          flexDirection: 'column',
          gap: 1,
        },
      }}
    >
      {/* Popover Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 0.8, borderBottom: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
          <PeopleOutlineIcon sx={{ fontSize: 18, color: 'primary.main' }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 800, fontSize: '0.82rem' }}>
            {title}
          </Typography>
        </Box>
        <Chip
          size="small"
          label={multiple ? `${selectedIds.length}/${characters.length}` : characters.length}
          sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700 }}
        />
      </Box>

      {/* Search input */}
      {characters.length > 4 && (
        <TextField
          size="small"
          placeholder={t('filter')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={className}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
              </InputAdornment>
            ),
            sx: { height: 30, fontSize: '0.78rem', borderRadius: 1.5 },
          }}
        />
      )}

      {/* Character List */}
      <Box sx={{ flexGrow: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0.4, pr: 0.2, maxHeight: 220 }}>
        {filtered.length === 0 ? (
          <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
            {search ? t('noMatch') : t('empty')}
          </Typography>
        ) : (
          filtered.map((char) => {
            const isSelected = selectedIds.includes(char.id);
            return (
              <Box
                key={char.id}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                onClick={(e) => select(e, char.id)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' && e.key !== ' ') return;
                  e.preventDefault();
                  select(e, char.id);
                }}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexShrink: 0,
                  px: 0.8,
                  py: 0.5,
                  borderRadius: 1.5,
                  cursor: 'pointer',
                  bgcolor: isSelected ? (theme) => alpha(theme.palette.primary.main, 0.1) : 'transparent',
                  border: '1px solid',
                  borderColor: isSelected ? 'primary.main' : 'transparent',
                  transition: 'all 0.12s ease',
                  '&:hover': {
                    bgcolor: isSelected
                      ? (theme) => alpha(theme.palette.primary.main, 0.18)
                      : 'action.hover',
                  },
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0, flexGrow: 1 }}>
                  <Avatar
                    src={char.avatar_url}
                    alt={char.name}
                    sx={{
                      width: 24,
                      height: 24,
                      fontSize: '0.68rem',
                      bgcolor: char.color_tag || 'primary.main',
                      color: '#fff',
                      fontWeight: 700,
                      ...characterAvatarSx(char.color_tag, 1.5),
                    }}
                  >
                    {char.name?.charAt(0)}
                  </Avatar>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontSize: '0.78rem', fontWeight: isSelected ? 700 : 500 }} noWrap>
                      {char.name}
                    </Typography>
                    {char.role_archetype && (
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem', display: 'block' }} noWrap>
                        {listText('role', char.role_archetype)}
                      </Typography>
                    )}
                  </Box>
                </Box>

                {multiple ? (
                  <Checkbox
                    size="small"
                    tabIndex={-1}
                    checked={isSelected}
                    sx={{ p: 0.2, color: 'text.disabled', '&.Mui-checked': { color: 'primary.main' } }}
                  />
                ) : (
                  isSelected && <CheckIcon sx={{ fontSize: 18, color: 'primary.main' }} />
                )}
              </Box>
            );
          })
        )}
      </Box>
    </Popover>
  );
}
