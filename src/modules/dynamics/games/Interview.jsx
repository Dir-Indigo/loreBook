import React, { useState } from 'react';
import { Box, Typography, Button, Chip, LinearProgress } from '@mui/material';
import CustomButton from '../../../components/common/CustomButton';
import { useConfirm } from '../../../context/FeedbackContext';
import { CharacterAvatar, CharacterSelect, GamePanel, SectionLabel, AnswerField, SaveIdeaButton, useTone, tint } from '../ui';
import { pick, shuffle } from '../random';
import { useTranslations } from 'next-intl';

// Preguntas que como mucho tiene una entrevista
const MAX_QUESTIONS = 6;

// `t` es el traductor del apartado `dynamics.interview`
const bondQuestion = ({ rawType, other }, t) => {
  const values = { name: other.name };
  if (rawType === 'Rival' || rawType === 'Enemigo') return t('bond.rival', values);
  if (rawType === 'Familia') return t('bond.family', values);
  if (rawType === 'Romance') return t('bond.romance', values);
  if (rawType === 'Mentor / Aprendiz') return t('bond.mentor', values);
  return t('bond.other', values);
};

// Primero las preguntas nacidas de su ficha, sus vínculos y sus eventos; después las abiertas
const questionsFor = (character, cast, t) => {
  if (!character) return [];
  const own = [
    character.flaws && t('own.flaws', { text: character.flaws }),
    character.strengths && t('own.strengths', { text: character.strengths }),
    character.goal && t('own.goal', { text: character.goal }),
    character.conflict && t('own.conflict', { text: character.conflict }),
    ...cast.relationsOf(character.id).slice(0, 3).map((bond) => bondQuestion(bond, t)),
    ...cast.eventsOf(character.id).slice(0, 2).map((event) => t('own.event', { title: event.title })),
  ].filter(Boolean);
  return [...new Set([...shuffle(own), ...shuffle(Object.values(t.raw('open')))])].slice(0, MAX_QUESTIONS);
};

const startWith = (cast, id, t) => ({ id, questions: questionsFor(cast.byId.get(id), cast, t), index: 0, answers: [], draft: '' });

// Burbuja de conversación: quien pregunta a la derecha, el personaje a la izquierda
function Bubble({ own = false, tone, children }) {
  return (
    <Box
      sx={{
        maxWidth: '88%',
        alignSelf: own ? 'flex-end' : 'flex-start',
        px: 1.8,
        py: 1.2,
        borderRadius: own ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
        border: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        backgroundImage: own ? tint(tone, 0.16) : 'none',
        minWidth: 0,
      }}
    >
      {children}
    </Box>
  );
}

export default function Interview({ cast, saveIdea, preset }) {
  const t = useTranslations('dynamics.interview');
  const confirm = useConfirm();
  const tone = useTone(1);
  const [session, setSession] = useState(() => {
    const preferred = preset?.ids?.find((id) => cast.byId.has(id));
    return startWith(cast, preferred || pick(cast.characters).id, t);
  });

  const character = cast.byId.get(session.id);
  const question = session.questions[session.index];
  const current = question && session.draft.trim() ? [{ question, answer: session.draft.trim() }] : [];
  const transcript = [...session.answers, ...current];
  const total = session.questions.length;

  const changeCharacter = async (id) => {
    if (id === session.id) return;
    if (transcript.length) {
      const accepted = await confirm({
        title: t('changeTitle'),
        description: t('changeText'),
        confirmText: t('change'),
        cancelText: t('stay'),
        tone: 'danger',
      });
      if (!accepted) return;
    }
    setSession(startWith(cast, id, t));
  };

  // Pasa a la siguiente pregunta; lo escrito queda anotado
  const advance = () => setSession((s) => ({ ...s, answers: transcript, draft: '', index: s.index + 1 }));

  if (!character) return null;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <GamePanel sx={{ borderLeft: '5px solid', borderLeftColor: character.color || 'primary.main' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
          <CharacterAvatar character={character} size={92} />
          <Box sx={{ flex: 1, minWidth: 200 }}>
            <Typography variant="h5" sx={{ fontWeight: 800, lineHeight: 1.25 }}>{character.name}</Typography>
            <Box sx={{ display: 'flex', gap: 0.8, flexWrap: 'wrap', my: 0.8 }}>
              <Chip size="small" label={character.role || t('noRole')} />
              {character.vitalStatus && <Chip size="small" variant="outlined" label={character.vitalStatus} />}
            </Box>
            <Typography variant="body2" color="text.secondary">
              {character.deceased ? `${t('otherSide')} ` : ''}
              {t('voice')}
            </Typography>
          </Box>
          <CharacterSelect compact label={t('who')} value={character.id} characters={cast.characters} onChange={changeCharacter} />
        </Box>
        <LinearProgress variant="determinate" value={total ? (Math.min(session.index, total) / total) * 100 : 0} sx={{ mt: 2, height: 6, borderRadius: 3 }} />
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.6 }}>
          {question ? t('questionOf', { position: session.index + 1, total }) : t('finished')} · {t('answers', { count: transcript.length })}
        </Typography>
      </GamePanel>

      <GamePanel>
        {question ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Bubble own tone={tone}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800 }}>{t('youAsk')}</Typography>
              <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.4 }}>{question}</Typography>
            </Bubble>
            <Box sx={{ display: 'flex', gap: 1.2, alignItems: 'flex-start' }}>
              <CharacterAvatar character={character} size={40} />
              <AnswerField label={t('answersAs', { name: character.name })} value={session.draft} onChange={(draft) => setSession((s) => ({ ...s, draft }))} />
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, flexWrap: 'wrap' }}>
              <Button color="inherit" onClick={() => setSession((s) => ({ ...s, draft: '', index: s.index + 1 }))}>{t('pass')}</Button>
              <CustomButton onClick={advance} disabled={!session.draft.trim()}>{t('nextQuestion')}</CustomButton>
            </Box>
          </Box>
        ) : (
          <Typography variant="body1">{t('noMore', { name: character.name })}</Typography>
        )}
      </GamePanel>

      {transcript.length > 0 && (
        <GamePanel>
          <SectionLabel>{t('told')}</SectionLabel>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2, mb: 2 }}>
            {transcript.map((item) => (
              <React.Fragment key={item.question}>
                <Bubble own tone={tone}>
                  <Typography variant="body2">{item.question}</Typography>
                </Bubble>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
                  <CharacterAvatar character={character} size={30} />
                  <Bubble>
                    <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{item.answer}</Typography>
                  </Bubble>
                </Box>
              </React.Fragment>
            ))}
          </Box>
          <SaveIdeaButton
            label={t('save')}
            resultKey={JSON.stringify(transcript)}
            onSave={() => saveIdea(t('ideaTitle', { name: character.name }), transcript.map((item) => `\n— ${item.question}\n${item.answer}`))}
          />
        </GamePanel>
      )}
    </Box>
  );
}
