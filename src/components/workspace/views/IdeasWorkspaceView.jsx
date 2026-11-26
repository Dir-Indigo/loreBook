import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/router';
import { Patrick_Hand } from 'next/font/google';
import {
  Box,
  Typography,
  Container,
  Grid,
  Tabs,
  Tab,
  TextField,
  IconButton,
  Tooltip,
  Chip,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  InputAdornment,
  Paper,
  Card,
  CardContent,
  CardActions,
  Button,
  ButtonGroup,
  Select,
  FormControl,
  useMediaQuery,
  useTheme,
  LinearProgress,
  Divider,
} from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import PushPinIcon from '@mui/icons-material/PushPin';
import PushPinOutlinedIcon from '@mui/icons-material/PushPinOutlined';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import SendIcon from '@mui/icons-material/Send';
import SearchIcon from '@mui/icons-material/Search';
import ViewModuleIcon from '@mui/icons-material/ViewModule';
import ViewColumnIcon from '@mui/icons-material/ViewColumn';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import PublicIcon from '@mui/icons-material/Public';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import FilterListIcon from '@mui/icons-material/FilterList';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import { useStory } from '../../../context/StoryContext';
import { useQuickNotes, NOTE_COLORS, NOTE_STATUSES, compareNotes } from '../../../context/QuickNotesContext';
import { useWorkspace } from '../../../context/WorkspaceContext';
import { useWorkspaceView } from '../../../context/WorkspaceViewContext';
import CustomLoading from '../../common/CustomLoading';
import CustomButton from '../../common/CustomButton';
import IconAction from '../../common/IconAction';
import IdeasToolbar from '../toolbars/IdeasToolbar';
import { useIdeaCelebration, ideaBounceSx, TypingMirror } from '../../common/IdeaSendBurst';


// ─── Estética de pizarra de corcho ────────────────────────────────────────────
// Letra manuscrita de las notas (autoalojada por Next, igual que las fuentes de _app)
const handwriting = Patrick_Hand({ subsets: ['latin'], weight: '400', display: 'swap' });
const HAND_FONT = handwriting.style.fontFamily;

// Grano generado con SVG: da textura de papel y corcho sin imágenes externas
const grain = (frequency, opacity) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${frequency}' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='160' height='160' filter='url(#n)' opacity='${opacity}'/></svg>`
  )}")`;
const PAPER_GRAIN = grain(0.85, 0.1);

const corkColor = (t) => (t.palette.mode === 'dark' ? '#4d3828' : '#c89f70');

// Corcho moteado que cubre toda la sección
const corkBoardSx = {
  bgcolor: corkColor,
  backgroundImage: [
    'radial-gradient(circle at 22% 30%, rgba(84,50,22,0.38) 0 1.2px, transparent 1.8px)',
    'radial-gradient(circle at 72% 64%, rgba(255,232,196,0.35) 0 1px, transparent 1.6px)',
    'radial-gradient(circle at 44% 78%, rgba(105,66,32,0.28) 0 2px, transparent 2.8px)',
    grain(0.6, 0.45),
  ].join(', '),
  backgroundSize: '23px 19px, 17px 29px, 41px 37px, 160px 160px',
  backgroundBlendMode: 'multiply, normal, multiply, multiply',
  backgroundAttachment: 'local', // el corcho se desplaza junto con las notas
};

// Fondo de papel para los textos sueltos, que sobre el corcho no se leerían bien
const boardLabelSx = {
  width: 'fit-content',
  maxWidth: '100%',
  mx: 'auto',
  px: 3,
  bgcolor: 'background.paper',
  borderRadius: '4px',
  boxShadow: '0 3px 8px rgba(0,0,0,0.28)',
};

// Inclinación estable por nota, para que cada hojita parezca pegada a mano
const NOTE_TILTS = [-1.4, 0.9, -0.6, 1.3, -1, 0.5, 1.1, -0.8];
const tiltFor = (id) =>
  NOTE_TILTS[Array.from(String(id)).reduce((sum, char) => sum + char.charCodeAt(0), 0) % NOTE_TILTS.length];

// ─── Idea Management Card with Story Tagging ──────────────────────────────────
// Fecha corta; el año solo aparece cuando no es el actual
const formatNoteDate = (value) => {
  const date = new Date(value);
  return date.toLocaleDateString('es', {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}),
    hour: '2-digit',
    minute: '2-digit',
  });
};

