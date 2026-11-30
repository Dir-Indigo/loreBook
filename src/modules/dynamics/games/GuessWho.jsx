import React, { useState } from 'react';
import { Box, Typography, ButtonBase } from '@mui/material';
import QuestionMarkIcon from '@mui/icons-material/QuestionMark';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import LocalFireDepartmentOutlinedIcon from '@mui/icons-material/LocalFireDepartmentOutlined';
import BoltOutlinedIcon from '@mui/icons-material/BoltOutlined';
import CustomButton from '../../../components/common/CustomButton';
import { CharacterAvatar, GamePanel, SectionLabel, StatTile, useTone, tint } from '../ui';
import { pickOther, sample, shuffle } from '../random';
import { useTranslations } from 'next-intl';

const SLOTS_SHOWN = 5;

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Oculta el nombre buscado (entero o por palabras) para que una pista no lo delate
const hideName = (text, name) => [name, ...name.split(/\s+/).filter((part) => part.length > 2)]
  .reduce((result, part) => result.replace(new RegExp(`(?<!\\p{L})${escapeRegExp(part)}(?!\\p{L})`, 'giu'), '___'), text);

// Primero las pistas vagas y después las que casi lo delatan. `t` traduce el apartado `dynamics.guess`
const buildClues = (character, cast, t) => {
  const vague = [
    character.gender && t('clue.gender', { text: character.gender }),
    character.lifeStage && t('clue.lifeStage', { text: character.lifeStage }),
    character.vitalStatus && t('clue.status', { text: character.vitalStatus }),
    character.role && t('clue.role', { text: character.role }),
    character.alignment && t('clue.alignment', { text: character.alignment }),
    character.tags.length > 0 && t('clue.tags', { text: character.tags.join(', ') }),
  ].filter(Boolean);
  const telling = [
    character.strengths && t('clue.strength', { text: character.strengths }),
    character.flaws && t('clue.weakness', { text: character.flaws }),
    character.conflict && t('clue.burden', { text: character.conflict }),
    character.goal && t('clue.wants', { text: character.goal }),
    ...cast.eventsOf(character.id).slice(0, 2).map((event) => t('clue.appears', { title: event.title })),
    ...cast.relationsOf(character.id).slice(0, 2).map((bond) => t('clue.bond', { type: bond.type, name: bond.other.name })),
    character.biography && t('clue.story', { text: character.biography.slice(0, 140) }),
  ].filter(Boolean);
  return [...shuffle(vague), ...shuffle(telling)].map((clue) => hideName(clue, character.name));
};

const newRound = (cast, previousId, t) => {
  const targetId = pickOther(cast.characters.map((c) => c.id), previousId);
  const target = cast.byId.get(targetId);
  const others = sample(cast.characters.filter((c) => c.id !== targetId), 3);
  const clues = buildClues(target, cast, t);
  return {
    targetId,
    clues: clues.length ? clues : [t('emptySheet')],
    options: shuffle([target, ...others]).map((c) => c.id),
  };
};

const pointsFor = (revealed) => Math.max(1, 6 - revealed);

