import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { Box, Container, Typography, ButtonBase, Button, Chip } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardOutlinedIcon from '@mui/icons-material/ArrowForwardOutlined';
import ShuffleOutlinedIcon from '@mui/icons-material/ShuffleOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import LinkOutlinedIcon from '@mui/icons-material/LinkOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import ExtensionOutlinedIcon from '@mui/icons-material/ExtensionOutlined';
import { useStory } from '../../context/StoryContext';
import { useStorySelector } from '../../context/StorySelectorContext';
import CustomButton from '../../components/common/CustomButton';
import CustomLoading from '../../components/common/CustomLoading';
import Illustration from '../../components/common/Illustration';
import IconAction from '../../components/common/IconAction';
import { corkBoardSx, boardLabelSx } from '../../constants/corkStyles';
import { DYNAMICS, DYNAMIC_GROUPS } from './registry';
import { useCast } from './useCast';
import { useSaveIdea } from './useSaveIdea';
import { GamePanel, IconTile, StatTile, CharacterAvatar, useTone, tint } from './ui';
import { originName, readOrigin } from './navigation';
import { pick, pickOther } from './random';
import { useTranslations } from 'next-intl';

const AVATARS_SHOWN = 8;

const outlinedOnBoard = { bgcolor: 'background.paper', borderColor: 'divider', '&:hover': { bgcolor: 'background.paper', borderColor: 'primary.main' } };

function Hero({ cast, canSurprise, onSurprise }) {
  const t = useTranslations('dynamics.hub');
  const extra = cast.characters.length - AVATARS_SHOWN;
  return (
    <GamePanel sx={{ p: 0, overflow: 'hidden', backgroundImage: (t) => tint(t.palette.primary.main, 0.08) }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, p: { xs: 2.2, sm: 3.5 } }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="overline" sx={{ display: 'flex', alignItems: 'center', gap: 0.8, fontWeight: 800, letterSpacing: '0.16em', color: 'primary.main' }}>
            <ExtensionOutlinedIcon sx={{ fontSize: 17 }} /> {t('title')}
          </Typography>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 800, lineHeight: 1.2, fontSize: { xs: '1.6rem', sm: '2.1rem' }, wordBreak: 'break-word' }}>
            {t('playWith', { title: cast.storyTitle })}
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
            {t('intro')}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 2.2 }}>
            <StatTile Icon={PeopleOutlineIcon} value={cast.characters.length} label={t('characters')} />
            <StatTile Icon={LinkOutlinedIcon} value={cast.relationships.length} label={t('bonds')} />
            <StatTile Icon={AccountTreeOutlinedIcon} value={cast.events.length} label={t('events')} />
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, flexWrap: 'wrap', mt: 2.5 }}>
            <CustomButton startIcon={<ShuffleOutlinedIcon />} disabled={!canSurprise} onClick={onSurprise}>
              {t('surprise')}
            </CustomButton>
            {cast.characters.length > 0 && (
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                {cast.characters.slice(0, AVATARS_SHOWN).map((character, index) => (
                  <Box key={character.id} title={character.name} sx={{ ml: index ? -0.8 : 0, borderRadius: '30%', bgcolor: 'background.paper' }}>
                    <CharacterAvatar character={character} size={34} />
                  </Box>
                ))}
                {extra > 0 && (
                  <Typography variant="caption" color="text.secondary" sx={{ ml: 1, fontWeight: 800 }}>+{extra}</Typography>
                )}
              </Box>
            )}
          </Box>
        </Box>
        <Illustration name="library" width={250} sx={{ display: { xs: 'none', md: 'block' } }} />
      </Box>
    </GamePanel>
  );
}