function CentralizedIdeaCard({ note, stories = [], onUpdate, onDelete, onTogglePin }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note.content || '');
  const [isExpanded, setIsExpanded] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [colorAnchor, setColorAnchor] = useState(null);
  const [statusAnchor, setStatusAnchor] = useState(null);
  const [storyAnchor, setStoryAnchor] = useState(null);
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
  const isDark = note.color === '#263238';
  const assignedStory = stories.find((s) => s.id === note.story_id);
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
  const ink = isDark ? '#f1f5f9' : '#1e293b';
  const inkSoft = isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.58)';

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
        border: 'none',
        borderRadius: '2px',
        boxShadow: '0 1px 1px rgba(0,0,0,0.2), 0 6px 8px -3px rgba(0,0,0,0.28), 0 16px 18px -12px rgba(0,0,0,0.4)',
        transform: editing ? 'none' : `rotate(${tilt}deg)`,
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        // Al pasar el cursor solo se acentúa la sombra: la hoja no se mueve ni cambia de tamaño
        '&:hover': {
          boxShadow: '0 1px 2px rgba(0,0,0,0.2), 0 9px 12px -4px rgba(0,0,0,0.32), 0 20px 22px -13px rgba(0,0,0,0.42)',
        },
        // Esquina inferior doblada
        '&::after': {
          content: '""',
          position: 'absolute',
          right: 0,
          bottom: 0,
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
        <Tooltip title="Idea anclada">
          <Box
            role="img"
            aria-label="Idea anclada"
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

      {/* Header row: Status chip + Story Tag + Options menu */}
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.6, pl: 1.6, pr: 0.8, pt: 1.7 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 0.6, minWidth: 0, flex: 1, pt: 0.4 }}>
          {/* Status Pill */}
          <Tooltip title="Cambiar estado">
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
              label={statusInfo.label}
              sx={{
                height: 22,
                fontSize: '0.68rem',
                fontWeight: 700,
                bgcolor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)',
                color: isDark ? '#fff' : 'rgba(0,0,0,0.8)',
                border: '1px solid',
                borderColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.08)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                '&:hover': {
                  bgcolor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.12)',
                },
                '& .MuiChip-label': { px: 0.8 },
              }}
            />
          </Tooltip>

          {/* Story Tag */}
          <Tooltip title={assignedStory ? `Historia vinculada: ${assignedStory.title}` : 'Idea global (sin historia vinculada)'}>
            <Chip
              icon={
                assignedStory ? (
                  <BookmarkBorderIcon sx={{ fontSize: '13px !important', color: isDark ? '#90caf9' : '#1976d2' }} />
                ) : (
                  <PublicIcon sx={{ fontSize: '13px !important', opacity: 0.65 }} />
                )
              }
              label={assignedStory ? assignedStory.title : 'Global'}
              size="small"
              onClick={(e) => setStoryAnchor(e.currentTarget)}
              sx={{
                height: 22,
                fontSize: '0.68rem',
                fontWeight: 600,
                maxWidth: 160,
                bgcolor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)',
                color: isDark ? '#e0e0e0' : 'rgba(0,0,0,0.7)',
                cursor: 'pointer',
                border: '1px solid',
                borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
                transition: 'all 0.15s ease',
                '&:hover': {
                  bgcolor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.08)',
                },
                '& .MuiChip-label': { px: 0.7, overflow: 'hidden', textOverflow: 'ellipsis' },
              }}
            />
          </Tooltip>
        </Box>

        <IconAction
          label="Opciones de la idea"
          size="small"
          aria-haspopup="menu"
          aria-expanded={Boolean(menuAnchor)}
          onClick={(e) => setMenuAnchor(e.currentTarget)}
          sx={{
            p: 0.6,
            color: inkSoft,
            '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.08)', color: ink },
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
                    fontFamily: HAND_FONT,
                    fontSize: '1.06rem',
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
              Ctrl + Enter o clic fuera para guardar · Esc para cancelar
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
                  fontFamily: HAND_FONT,
                  fontSize: '1.06rem',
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
                        fontWeight: 400,
                        fontSize: '1.22rem',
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
                  note.content || <em style={{ opacity: 0.55 }}>Toca aquí para escribir el contenido…</em>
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
                    fontFamily: HAND_FONT,
                    fontSize: '1rem',
                    fontWeight: 400,
                    textTransform: 'none',
                    color: isDark ? '#90caf9' : '#1976d2',
                    '& .MuiButton-endIcon': { ml: 0.2 },
                    '&:hover': { bgcolor: 'transparent', textDecoration: 'underline' },
                  }}
                >
                  {isExpanded ? 'Ver menos' : 'Ver más'}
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
        <Tooltip describeChild title={wasEdited ? `Editada ${formatNoteDate(note.updated_at)}` : ''}>
          <Typography
            component="time"
            variant="caption"
            dateTime={createdAt}
            sx={{ fontFamily: HAND_FONT, fontSize: '0.88rem', color: inkSoft }}
          >
            {formatNoteDate(createdAt)}
          </Typography>
        </Tooltip>

        <Box role="status" sx={{ display: 'flex', alignItems: 'center', gap: 0.3, color: inkSoft }}>
          {copied && (
            <>
              <CheckIcon sx={{ fontSize: 14 }} />
              <Typography variant="caption" sx={{ fontSize: '0.7rem', fontWeight: 700 }}>
                Copiado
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
          <ListItemText>Editar</ListItemText>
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
          <ListItemText>{note.is_pinned ? 'Desanclar' : 'Anclar al inicio'}</ListItemText>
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
          <ListItemText>Copiar texto</ListItemText>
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
          <ListItemText>Cambiar color</ListItemText>
        </MenuItem>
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
          <ListItemText>Eliminar idea</ListItemText>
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
                border: c === note.color ? '2.5px solid #111' : '1.5px solid rgba(0,0,0,0.15)',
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
            <ListItemText>{s.label}</ListItemText>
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
          VINCULAR A HISTORIA:
        </Typography>
        <MenuItem
          selected={!note.story_id}
          onClick={() => {
            onUpdate(note.id, { story_id: null });
            setStoryAnchor(null);
          }}
        >
          <ListItemIcon>
            <PublicIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Global (Sin historia)" secondary="Disponible en todo el workspace" />
        </MenuItem>
        {stories.map((s) => (
          <MenuItem
            key={s.id}
            selected={note.story_id === s.id}
            onClick={() => {
              onUpdate(note.id, { story_id: s.id });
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
    </Card>
  );
}

// Memoizada para que escribir en el input de captura no re-renderice todas las tarjetas
const MemoIdeaCard = React.memo(CentralizedIdeaCard);

// ─── Masonry en orden de lectura ──────────────────────────────────────────────
// Cada celda ocupa tantas filas de la grilla como mide su contenido: así el muro se lee
// de izquierda a derecha (respetando el orden elegido) sin dejar huecos ni estirar tarjetas.
// La fila no es de 1px porque Firefox limita la grilla a 10.000 líneas.
const MASONRY_ROW = 8;
const MASONRY_GAP = 24;

function MasonryItem({ children }) {
  const contentRef = useRef(null);
  const [span, setSpan] = useState(1);

  useLayoutEffect(() => {
    const element = contentRef.current;
    if (!element) return undefined;
    const measure = () => setSpan(Math.ceil((element.offsetHeight + MASONRY_GAP) / MASONRY_ROW));
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <Box sx={{ gridRowEnd: `span ${span}`, minWidth: 0 }}>
      <div ref={contentRef}>{children}</div>
    </Box>
  );
}

// ─── Centralized Ideas Page ───────────────────────────────────────────────────
export default function CentralizedIdeasPage() {
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { activeStory, stories } = useStory();
  const hasLoadedRef = useRef(false);
  const {
    notes,
    notesLoading,
    loadNotes,
    createNote,
    updateNote,
    deleteNote,
    togglePin,
    totalCount,
    noteSort,
    setShowAll,
    loadsAll,
  } = useQuickNotes();
  const { characters } = useWorkspace();
  const {
    ideasSearch,
    ideasStatus,
    ideasStoryFilter: storyFilter,
    setIdeasStoryFilter: setStoryFilter,
    ideasViewMode: viewMode,
    hasWorkspaceNavbar,
  } = useWorkspaceView();

  // Fast note creation
  const [quickInput, setQuickInput] = useState('');
  const { celebration, celebrate } = useIdeaCelebration();
  const mirrorRef = useRef(null);
  const [newColor, setNewColor] = useState(NOTE_COLORS[0]);
  const [targetStoryId, setTargetStoryId] = useState(activeStory?.id || '');

  useEffect(() => {
    if (activeStory?.id && !targetStoryId) {
      setTargetStoryId(activeStory.id);
    }
  }, [activeStory?.id, targetStoryId]);

  // Al cambiar de historia, la captura rápida apunta a la nueva (es la que muestra el muro)
  useEffect(() => {
    if (activeStory?.id) setTargetStoryId(activeStory.id);
  }, [activeStory?.id]);

  useEffect(() => {
    // Solo cargar si aún no hay datos — evita re-fetch al alternar tabs
    if (!hasLoadedRef.current && !notes.length) {
      loadNotes(null);
      hasLoadedRef.current = true;
    } else if (!hasLoadedRef.current) {
      hasLoadedRef.current = true;
    }
  }, [loadNotes, notes.length]);

  useEffect(() => {
    if (router.query.story_id) {
      setStoryFilter(router.query.story_id);
    }
  }, [router.query.story_id, setStoryFilter]);

  const handleCreateFast = async (e) => {
    if (e) e.preventDefault();
    const text = quickInput.trim();
    if (!text) return;

    setQuickInput('');
    celebrate();
    let ok = false;
    try {
      const result = await createNote({
        content: text,
        color: newColor,
        story_id: targetStoryId ? targetStoryId : null,
        status: 'idea',
      });
      ok = Boolean(result && !result.error && result.data);
    } catch (err) {
      ok = false;
    }
    // Si el servicio falla, se devuelve lo escrito (antes de lo que se haya tecleado mientras tanto)
    if (!ok) setQuickInput((current) => (current.trim() ? `${text}\n${current}` : text));
  };

  // Orden elegido en la barra (aquí además conoce los títulos de historia)
  const orderedNotes = useMemo(
    () => [...notes].sort(compareNotes(noteSort, stories)),
    [notes, noteSort, stories]
  );

  const filteredNotes = useMemo(() => {
    let result = orderedNotes;

    if (storyFilter === 'global') {
      result = result.filter((n) => !n.story_id);
    } else if (storyFilter !== 'all') {
      result = result.filter((n) => n.story_id === storyFilter);
    }

    if (ideasStatus !== 'all') {
      result = result.filter((n) => n.status === ideasStatus);
    }

    const effectiveQuery = (ideasSearch || '').trim().toLowerCase();
    if (effectiveQuery) {
      result = result.filter((n) => n.content?.toLowerCase().includes(effectiveQuery));
    }

    return result;
  }, [orderedNotes, storyFilter, ideasStatus, ideasSearch]);

  const scopedNotes = useMemo(() => {
    if (storyFilter === 'global') return orderedNotes.filter((n) => !n.story_id);
    if (storyFilter !== 'all') return orderedNotes.filter((n) => n.story_id === storyFilter);
    return orderedNotes;
  }, [orderedNotes, storyFilter]);

  return (
    <Box sx={{ flexGrow: 1, overflowY: 'auto', p: { xs: 0.8, sm: 2.5 }, ...corkBoardSx }}>
        <Container maxWidth="xl" disableGutters sx={{ px: { xs: 0.5, sm: 2 } }}>
          {!hasWorkspaceNavbar && (
            <>
          {/* Header Compacto */}
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              justify: 'space-between',
              alignItems: { xs: 'flex-start', sm: 'center' },
              gap: 1.5,
              mb: 1.5,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: 2,
                  bgcolor: 'primary.main',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justify: 'center',
                }}
              >
                <LightbulbOutlinedIcon sx={{ fontSize: 22 }} />
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 800, fontSize: { xs: '1.2rem', sm: '1.4rem' } }}>
                Pizarra Central de Ideas
              </Typography>
            </Box>

          </Box>

            </>
          )}

          {/* ─── Captura Instantánea Compacta ─── */}
          <Paper
            elevation={1}
            component="form"
            onSubmit={handleCreateFast}
            sx={{
              p: { xs: 1, sm: 1.2 },
              mb: 1.8,
              borderRadius: 3,
              bgcolor: 'background.paper',
              border: 1,
              borderColor: 'divider',
              display: 'flex',
              flexDirection: { xs: 'column', md: 'row' },
              gap: 1,
              alignItems: { xs: 'stretch', md: 'center' },
              position: 'relative',
              ...ideaBounceSx(celebration),
            }}
          >
            <TextField
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              multiline
              maxRows={4}
              inputProps={{
                onScroll: (e) => {
                  if (mirrorRef.current) mirrorRef.current.scrollTop = e.target.scrollTop;
                },
              }}
              placeholder="Capturar idea instantánea y presiona Enter..."
              fullWidth
              size="small"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleCreateFast();
                }
              }}
              InputProps={{
                startAdornment: (
                  <>
                    <InputAdornment position="start">
                      <LightbulbOutlinedIcon fontSize="small" color="primary" />
                    </InputAdornment>
                    <TypingMirror ref={mirrorRef} value={quickInput} left={42} />
                  </>
                ),
                sx: {
                  borderRadius: 2,
                  bgcolor: 'background.subtle',
                  fontSize: '0.88rem',
                  '& textarea': { color: 'transparent', caretColor: (t) => t.palette.text.primary },
                  '& textarea::placeholder': { color: 'text.secondary', opacity: 0.75 },
                },
              }}
            />

            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: { xs: 0.6, sm: 1 },
                width: { xs: '100%', md: 'auto' },
                justifyContent: 'space-between',
                flexWrap: { xs: 'nowrap', sm: 'nowrap' },
              }}
            >
              <FormControl size="small" sx={{ flexGrow: 1, minWidth: { xs: 100, sm: 150 }, maxWidth: { xs: 160, sm: 220 } }}>
                <Select
                  value={targetStoryId}
                  onChange={(e) => setTargetStoryId(e.target.value)}
                  displayEmpty
                  sx={{ borderRadius: 2, fontSize: '0.82rem', height: 36 }}
                >
                  <MenuItem value="">
                    <em><PublicIcon sx={{ fontSize: 16, mr: 1, verticalAlign: 'middle' }} /> Global</em>
                  </MenuItem>
                  {stories.map((s) => (
                    <MenuItem key={s.id} value={s.id}>
                      <BookmarkBorderIcon sx={{ fontSize: 16, mr: 1, verticalAlign: 'middle' }} /> {s.title}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center', flexShrink: 0 }}>
                {NOTE_COLORS.slice(0, 5).map((c) => (
                  <Box
                    key={c}
                    onClick={() => setNewColor(c)}
                    sx={{
                      width: 18,
                      height: 18,
                      borderRadius: '50%',
                      bgcolor: c,
                      border: c === newColor ? '2px solid #111' : '1px solid rgba(0,0,0,0.15)',
                      cursor: 'pointer',
                      transform: c === newColor ? 'scale(1.2)' : 'scale(1)',
                      transition: 'transform 0.15s ease',
                    }}
                  />
                ))}
              </Box>

              <IconAction label="Agregar idea"
                type="submit"
                disabled={!quickInput.trim()}
                sx={{
                  borderRadius: 2,
                  width: 36,
                  height: 36,
                  bgcolor: 'primary.main',
                  color: '#fff',
                  flexShrink: 0,
                  transition: 'transform 0.2s ease-out',
                  transform: quickInput.trim() ? 'scale(1.06)' : 'none',
                  '&:hover': { bgcolor: 'primary.dark' },
                  '&.Mui-disabled': {
                    bgcolor: 'action.disabledBackground',
                    color: 'action.disabled',
                  },
                }}
              >
                <SendIcon fontSize="small" />
              </IconAction>
            </Box>
          </Paper>

          {/* ─── Controles: viven en el WorkspaceNavbar; aquí solo como respaldo en páginas sueltas ─── */}
          {!hasWorkspaceNavbar && (
            <Paper
              elevation={0}
              sx={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 1,
                mb: 2,
                p: 1,
                borderRadius: 2.5,
                bgcolor: 'background.paper',
                border: 1,
                borderColor: 'divider',
              }}
            >
              <IdeasToolbar />
            </Paper>
          )}

          {/* ─── Main Content Display ─────────────────────────────────────── */}
          {/* Al recargar (orden o "cargar todas") se mantienen las tarjetas visibles */}
          {notesLoading && filteredNotes.length > 0 && <LinearProgress sx={{ mb: 1.5, borderRadius: 1 }} />}
          {notesLoading && filteredNotes.length === 0 ? (
            <Box sx={{ ...boardLabelSx, py: 2 }}>
              <CustomLoading message="Cargando ideas centralizadas..." />
            </Box>
          ) : filteredNotes.length === 0 ? (
            <Box sx={{ ...boardLabelSx, textAlign: 'center', py: 4, mt: 3 }}>
              <LightbulbOutlinedIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
              <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '1rem' }}>
                {ideasSearch ? 'No se encontraron ideas con esa búsqueda' : 'No hay ideas en este filtro'}
              </Typography>
            </Box>
          ) : viewMode === 'grid' ? (
            /* MASONRY WALL VIEW (orden de izquierda a derecha, sin estirar tarjetas) */
            <Box sx={{ pt: 1, px: { xs: 0.5, sm: 0 } }}>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: 'minmax(0, 1fr)',
                    sm: 'repeat(2, minmax(0, 1fr))',
                    md: 'repeat(3, minmax(0, 1fr))',
                    lg: 'repeat(4, minmax(0, 1fr))',
                  },
                  gridAutoRows: `${MASONRY_ROW}px`,
                  columnGap: `${MASONRY_GAP}px`,
                  alignItems: 'start',
                  width: '100%',
                }}
              >
                {filteredNotes.map((note) => (
                  <MasonryItem key={note.id}>
                    <MemoIdeaCard
                      note={note}
                      stories={stories}
                      onUpdate={updateNote}
                      onDelete={deleteNote}
                      onTogglePin={togglePin}
                    />
                  </MasonryItem>
                ))}
              </Box>
            </Box>
          ) : (
            /* KANBAN VIEW */
            <Box sx={{ pt: 1 }}>
              <Grid container spacing={2}>
                {NOTE_STATUSES.map((statusObj) => {
                  const columnNotes = scopedNotes.filter((n) => n.status === statusObj.value);
                  return (
                    <Grid item key={statusObj.value} xs={12} sm={6} md={3}>
                      <Paper
                        elevation={0}
                        sx={{
                          p: 1,
                          borderRadius: '6px',
                          bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(0,0,0,0.2)' : 'rgba(255,246,230,0.24)'),
                          border: '1.5px dashed rgba(60,35,10,0.35)',
                          minHeight: 400,
                          display: 'flex',
                          flexDirection: 'column',
                        }}
                      >
                        {/* Rótulo de la columna */}
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            px: 1.2,
                            py: 0.6,
                            bgcolor: 'background.paper',
                            borderRadius: '2px',
                            boxShadow: '0 3px 6px rgba(0,0,0,0.28)',
                          }}
                        >
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: statusObj.color }} />
                            <Typography variant="subtitle2" sx={{ fontWeight: 800, fontSize: '0.85rem' }}>
                              {statusObj.label}
                            </Typography>
                          </Box>
                          <Chip size="small" label={columnNotes.length} sx={{ height: 18, fontSize: '0.68rem', fontWeight: 700 }} />
                        </Box>

                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1, overflowY: 'auto', px: 1, pt: 2.5, pb: 1.5 }}>
                          {columnNotes.map((note) => (
                            <MemoIdeaCard
                              key={note.id}
                              note={note}
                              stories={stories}
                              onUpdate={updateNote}
                              onDelete={deleteNote}
                              onTogglePin={togglePin}
                            />
                          ))}
                        </Box>
                      </Paper>
                    </Grid>
                  );
                })}
              </Grid>
            </Box>
          )}

          {/* ─── Carga parcial: aviso y acceso a todas las ideas ──────────── */}
          {!notesLoading && notes.length < totalCount && (
            <Box sx={{ ...boardLabelSx, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 1, py: 2, mt: 1 }}>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.8rem' }}>
                Mostrando {notes.length} de {totalCount} ideas. La búsqueda y los contadores solo incluyen las cargadas.
              </Typography>
              {/* Si ya se pidieron todas y faltan (falló un lote), el botón reintenta */}
              <Button
                variant="outlined"
                size="small"
                startIcon={<ExpandMoreIcon />}
                onClick={() => (loadsAll ? loadNotes(null) : setShowAll(true))}
                sx={{ borderRadius: 2, fontWeight: 700, textTransform: 'none' }}
              >
                Cargar todas las ideas
              </Button>
            </Box>
          )}
        </Container>
      </Box>
  );
}