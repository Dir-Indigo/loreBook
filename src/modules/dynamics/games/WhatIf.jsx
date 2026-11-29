import React, { useState } from 'react';
import { Box, Typography, TextField, MenuItem, Chip } from '@mui/material';
import ShuffleOutlinedIcon from '@mui/icons-material/ShuffleOutlined';
import FormatQuoteIcon from '@mui/icons-material/FormatQuote';
import ArrowForwardOutlinedIcon from '@mui/icons-material/ArrowForwardOutlined';
import CustomButton from '../../../components/common/CustomButton';
import { CharacterAvatar, GamePanel, SectionLabel, AnswerField, SaveIdeaButton, useTone, tint } from '../ui';
import { pick, pickOther, sample } from '../random';

const RIBBON_SHAPE = 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)';

// Preguntas posibles según quién está en el evento y cómo se enlaza con los demás
const scenariosFor = (event, cast) => {
  const present = event.characterIds.map((id) => cast.byId.get(id)).filter(Boolean);
  const absent = cast.characters.filter((c) => !event.characterIds.includes(c.id));
  const title = `«${event.title}»`;
  const list = present.map((c) => `¿Y si ${c.name} no hubiera estado en ${title}?`);

  if (absent.length) {
    present.forEach((c) => list.push(`¿Y si en lugar de ${c.name} hubiera ido ${pick(absent).name}?`));
    list.push(`¿Y si ${pick(absent).name} apareciera en ${title} sin avisar?`);
  }
  if (present.length >= 2) {
    const [a, b] = sample(present, 2);
    list.push(`¿Y si ${a.name} traicionara a ${b.name} en ${title}?`);
  }
  event.previous.forEach((previous) => list.push(`¿Y si ${title} hubiera ocurrido antes que «${previous.title}»?`));
  list.push(
    `¿Y si todo saliera al revés en ${title}?`,
    `¿Y si nadie recordara lo ocurrido en ${title}?`,
    `¿Y si ${title} fuera una trampa desde el principio?`
  );
  return list;
};

const startWith = (cast, eventId) => ({ eventId, scenario: pick(scenariosFor(cast.eventsById.get(eventId), cast)), answer: '' });

export default function WhatIf({ cast, saveIdea }) {
  const [state, setState] = useState(() => startWith(cast, pick(cast.events).id));
  const tone = useTone(3);
  const event = cast.eventsById.get(state.eventId) || cast.events[0];
  const present = event.characterIds.map((id) => cast.byId.get(id)).filter(Boolean);

  const anotherQuestion = () => setState((s) => ({ ...s, scenario: pickOther(scenariosFor(event, cast), s.scenario), answer: '' }));
  const anotherEvent = () => setState(startWith(cast, pickOther(cast.events.map((e) => e.id), event.id)));

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <GamePanel>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
          {/* El mismo marcador numerado de las cartas de Tramas */}
          <Box sx={{ width: 40, height: 54, pt: '14px', flexShrink: 0, textAlign: 'center', bgcolor: tone, color: 'background.paper', clipPath: RIBBON_SHAPE, fontWeight: 800, fontSize: '0.86rem', lineHeight: 1.2 }}>
            {event.number}
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.3 }}>{event.title}</Typography>
            {event.boardName && <Typography variant="caption" color="text.secondary">{event.boardName}</Typography>}
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1.2 }}>
              {present.map((c) => (
                <Box key={c.id} sx={{ display: 'flex', alignItems: 'center', gap: 0.8, pr: 1.2, borderRadius: 2, border: 1, borderColor: 'divider' }}>
                  <CharacterAvatar character={c} size={32} />
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{c.name}</Typography>
                </Box>
              ))}
              {present.length === 0 && (
                <Typography variant="body2" color="text.secondary">Este evento aún no tiene personajes.</Typography>
              )}
            </Box>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, mt: 2, flexWrap: 'wrap' }}>
          <TextField select size="small" label="Elegir evento" value={event.id} onChange={(e) => setState(startWith(cast, e.target.value))} sx={{ flex: 1, minWidth: 220 }}>
            {cast.events.map((item) => (
              <MenuItem key={item.id} value={item.id}>
                #{item.number} {item.title}{item.boardName ? ` · ${item.boardName}` : ''}
              </MenuItem>
            ))}
          </TextField>
          <CustomButton variant="outlined" startIcon={<ShuffleOutlinedIcon />} onClick={anotherEvent} disabled={cast.events.length < 2}>Otro evento</CustomButton>
        </Box>
      </GamePanel>

      <GamePanel sx={{ textAlign: 'center', py: { xs: 3, sm: 4 }, backgroundImage: tint(tone, 0.12), borderBottom: `3px solid ${tone}` }}>
        <FormatQuoteIcon sx={{ fontSize: 40, color: tone }} />
        <Typography key={state.scenario} role="status" variant="h5" sx={{ fontWeight: 800, lineHeight: 1.4, mb: 2.5, animation: 'soft-fade-in 320ms ease-out' }}>
          {state.scenario}
        </Typography>
        <CustomButton startIcon={<ShuffleOutlinedIcon />} onClick={anotherQuestion}>Otra pregunta</CustomButton>
      </GamePanel>

      {event.next.length > 0 && (
        <GamePanel>
          <SectionLabel>Podría cambiar lo que viene después</SectionLabel>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Chip label={event.title} color="primary" />
            <ArrowForwardOutlinedIcon sx={{ color: 'text.secondary' }} />
            {event.next.map((item) => <Chip key={item.id} variant="outlined" label={item.title} />)}
          </Box>
        </GamePanel>
      )}

      <GamePanel>
        <SectionLabel>Tu turno</SectionLabel>
        <AnswerField label="¿Qué cambia?" placeholder="Primera consecuencia, quién sale perdiendo, qué secreto aparece…" value={state.answer} onChange={(answer) => setState((s) => ({ ...s, answer }))} />
        <Box sx={{ mt: 2 }}>
          <SaveIdeaButton
            resultKey={[state.scenario, state.answer].join('|')}
            onSave={() => saveIdea(`¿Y si…? ${event.title}`, [state.scenario, state.answer.trim() && `\n${state.answer.trim()}`])}
          />
        </Box>
      </GamePanel>
    </Box>
  );
}
