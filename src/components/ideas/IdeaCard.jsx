import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  TextField,
  Tooltip,
  Chip,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Card,
  CardContent,
  CardActions,
  Button,
  Divider,
} from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import PushPinIcon from '@mui/icons-material/PushPin';
import PushPinOutlinedIcon from '@mui/icons-material/PushPinOutlined';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import PublicIcon from '@mui/icons-material/Public';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import DriveFileMoveOutlinedIcon from '@mui/icons-material/DriveFileMoveOutlined';
import { NOTE_COLORS, NOTE_STATUSES, isDarkNoteColor } from '../../context/QuickNotesContext';
import IconAction from '../common/IconAction';
import FolderPickMenu from '../folders/FolderPickMenu';
import { useContentFolders, FOLDER_KINDS } from '../../context/ContentFoldersContext';
import { grain, corkColor } from '../../constants/corkStyles';
import { useLocale, useTranslations } from 'next-intl';

// Hoja de idea sobre corcho: la comparten la pizarra central y el panel de detalles
// Las notas usan la fuente de la aplicación; con la manuscrita se agrandan un poco (--app-font-scale)
const noteFontSize = (rem) => `calc(${rem}rem * var(--app-font-scale, 1))`;

const PAPER_GRAIN = grain(0.85, 0.1);

// Inclinación estable por nota, para que cada hojita parezca pegada a mano
const NOTE_TILTS = [-0.6, 0.4, -0.3, 0.55, -0.45, 0.25, 0.5, -0.35];
const tiltFor = (id) =>
  NOTE_TILTS[Array.from(String(id)).reduce((sum, char) => sum + char.charCodeAt(0), 0) % NOTE_TILTS.length];

// ─── Idea Management Card with Story Tagging ──────────────────────────────────
// Fecha corta; el año solo aparece cuando no es el actual
const formatNoteDate = (value, locale) => {
  const date = new Date(value);
  return date.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}),
    hour: '2-digit',
    minute: '2-digit',
  });
};

