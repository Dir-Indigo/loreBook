import React, { useEffect, useState } from 'react';
import { Box, Typography, Button, Chip } from '@mui/material';
import ShuffleOutlinedIcon from '@mui/icons-material/ShuffleOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import SentimentSatisfiedAltOutlinedIcon from '@mui/icons-material/SentimentSatisfiedAltOutlined';
import AccessibilityNewOutlinedIcon from '@mui/icons-material/AccessibilityNewOutlined';
import LandscapeOutlinedIcon from '@mui/icons-material/LandscapeOutlined';
import PlayArrowOutlinedIcon from '@mui/icons-material/PlayArrowOutlined';
import PauseOutlinedIcon from '@mui/icons-material/PauseOutlined';
import ReplayOutlinedIcon from '@mui/icons-material/ReplayOutlined';
import CustomButton from '../../../components/common/CustomButton';
import { useNotify } from '../../../context/FeedbackContext';
import { CharacterSelect, PortraitCard, GamePanel, IconTile, SectionLabel, AnswerField, SaveIdeaButton, useTone } from '../ui';
import { pick, pickOther } from '../random';
import { useTranslations } from 'next-intl';

const TIME_OPTIONS = [0, 5, 15, 30, 60]; // minutos; 0 = sin límite

const formatClock = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

function ChallengeCard({ Icon, tone, label, text, action, onAction }) {
  return (
    <GamePanel sx={{ display: 'flex', flexDirection: 'column', gap: 1.4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
        <IconTile Icon={Icon} tone={tone} size={40} />
        <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'text.secondary' }}>{label}</Typography>
      </Box>
      <Typography variant="h6" sx={{ flex: 1, fontWeight: 700, lineHeight: 1.4 }}>{text}</Typography>
      <Button size="small" startIcon={<RefreshOutlinedIcon />} onClick={onAction} sx={{ alignSelf: 'flex-start' }}>{action}</Button>
    </GamePanel>
  );
}

// Cuenta atrás opcional. Se guía por la hora de término: sigue siendo exacta con la pestaña en segundo plano
function ChallengeTimer({ minutes, onMinutesChange }) {
  const t = useTranslations('dynamics.challenge');
  const notify = useNotify();
  const total = minutes * 60;
  const [left, setLeft] = useState(total);
  const [endsAt, setEndsAt] = useState(null);
  const running = endsAt !== null;

  useEffect(() => {
    setEndsAt(null);
    setLeft(minutes * 60);
  }, [minutes]);

  useEffect(() => {
    if (endsAt === null) return undefined;
    const tick = () => {
      const remaining = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
      setLeft(remaining);
      if (remaining === 0) {
        setEndsAt(null);
        notify.success(t('timeUp'));
      }
    };
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [endsAt, notify, t]);

  const start = () => {
    const seconds = left > 0 ? left : total;
    setLeft(seconds);
    setEndsAt(Date.now() + seconds * 1000);
  };

  return (
    <GamePanel>
      <SectionLabel>{t('time')}</SectionLabel>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8 }}>
        {TIME_OPTIONS.map((option) => (
          <Chip
            key={option}
            label={option ? t('minutes', { count: option }) : t('free')}
            color={minutes === option ? 'primary' : 'default'}
            variant={minutes === option ? 'filled' : 'outlined'}
            aria-pressed={minutes === option}
            onClick={() => onMinutesChange(option)}
          />
        ))}
      </Box>
      {minutes > 0 && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', mt: 2 }}>
          <Typography role="timer" sx={{ fontWeight: 800, fontSize: '2.4rem', lineHeight: 1, fontVariantNumeric: 'tabular-nums', color: left === 0 ? 'primary.main' : 'text.primary' }}>
            {formatClock(left)}
          </Typography>
          {running ? (
            <CustomButton variant="outlined" startIcon={<PauseOutlinedIcon />} onClick={() => setEndsAt(null)}>{t('pause')}</CustomButton>
          ) : (
            <CustomButton startIcon={<PlayArrowOutlinedIcon />} onClick={start}>{left > 0 && left < total ? t('resume') : t('start')}</CustomButton>
          )}
          <Button color="inherit" startIcon={<ReplayOutlinedIcon />} onClick={() => { setEndsAt(null); setLeft(total); }}>{t('restart')}</Button>
        </Box>
      )}
    </GamePanel>
  );
}