// Un personaje destacado al azar, para empezar a jugar sin elegir nada
function Spotlight({ cast, onOpen }) {
  const t = useTranslations('dynamics.hub');
  const [id, setId] = useState(() => pick(cast.characters).id);
  const character = cast.byId.get(id) || cast.characters[0];
  const events = cast.eventsOf(character.id).length;
  const bonds = cast.relationsOf(character.id).length;
  const line = character.goal
    ? t('wants', { text: character.goal })
    : character.flaws
    ? t('weakness', { text: character.flaws })
    : character.conflict
    ? t('burden', { text: character.conflict })
    : t('gaps');

  return (
    <GamePanel sx={{ display: 'flex', alignItems: 'center', gap: 2.2, flexWrap: 'wrap', borderLeft: '5px solid', borderLeftColor: character.color || 'primary.main' }}>
      <CharacterAvatar character={character} size={84} />
      <Box sx={{ flex: 1, minWidth: 220 }}>
        <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 800, letterSpacing: '0.12em' }}>{t('spotlight')}</Typography>
        <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.25 }}>{character.name}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {line}
        </Typography>
        <Box sx={{ display: 'flex', gap: 0.8, flexWrap: 'wrap', mt: 1 }}>
          {character.role && <Chip size="small" label={character.role} />}
          <Chip size="small" variant="outlined" label={t('eventCount', { count: events })} />
          <Chip size="small" variant="outlined" label={t('bondCount', { count: bonds })} />
        </Box>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <CustomButton size="small" onClick={() => onOpen('entrevista', { ids: [character.id] })}>{t('interview')}</CustomButton>
        {cast.characters.length > 1 && (
          <CustomButton size="small" variant="outlined" onClick={() => onOpen('encuentro', { ids: [character.id] })}>{t('imagine')}</CustomButton>
        )}
        {cast.characters.length > 1 && (
          <IconAction label={t('another')} size="small" onClick={() => setId(pickOther(cast.characters.map((c) => c.id), character.id))}>
            <RefreshOutlinedIcon fontSize="small" />
          </IconAction>
        )}
      </Box>
    </GamePanel>
  );
}

function DynamicCard({ dynamic, missing, onOpen }) {
  const t = useTranslations('dynamics');
  const tone = useTone(dynamic.tone);
  return (
    <ButtonBase
      disabled={Boolean(missing)}
      onClick={() => onOpen(dynamic.id)}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        justifyContent: 'flex-start',
        overflow: 'hidden',
        textAlign: 'left',
        fontFamily: 'inherit',
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'divider',
        borderRadius: 3,
        boxShadow: '0 3px 10px rgba(40,25,10,0.14)',
        transition: 'box-shadow 0.18s ease, border-color 0.18s ease',
        '&:hover, &.Mui-focusVisible': { borderColor: tone, boxShadow: '0 8px 20px rgba(40,25,10,0.22)' },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 136, backgroundImage: tint(tone, 0.16), borderBottom: `3px solid ${tone}`, opacity: missing ? 0.5 : 1 }}>
        <Illustration name={dynamic.scene} width={160} />
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2, flex: 1, p: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
          <IconTile Icon={dynamic.Icon} tone={tone} size={40} />
          <Typography variant="h6" sx={{ fontWeight: 800, fontSize: '1.08rem', lineHeight: 1.3, color: missing ? 'text.secondary' : 'text.primary' }}>
            {t(`list.${dynamic.id}.title`)}
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
          {t(`list.${dynamic.id}.description`)}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <Chip size="small" label={missing ? t(`hub.${missing.key}`, { count: missing.count }) : t(`list.${dynamic.id}.meta`)} sx={{ maxWidth: '100%' }} />
          {!missing && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4, flexShrink: 0, color: 'primary.main' }}>
              <Typography component="span" sx={{ fontWeight: 800, fontSize: '0.84rem' }}>{t('hub.play')}</Typography>
              <ArrowForwardOutlinedIcon sx={{ fontSize: 18 }} />
            </Box>
          )}
        </Box>
      </Box>
    </ButtonBase>
  );
}

function GameHeader({ dynamic }) {
  const t = useTranslations('dynamics.list');
  const tone = useTone(dynamic.tone);
  return (
    <GamePanel sx={{ display: 'flex', alignItems: 'center', gap: 2, backgroundImage: tint(tone, 0.14), borderBottom: `3px solid ${tone}` }}>
      <IconTile Icon={dynamic.Icon} tone={tone} size={56} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="h5" component="h1" sx={{ fontWeight: 800, lineHeight: 1.25 }}>{t(`${dynamic.id}.title`)}</Typography>
        <Typography variant="body2" color="text.secondary">{t(`${dynamic.id}.description`)}</Typography>
      </Box>
      <Illustration name={dynamic.scene} width={130} sx={{ display: { xs: 'none', sm: 'block' } }} />
    </GamePanel>
  );
}

