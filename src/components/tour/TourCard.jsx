import React, { useLayoutEffect, useRef, useState } from 'react';
import { Box, Typography, Button, LinearProgress } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import TouchAppOutlinedIcon from '@mui/icons-material/TouchAppOutlined';
import CustomButton from '../common/CustomButton';
import IconAction from '../common/IconAction';
import Illustration from '../common/Illustration';
import { useTranslations } from 'next-intl';

const CARD_WIDTH = 348;
const GAP = 16;
const MARGIN = 12;
const TOP_BARS_HEIGHT = 120;

const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));

// Junto al elemento señalado, en el primer lado donde quepa sin taparlo
const placeCard = ({ rect, size, viewport, isMobile, hasOverlay, centered }) => {
  if (isMobile) {
    const side = { left: MARGIN, right: MARGIN };
    if (centered) return { ...side, top: clamp((viewport.height - size.height) / 2, MARGIN, viewport.height) };
    // Con un panel o diálogo abierto, arriba, donde estorba menos
    if (hasOverlay) return { ...side, top: 8 };
    const targetIsLow = rect && rect.top + rect.height / 2 > viewport.height * 0.55;
    return targetIsLow ? { ...side, top: 64 } : { ...side, bottom: MARGIN };
  }

  const corner = { right: GAP, bottom: GAP };
  if (centered) {
    return {
      left: clamp((viewport.width - size.width) / 2, MARGIN, viewport.width),
      top: clamp((viewport.height - size.height) / 2, MARGIN, viewport.height),
    };
  }
  if (hasOverlay || !rect) return corner;

  const alignedTop = clamp(rect.top, MARGIN, viewport.height - size.height - MARGIN);
  const alignedLeft = clamp(rect.left + rect.width / 2 - size.width / 2, MARGIN, viewport.width - size.width - MARGIN);
  const right = rect.left + rect.width + GAP + size.width <= viewport.width
    && { left: rect.left + rect.width + GAP, top: alignedTop };
  const below = rect.top + rect.height + GAP + size.height <= viewport.height
    && { left: alignedLeft, top: rect.top + rect.height + GAP };
  const left = rect.left - GAP - size.width >= 0 && { left: rect.left - GAP - size.width, top: alignedTop };
  const above = rect.top - GAP - size.height >= 0 && { left: alignedLeft, top: rect.top - GAP - size.height };
  // Bajo las barras superiores se coloca debajo, para no tapar el resto de sus botones
  const inTopBars = rect.top + rect.height <= TOP_BARS_HEIGHT;
  return (inTopBars ? below || right : right || below) || left || above || corner;
};

