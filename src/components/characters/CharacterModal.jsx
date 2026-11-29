import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Box,
  Typography,
  TextField,
  MenuItem,
  Avatar,
  FormControlLabel,
  Switch,
  Divider,
  Grid,
  Tooltip,
  Collapse,
  Button,
  ButtonBase,
  CircularProgress,
  Tabs, Tab,
  Chip,
  Menu,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import PersonIcon from '@mui/icons-material/Person';
import CheckIcon from '@mui/icons-material/Check';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import PublicIcon from '@mui/icons-material/Public';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import LinkIcon from '@mui/icons-material/Link';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';
import StarIcon from '@mui/icons-material/Star';
import PsychologyOutlinedIcon from '@mui/icons-material/PsychologyOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useConfirm } from '../../context/FeedbackContext';
import CustomModal from '../common/CustomModal';
import CustomButton from '../common/CustomButton';
import ImageCropModal from '../common/ImageCropModal';
import { uploadCharacterAvatar } from '../../services/storageService';
import { CHARACTER_AVATAR_RADIUS, characterAvatarSx } from '../../constants/characterAvatarStyles';
import { extractDominantColor } from '../../utils/imageOptimizer';
import { CHARACTER_ARCHETYPES,
  CHARACTER_COLOR_PALETTE,
  CHARACTER_GENDERS,
  CHARACTER_ALIGNMENTS,
  CHARACTER_LIFE_STAGES,
  CHARACTER_VITAL_STATUSES } from '../../constants/constants';
import IconAction from '../common/IconAction';
import { submitOnShortcut } from '../../utils/formShortcuts';
import EventColorSelector from '../canvas/EventColorSelector';
import { useWorkspaceView } from '../../context/WorkspaceViewContext';

const EMPTY_ARRAY = [];

// Acciones fijas al pie cuando la ficha vive en el panel de detalles
const panelActionsSx = {
  position: 'sticky',
  bottom: 0,
  zIndex: 2,
  display: 'flex',
  justifyContent: 'flex-end',
  gap: 1.5,
  mt: 'auto',
  mx: -2,
  px: 2,
  py: 1.5,
  borderTop: 1,
  borderColor: 'divider',
};

/**
 * Ficha de personaje (crear, editar o clonar).
 * `variant="modal"` la muestra en un diálogo; `variant="panel"` la monta en `portalTarget`
 * (el panel de detalles). En ese caso el borrador se conserva aunque el panel se cierre o cambie de vista.
 */
