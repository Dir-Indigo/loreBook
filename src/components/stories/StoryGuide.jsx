import React, { useState } from 'react';
import { Box, Typography, Button } from '@mui/material';
import { alpha } from '@mui/material/styles';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import CustomButton from '../common/CustomButton';

const STEPS = [
  {
    Icon: AutoStoriesIcon,
    title: 'Cada historia es un espacio propio',
    text: 'Sus personajes, tramas, ideas y capítulos se organizan por separado.',
  },
  {
    Icon: AddCircleOutlineIcon,
    title: 'Crea una historia',
    text: 'Pulsa «Nueva historia». Basta con el título: la portada, el género y la sinopsis son opcionales.',
  },
  {
    Icon: SwapHorizIcon,
    title: 'Cambia de historia cuando quieras',
    text: 'Haz clic en una portada para trabajar en esa historia. La marcada como «Abierta» es la que estás viendo.',
  },
  {
    Icon: LayersOutlinedIcon,
    title: 'Agrupa en sagas o universos',
    text: 'Marca una historia como universo y vincula otras a ella. Los personajes globales sirven para todas.',
  },
];

/**
 * StoryGuide — Recorrido breve que aparece sobre la biblioteca la primera vez que se abre el selector.
 * No bloquea: la biblioteca sigue disponible debajo.
 */
export default function StoryGuide({ hasStories, onFinish, onCreate }) {
  const [step, setStep] = useState(0);
  const { Icon, title, text } = STEPS[step];
  const isLast = step === STEPS.length - 1;

  const handleNext = () => {
    if (!isLast) {
      setStep(step + 1);
      return;
    }
    onFinish();
    if (!hasStories) onCreate();
  };

  return (
    <Box
      role="region"
      aria-label="Guía del selector de historias"
      sx={{
        p: 2,
        borderRadius: '12px',
        border: 1,
        borderColor: (t) => alpha(t.palette.primary.main, 0.35),
        bgcolor: (t) => alpha(t.palette.primary.main, 0.07),
        animation: 'detail-fade-in 260ms ease-out',
      }}
    >
      {/* La clave repite la transición en cada paso */}
      <Box key={step} aria-live="polite" sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, animation: 'detail-panel-in 260ms cubic-bezier(0.2, 0, 0, 1)' }}>
        <Box
          sx={{
            width: 44,
            height: 44,
            flexShrink: 0,
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
          }}
        >
          <Icon />
        </Box>
        <Box sx={{ minWidth: 0, minHeight: 52 }}>
          <Typography sx={{ fontWeight: 800, fontSize: '0.95rem', lineHeight: 1.35 }}>{title}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.5 }}>
            {text}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.5, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', gap: 0.6, mr: 'auto' }} aria-label={`Paso ${step + 1} de ${STEPS.length}`} role="img">
          {STEPS.map((item, index) => (
            <Box
              key={item.title}
              sx={{
                width: index === step ? 20 : 8,
                height: 8,
                borderRadius: '4px',
                bgcolor: index === step ? 'primary.main' : (t) => alpha(t.palette.primary.main, 0.25),
                transition: 'width 0.25s ease',
              }}
            />
          ))}
        </Box>
        {!isLast && (
          <Button size="small" color="inherit" onClick={onFinish} sx={{ color: 'text.secondary' }}>
            Omitir
          </Button>
        )}
        {step > 0 && (
          <CustomButton size="small" variant="outlined" color="inherit" onClick={() => setStep(step - 1)}>
            Atrás
          </CustomButton>
        )}
        <CustomButton size="small" onClick={handleNext}>
          {!isLast ? 'Siguiente' : hasStories ? 'Entendido' : 'Crear mi primera historia'}
        </CustomButton>
      </Box>
    </Box>
  );
}
