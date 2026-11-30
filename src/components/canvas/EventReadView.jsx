import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Box, Typography, Chip, Avatar, ButtonBase, Collapse, Menu, MenuItem, Switch } from '@mui/material';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import HistoryIcon from '@mui/icons-material/History';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import CustomButton from '../common/CustomButton';
import EventPanelFrame from './EventPanelFrame';
import { DEFAULT_ENTITY_COLOR, EVENT_IMPORTANCE, normalizeImportance } from '../../constants/constants';
import { characterAvatarSx } from '../../constants/characterAvatarStyles';
import { useEventOrder } from '../../hooks/useEventOrder';
import { useTranslations } from 'next-intl';

function ReadSection({ title, children }) {
  return (
    <Box>
      <Typography variant="caption" sx={{ display: 'block', mb: 0.8, fontWeight: 800, fontSize: '0.68rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'text.secondary' }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

function ReadText({ text, empty }) {
  if (!text || !String(text).trim()) {
    return (
      <Typography variant="body2" color="text.disabled" sx={{ fontStyle: 'italic' }}>
        {empty}
      </Typography>
    );
  }
  return (
    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', lineHeight: 1.7 }}>
      {text}
    </Typography>
  );
}

// Un lado de la fila de conexiones: anterior a la izquierda, siguiente a la derecha (aunque falte el otro).
// Con varias escenas en el mismo sentido se elige desde un menú.
function ConnectionSlot({ isNext, events, onNavigate }) {
  const t = useTranslations('eventSheet');
  const [anchor, setAnchor] = useState(null);
  if (!events.length) return null;
  const single = events.length === 1;
  const Chevron = isNext ? ChevronRightIcon : ChevronLeftIcon;
  const caption = single ? (isNext ? t('next') : t('previous')) : t(isNext ? 'nextCount' : 'previousCount', { count: events.length });

  return (
    <>
      <ButtonBase
        aria-haspopup={single ? undefined : 'menu'}
        onClick={(e) => (single ? onNavigate(events[0]) : setAnchor(e.currentTarget))}
        sx={{
          gridColumn: isNext ? 2 : 1,
          gridRow: 1,
          display: 'flex',
          flexDirection: isNext ? 'row-reverse' : 'row',
          alignItems: 'center',
          gap: 0.5,
          minWidth: 0,
          px: 0.8,
          py: 0.6,
          border: 1,
          borderColor: 'divider',
          borderRadius: 2,
          bgcolor: 'background.paper',
          textAlign: isNext ? 'right' : 'left',
          '&:hover': { bgcolor: 'action.hover', borderColor: 'primary.main' },
        }}
      >
        <Chevron fontSize="small" color="primary" />
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: '0.64rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', lineHeight: 1.5 }}>
            {caption}
          </Typography>
          <Typography variant="body2" noWrap sx={{ fontSize: '0.8rem', fontWeight: 700 }}>
            {single ? events[0].title : t('chooseScene')}
          </Typography>
        </Box>
        {!single && <ArrowDropDownIcon fontSize="small" sx={{ color: 'text.secondary' }} />}
      </ButtonBase>

      {!single && (
        <Menu
          anchorEl={anchor}
          open={Boolean(anchor)}
          onClose={() => setAnchor(null)}
          PaperProps={{ sx: { maxWidth: 300, borderRadius: 2 } }}
        >
          {events.map((item) => (
            <MenuItem
              key={item.id}
              onClick={() => {
                setAnchor(null);
                onNavigate(item);
              }}
            >
              <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                {item.title}
              </Typography>
            </MenuItem>
          ))}
        </Menu>
      )}
    </>
  );
}

// Acción secundaria dentro de «Más opciones»
function OptionButton({ icon, label, onClick, danger = false }) {
  return (
    <ButtonBase
      onClick={onClick}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: 1,
        px: 1.2,
        py: 1,
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: 'background.paper',
        fontSize: '0.82rem',
        fontWeight: 700,
        fontFamily: 'inherit',
        color: danger ? 'error.main' : 'text.primary',
        '& svg': { fontSize: 18, color: danger ? 'error.main' : 'primary.main' },
        '&:hover': { bgcolor: 'action.hover' },
      }}
    >
      {icon}
      {label}
    </ButtonBase>
  );
}

/**
 * Ficha de solo lectura de un evento, dentro del panel de detalles.
 * Desde aquí se pasa a editar o se localiza el evento en el lienzo de tramas.
 */