export default function CharacterModal({
  open,
  onClose,
  character = null,
  availableTags = EMPTY_ARRAY,
  availableFolders = EMPTY_ARRAY,
  customArchetypes = EMPTY_ARRAY,
  defaultFolderId = null,
  onOpenTagManager,
  onOpenArchetypeManager,
  onSave,
  onClone,
  isCloneMode = false,
  variant = 'modal',
  portalTarget = null,
  wide = false,
  onDirtyChange,
}) {
  const isPanel = variant === 'panel';
  // En el panel angosto los campos van en una sola columna
  const halfColumn = isPanel && !wide ? 12 : 6;
  const confirm = useConfirm();
  const [initToken, setInitToken] = useState(0);
  const [name, setName] = useState('');
  const [roleArchetype, setRoleArchetype] = useState('Protagonista');
  const [biography, setBiography] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [colorTag, setColorTag] = useState('');
  const [isTemplate, setIsTemplate] = useState(false);
  const [isGlobal, setIsGlobal] = useState(false);
  const [cloneSuffix, setCloneSuffix] = useState(' (Versión Alterna)');
  
  // Folder & Custom Tags
  const [folderId, setFolderId] = useState('');
  const [selectedTagIds, setSelectedTagIds] = useState([]);
  const [roleTab, setRoleTab] = useState(0); // 0=Estándar, 1=Propios
  const [roleAnchorEl, setRoleAnchorEl] = useState(null);
  const isRoleMenuOpen = Boolean(roleAnchorEl);

  // Extended narrative & psychological fields (stored in attributes jsonb)
  const [goal, setGoal] = useState('');
  const [conflict, setConflict] = useState('');
  const [strengths, setStrengths] = useState('');
  const [flaws, setFlaws] = useState('');
  const [notes, setNotes] = useState('');

  // Trait & Character Data fields (stored in attributes jsonb)
  const [gender, setGender] = useState('');
  const [alignment, setAlignment] = useState('');
  const [lifeStage, setLifeStage] = useState('');
  const [vitalStatus, setVitalStatus] = useState('Vivo');
  const [isSpecial, setIsSpecial] = useState(false);

  // Sección adicional abierta: 'psychology' | 'traits' | 'settings' | null
  const [openSection, setOpenSection] = useState(null);
  // «Más opciones» guarda las tres secciones y empieza plegado
  const [showMore, setShowMore] = useState(false);

  // Avatar upload & cropping state
  const [avatarMode, setAvatarMode] = useState('upload');
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [rawImageSrc, setRawImageSrc] = useState(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const fileInputRef = useRef(null);
  // Color con el que nacen los personajes nuevos. Va en una referencia: cambiarlo no debe reiniciar la ficha abierta
  const theme = useTheme();
  const { defaultCharacterColor, setDefaultCharacterColor } = useWorkspaceView();
  const defaultColorRef = useRef(defaultCharacterColor);
  defaultColorRef.current = defaultCharacterColor;

  useEffect(() => {
    if (!open) return;

    if (character) {
      setName(character.name || '');
      const arch = character.role_archetype || 'Protagonista';
      setRoleArchetype(arch);
      const isCustomArch = customArchetypes.some((a) => a.name === arch);
      setRoleTab(isCustomArch ? 1 : 0);
      setBiography(character.biography || '');
      setAvatarUrl(character.avatar_url || '');
      setColorTag(character.color_tag || '');
      setIsTemplate(Boolean(character.is_template));
      setIsGlobal(Boolean(character.is_global));
      setFolderId(character.folder_id || '');
      setSelectedTagIds(Array.isArray(character.custom_tag_ids) ? character.custom_tag_ids : []);
      
      const attr = character.attributes || {};
      setGoal(attr.goal || '');
      setConflict(attr.conflict || '');
      setStrengths(attr.strengths || '');
      setFlaws(attr.flaws || '');
      setNotes(attr.notes || '');

      setGender(attr.gender || '');
      setAlignment(attr.alignment || '');
      setLifeStage(attr.life_stage || '');
      setVitalStatus(attr.vital_status || 'Vivo');
      setIsSpecial(Boolean(attr.is_special));

      // Si ya hay trasfondo escrito, su sección aparece abierta
      setOpenSection(attr.goal || attr.conflict || attr.strengths || attr.flaws || attr.notes ? 'psychology' : null);
      if (character.avatar_url?.startsWith('http') && !character.avatar_url.includes('supabase.co/storage')) {
        setAvatarMode('url');
      } else {
        setAvatarMode('upload');
      }
    } else {
      setName('');
      setRoleArchetype('Protagonista');
      setBiography('');
      setAvatarUrl('');
      setColorTag(defaultColorRef.current || '');
      setIsTemplate(false);
      setIsGlobal(false);
      const initialFolder = defaultFolderId || (availableFolders && availableFolders[0]?.id) || '';
      setFolderId(initialFolder);
      setSelectedTagIds([]);
      setGoal('');
      setConflict('');
      setStrengths('');
      setFlaws('');
      setNotes('');
      setGender('');
      setAlignment('');
      setLifeStage('');
      setVitalStatus('Vivo');
      setIsSpecial(false);
      setOpenSection(null);
      setAvatarMode('upload');
    }
    setCloneSuffix(' (Versión Alterna)');
    setShowMore(false);
    setInitToken((token) => token + 1);
  }, [character, open, isCloneMode, defaultFolderId]);

  // Foto de los campos para saber si hay cambios sin guardar (lo usa el panel antes de descartar)
  const formSnapshot = JSON.stringify([
    name, roleArchetype, biography, avatarUrl, colorTag, isTemplate, isGlobal, cloneSuffix, folderId, selectedTagIds,
    goal, conflict, strengths, flaws, notes, gender, alignment, lifeStage, vitalStatus, isSpecial,
  ]);
  const [baseline, setBaseline] = useState(null);
  useEffect(() => {
    setBaseline(formSnapshot);
    // Solo se vuelve a fijar cuando se cargan los datos de la ficha
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initToken]);
  const isDirty = open && baseline !== null && formSnapshot !== baseline;

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const requestClose = async () => {
    if (isDirty) {
      const accepted = await confirm({
        title: 'Descartar cambios',
        description: 'Lo que cambiaste en esta ficha no se ha guardado.',
        confirmText: 'Descartar',
        cancelText: 'Seguir editando',
        tone: 'danger',
      });
      if (!accepted) return;
    }
    onClose();
  };

  // Automatically extract dominant color when a URL is provided
  useEffect(() => {
    if (avatarMode === 'url' && avatarUrl && avatarUrl.trim().startsWith('http')) {
      const timer = setTimeout(async () => {
        const dominantColor = await extractDominantColor(avatarUrl.trim());
        if (dominantColor) {
          setColorTag(dominantColor);
        }
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [avatarUrl, avatarMode]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setRawImageSrc(reader.result);
      setCropModalOpen(true);
      e.target.value = '';
    };
    reader.readAsDataURL(file);
  };

  const handleCropComplete = async (optimizedBlob, previewUrl) => {
    setUploadingAvatar(true);
    try {
      const dominantColor = await extractDominantColor(optimizedBlob);
      if (dominantColor) {
        setColorTag(dominantColor);
      }

      const result = await uploadCharacterAvatar(optimizedBlob, character?.id || 'new');
      if (result?.url) {
        setAvatarUrl(result.url);
      } else {
        setAvatarUrl(previewUrl);
      }
    } catch (err) {
      console.error('Error uploading avatar:', err);
      setAvatarUrl(previewUrl);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = () => {
    setAvatarUrl('');
  };

  const handleToggleTag = (tagId) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (isCloneMode && character) {
      await onClone(character.id, {
        nameSuffix: cloneSuffix,
        isTemplate: isTemplate,
      });
    } else {
      const attributes = {
        ...(character?.attributes || {}),
        goal: goal.trim(),
        conflict: conflict.trim(),
        strengths: strengths.trim(),
        flaws: flaws.trim(),
        notes: notes.trim(),
        gender: gender || '',
        alignment: alignment || '',
        life_stage: lifeStage || '',
        vital_status: vitalStatus || 'Vivo',
        is_special: Boolean(isSpecial),
      };

      await onSave({
        name: name.trim(),
        role_archetype: roleArchetype,
        biography: biography.trim(),
        avatar_url: avatarUrl.trim(),
        color_tag: colorTag,
        is_template: isTemplate,
        is_global: isGlobal,
        folder_id: folderId || null,
        custom_tag_ids: selectedTagIds,
        attributes,
      });
    }
  };

  const title = isCloneMode
    ? 'Clonar Personaje / Versión Alterna'
    : character
    ? 'Editar Ficha de Personaje'
    : 'Crear Nuevo Personaje';
  const subtitle = isCloneMode
    ? 'Genera una copia exacta para reutilizar como plantilla o variante'
    : 'Define los datos esenciales de tu personaje';

  // Resumen de cada sección plegada, para saber dónde hay información sin abrirla
  const psychologyCount = [goal, conflict, strengths, flaws, notes].filter((value) => value.trim()).length;
  const traitCount =
    [gender, lifeStage, alignment].filter(Boolean).length + (vitalStatus !== 'Vivo' ? 1 : 0) + (isSpecial ? 1 : 0);
  const settingsSummary = [avatarUrl && 'Con foto', isGlobal && 'Global'].filter(Boolean).join(' · ');

  // Son funciones y no componentes para que los campos no se vuelvan a montar al escribir
  const renderSection = (id, label, summary, children) => {
    const expanded = openSection === id;
    return (
      <Box sx={{ borderTop: 1, borderColor: 'divider' }}>
        <ButtonBase
          type="button"
          aria-expanded={expanded}
          onClick={() => setOpenSection(expanded ? null : id)}
          sx={{ width: '100%', display: 'flex', alignItems: 'center', gap: 1, py: 1.5, px: 0.5, textAlign: 'left', borderRadius: 1, '&:hover': { bgcolor: 'action.hover' } }}
        >
          <Typography component="span" sx={{ flexGrow: 1, fontSize: '0.88rem', fontWeight: 700 }}>
            {label}
          </Typography>
          {summary && (
            <Typography component="span" variant="caption" color="text.secondary">
              {summary}
            </Typography>
          )}
          <ExpandMoreIcon
            sx={{ fontSize: 20, color: 'text.secondary', transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.22s ease' }}
          />
        </ButtonBase>
        <Collapse in={expanded} timeout={220} unmountOnExit>
          <Box sx={{ pt: 1, pb: 2 }}>{children}</Box>
        </Collapse>
      </Box>
    );
  };

  const renderToggle = ({ icon, label, description, color, checked, onChange }) => (
    <Box component="label" sx={{ display: 'flex', alignItems: 'center', gap: 1.2, cursor: 'pointer' }}>
      {icon}
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography component="span" sx={{ display: 'block', fontSize: '0.85rem', fontWeight: 700 }}>
          {label}
        </Typography>
        <Typography component="span" variant="caption" color="text.secondary" sx={{ display: 'block' }}>
          {description}
        </Typography>
      </Box>
      <Switch size="small" color={color} checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </Box>
  );

  const formContent = (
      <>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />

        <Box component="form" onSubmit={handleSubmit} onKeyDown={submitOnShortcut} sx={{ display: 'flex', flexDirection: 'column', gap: 2, ...(isPanel && { flex: '1 0 auto' }) }}>
          {isCloneMode ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Typography variant="body2" color="text.secondary">
                Se clonará la ficha completa de <strong>{character?.name}</strong> incluyendo biografía, arquetipo, etiquetas y color distintivo.
              </Typography>
              <TextField
                label="Sufijo o nuevo identificador"
                value={cloneSuffix}
                onChange={(e) => setCloneSuffix(e.target.value)}
                fullWidth
                autoFocus
                helperText="Ejemplo: (Versión Futura), (Multiverso B), (Clon)"
              />
            </Box>
          ) : (
            <>
              {/* ─── 1. AVATAR INTERACTIVO + NOMBRE DEL PERSONAJE ─── */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.8 }}>
                <Tooltip title="Haz clic para subir o cambiar foto de avatar">
                  <Box
                    onClick={() => fileInputRef.current?.click()}
                    sx={{
                      position: 'relative',
                      cursor: 'pointer',
                      flexShrink: 0,
                      borderRadius: CHARACTER_AVATAR_RADIUS,
                      '&:hover .avatar-overlay': { opacity: 1 },
                    }}
                  >
                    <Avatar
                      src={avatarUrl}
                      alt={name || 'Avatar'}
                      sx={{
                        width: 56,
                        height: 56,
                        bgcolor: colorTag || 'primary.main',
                        color: '#ffffff',
                        fontSize: '1.4rem',
                        fontWeight: 800,
                        boxShadow: colorTag ? `0 0 12px ${colorTag}66` : '0 2px 8px rgba(0,0,0,0.15)',
                        ...characterAvatarSx(colorTag),
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {uploadingAvatar ? (
                        <CircularProgress size={24} color="inherit" />
                      ) : name ? (
                        name.charAt(0).toUpperCase()
                      ) : (
                        <PersonIcon />
                      )}
                    </Avatar>

                    <Box
                      className="avatar-overlay"
                      sx={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: CHARACTER_AVATAR_RADIUS,
                        bgcolor: 'rgba(58,43,31,0.62)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: uploadingAvatar ? 1 : 0,
                        transition: 'opacity 0.15s ease',
                      }}
                    >
                      {uploadingAvatar ? (
                        <CircularProgress size={20} sx={{ color: '#fff' }} />
                      ) : (
                        <PhotoCameraIcon sx={{ color: '#fff', fontSize: 20 }} />
                      )}
                    </Box>
                  </Box>
                </Tooltip>

                <TextField
                  label="Nombre del Personaje *"
                  placeholder="Ej: Elena Voss, Lord Brandon, Kira..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  fullWidth
                  autoFocus={!character && !isCloneMode}
                  InputProps={{
                    sx: { fontSize: '1.05rem', fontWeight: 700 },
                  }}
                />
              </Box>

              {/* ─── 2. ROL / ARQUETIPO, CARPETA Y PALETA RÁPIDA ─── */}
              <Grid container spacing={1.5} alignItems="center" wrap="nowrap">
                <Grid item xs sx={{ minWidth: 0 }}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.4 }}>
                    {/* Clickable archetype field — opens popup Menu with tabs */}
                    <Box
                      onClick={(e) => {
                        const isCustom = customArchetypes.some((a) => a.name === roleArchetype);
                        setRoleTab(isCustom ? 1 : 0);
                        setRoleAnchorEl(e.currentTarget);
                      }}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        border: '1px solid',
                        borderColor: isRoleMenuOpen ? 'primary.main' : 'divider',
                        borderRadius: '8px',
                        minHeight: 40,
                        px: 1.5,
                        py: 0.85,
                        cursor: 'pointer',
                        bgcolor: 'background.paper',
                        transition: 'border-color 0.15s',
                        '&:hover': { borderColor: 'text.primary' },
                        position: 'relative',
                      }}
                    >
                      {/* Label */}
                      <Typography
                        variant="caption"
                        sx={{
                          position: 'absolute',
                          top: -9,
                          left: 10,
                          // Mitad superior transparente: la etiqueta monta sobre el borde sin recuadro
                          background: (t) => `linear-gradient(to bottom, transparent 50%, ${t.palette.background.paper} 50%)`,
                          px: 0.5,
                          fontSize: '0.72rem',
                          color: isRoleMenuOpen ? 'primary.main' : 'text.secondary',
                          fontWeight: 600,
                          lineHeight: 1,
                          transition: 'color 0.15s',
                        }}
                      >
                        Arquetipo / Rol
                      </Typography>
                      {/* Dot color if custom */}
                      {(() => {
                        const customArch = customArchetypes.find((a) => a.name === roleArchetype);
                        return customArch ? (
                          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: customArch.color || 'primary.main', flexShrink: 0, mr: 0.8 }} />
                        ) : null;
                      })()}
                      <Typography
                        sx={{ flexGrow: 1, fontSize: '0.875rem', fontWeight: 500, color: roleArchetype ? 'text.primary' : 'text.disabled' }}
                      >
                        {roleArchetype || 'Sin rol'}
                      </Typography>
                      <ExpandMoreIcon
                        sx={{
                          fontSize: 18,
                          color: 'text.secondary',
                          transform: isRoleMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.2s',
                          ml: 0.5,
                        }}
                      />
                    </Box>

                    {/* Archetype Popup Menu */}
                    <Menu
                      anchorEl={roleAnchorEl}
                      open={isRoleMenuOpen}
                      onClose={() => setRoleAnchorEl(null)}
                      PaperProps={{
                        elevation: 6,
                        sx: {
                          borderRadius: 2.5,
                          minWidth: 240,
                          maxWidth: 280,
                          maxHeight: 360,
                          p: 0,
                          overflow: 'hidden',
                          border: '1px solid',
                          borderColor: 'divider',
                          display: 'flex',
                          flexDirection: 'column',
                        },
                      }}
                    >
                      {/* Tab switcher */}
                      <Box sx={{ p: 0.8, pb: 0.5, bgcolor: 'background.subtle', borderBottom: '1px solid', borderColor: 'divider' }}>
                        <Tabs
                          value={roleTab}
                          onChange={(_, v) => setRoleTab(v)}
                          variant="fullWidth"
                          sx={{
                            minHeight: 28,
                            bgcolor: 'action.hover',
                            borderRadius: 1.5,
                            p: 0.3,
                            '& .MuiTabs-indicator': { display: 'none' },
                            '& .MuiTab-root': {
                              minHeight: 24,
                              py: 0.3,
                              px: 0.8,
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              textTransform: 'none',
                              borderRadius: 1,
                              color: 'text.secondary',
                              '&.Mui-selected': {
                                bgcolor: 'background.paper',
                                color: 'primary.main',
                                boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
                              },
                            },
                          }}
                        >
                          <Tab label="Estándar" />
                          <Tab label={`Propios (${customArchetypes.length})`} />
                        </Tabs>
                      </Box>

                      {/* Items */}
                      <Box sx={{ overflowY: 'auto', py: 0.5 }}>
                        {roleTab === 0 && CHARACTER_ARCHETYPES.map((arch) => {
                          const isSel = roleArchetype === arch;
                          return (
                            <MenuItem
                              key={arch}
                              selected={isSel}
                              onClick={() => { setRoleArchetype(arch); setRoleAnchorEl(null); }}
                              sx={{ py: 0.5, px: 1.5, borderRadius: 1, mx: 0.5, justifyContent: 'space-between' }}
                            >
                              <ListItemText
                                primary={arch}
                                primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: isSel ? 700 : 400, color: isSel ? 'primary.main' : 'text.primary' }}
                              />
                              {isSel && <ListItemIcon sx={{ minWidth: 'auto', color: 'primary.main', ml: 1 }}><CheckIcon sx={{ fontSize: 16 }} /></ListItemIcon>}
                            </MenuItem>
                          );
                        })}

                        {roleTab === 1 && (
                          customArchetypes.length > 0 ? customArchetypes.map((arch) => {
                            const isSel = roleArchetype === arch.name;
                            return (
                              <MenuItem
                                key={arch.id || arch.name}
                                selected={isSel}
                                onClick={() => { setRoleArchetype(arch.name); setRoleAnchorEl(null); }}
                                sx={{ py: 0.5, px: 1.5, borderRadius: 1, mx: 0.5, justifyContent: 'space-between' }}
                              >
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, minWidth: 0 }}>
                                  <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: arch.color || 'primary.main', flexShrink: 0 }} />
                                  <ListItemText
                                    primary={arch.name}
                                    primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: isSel ? 700 : 400, color: isSel ? 'primary.main' : 'text.primary', noWrap: true }}
                                  />
                                </Box>
                                {isSel && <ListItemIcon sx={{ minWidth: 'auto', color: 'primary.main', ml: 1 }}><CheckIcon sx={{ fontSize: 16 }} /></ListItemIcon>}
                              </MenuItem>
                            );
                          }) : (
                            <Box sx={{ p: 2, textAlign: 'center' }}>
                              <Typography variant="caption" color="text.secondary">
                                No hay arquetipos propios aún.
                              </Typography>
                            </Box>
                          )
                        )}
                      </Box>
                    </Menu>
                  </Box>
                </Grid>

                {/* Un círculo con el color actual; al pulsarlo se elige otro */}
                <Grid item xs="auto">
                  <EventColorSelector
                    label="Color del personaje"
                    value={colorTag}
                    fallbackColor={theme.palette.primary.main}
                    palette={CHARACTER_COLOR_PALETTE.slice(0, 8)}
                    defaultColor={defaultCharacterColor}
                    onChange={setColorTag}
                    onSetDefault={setDefaultCharacterColor}
                    onClear={() => setColorTag('')}
                  />
                </Grid>
              </Grid>

              {/* ─── 3. ETIQUETAS PERSONALIZADAS DE LA HISTORIA ─── */}
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.8 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <LocalOfferOutlinedIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                      Etiquetas de la Historia:
                    </Typography>
                  </Box>
                  {onOpenTagManager && (
                    <Button
                      size="small"
                      variant="text"
                      onClick={onOpenTagManager}
                      startIcon={<AddIcon sx={{ fontSize: '14px !important' }} />}
                      sx={{ fontSize: '0.72rem', py: 0, textTransform: 'none', fontWeight: 700 }}
                    >
                      Gestionar Etiquetas
                    </Button>
                  )}
                </Box>

                {availableTags.length === 0 ? (
                  <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                    Aún no hay etiquetas creadas en esta historia.
                  </Typography>
                ) : (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6 }}>
                    {availableTags.map((tag) => {
                      const isSelected = selectedTagIds.includes(tag.id);
                      return (
                        <Chip
                          key={tag.id}
                          label={tag.name}
                          size="small"
                          onClick={() => handleToggleTag(tag.id)}
                          sx={{
                            height: 26,
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            bgcolor: isSelected ? tag.color || 'primary.main' : 'background.paper',
                            color: isSelected ? '#fff' : 'text.primary',
                            border: '1px solid',
                            borderColor: tag.color || 'primary.main',
                            transition: 'all 0.12s ease',
                            '&:hover': {
                              opacity: 0.85,
                            },
                          }}
                        />
                      );
                    })}
                  </Box>
                )}
              </Box>

              {/* ─── 4. BIOGRAFÍA / TRASFONDO (Básico) ─── */}
              <TextField
                label="Biografía Breve"
                value={biography}
                onChange={(e) => setBiography(e.target.value)}
                multiline
                rows={3}
                placeholder="Motivaciones, origen, secretos y papel en la historia…"
                fullWidth
                InputProps={{ sx: { fontSize: '0.9rem' } }}
              />

              {/* ─── 5. MÁS OPCIONES: reúne las secciones plegables ─── */}
              <Box sx={{ borderTop: 1, borderColor: 'divider' }}>
                <ButtonBase
                  type="button"
                  aria-expanded={showMore}
                  onClick={() => setShowMore((value) => !value)}
                  sx={{ width: '100%', display: 'flex', alignItems: 'center', gap: 1, py: 1.5, px: 0.5, textAlign: 'left', borderRadius: 1, '&:hover': { bgcolor: 'action.hover' } }}
                >
                  <Typography component="span" sx={{ flexGrow: 1, fontSize: '0.88rem', fontWeight: 700 }}>
                    Más opciones
                  </Typography>
                  <ExpandMoreIcon
                    sx={{ fontSize: 20, color: 'text.secondary', transform: showMore ? 'rotate(180deg)' : 'none', transition: 'transform 0.22s ease' }}
                  />
                </ButtonBase>
                <Collapse in={showMore} timeout={220} unmountOnExit>
                  <Box sx={{ pl: 1.5 }}>
                {/* Psicología y trasfondo profundo */}
                {renderSection('psychology', 'Psicología y narrativa', psychologyCount ? `${psychologyCount} de 5` : '', (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.8 }}>
                      <TextField
                        label="Objetivo / Motivación Principal"
                        placeholder="¿Qué desea alcanzar o proteger por encima de todo?"
                        value={goal}
                        onChange={(e) => setGoal(e.target.value)}
                        fullWidth
                        size="small"
                        InputProps={{ sx: { fontSize: '0.88rem' } }}
                      />

                      <TextField
                        label="Conflicto / Obstáculo Principal"
                        placeholder="¿Qué dilema interno o enemigo externo se opone a su meta?"
                        value={conflict}
                        onChange={(e) => setConflict(e.target.value)}
                        fullWidth
                        size="small"
                        InputProps={{ sx: { fontSize: '0.88rem' } }}
                      />

                      <Grid container spacing={1.5}>
                        <Grid item xs={12} sm={halfColumn}>
                          <TextField
                            label="Fortalezas / Habilidades"
                            placeholder="Talentos, virtudes o poderes…"
                            value={strengths}
                            onChange={(e) => setStrengths(e.target.value)}
                            fullWidth
                            size="small"
                            InputProps={{ sx: { fontSize: '0.88rem' } }}
                          />
                        </Grid>
                        <Grid item xs={12} sm={halfColumn}>
                          <TextField
                            label="Debilidades / Defectos"
                            placeholder="Miedos, heridas del pasado, tentaciones…"
                            value={flaws}
                            onChange={(e) => setFlaws(e.target.value)}
                            fullWidth
                            size="small"
                            InputProps={{ sx: { fontSize: '0.88rem' } }}
                          />
                        </Grid>
                      </Grid>

                      <TextField
                        label="Notas Privadas del Autor / Secretos"
                        placeholder="Detalles que el lector aún no sabe, giros de guion o notas de lore…"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        multiline
                        rows={2}
                        fullWidth
                        size="small"
                        InputProps={{ sx: { fontSize: '0.88rem' } }}
                      />
                    </Box>
                ))}

                {/* Datos del personaje */}
                {renderSection('traits', 'Datos del personaje', traitCount ? `${traitCount} definidos` : '', (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.8 }}>
                      <Grid container spacing={1.5}>
                        <Grid item xs={12} sm={halfColumn}>
                          <TextField
                            select
                            label="Género"
                            value={gender}
                            onChange={(e) => setGender(e.target.value)}
                            fullWidth
                            size="small"
                            InputProps={{ sx: { fontSize: '0.88rem' } }}
                          >
                            <MenuItem value=""><em>Sin definir</em></MenuItem>
                            {CHARACTER_GENDERS.map((g) => (
                              <MenuItem key={g} value={g}>{g}</MenuItem>
                            ))}
                          </TextField>
                        </Grid>

                        <Grid item xs={12} sm={halfColumn}>
                          <TextField
                            select
                            label="Etapa de Vida"
                            value={lifeStage}
                            onChange={(e) => setLifeStage(e.target.value)}
                            fullWidth
                            size="small"
                            InputProps={{ sx: { fontSize: '0.88rem' } }}
                          >
                            <MenuItem value=""><em>Sin definir</em></MenuItem>
                            {CHARACTER_LIFE_STAGES.map((s) => (
                              <MenuItem key={s} value={s}>{s}</MenuItem>
                            ))}
                          </TextField>
                        </Grid>

                        <Grid item xs={12} sm={halfColumn}>
                          <TextField
                            select
                            label="Alineamiento"
                            value={alignment}
                            onChange={(e) => setAlignment(e.target.value)}
                            fullWidth
                            size="small"
                            InputProps={{ sx: { fontSize: '0.88rem' } }}
                          >
                            <MenuItem value=""><em>Sin definir</em></MenuItem>
                            {CHARACTER_ALIGNMENTS.map((a) => (
                              <MenuItem key={a} value={a}>{a}</MenuItem>
                            ))}
                          </TextField>
                        </Grid>

                        <Grid item xs={12} sm={halfColumn}>
                          <TextField
                            select
                            label="Estado Vital"
                            value={vitalStatus}
                            onChange={(e) => setVitalStatus(e.target.value)}
                            fullWidth
                            size="small"
                            InputProps={{ sx: { fontSize: '0.88rem' } }}
                          >
                            {CHARACTER_VITAL_STATUSES.map((v) => (
                              <MenuItem key={v} value={v}>{v}</MenuItem>
                            ))}
                          </TextField>
                        </Grid>
                      </Grid>

                      {renderToggle({
                        icon: <StarIcon sx={{ fontSize: 18, color: isSpecial ? 'warning.main' : 'text.disabled' }} />,
                        label: 'Personaje Especial',
                        description: 'Marca este personaje como clave o único dentro de la narrativa.',
                        color: 'warning',
                        checked: isSpecial,
                        onChange: setIsSpecial,
                      })}
                    </Box>
                ))}

                {/* Foto y ajustes de sistema */}
                {renderSection('settings', 'Foto y ajustes', settingsSummary, (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.8 }}>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                            Foto de perfil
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
                                aria-pressed={avatarMode === mode}
                                onClick={() => setAvatarMode(mode)}
                                startIcon={<Icon sx={{ fontSize: '15px !important' }} />}
                                sx={{
                                  minWidth: 0,
                                  px: 1.2,
                                  py: 0.2,
                                  borderRadius: '6px',
                                  fontSize: '0.74rem',
                                  fontWeight: 700,
                                  textTransform: 'none',
                                  color: avatarMode === mode ? 'primary.contrastText' : 'text.secondary',
                                  bgcolor: avatarMode === mode ? 'primary.main' : 'transparent',
                                  '&:hover': { bgcolor: avatarMode === mode ? 'primary.main' : 'action.hover' },
                                }}
                              >
                                {label}
                              </Button>
                            ))}
                          </Box>
                        </Box>

                        {avatarMode === 'upload' ? (
                          <Box
                            sx={{
                              p: 1,
                              border: '1px dashed',
                              borderColor: avatarUrl ? 'primary.main' : 'divider',
                              borderRadius: '8px',
                              bgcolor: 'background.paper',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 1,
                            }}
                          >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Avatar src={avatarUrl} sx={{ width: 36, height: 36, bgcolor: colorTag || 'primary.main', ...characterAvatarSx(colorTag) }}>
                                {name ? name.charAt(0).toUpperCase() : <PersonIcon />}
                              </Avatar>
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.8rem' }}>
                                  {avatarUrl ? 'Foto lista' : 'Subir imagen'}
                                </Typography>
                              </Box>
                            </Box>

                            <Box sx={{ display: 'flex', gap: 0.5 }}>
                              <Button
                                size="small"
                                variant="outlined"
                                onClick={() => fileInputRef.current?.click()}
                                sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.74rem', minWidth: 'auto', px: 1.2 }}
                              >
                                {avatarUrl ? 'Cambiar' : 'Elegir'}
                              </Button>
                              {avatarUrl && (
                                <IconAction label="Quitar avatar" size="small" onClick={handleRemoveAvatar} sx={{ color: 'error.main' }}>
                                  <DeleteOutlineIcon fontSize="small" />
                                </IconAction>
                              )}
                            </Box>
                          </Box>
                        ) : (
                          <TextField
                            label="URL de Foto"
                            placeholder="https://ejemplo.com/avatar.jpg"
                            value={avatarUrl}
                            onChange={(e) => setAvatarUrl(e.target.value)}
                            fullWidth
                            size="small"
                            InputProps={{
                              endAdornment: avatarUrl ? (
                                <IconAction label="Quitar avatar" size="small" onClick={handleRemoveAvatar}>
                                  <DeleteOutlineIcon fontSize="small" />
                                </IconAction>
                              ) : null,
                            }}
                          />
                        )}
                      </Box>
                      <TextField
                        select
                        label="Carpeta"
                        value={folderId}
                        onChange={(e) => setFolderId(e.target.value)}
                        fullWidth
                        size="small"
                      >
                        {availableFolders.map((f) => (
                          <MenuItem key={f.id} value={f.id}>
                            {f.name} {f.is_default ? '(Base)' : ''}
                          </MenuItem>
                        ))}
                      </TextField>

                      {/* Global Character Switch */}
                      {renderToggle({
                        icon: <PublicIcon sx={{ fontSize: 18 }} color="secondary" />,
                        label: 'Personaje Global',
                        description: 'Disponible automáticamente en todas las historias del workspace.',
                        color: 'secondary',
                        checked: isGlobal,
                        onChange: setIsGlobal,
                      })}

                      {/* Reusable Template Switch */}
                      {/*}
                      <FormControlLabel
                        control={
                          <Switch
                            checked={isTemplate}
                            onChange={(e) => setIsTemplate(e.target.checked)}
                            color="primary"
                            size="small"
                          />
                        }
                        label={
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.6 }}>
                              <BookmarkBorderIcon sx={{ fontSize: 16 }} color="primary" /> Guardar como Plantilla Reutilizable
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Permite clonar rápidamente este arquetipo como base para nuevos personajes.
                            </Typography>
                          </Box>
                        }
                      />
                      {*/}
                    </Box>
                ))}
                  </Box>
                </Collapse>
              </Box>
            </>
          )}

          {!isPanel && <Divider sx={{ my: 0.5 }} />}

          {/* Modal Actions */}
          <Box className={isPanel ? 'detail-panel-bar' : undefined} sx={isPanel ? panelActionsSx : { display: 'flex', justifyContent: 'flex-end', gap: 1.5, mt: 1 }}>
            <CustomButton
              variant="outlined"
              color="inherit"
              onClick={isPanel ? requestClose : onClose}
            >
              Cancelar
            </CustomButton>
            <CustomButton
              type="submit"
              startIcon={isCloneMode ? <ContentCopyIcon fontSize="small" /> : undefined}
            >
              {isCloneMode ? 'Confirmar Clonación' : character ? 'Guardar Cambios' : 'Crear Personaje'}
            </CustomButton>
          </Box>
        </Box>
      </>
  );

  const cropModal = (
    <ImageCropModal
      open={cropModalOpen}
      imageSrc={rawImageSrc}
      onClose={() => setCropModalOpen(false)}
      onCropComplete={handleCropComplete}
    />
  );

  if (isPanel) {
    const panel = (
      // La clave cambia al cargar otra ficha: así se repite la animación de entrada
      <Box key={initToken} sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0, animation: 'detail-panel-in 260ms cubic-bezier(0.2, 0, 0, 1)' }}>
        <Box className="detail-panel-bar detail-subheader" sx={{ display: 'flex', alignItems: 'center', gap: 1.2, px: 1.5, py: 1.2, borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}>
          <IconAction label="Volver a la lista" size="small" onClick={requestClose} sx={{ border: 1, borderColor: 'divider', borderRadius: 1.5, bgcolor: 'background.paper' }}>
            <ArrowBackIcon fontSize="small" />
          </IconAction>
          <Box sx={{ minWidth: 0 }}>
            <Typography component="h2" sx={{ m: 0, fontWeight: 800, fontSize: '0.95rem', lineHeight: 1.3 }}>
              {title}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.3 }}>
              {subtitle}
            </Typography>
          </Box>
        </Box>

        <Box sx={{ flexGrow: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', px: 2, pt: 2 }}>
          {formContent}
        </Box>
      </Box>
    );

    return (
      <>
        {open && portalTarget && createPortal(panel, portalTarget)}
        {cropModal}
      </>
    );
  }

  return (
    <>
      <CustomModal
        open={open}
        onClose={onClose}
        title={title}
        subtitle={subtitle}
        icon={isCloneMode ? ContentCopyIcon : PersonIcon}
        maxWidth="sm"
      >
        {formContent}
      </CustomModal>

      {cropModal}
    </>
  );
}
