import React, { useState } from 'react';
import {
  Box,
  Button,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Tooltip,
} from '@mui/material';
import FormatBoldIcon from '@mui/icons-material/FormatBold';
import RemoveIcon from '@mui/icons-material/Remove';
import AddIcon from '@mui/icons-material/Add';
import CheckIcon from '@mui/icons-material/Check';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import FontDownloadOutlinedIcon from '@mui/icons-material/FontDownloadOutlined';
import FormatLineSpacingIcon from '@mui/icons-material/FormatLineSpacing';
import WidthNormalOutlinedIcon from '@mui/icons-material/WidthNormalOutlined';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import TextFieldsIcon from '@mui/icons-material/TextFields';
import {
  WRITING_THEMES,
  WRITING_FONTS,
  WRITING_WIDTHS,
  SIZE_LIMITS,
} from '../../hooks/useWritingPrefs';

const LINE_SPACINGS = [
  { value: 1.5, label: 'Compacto' },
  { value: 1.85, label: 'Normal' },
  { value: 2.2, label: 'Amplio' },
];

// Cada entrada del menú "Vista" abre un submenú lateral con sus opciones
const SUBMENUS = [
  { key: 'theme', label: 'Tema', icon: PaletteOutlinedIcon },
  { key: 'font', label: 'Fuente', icon: FontDownloadOutlinedIcon },
  { key: 'lineHeight', label: 'Interlineado', icon: FormatLineSpacingIcon },
  { key: 'width', label: 'Ancho del texto', icon: WidthNormalOutlinedIcon },
];

const optionsFor = (key, prefs) => {
  if (key === 'theme') {
    return Object.entries(WRITING_THEMES).map(([value, t]) => ({ value, label: t.label, selected: prefs.theme === value }));
  }
  if (key === 'font') {
    return Object.entries(WRITING_FONTS).map(([value, f]) => ({ value, label: f.label, selected: prefs.font === value, fontFamily: f.family }));
  }
  if (key === 'lineHeight') {
    return LINE_SPACINGS.map(({ value, label }) => ({ value, label, selected: Math.abs(prefs.lineHeight - value) < 0.03 }));
  }
  return Object.entries(WRITING_WIDTHS).map(([value, label]) => ({ value, label, selected: prefs.width === value }));
};

/**
 * Barra del editor: negrita, tamaño de letra y el menú "Vista" (tema, fuente, interlineado y ancho).
 * Los botones usan onMouseDown para no quitar la selección del texto antes de aplicar el formato.
 * Con `compact` (teléfono) los controles son más estrechos y las opciones se abren dentro del mismo menú.
 */