export default function EventReadView({
  event,
  allEvents = [],
  eventConnections = [],
  portalTarget = null,
  onClose,
  onEdit,
  onShowInTimeline,
  onNavigate,
  onOpenVersions,
  onBackup,
  onDuplicate,
  onDelete,
  followInCanvas = true,
  onFollowInCanvasChange,
}) {
  const t = useTranslations('eventSheet');
  const tImportance = useTranslations('importance');
  const orderMap = useEventOrder(allEvents, eventConnections);
  const [showMore, setShowMore] = useState(false);

  const { previous, next } = useMemo(() => {
    const result = { previous: [], next: [] };
    if (!event) return result;
    eventConnections.forEach((conn) => {
      const isNext = conn.source_event_id === event.id;
      if (!isNext && conn.target_event_id !== event.id) return;
      const otherId = isNext ? conn.target_event_id : conn.source_event_id;
      const other = allEvents.find((e) => e.id === otherId);
      if (other) result[isNext ? 'next' : 'previous'].push(other);
    });
    return result;
  }, [event, allEvents, eventConnections]);

  if (!event || !portalTarget) return null;

  const color = event.color_tag || DEFAULT_ENTITY_COLOR;
  const number = orderMap.get(event.id) ?? Math.round(Number(event.order_index) || 1);
  const importance = EVENT_IMPORTANCE.find((item) => item.value === normalizeImportance(event.importance_level));
  const characters = (event.event_characters || []).map((link) => link.character).filter(Boolean);

  return createPortal(
    <EventPanelFrame
      title={event.title}
      wrapTitle
      subtitle={`${t('sequence', { number })}${importance ? ` · ${tImportance(importance.value)}` : ''}`}
      badge={(
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 34, height: 34, borderRadius: '9px', bgcolor: color, color: '#fff', flexShrink: 0, fontSize: '0.9rem', fontWeight: 800 }}>
          {number}
        </Box>
      )}
      onBack={onClose}
      // Conexiones: siempre arriba, fuera de la zona que se desplaza
      toolbar={previous.length || next.length ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 1, px: 1.5, py: 1, borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}>
          <ConnectionSlot key={`prev-${event.id}`} isNext={false} events={previous} onNavigate={onNavigate} />
          <ConnectionSlot key={`next-${event.id}`} isNext events={next} onNavigate={onNavigate} />
        </Box>
      ) : null}
      footer={(
        <>
          <CustomButton variant="outlined" startIcon={<AccountTreeOutlinedIcon />} onClick={onShowInTimeline}>
            {t('seeInPlots')}
          </CustomButton>
          <CustomButton startIcon={<EditOutlinedIcon />} onClick={onEdit}>
            {t('edit')}
          </CustomButton>
        </>
      )}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        <ReadSection title={t('summary')}>
          <ReadText text={event.summary} empty={t('noSummary')} />
        </ReadSection>

        <ReadSection title={t('characters')}>
          {characters.length ? (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8 }}>
              {characters.map((character) => (
                <Chip
                  key={character.id}
                  avatar={<Avatar src={character.avatar_url} sx={{ bgcolor: character.color_tag, ...characterAvatarSx(character.color_tag, 1.5) }}>{character.name?.charAt(0)}</Avatar>}
                  label={character.name}
                  sx={{ fontWeight: 600, bgcolor: 'background.paper', border: 1, borderColor: 'divider' }}
                />
              ))}
            </Box>
          ) : (
            <ReadText empty={t('noCharacters')} />
          )}
        </ReadSection>

        {/* ─── Más opciones: notas extras, acciones y preferencias ─── */}
        <Box sx={{ borderTop: 1, borderColor: 'divider' }}>
          <ButtonBase
            aria-expanded={showMore}
            onClick={() => setShowMore((value) => !value)}
            sx={{ width: '100%', display: 'flex', alignItems: 'center', gap: 1, py: 1.5, px: 0.5, textAlign: 'left', borderRadius: 1, '&:hover': { bgcolor: 'action.hover' } }}
          >
            <Typography component="span" sx={{ flexGrow: 1, fontSize: '0.88rem', fontWeight: 700 }}>
              {t('moreOptions')}
            </Typography>
            <ExpandMoreIcon
              sx={{ fontSize: 20, color: 'text.secondary', transform: showMore ? 'rotate(180deg)' : 'none', transition: 'transform 0.22s ease' }}
            />
          </ButtonBase>

          <Collapse in={showMore} timeout={220} unmountOnExit>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
              <ReadSection title={t('details')}>
                <ReadText text={event.details} empty={t('noDetails')} />
              </ReadSection>

              <ReadSection title={t('actions')}>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.8 }}>
                  <OptionButton icon={<HistoryIcon />} label={t('history')} onClick={onOpenVersions} />
                  <OptionButton icon={<BookmarkBorderIcon />} label={t('saveVersion')} onClick={onBackup} />
                  <OptionButton icon={<ContentCopyIcon />} label={t('duplicate')} onClick={onDuplicate} />
                  <OptionButton icon={<DeleteOutlineIcon />} label={t('delete')} onClick={onDelete} danger />
                </Box>
              </ReadSection>

              <ReadSection title={t('onCanvas')}>
                <Box component="label" sx={{ display: 'flex', alignItems: 'center', gap: 1.2, cursor: 'pointer' }}>
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography component="span" sx={{ display: 'block', fontSize: '0.85rem', fontWeight: 700 }}>
                      {t('follow')}
                    </Typography>
                    <Typography component="span" variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                      {t('followHint')}
                    </Typography>
                  </Box>
                  <Switch size="small" checked={followInCanvas} onChange={(e) => onFollowInCanvasChange?.(e.target.checked)} />
                </Box>
              </ReadSection>
            </Box>
          </Collapse>
        </Box>
      </Box>
    </EventPanelFrame>,
    portalTarget
  );
}
