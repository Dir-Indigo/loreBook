import React, { useState, useCallback } from 'react';
import { Box } from '@mui/material';

const COUNT_KEY = 'lorebook_ideas_sent_today';

const todayStamp = () => new Date().toISOString().slice(0, 10);

const bumpDailyCount = () => {
  let count = 1;
  try {
    const saved = JSON.parse(localStorage.getItem(COUNT_KEY) || 'null');
    count = saved && saved.day === todayStamp() ? saved.count + 1 : 1;
    localStorage.setItem(COUNT_KEY, JSON.stringify({ day: todayStamp(), count }));
  } catch (e) {
    // sin localStorage: el contador simplemente no persiste
  }
  return count;
};

// Hook: llama a celebrate() cuando una idea se envía con éxito
export function useIdeaCelebration() {
  const [celebration, setCelebration] = useState(null);

  const celebrate = useCallback(() => {
    setCelebration({ count: bumpDailyCount() });
  }, []);

  return { celebration, celebrate };
}

// Estilos (sx) de rebote rápido para el contenedor del input.
// Alterna entre dos keyframes idénticos para que la animación se reinicie en cada envío.
const bounceFrames = {
  '0%': { transform: 'translateY(0)' },
  '30%': { transform: 'translateY(-10px)' },
  '55%': { transform: 'translateY(0)' },
  '75%': { transform: 'translateY(-4px)' },
  '100%': { transform: 'translateY(0)' },
};

export const ideaBounceSx = (celebration) => (celebration
  ? {
      '@keyframes ideaBounce0': bounceFrames,
      '@keyframes ideaBounce1': bounceFrames,
      animation: `ideaBounce${celebration.count % 2} 0.45s ease-out`,
      '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
    }
  : {});

// Capa espejo del texto: reproduce lo escrito detrás de un textarea con texto transparente
// y hace temblar solo la última palabra en cada pulsación. El padre del textarea (InputBase)
// ya tiene position: relative. Mide para TextField size="small" multiline (padding 8.5px 14px).
export const TypingMirror = React.forwardRef(function TypingMirror({ value = '', left = 14 }, ref) {
  const trimmed = value.trimEnd();
  let i = trimmed.length;
  while (i > 0 && !/\s/.test(trimmed[i - 1])) i -= 1;
  const head = value.slice(0, i);
  const word = trimmed.slice(i);
  const tail = value.slice(trimmed.length);

  return (
    <Box
      ref={ref}
      aria-hidden="true"
      sx={{
        position: 'absolute',
        top: '8.5px',
        bottom: '8.5px',
        left,
        right: '14px',
        overflowY: 'auto',
        overflowX: 'hidden',
        whiteSpace: 'pre-wrap',
        overflowWrap: 'break-word',
        color: 'text.primary',
        pointerEvents: 'none',
        '@keyframes tremorWord': {
          '0%': { left: 0, top: 0 },
          '20%': { left: '-0.8px', top: '0.5px' },
          '40%': { left: '0.8px', top: '-0.5px' },
          '60%': { left: '-0.5px', top: '0.3px' },
          '80%': { left: '0.4px', top: '-0.2px' },
          '100%': { left: 0, top: 0 },
        },
        '& .tremor-word': {
          position: 'relative',
          animation: 'tremorWord 0.2s linear',
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        },
      }}
    >
      {head}
      {word && <span key={value.length} className="tremor-word">{word}</span>}
      {tail}
      {'\u200b'}
    </Box>
  );
});