export default function WritingToolbar({ onBold, prefs, onChangePrefs, onResetPrefs, tone, compact = false }) {
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [subMenu, setSubMenu] = useState({ key: null, anchor: null });
  const keepSelection = (e) => e.preventDefault();
  const borderColor = tone?.border || 'divider';

  const closeAll = () => {
    setSubMenu({ key: null, anchor: null });
    setMenuAnchor(null);
  };

  const choose = (key, value) => {
    onChangePrefs({ [key]: value });
    closeAll();
  };

  const optionItems = subMenu.key
    ? optionsFor(subMenu.key, prefs).map((option) => (
        <MenuItem key={option.value} onClick={() => choose(subMenu.key, option.value)}>
          <ListItemIcon sx={{ minWidth: 28 }}>
            {option.selected && <CheckIcon fontSize="small" />}
          </ListItemIcon>
          <ListItemText
            primaryTypographyProps={{ fontSize: '0.85rem', fontFamily: option.fontFamily, fontWeight: option.selected ? 700 : 400 }}
          >
            {option.label}
          </ListItemText>
        </MenuItem>
      ))
    : [];
  // En el teléfono no hay sitio a un lado: las opciones reemplazan la lista, con un regreso arriba
  const showInline = compact && Boolean(subMenu.key);

  return (
    <Box
      role="group"
      aria-label="Formato del texto"
      sx={{ display: 'flex', flexShrink: 0, alignItems: 'center', height: compact ? 36 : 34, border: 1, borderColor, borderRadius: 1.8, bgcolor: tone ? 'transparent' : 'background.paper', overflow: 'hidden' }}
    >
      <Tooltip title="Negrita (Ctrl+B)">
        <IconButton
          size="small"
          onMouseDown={keepSelection}
          onClick={onBold}
          aria-label="Negrita"
          sx={{ width: compact ? 32 : 36, height: '100%', borderRadius: 0, borderRight: 1, borderColor, color: 'inherit' }}
        >
          <FormatBoldIcon sx={{ fontSize: 18 }} />
        </IconButton>
      </Tooltip>

      <Tooltip title="Letra más pequeña">
        <span>
          <IconButton
            size="small"
            onClick={() => onChangePrefs({ size: prefs.size - 1 })}
            disabled={prefs.size <= SIZE_LIMITS.min}
            aria-label="Reducir tamaño de letra"
            sx={{ width: compact ? 28 : 30, height: 32, borderRadius: 0, color: 'inherit' }}
          >
            <RemoveIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </span>
      </Tooltip>
      <Box component="span" sx={{ minWidth: compact ? 20 : 24, textAlign: 'center', fontSize: '0.8rem', fontWeight: 700 }}>
        {prefs.size}
      </Box>
      <Tooltip title="Letra más grande">
        <span>
          <IconButton
            size="small"
            onClick={() => onChangePrefs({ size: prefs.size + 1 })}
            disabled={prefs.size >= SIZE_LIMITS.max}
            aria-label="Aumentar tamaño de letra"
            sx={{ width: compact ? 28 : 30, height: 32, borderRadius: 0, color: 'inherit' }}
          >
            <AddIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </span>
      </Tooltip>

      <Button
        size="small"
        color="inherit"
        endIcon={compact ? null : <KeyboardArrowDownIcon sx={{ fontSize: 18 }} />}
        onClick={(e) => setMenuAnchor(e.currentTarget)}
        aria-label={compact ? 'Vista del texto' : undefined}
        aria-haspopup="menu"
        aria-expanded={Boolean(menuAnchor)}
        sx={{ height: '100%', minWidth: compact ? 36 : 64, py: 0, px: compact ? 0 : 1.2, borderRadius: 0, borderLeft: 1, borderColor, textTransform: 'none', fontWeight: 700, fontSize: '0.8rem' }}
      >
        {compact ? <TextFieldsIcon sx={{ fontSize: 19 }} /> : 'Vista'}
      </Button>

      {/* Menú principal */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={closeAll}
        PaperProps={{ sx: { minWidth: 210, borderRadius: 2 } }}
      >
        {showInline ? [
          <MenuItem key="back" onClick={() => setSubMenu({ key: null, anchor: null })} sx={{ gap: 1, borderBottom: 1, borderColor: 'divider' }}>
            <ArrowBackIcon fontSize="small" />
            <ListItemText primaryTypographyProps={{ fontSize: '0.85rem', fontWeight: 800 }}>
              {SUBMENUS.find((item) => item.key === subMenu.key)?.label}
            </ListItemText>
          </MenuItem>,
          ...optionItems,
        ] : [
          ...SUBMENUS.map(({ key, label, icon: Icon }) => (
            <MenuItem
              key={key}
              selected={subMenu.key === key}
              onClick={(e) => setSubMenu({ key, anchor: e.currentTarget })}
              onMouseEnter={compact ? undefined : (e) => setSubMenu({ key, anchor: e.currentTarget })}
            >
              <ListItemIcon><Icon fontSize="small" /></ListItemIcon>
              <ListItemText primaryTypographyProps={{ fontSize: '0.85rem' }}>{label}</ListItemText>
              <ChevronRightIcon fontSize="small" sx={{ ml: 1, color: 'text.secondary' }} />
            </MenuItem>
          )),
          <Divider key="divider" />,
          <MenuItem
            key="reset"
            onClick={() => {
              onResetPrefs();
              closeAll();
            }}
            onMouseEnter={compact ? undefined : () => setSubMenu({ key: null, anchor: null })}
          >
            <ListItemIcon><RestartAltIcon fontSize="small" /></ListItemIcon>
            <ListItemText primaryTypographyProps={{ fontSize: '0.85rem' }}>Restablecer vista</ListItemText>
          </MenuItem>,
        ]}
      </Menu>

      {/* Submenú lateral con las opciones de la entrada seleccionada */}
      <Menu
        anchorEl={subMenu.anchor}
        open={Boolean(!compact && subMenu.key && subMenu.anchor)}
        onClose={closeAll}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        autoFocus={false}
        disableAutoFocusItem
        disableAutoFocus
        disableEnforceFocus
        disableRestoreFocus
        hideBackdrop
        sx={{ pointerEvents: 'none' }}
        PaperProps={{ sx: { minWidth: 180, borderRadius: 2, pointerEvents: 'auto' } }}
      >
        {optionItems}
      </Menu>
    </Box>
  );
}
