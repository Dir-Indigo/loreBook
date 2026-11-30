import React, { useMemo, useState } from 'react';
import { Box, Typography, Chip } from '@mui/material';
import ShuffleOutlinedIcon from '@mui/icons-material/ShuffleOutlined';
import SouthOutlinedIcon from '@mui/icons-material/SouthOutlined';
import EastOutlinedIcon from '@mui/icons-material/EastOutlined';
import SwapHorizOutlinedIcon from '@mui/icons-material/SwapHorizOutlined';
import LinkOffOutlinedIcon from '@mui/icons-material/LinkOffOutlined';
import CustomButton from '../../../components/common/CustomButton';
import IconAction from '../../../components/common/IconAction';
import { CharacterAvatar, CharacterSelect, GamePanel, SectionLabel, AnswerField, SaveIdeaButton, useTone, tint } from '../ui';
import { pick, sample } from '../random';
import { useTranslations } from 'next-intl';

// Cada personaje se une con otro por un vínculo declarado o por coincidir en un evento
const buildGraph = (cast, t) => {
  const graph = new Map(cast.characters.map((c) => [c.id, []]));
  const link = (from, to, label) => graph.get(from)?.push({ to, label });
  // Los vínculos van primero: a igual distancia se prefieren a las coincidencias
  cast.relationships.forEach((bond) => {
    link(bond.sourceId, bond.targetId, bond.type);
    link(bond.targetId, bond.sourceId, bond.type);
  });
  cast.events.forEach((event) => {
    event.characterIds.forEach((a) => {
      event.characterIds.forEach((b) => {
        if (a !== b) link(a, b, t('meetIn', { title: event.title }));
      });
    });
  });
  return graph;
};

// Camino más corto (búsqueda en anchura); null si no hay forma de llegar
const shortestPath = (graph, from, to) => {
  const cameFrom = new Map([[from, null]]);
  const queue = [from];
  while (queue.length && !cameFrom.has(to)) {
    const current = queue.shift();
    (graph.get(current) || []).forEach(({ to: next, label }) => {
      if (cameFrom.has(next)) return;
      cameFrom.set(next, { id: current, label });
      queue.push(next);
    });
  }
  if (!cameFrom.has(to)) return null;
  const path = [{ id: to, label: null }];
  for (let step = cameFrom.get(to); step; step = cameFrom.get(step.id)) path.unshift(step);
  return path;
};

const randomPair = (cast, t) => {
  const [from, to] = sample(cast.characters.map((c) => c.id), 2);
  return { from, to, traveller: pick(Object.values(t.raw('travellers'))), answer: '' };
};

// Tramo entre dos personajes: flecha y el motivo que los une (en vertical en el teléfono)
function Step({ label }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5, maxWidth: 190, color: 'text.secondary' }}>
      <EastOutlinedIcon sx={{ display: { xs: 'none', sm: 'block' } }} />
      <SouthOutlinedIcon sx={{ display: { xs: 'block', sm: 'none' } }} />
      <Chip size="small" label={label} sx={{ height: 'auto', py: 0.3, '& .MuiChip-label': { whiteSpace: 'normal', textAlign: 'center' } }} />
    </Box>
  );
}

export default function Connections({ cast, saveIdea }) {
  const t = useTranslations('dynamics.threads');
  const [state, setState] = useState(() => randomPair(cast, t));
  const tone = useTone(0);
  const graph = useMemo(() => buildGraph(cast, t), [cast.characters, cast.relationships, cast.events, t]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = cast.byId.get(state.from);
  const end = cast.byId.get(state.to);
  const path = start && end ? shortestPath(graph, state.from, state.to) : null;
  const degrees = path ? path.length - 1 : 0;

  const choose = (side, id) => setState((s) => {
    const other = side === 'from' ? 'to' : 'from';
    // Elegir al mismo personaje en ambos lados los intercambia
    return { ...s, [side]: id, [other]: s[other] === id ? s[side] : s[other], answer: '' };
  });

  if (!start || !end) {
    return (
      <GamePanel>
        <CustomButton startIcon={<ShuffleOutlinedIcon />} onClick={() => setState(randomPair(cast, t))}>{t('anotherPair')}</CustomButton>
      </GamePanel>
    );
  }

  const question = path
    ? t('travel', { traveller: state.traveller, from: start.name, to: end.name })
    : t('couldLink', { from: start.name, to: end.name });
  const chain = path
    ? path.map((step) => `${cast.byId.get(step.id)?.name}${step.label ? ` → (${step.label})` : ''}`).join(' ')
    : t('noLink');

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <GamePanel>
        <SectionLabel>{t('pickEnds')}</SectionLabel>
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.2, alignItems: 'center' }}>
          <Box sx={{ flex: 1, width: '100%', minWidth: 0 }}>
            <CharacterSelect label={t('from')} value={state.from} characters={cast.characters} onChange={(id) => choose('from', id)} />
          </Box>
          <IconAction label={t('swap')} onClick={() => setState((s) => ({ ...s, from: s.to, to: s.from, answer: '' }))}>
            <SwapHorizOutlinedIcon />
          </IconAction>
          <Box sx={{ flex: 1, width: '100%', minWidth: 0 }}>
            <CharacterSelect label={t('to')} value={state.to} characters={cast.characters} onChange={(id) => choose('to', id)} />
          </Box>
        </Box>
        <CustomButton variant="outlined" startIcon={<ShuffleOutlinedIcon />} onClick={() => setState(randomPair(cast, t))} sx={{ mt: 1.5 }}>
          {t('randomPair')}
        </CustomButton>
      </GamePanel>

      <GamePanel sx={{ textAlign: 'center', backgroundImage: tint(tone, 0.08) }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.5, mb: 3 }}>
          <Box sx={{ width: 58, height: 58, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', border: `3px solid ${tone}`, bgcolor: 'background.paper', fontWeight: 800, fontSize: '1.5rem' }}>
            {path ? degrees : <LinkOffOutlinedIcon />}
          </Box>
          <Typography role="status" variant="h6" sx={{ fontWeight: 800, textAlign: 'left', lineHeight: 1.3 }}>
            {!path
              ? t('untouched')
              : degrees === 1
              ? t('oneStep')
              : t('steps', { count: degrees })}
          </Typography>
        </Box>

        <Box key={`${state.from}-${state.to}`} sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 1.5, animation: 'soft-fade-in 360ms ease-out' }}>
          {(path || [{ id: state.from }, { id: state.to }]).map((step) => {
            const character = cast.byId.get(step.id);
            if (!character) return null;
            return (
              <React.Fragment key={step.id}>
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.8, width: 118 }}>
                  <CharacterAvatar character={character} size={72} />
                  <Typography variant="body2" sx={{ fontWeight: 800, lineHeight: 1.25, wordBreak: 'break-word' }}>{character.name}</Typography>
                </Box>
                {step.label && <Step label={step.label} />}
              </React.Fragment>
            );
          })}
        </Box>
      </GamePanel>

      <GamePanel>
        <SectionLabel>{t('yourTurn')}</SectionLabel>
        <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.4, mb: 2 }}>{question}</Typography>
        <AnswerField label={t('yourIdea')} value={state.answer} onChange={(answer) => setState((s) => ({ ...s, answer }))} />
        <Box sx={{ mt: 2 }}>
          <SaveIdeaButton
            resultKey={[state.from, state.to, state.answer].join('|')}
            onSave={() => saveIdea(t('ideaTitle', { from: start.name, to: end.name }), [chain, question, state.answer.trim() && `\n${state.answer.trim()}`])}
          />
        </Box>
      </GamePanel>
    </Box>
  );
}