export default function DrawingChallenge({ cast, saveIdea, preset }) {
  const t = useTranslations('dynamics.challenge');
  const expressions = Object.values(t.raw('expressions'));
  const poses = Object.values(t.raw('poses'));
  const scenes = Object.values(t.raw('scenes'));
  const ids = cast.characters.map((c) => c.id);
  const [characterId, setCharacterId] = useState(() => preset?.ids?.find((id) => cast.byId.has(id)) || pick(ids));
  const [expression, setExpression] = useState(() => pick(expressions));
  const [pose, setPose] = useState(() => pick(poses));
  const [scene, setScene] = useState(() => pick(scenes));
  const [minutes, setMinutes] = useState(0);
  const [round, setRound] = useState(0);
  const [notes, setNotes] = useState('');
  const expressionTone = useTone(1);
  const poseTone = useTone(2);
  const sceneTone = useTone(4);

  const character = cast.byId.get(characterId) || cast.characters[0];
  const traits = [character.gender, character.lifeStage, ...character.tags].filter(Boolean);

  const reshuffle = () => {
    setCharacterId((current) => pickOther(ids, current));
    setExpression((current) => pickOther(expressions, current));
    setPose((current) => pickOther(poses, current));
    setScene((current) => pickOther(scenes, current));
    setNotes('');
    setRound((value) => value + 1); // el reloj vuelve a empezar con cada reto
  };

  const save = () => saveIdea(t('ideaTitle', { name: character.name }), [
    t('ideaExpression', { text: expression }),
    t('ideaPose', { text: pose }),
    t('ideaScene', { text: scene }),
    minutes > 0 && t('ideaTime', { count: minutes }),
    notes.trim() && `\n${notes.trim()}`,
  ]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        <CustomButton startIcon={<ShuffleOutlinedIcon />} onClick={reshuffle}>{t('reshuffle')}</CustomButton>
      </Box>

      <PortraitCard character={character}>
        {traits.length > 0 && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 0.6 }}>
            {traits.map((trait, index) => <Chip key={`${trait}-${index}`} size="small" variant="outlined" label={trait} />)}
          </Box>
        )}
        <CharacterSelect compact label={t('who')} value={character.id} characters={cast.characters} onChange={setCharacterId} />
      </PortraitCard>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' } }}>
        <ChallengeCard Icon={SentimentSatisfiedAltOutlinedIcon} tone={expressionTone} label={t('expression')} text={expression} action={t('anotherExpression')} onAction={() => setExpression((current) => pickOther(expressions, current))} />
        <ChallengeCard Icon={AccessibilityNewOutlinedIcon} tone={poseTone} label={t('pose')} text={pose} action={t('anotherPose')} onAction={() => setPose((current) => pickOther(poses, current))} />
        <ChallengeCard Icon={LandscapeOutlinedIcon} tone={sceneTone} label={t('scene')} text={scene} action={t('anotherScene')} onAction={() => setScene((current) => pickOther(scenes, current))} />
      </Box>

      <ChallengeTimer key={round} minutes={minutes} onMinutesChange={setMinutes} />

      <GamePanel>
        <SectionLabel>{t('yourTurn')}</SectionLabel>
        <AnswerField label={t('notes')} placeholder={t('notesPlaceholder')} value={notes} onChange={setNotes} />
        <Box sx={{ mt: 2 }}>
          <SaveIdeaButton onSave={save} resultKey={[character.id, expression, pose, scene, minutes, notes].join('|')} />
        </Box>
      </GamePanel>
    </Box>
  );
}