/** Portada del módulo y contenedor de la dinámica abierta (`?juego=id`, se mantiene al recargar). */
export default function DynamicsHub({ ready }) {
  const t = useTranslations('dynamics');
  const router = useRouter();
  const { storiesLoading } = useStory();
  const onOpenStorySelector = useStorySelector();
  const cast = useCast();
  const saveIdea = useSaveIdea(cast.storyId);
  // Datos que una dinámica entrega a otra al abrirla
  const [preset, setPreset] = useState(null);
  // Sección desde la que se entró; se lee ya en el navegador
  const [origin, setOrigin] = useState('/dashboard');
  const scrollRef = useRef(null);

  const openId = typeof router.query.juego === 'string' ? router.query.juego : null;
  const selected = DYNAMICS.find((dynamic) => dynamic.id === openId);
  const current = selected && !selected.missing(cast) ? selected : null;

  useEffect(() => {
    setOrigin(readOrigin());
  }, []);

  // Cada dinámica empieza desde arriba
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [openId]);

  const open = (id, data = null) => {
    setPreset(data ? { ...data, target: id, key: Date.now() } : null);
    router.push({ pathname: '/dinamicas', query: { juego: id } }, undefined, { shallow: true });
  };
  const close = () => {
    setPreset(null);
    router.push('/dinamicas', undefined, { shallow: true });
  };

  const waiting = !ready || storiesLoading || cast.loading;
  const available = DYNAMICS.filter((dynamic) => !dynamic.missing(cast));
  const activePreset = preset && current && preset.target === current.id ? preset : null;
  const Game = current?.Component;

  return (
    <Box ref={scrollRef} sx={{ flexGrow: 1, height: '100%', overflowY: 'auto', p: { xs: 1.5, sm: 3 }, ...corkBoardSx }}>
      <Container maxWidth="md" disableGutters>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap', mb: 2 }}>
          <Button variant="outlined" color="inherit" startIcon={<ArrowBackIcon />} onClick={() => router.push(origin)} sx={outlinedOnBoard}>
            {t('hub.backTo', { place: t(`origin.${originName(origin)}`) })}
          </Button>
          {current && (
            <Button variant="outlined" color="inherit" startIcon={<ExtensionOutlinedIcon />} onClick={close} sx={outlinedOnBoard}>
              {t('hub.all')}
            </Button>
          )}
        </Box>

        {waiting ? (
          <Box sx={{ ...boardLabelSx, py: 2, mt: 3 }}>
            <CustomLoading message={t('hub.loading')} subtitle="" size={48} />
          </Box>
        ) : !cast.storyId ? (
          <GamePanel sx={{ textAlign: 'center', mt: 3 }}>
            <Illustration name="library" width={220} sx={{ mb: 1 }} />
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>{t('hub.pickStory')}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {t('hub.pickStoryHint')}
            </Typography>
            <CustomButton onClick={onOpenStorySelector}>{t('hub.selectStory')}</CustomButton>
          </GamePanel>
        ) : current ? (
          <Box key={current.id} sx={{ display: 'flex', flexDirection: 'column', gap: 2, pb: 4, animation: 'soft-fade-in 320ms ease-out' }}>
            <GameHeader dynamic={current} />
            {/* La clave reinicia la partida al cambiar de historia o al llegar con otros datos */}
            <Game
              key={`${current.id}-${cast.storyId}-${activePreset?.key || ''}`}
              cast={cast}
              saveIdea={saveIdea}
              preset={activePreset}
              onOpen={open}
            />
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pb: 4, animation: 'soft-fade-in 320ms ease-out' }}>
            <Hero cast={cast} canSurprise={available.length > 0} onSurprise={() => open(pick(available).id)} />
            {cast.characters.length > 0 && <Spotlight key={cast.storyId} cast={cast} onOpen={open} />}

            {DYNAMIC_GROUPS.map((group) => {
              const items = DYNAMICS.filter((dynamic) => dynamic.group === group.id);
              if (!items.length) return null;
              return (
                <Box key={group.id}>
                  <Box sx={{ ...boardLabelSx, mx: 0, px: 1.4, py: 0.5, mb: 1.4 }}>
                    <Typography component="h2" variant="caption" sx={{ fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'text.secondary' }}>
                      {t(`groups.${group.id}`)}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' } }}>
                    {items.map((dynamic) => (
                      <DynamicCard key={dynamic.id} dynamic={dynamic} missing={dynamic.missing(cast)} onOpen={open} />
                    ))}
                  </Box>
                </Box>
              );
            })}
          </Box>
        )}
      </Container>
    </Box>
  );
}