function CentralizedIdeaCard({ note, stories = [], onUpdate, onDelete, onTogglePin, defaultExpanded = false }) {
  const t = useTranslations('ideaCard');
  const tStatus = useTranslations('noteStatus');
  const locale = useLocale();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note.content || '');
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [colorAnchor, setColorAnchor] = useState(null);
  const [statusAnchor, setStatusAnchor] = useState(null);
  const [storyAnchor, setStoryAnchor] = useState(null);
  const [folderAnchor, setFolderAnchor] = useState(null);
  const tFolders = useTranslations('contentFolders');
  // Las carpetas son de la historia activa: solo sus ideas pueden ir en ellas
  const { storyId: foldersStoryId, ideaFolders } = useContentFolders();
  const folderOptions = note.story_id && note.story_id === foldersStoryId ? ideaFolders : [];
  const [copied, setCopied] = useState(false);
  const textRef = useRef(null);
  const editRequestedRef = useRef(false);

  useEffect(() => {
    setDraft(note.content || '');
  }, [note.content]);

  useEffect(() => {
    if (editing && textRef.current) {
      const field = textRef.current;
      field.focus();
      // El cursor queda al final del texto, listo para seguir escribiendo
      field.setSelectionRange(field.value.length, field.value.length);
    }
  }, [editing]);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleBlur = () => {
    setEditing(false);
    if (draft.trim() !== (note.content || '').trim()) {
      onUpdate(note.id, { content: draft.trim() || note.content });
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(note.content || '');
      setCopied(true);
    } catch (e) {
      console.error('[IdeaCard] No se pudo copiar la idea:', e);
    }
  };

  // La edición empieza cuando el menú termina de cerrarse: antes, el menú recupera el foco y la cancelaría
  const handleMenuExited = () => {
    if (!editRequestedRef.current) return;
    editRequestedRef.current = false;
    setEditing(true);
  };

  const statusInfo = NOTE_STATUSES.find((s) => s.value === note.status) || NOTE_STATUSES[0];
  const isDark = isDarkNoteColor(note.color);
  const contentText = note.content || '';
  const isLong = contentText.length > 220 || (contentText.match(/\n/g) || []).length >= 5;

  // Si la primera línea es corta y hay más texto debajo, se muestra como encabezado
  const lineBreak = contentText.indexOf('\n');
  const hasHeading =
    lineBreak > 0 &&
    lineBreak <= 80 &&
    Boolean(contentText.slice(0, lineBreak).trim()) &&
    Boolean(contentText.slice(lineBreak + 1).trim());

  // La tarjeta se tiñe completa con el color elegido para la nota
  const noteColor = note.color || '#f5e6c8';
  const ink = isDark ? '#f1f5f9' : '#3a2b1f';
  const inkSoft = isDark ? 'rgba(255,255,255,0.6)' : 'rgba(58,43,31,0.66)';

  const createdAt = note.created_at || note.updated_at;
  const wasEdited =
    Boolean(note.created_at && note.updated_at) &&
    new Date(note.updated_at) - new Date(note.created_at) > 60000;

  const tilt = tiltFor(note.id);

  return (
    <Card
      elevation={0}
      sx={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'visible', // la cinta y la chincheta sobresalen de la hoja
        bgcolor: noteColor,
        backgroundImage: `linear-gradient(176deg, rgba(255,255,255,${isDark ? 0.06 : 0.35}) 0%, rgba(255,255,255,0) 40%, rgba(0,0,0,0.05) 100%), ${PAPER_GRAIN}`,
        color: ink,
        border: '1px solid',
        borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(90,65,30,0.16)',
        borderRadius: '4px',
        boxShadow: '0 1px 2px rgba(40,25,10,0.14), 0 10px 18px -12px rgba(40,25,10,0.45)',
        transform: editing ? 'none' : `rotate(${tilt}deg)`,
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        // Al pasar el cursor solo se acentúa la sombra: la hoja no se mueve ni cambia de tamaño
        '&:hover': {
          boxShadow: '0 1px 3px rgba(40,25,10,0.18), 0 14px 22px -12px rgba(40,25,10,0.5)',
        },
        // Esquina inferior doblada
        '&::after': {
          content: '""',
          position: 'absolute',
          right: -1, // cubre también el borde de la hoja
          bottom: -1,
          width: 20,
          height: 20,
          background: (t) => `linear-gradient(315deg, ${corkColor(t)} 50%, rgba(255,255,255,0.55) 50%, rgba(0,0,0,0.1) 100%)`,
          boxShadow: '-2px -2px 4px rgba(0,0,0,0.08)',
          borderTopLeftRadius: '5px',
          pointerEvents: 'none',
        },
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
      }}
    >
      {/* Sujeción de la hoja: chincheta si está anclada, cinta adhesiva si no */}
      {note.is_pinned ? (
        <Tooltip title={t('pinned')}>
          <Box
            role="img"
            aria-label={t('pinned')}
            sx={{
              position: 'absolute',
              top: -10,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 20,
              height: 20,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 34% 30%, #ffab91 0%, #e64a19 38%, #8e2400 100%)',
              boxShadow: '2px 6px 6px -1px rgba(0,0,0,0.45)',
              zIndex: 1,
            }}
          />
        </Tooltip>
      ) : (
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            top: -9,
            left: '50%',
            width: 82,
            height: 20,
            transform: `translateX(-50%) rotate(${tilt * -2}deg)`,
            bgcolor: 'rgba(255,250,225,0.58)',
            borderLeft: '1px dashed rgba(120,95,50,0.35)',
            borderRight: '1px dashed rgba(120,95,50,0.35)',
            boxShadow: '0 1px 2px rgba(0,0,0,0.14)',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />
      )}

      {/* Cabecera: estado y opciones; la historia y la carpeta se cambian desde el menú */}
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.6, pl: 1.6, pr: 0.8, pt: 1.7 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 0.6, minWidth: 0, flex: 1, pt: 0.4 }}>
          {/* Status Pill */}
          <Tooltip title={t('changeStatus')}>
            <Chip
              size="small"
              onClick={(e) => setStatusAnchor(e.currentTarget)}
              icon={
                <Box
                  sx={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    bgcolor: statusInfo.color,
                    ml: '6px !important',
                    flexShrink: 0,
                  }}
                />
              }
              label={tStatus(statusInfo.value)}
              sx={{
                height: 22,
                fontSize: '0.68rem',
                fontWeight: 700,
                bgcolor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(122,86,45,0.12)',
                color: ink,
                border: '1px solid',
                borderColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(122,86,45,0.18)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                '&:hover': {
                  bgcolor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(122,86,45,0.2)',
                },
                '& .MuiChip-label': { px: 0.8 },
              }}
            />
          </Tooltip>
        </Box>

        <IconAction
          label={t('options')}
          size="small"
          aria-haspopup="menu"
          aria-expanded={Boolean(menuAnchor)}
          onClick={(e) => setMenuAnchor(e.currentTarget)}
          sx={{
            p: 0.6,
            color: inkSoft,
            '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(122,86,45,0.14)', color: ink },
          }}
        >
          <MoreVertIcon sx={{ fontSize: 18 }} />
        </IconAction>
      </Box>

      <CardContent sx={{ px: 1.6, pt: 1, pb: '10px !important' }}>
        {/* Content Body */}
        {editing ? (
          <Box>
            <Box sx={{ border: '2px dashed', borderColor: inkSoft, borderRadius: '4px', px: 1, py: 0.4 }}>
              <TextField
                inputRef={textRef}
                multiline
                fullWidth
                autoFocus
                variant="standard"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={handleBlur}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setDraft(note.content || '');
                    setEditing(false);
                  } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    // Ctrl/Cmd + Enter acepta la edición: al perder el foco se guarda y se cierra
                    e.preventDefault();
                    e.target.blur();
                  }
                }}
                InputProps={{
                  disableUnderline: true,
                  style: {
                    fontSize: noteFontSize(0.94),
                    lineHeight: 1.45,
                    color: ink,
                  },
                }}
                sx={{
                  '& textarea': {
                    resize: 'none',
                  },
                }}
              />
            </Box>
            <Typography variant="caption" sx={{ display: 'block', mt: 0.6, fontSize: '0.68rem', color: inkSoft }}>
              {t('editHint')}
            </Typography>
          </Box>
        ) : (
          <Box sx={{ position: 'relative' }}>
            <Box
              sx={{
                maxHeight: !isExpanded && isLong ? 176 : 'none',
                overflow: 'hidden',
                position: 'relative',
              }}
            >
              <Typography
                variant="body2"
                component="div"
                onClick={() => setEditing(true)}
                sx={{
                  fontSize: noteFontSize(0.94),
                  lineHeight: 1.45,
                  color: ink,
                  opacity: note.status === 'discarded' ? 0.7 : 1,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  cursor: 'text',
                }}
              >
                {hasHeading ? (
                  <>
                    <Box
                      component="strong"
                      sx={{
                        display: 'block',
                        fontWeight: 'var(--app-font-strong, 700)',
                        fontSize: noteFontSize(1.06),
                        lineHeight: 1.35,
                        mb: 0.6,
                        textDecoration: 'underline',
                        textDecorationThickness: '1.5px',
                        textUnderlineOffset: '4px',
                      }}
                    >
                      {contentText.slice(0, lineBreak)}
                    </Box>
                    {contentText.slice(lineBreak + 1)}
                  </>
                ) : (
                  note.content || <em style={{ opacity: 0.55 }}>{t('tapToWrite')}</em>
                )}
              </Typography>

              {/* Gradient fade if truncated */}
              {isLong && !isExpanded && (
                <Box
                  sx={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    height: 52,
                    background: `linear-gradient(to bottom, transparent, ${noteColor})`,
                    pointerEvents: 'none',
                  }}
                />
              )}
            </Box>

            {/* Toggle show more / show less */}
            {isLong && (
              <Box sx={{ display: 'flex', justifyContent: 'flex-start', mt: 0.4 }}>
                <Button
                  size="small"
                  aria-expanded={isExpanded}
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsExpanded(!isExpanded);
                  }}
                  endIcon={isExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                  sx={{
                    p: 0,
                    minWidth: 'auto',
                    fontSize: noteFontSize(0.82),
                    fontWeight: 'var(--app-font-strong, 700)',
                    textTransform: 'none',
                    color: isDark ? '#f0bc8e' : 'primary.dark',
                    '& .MuiButton-endIcon': { ml: 0.2 },
                    '&:hover': { bgcolor: 'transparent', textDecoration: 'underline' },
                  }}
                >
                  {isExpanded ? t('seeLess') : t('seeMore')}
                </Button>
              </Box>
            )}
          </Box>
        )}
      </CardContent>

      {/* Footer row: Date */}
      <CardActions
        disableSpacing
        sx={{
          mt: 'auto',
          pl: 1.6,
          pr: 3.4, // deja libre la esquina doblada
          pt: 0,
          pb: 0.9,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <Tooltip describeChild title={wasEdited ? t('edited', { date: formatNoteDate(note.updated_at, locale) }) : ''}>
          <Typography
            component="time"
            variant="caption"
            dateTime={createdAt}
            sx={{ fontSize: noteFontSize(0.72), color: inkSoft }}
          >
            {formatNoteDate(createdAt, locale)}
          </Typography>
        </Tooltip>

        <Box role="status" sx={{ display: 'flex', alignItems: 'center', gap: 0.3, color: inkSoft }}>
          {copied && (
            <>
              <CheckIcon sx={{ fontSize: 14 }} />
              <Typography variant="caption" sx={{ fontSize: '0.7rem', fontWeight: 700 }}>
                {t('copied')}
              </Typography>
            </>
          )}
        </Box>
      </CardActions>

      {/* Options menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        TransitionProps={{ onExited: handleMenuExited }}
        PaperProps={{ sx: { minWidth: 200, borderRadius: '12px' } }}
      >
        <MenuItem
          dense
          onClick={() => {
            editRequestedRef.current = true;
            setMenuAnchor(null);
          }}
        >
          <ListItemIcon>
            <EditOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{t('edit')}</ListItemText>
        </MenuItem>
        <MenuItem
          dense
          onClick={() => {
            setMenuAnchor(null);
            onTogglePin(note.id);
          }}
        >
          <ListItemIcon>
            {note.is_pinned ? <PushPinIcon fontSize="small" /> : <PushPinOutlinedIcon fontSize="small" />}
          </ListItemIcon>
          <ListItemText>{note.is_pinned ? t('unpin') : t('pin')}</ListItemText>
        </MenuItem>
        <MenuItem
          dense
          onClick={() => {
            setMenuAnchor(null);
            handleCopy();
          }}
        >
          <ListItemIcon>
            <ContentCopyIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{t('copyText')}</ListItemText>
        </MenuItem>
        <MenuItem
          dense
          onClick={() => {
            setColorAnchor(menuAnchor);
            setMenuAnchor(null);
          }}
        >
          <ListItemIcon>
            <PaletteOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{t('changeColor')}</ListItemText>
        </MenuItem>
        <MenuItem
          dense
          onClick={() => {
            setStoryAnchor(menuAnchor);
            setMenuAnchor(null);
          }}
        >
          <ListItemIcon>
            <BookmarkBorderIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{t('changeStory')}</ListItemText>
        </MenuItem>
        {folderOptions.length > 0 && (
          <MenuItem
            dense
            onClick={() => {
              setFolderAnchor(menuAnchor);
              setMenuAnchor(null);
            }}
          >
            <ListItemIcon>
              <DriveFileMoveOutlinedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{tFolders('moveToFolder')}</ListItemText>
          </MenuItem>
        )}
        <Divider />
        <MenuItem
          dense
          onClick={() => {
            setMenuAnchor(null);
            onDelete(note.id);
          }}
          sx={{ color: 'error.main' }}
        >
          <ListItemIcon sx={{ color: 'inherit' }}>
            <DeleteOutlineIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{t('delete')}</ListItemText>
        </MenuItem>
      </Menu>

      {/* Color menu */}
      <Menu
        anchorEl={colorAnchor}
        open={Boolean(colorAnchor)}
        onClose={() => setColorAnchor(null)}
        PaperProps={{ sx: { p: 1.2, borderRadius: 2.5 } }}
      >
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8, width: 170 }}>
          {NOTE_COLORS.map((c) => (
            <Box
              key={c}
              onClick={() => {
                onUpdate(note.id, { color: c });
                setColorAnchor(null);
              }}
              sx={{
                width: 26,
                height: 26,
                borderRadius: '50%',
                bgcolor: c,
                border: '2.5px solid',
                borderColor: c === note.color ? 'primary.main' : 'rgba(122,86,45,0.22)',
                cursor: 'pointer',
                transition: 'transform 0.15s ease',
                '&:hover': { transform: 'scale(1.2)' },
              }}
            />
          ))}
        </Box>
      </Menu>

      {/* Status menu */}
      <Menu
        anchorEl={statusAnchor}
        open={Boolean(statusAnchor)}
        onClose={() => setStatusAnchor(null)}
      >
        {NOTE_STATUSES.map((s) => (
          <MenuItem
            key={s.value}
            onClick={() => {
              onUpdate(note.id, { status: s.value });
              setStatusAnchor(null);
            }}
          >
            <ListItemIcon>
              <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: s.color }} />
            </ListItemIcon>
            <ListItemText>{tStatus(s.value)}</ListItemText>
          </MenuItem>
        ))}
      </Menu>

      {/* Story Tag Assignment Menu */}
      <Menu
        anchorEl={storyAnchor}
        open={Boolean(storyAnchor)}
        onClose={() => setStoryAnchor(null)}
        PaperProps={{ sx: { minWidth: 220, borderRadius: 2.5 } }}
      >
        <Typography variant="caption" sx={{ px: 2, py: 1, fontWeight: 700, color: 'text.secondary', display: 'block' }}>
          {t('linkHeading')}
        </Typography>
        <MenuItem
          selected={!note.story_id}
          onClick={() => {
            // Al salir de su historia, la idea deja su carpeta
            onUpdate(note.id, { story_id: null, ...(note.folder_id && { folder_id: null }) });
            setStoryAnchor(null);
          }}
        >
          <ListItemIcon>
            <PublicIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary={t('globalOption')} secondary={t('globalOptionHint')} />
        </MenuItem>
        {stories.map((s) => (
          <MenuItem
            key={s.id}
            selected={note.story_id === s.id}
            onClick={() => {
              onUpdate(note.id, { story_id: s.id, ...(note.folder_id && s.id !== note.story_id && { folder_id: null }) });
              setStoryAnchor(null);
            }}
          >
            <ListItemIcon>
              <BookmarkBorderIcon fontSize="small" color="primary" />
            </ListItemIcon>
            <ListItemText primary={s.title} />
          </MenuItem>
        ))}
      </Menu>

      <FolderPickMenu
        kind={FOLDER_KINDS.IDEAS}
        anchorEl={folderAnchor}
        onClose={() => setFolderAnchor(null)}
        folders={folderOptions}
        value={note.folder_id}
        onPick={(folderId) => onUpdate(note.id, { folder_id: folderId })}
      />
    </Card>
  );
}


// Memoizada para que escribir en el input de captura no re-renderice todas las tarjetas
export default React.memo(CentralizedIdeaCard);
