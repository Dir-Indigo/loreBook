import React, { useState } from 'react';
import { Box, Typography, TextField, MenuItem, Chip } from '@mui/material';
import ShuffleOutlinedIcon from '@mui/icons-material/ShuffleOutlined';
import FormatQuoteIcon from '@mui/icons-material/FormatQuote';
import ArrowForwardOutlinedIcon from '@mui/icons-material/ArrowForwardOutlined';
import CustomButton from '../../../components/common/CustomButton';
import { CharacterAvatar, GamePanel, SectionLabel, AnswerField, SaveIdeaButton, useTone, tint } from '../ui';
import { pick, pickOther, sample } from '../random';
import { useTranslations } from 'next-intl';

const RIBBON_SHAPE = 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)';

// Preguntas posibles según quién está en el evento y cómo se enlaza con los demás.
// `t` es el traductor del apartado `dynamics.whatIf`
const scenariosFor = (event, cast, t) => {
  const present = event.characterIds.map((id) => cast.byId.get(id)).filter(Boolean);
  const absent = cast.characters.filter((c) => !event.characterIds.includes(c.id));
  const { title } = event;
  const list = present.map((c) => t('without', { name: c.name, title }));

  if (absent.length) {
    present.forEach((c) => list.push(t('instead', { name: c.name, other: pick(absent).name })));
    list.push(t('appears', { name: pick(absent).name, title }));
  }
  if (present.length >= 2) {
    const [a, b] = sample(present, 2);
    list.push(t('betrays', { a: a.name, b: b.name, title }));
  }
  event.previous.forEach((previous) => list.push(t('before', { title, previous: previous.title })));
  list.push(t('backwards', { title }), t('forgotten', { title }), t('trap', { title }));
  return list;
};

const startWith = (cast, eventId, t) => ({ eventId, scenario: pick(scenariosFor(cast.eventsById.get(eventId), cast, t)), answer: '' });

export default function WhatIf({ cast, saveIdea }) {
  const t = useTranslations('dynamics.whatIf');
  const [state, setState] = useState(() => startWith(cast, pick(cast.events).id, t));
  const tone = useTone(3);
  const event = cast.eventsById.get(state.eventId) || cast.events[0];
  const present = event.characterIds.map((id) => cast.byId.get(id)).filter(Boolean);

  const anotherQuestion = () => setState((s) => ({ ...s, scenario: pickOther(scenariosFor(event, cast, t), s.scenario), answer: '' }));
  const anotherEvent = () => setState(startWith(cast, pickOther(cast.events.map((e) => e.id), event.id), t));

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
                <Typography variant="body2" color="text.secondary">{t('noCharacters')}</Typography>
              )}
            </Box>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, mt: 2, flexWrap: 'wrap' }}>
          <TextField select size="small" label={t('pickEvent')} value={event.id} onChange={(e) => setState(startWith(cast, e.target.value, t))} sx={{ flex: 1, minWidth: 220 }}>
            {cast.events.map((item) => (
              <MenuItem key={item.id} value={item.id}>
                #{item.number} {item.title}{item.boardName ? ` · ${item.boardName}` : ''}
              </MenuItem>
            ))}
          </TextField>
          <CustomButton variant="outlined" startIcon={<ShuffleOutlinedIcon />} onClick={anotherEvent} disabled={cast.events.length < 2}>{t('anotherEvent')}</CustomButton>
        </Box>
      </GamePanel>

      <GamePanel sx={{ textAlign: 'center', py: { xs: 3, sm: 4 }, backgroundImage: tint(tone, 0.12), borderBottom: `3px solid ${tone}` }}>
        <FormatQuoteIcon sx={{ fontSize: 40, color: tone }} />
        <Typography key={state.scenario} role="status" variant="h5" sx={{ fontWeight: 800, lineHeight: 1.4, mb: 2.5, animation: 'soft-fade-in 320ms ease-out' }}>
          {state.scenario}
        </Typography>
        <CustomButton startIcon={<ShuffleOutlinedIcon />} onClick={anotherQuestion}>{t('anotherQuestion')}</CustomButton>
      </GamePanel>

      {event.next.length > 0 && (
        <GamePanel>
          <SectionLabel>{t('after')}</SectionLabel>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Chip label={event.title} color="primary" />
            <ArrowForwardOutlinedIcon sx={{ color: 'text.secondary' }} />
            {event.next.map((item) => <Chip key={item.id} variant="outlined" label={item.title} />)}
          </Box>
        </GamePanel>
      )}

      <GamePanel>
        <SectionLabel>{t('yourTurn')}</SectionLabel>
        <AnswerField label={t('whatChanges')} placeholder={t('answerPlaceholder')} value={state.answer} onChange={(answer) => setState((s) => ({ ...s, answer }))} />
        <Box sx={{ mt: 2 }}>
          <SaveIdeaButton
            resultKey={[state.scenario, state.answer].join('|')}
            onSave={() => saveIdea(t('ideaTitle', { title: event.title }), [state.scenario, state.answer.trim() && `\n${state.answer.trim()}`])}
          />
        </Box>
      </GamePanel>
    </Box>
  );
}