export default function GuessWho({ cast }) {
  const t = useTranslations('dynamics.guess');
  const [round, setRound] = useState(() => newRound(cast, null, t));
  const [revealed, setRevealed] = useState(1);
  const [answer, setAnswer] = useState(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const tone = useTone(5);

  const target = cast.byId.get(round.targetId);
  const answered = answer !== null;
  const correct = answer === round.targetId;
  const shown = answered ? round.clues.length : revealed;
  // Huecos que quedan por descubrir (como mucho hasta cinco a la vista)
  const hidden = Math.max(0, Math.min(round.clues.length, SLOTS_SHOWN) - shown);

  const choose = (id) => {
    if (answered) return;
    setAnswer(id);
    if (id === round.targetId) {
      setScore((current) => current + pointsFor(revealed));
      setStreak((current) => current + 1);
    } else {
      setStreak(0);
    }
  };

  const next = () => {
    setRound(newRound(cast, round.targetId, t));
    setRevealed(1);
    setAnswer(null);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <StatTile Icon={EmojiEventsOutlinedIcon} value={score} label={t('points')} />
        <StatTile Icon={LocalFireDepartmentOutlinedIcon} value={streak} label={t('streak')} />
        <StatTile Icon={BoltOutlinedIcon} value={answered ? '—' : pointsFor(revealed)} label={t('atStake')} />
      </Box>

      <GamePanel>
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'center', sm: 'flex-start' }, gap: 2.5 }}>
          <Box sx={{ flexShrink: 0, textAlign: 'center' }}>
            {answered && target ? (
              <CharacterAvatar character={target} size={150} />
            ) : (
              <Box sx={{ width: 150, height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '30%', border: `2px dashed ${tone}`, backgroundImage: tint(tone, 0.14) }}>
                <QuestionMarkIcon sx={{ fontSize: 68, color: tone }} />
              </Box>
            )}
            <Typography variant="subtitle1" sx={{ mt: 1, fontWeight: 800 }}>
              {answered ? target?.name : t('whoIsIt')}
            </Typography>
          </Box>

          <Box sx={{ flex: 1, width: '100%', minWidth: 0 }}>
            <SectionLabel>{t('clues')}</SectionLabel>
            <Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 0.8 }}>
              {round.clues.slice(0, shown).map((clue, index) => (
                <Box component="li" key={`${index}-${clue}`} sx={{ display: 'flex', gap: 1.2, alignItems: 'flex-start', p: 1.2, borderRadius: 2, border: 1, borderColor: 'divider', backgroundImage: tint(tone, 0.07), animation: 'soft-fade-in 320ms ease-out' }}>
                  <Typography component="span" sx={{ width: 24, height: 24, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', border: `1.5px solid ${tone}`, fontSize: '0.74rem', fontWeight: 800 }}>
                    {index + 1}
                  </Typography>
                  <Typography component="span" variant="body1" sx={{ minWidth: 0, wordBreak: 'break-word' }}>{clue}</Typography>
                </Box>
              ))}
              {Array.from({ length: hidden }, (_, index) => (
                <Box component="li" key={`oculta-${index}`} sx={{ p: 1.2, borderRadius: 2, border: '1.5px dashed', borderColor: 'divider' }}>
                  <Typography variant="body2" color="text.disabled">{t('hiddenClue', { number: shown + index + 1 })}</Typography>
                </Box>
              ))}
            </Box>
            {!answered && (
              <CustomButton variant="outlined" disabled={revealed >= round.clues.length} onClick={() => setRevealed((current) => current + 1)} sx={{ mt: 1.5 }}>
                {t('anotherClue')}
              </CustomButton>
            )}
          </Box>
        </Box>
      </GamePanel>

      <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))' } }}>
        {round.options.map((id) => {
          const option = cast.byId.get(id);
          if (!option) return null;
          const isTarget = answered && id === round.targetId;
          const isMiss = answered && id === answer && !correct;
          return (
            <ButtonBase
              key={id}
              disabled={answered}
              onClick={() => choose(id)}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 1,
                p: 2,
                minWidth: 0,
                borderRadius: 3,
                bgcolor: 'background.paper',
                border: '2px solid',
                borderColor: isTarget ? 'success.main' : isMiss ? 'error.main' : 'divider',
                boxShadow: '0 3px 10px rgba(40,25,10,0.14)',
                opacity: answered && !isTarget && !isMiss ? 0.55 : 1,
                fontFamily: 'inherit',
                '&:hover, &.Mui-focusVisible': { borderColor: tone },
              }}
            >
              <CharacterAvatar character={option} size={72} />
              <Typography variant="body2" noWrap sx={{ fontWeight: 800, maxWidth: '100%' }}>{option.name}</Typography>
            </ButtonBase>
          );
        })}
      </Box>

      {answered && (
        <GamePanel sx={{ textAlign: 'center', border: '2px solid', borderColor: correct ? 'success.main' : 'error.main' }}>
          <Typography role="status" variant="h6" sx={{ fontWeight: 800, mb: 1.5 }}>
            {correct ? t('correct', { name: target?.name || '' }) : t('wrong', { name: target?.name || '' })}
          </Typography>
          <CustomButton onClick={next}>{t('next')}</CustomButton>
        </GamePanel>
      )}
    </Box>
  );
}