export default function TourCard({
  step,
  body,
  position,
  total,
  rect,
  isMobile,
  hasOverlay,
  status, // 'waiting' | 'done' | 'already' | null
  note,
  assist,
  onNext,
  onSkipStep,
  onExit,
}) {
  const t = useTranslations('tour');
  const cardRef = useRef(null);
  const [size, setSize] = useState({ width: CARD_WIDTH, height: 220 });
  const centered = step.kind === 'welcome';
  // En el teléfono, con un panel abierto, la tarjeta se reduce para no tapar lo que se está rellenando
  const compact = isMobile && hasOverlay;

  useLayoutEffect(() => {
    const element = cardRef.current;
    if (!element) return;
    const next = { width: element.offsetWidth, height: element.offsetHeight };
    setSize((current) => (current.width === next.width && current.height === next.height ? current : next));
  });

  const viewport = typeof window === 'undefined'
    ? { width: 1200, height: 800 }
    : { width: window.innerWidth, height: window.innerHeight };
  const coords = placeCard({ rect, size, viewport, isMobile, hasOverlay, centered });
  const finished = status === 'done' || status === 'already';

  return (
    <Box
      ref={cardRef}
      role="dialog"
      aria-labelledby="tour-card-title"
      sx={{
        position: 'fixed',
        zIndex: 1350,
        width: isMobile ? 'auto' : centered ? 420 : CARD_WIDTH,
        maxWidth: 'calc(100vw - 24px)',
        maxHeight: 'calc(100dvh - 24px)',
        overflowY: 'auto',
        bgcolor: 'background.paper',
        color: 'text.primary',
        border: '2px solid',
        borderColor: 'primary.main',
        borderRadius: 3,
        boxShadow: '0 18px 40px -12px rgba(43,30,18,0.5)',
        transition: 'top 320ms cubic-bezier(0.22, 1, 0.36, 1), left 320ms cubic-bezier(0.22, 1, 0.36, 1)',
        ...coords,
      }}
    >
      {!centered && (
        <LinearProgress variant="determinate" value={(position / total) * 100} sx={{ height: 4 }} />
      )}
      {/* La clave repite la entrada suave en cada paso */}
      <Box key={step.id} sx={{ p: compact ? 1.4 : 2.2, animation: 'rise-in 320ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            {!centered && !compact && (
              <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'primary.main' }}>
                {t('stepOf', { position, total })}
              </Typography>
            )}
            {centered && <Illustration name="library" width={200} sx={{ mb: 1 }} />}
            <Typography id="tour-card-title" variant="h6" component="h2" sx={{ fontWeight: 800, lineHeight: 1.3, fontSize: compact ? '0.95rem' : '1.15rem', textAlign: centered ? 'center' : 'left' }}>
              {step.title}
            </Typography>
          </Box>
          <IconAction label={t('exitLabel')} size="small" onClick={onExit} sx={{ mt: -0.4, mr: -0.6 }}>
            <CloseIcon fontSize="small" />
          </IconAction>
        </Box>

        {!compact && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.8, lineHeight: 1.6, textAlign: centered ? 'center' : 'left' }}>
            {body}
          </Typography>
        )}
        {note && (
          <Typography variant="body2" sx={{ mt: 1, fontWeight: 700 }}>{note}</Typography>
        )}

        {status && (
          <Box role="status" sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mt: 1.2, color: finished ? 'success.main' : 'text.secondary' }}>
            {finished
              ? <CheckCircleOutlineIcon sx={{ fontSize: 20 }} />
              : <TouchAppOutlinedIcon sx={{ fontSize: 20, animation: 'illo-pulse 1.8s ease-in-out infinite' }} />}
            <Typography variant="caption" sx={{ fontWeight: 800 }}>
              {status === 'done' ? step.doneText : status === 'already' ? step.alreadyText || t('ready') : t('yourTurn')}
            </Typography>
          </Box>
        )}
        {/* Recién creado: que se sepa que no es definitivo */}
        {status === 'done' && step.editHint && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.6, lineHeight: 1.5 }}>
            {step.editHint}
          </Typography>
        )}

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: centered ? 'center' : 'flex-end', flexWrap: 'wrap', gap: 1, mt: compact ? 1 : 2 }}>
          {step.kind === 'welcome' && (
            <>
              <Button color="inherit" onClick={onExit}>{t('notNow')}</Button>
              <CustomButton onClick={onNext}>{t('start')}</CustomButton>
            </>
          )}
          {step.kind === 'info' && <CustomButton size="small" onClick={onNext}>{t('next')}</CustomButton>}
          {step.kind === 'end' && <CustomButton size="small" onClick={onNext}>{t('startCreating')}</CustomButton>}
          {step.kind === 'action' && !finished && (
            <>
              <Button size="small" color="inherit" onClick={onSkipStep} sx={{ color: 'text.secondary' }}>{t('skipStep')}</Button>
              {assist && <CustomButton size="small" variant="outlined" onClick={assist.run}>{assist.label}</CustomButton>}
            </>
          )}
          {step.kind === 'action' && finished && <CustomButton size="small" onClick={onNext}>{t('continue')}</CustomButton>}
        </Box>
      </Box>
    </Box>
  );
}
