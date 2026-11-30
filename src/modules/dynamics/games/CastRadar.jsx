import React from 'react';
import { Box, Typography, Chip, Button } from '@mui/material';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import LinkOutlinedIcon from '@mui/icons-material/LinkOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined';
import BoltOutlinedIcon from '@mui/icons-material/BoltOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import HubOutlinedIcon from '@mui/icons-material/HubOutlined';
import PersonOffOutlinedIcon from '@mui/icons-material/PersonOffOutlined';
import AssignmentLateOutlinedIcon from '@mui/icons-material/AssignmentLateOutlined';
import DonutLargeOutlinedIcon from '@mui/icons-material/DonutLargeOutlined';
import { useCharacterDrawer } from '../../../context/CharacterDrawerContext';
import { useGlobalActions } from '../../../context/GlobalActionsContext';
import { CharacterAvatar, GamePanel, IconTile, StatTile, useTone } from '../ui';
import { useTranslations } from 'next-intl';

const LIST_LIMIT = 5;

const countBy = (characters, field) => Object.entries(
  characters.reduce((counts, c) => {
    if (c[field]) counts[c[field]] = (counts[c[field]] || 0) + 1;
    return counts;
  }, {})
).sort((a, b) => b[1] - a[1]);

function Finding({ title, hint, Icon, tone, children }) {
  const color = useTone(tone);
  return (
    <GamePanel sx={{ borderTop: `3px solid ${color}` }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 1.5 }}>
        <IconTile Icon={Icon} tone={color} size={40} />
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.3 }}>{title}</Typography>
          {hint && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.4 }}>{hint}</Typography>}
        </Box>
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.4 }}>{children}</Box>
    </GamePanel>
  );
}

function Row({ characters, title, detail, action, onAction }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, minWidth: 0 }}>
      <Box sx={{ display: 'flex', gap: 0.4, flexShrink: 0 }}>
        {characters.map((c) => <CharacterAvatar key={c.id} character={c} size={40} />)}
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" noWrap sx={{ fontWeight: 800 }}>{title}</Typography>
        {detail && <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{detail}</Typography>}
      </Box>
      {action && <Button size="small" variant="outlined" onClick={onAction} sx={{ flexShrink: 0 }}>{action}</Button>}
    </Box>
  );
}

function More({ count }) {
  const t = useTranslations('dynamics.radar');
  return count > 0 ? <Typography variant="caption" color="text.secondary">{t('more', { count })}</Typography> : null;
}

/** Hallazgos sacados de las fichas, los vínculos y los eventos, cada uno con algo que hacer al respecto. */
export default function CastRadar({ cast, onOpen }) {
  const t = useTranslations('dynamics.radar');
  const { prepareEditChar } = useCharacterDrawer();
  const { openCreateChar } = useGlobalActions();

  const stats = cast.characters.map((character) => ({
    character,
    scenes: cast.eventsOf(character.id).length,
    bonds: cast.relationsOf(character.id).length,
  }));
  const onStage = stats.filter((s) => s.scenes > 0).sort((a, b) => b.scenes - a.scenes).slice(0, LIST_LIMIT);
  const unused = cast.events.length ? stats.filter((s) => s.scenes === 0) : [];
  const hub = stats.filter((s) => s.bonds > 0).sort((a, b) => b.bonds - a.bonds)[0];
  const loners = cast.characters.length > 1 ? stats.filter((s) => s.bonds === 0) : [];

  // Pares con vínculo que todavía no comparten ningún evento
  const pending = [...new Map(
    cast.relationships
      .filter((bond) => cast.sharedEvents(bond.sourceId, bond.targetId).length === 0)
      .map((bond) => [[bond.sourceId, bond.targetId].sort().join('|'), bond])
  ).values()];

  // El par que más veces coincide
  const together = new Map();
  cast.events.forEach((event) => {
    const ids = [...event.characterIds].sort();
    ids.forEach((a, i) => ids.slice(i + 1).forEach((b) => {
      const key = `${a}|${b}`;
      together.set(key, (together.get(key) || 0) + 1);
    }));
  });
  const inseparable = [...together.entries()].sort((a, b) => b[1] - a[1])[0];
  const inseparablePair = inseparable && inseparable[1] > 1
    ? inseparable[0].split('|').map((id) => cast.byId.get(id))
    : null;

  const incomplete = cast.characters
    .map((character) => ({
      character,
      missing: [!character.goal && t('missing.goal'), !character.conflict && t('missing.conflict'), !character.flaws && t('missing.flaws')].filter(Boolean),
    }))
    .filter((item) => item.missing.length);
  const completeShare = Math.round(((cast.characters.length - incomplete.length) / cast.characters.length) * 100);

  const roles = countBy(cast.characters, 'role');
  const alignments = countBy(cast.characters, 'alignment');

  const interview = (id) => onOpen('entrevista', { ids: [id] });
  const meet = (ids) => onOpen('encuentro', { ids });
  const complete = (character) => {
    prepareEditChar(character.source);
    openCreateChar();
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <StatTile Icon={PeopleOutlineIcon} value={cast.characters.length} label={t('characters')} />
        <StatTile Icon={LinkOutlinedIcon} value={cast.relationships.length} label={t('bonds')} />
        <StatTile Icon={AccountTreeOutlinedIcon} value={cast.events.length} label={t('events')} />
        <StatTile Icon={CheckCircleOutlineIcon} value={`${completeShare}%`} label={t('complete')} />
      </Box>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, alignItems: 'start' }}>
        {onStage.length > 0 && (
          <Finding title={t('hogs')} Icon={EmojiEventsOutlinedIcon} tone={2}>
            {onStage.map(({ character, scenes }) => (
              <Box key={character.id}>
                <Row characters={[character]} title={character.name} detail={t('scenesOf', { count: scenes, total: cast.events.length })} />
                <Box sx={{ mt: 0.8, height: 8, borderRadius: 4, bgcolor: 'action.hover' }}>
                  <Box sx={{ width: `${(scenes / cast.events.length) * 100}%`, height: '100%', borderRadius: 4, bgcolor: character.color || 'primary.main' }} />
                </Box>
              </Box>
            ))}
          </Finding>
        )}

        {unused.length > 0 && (
          <Finding title={t('unused')} hint={t('unusedHint')} Icon={EventBusyOutlinedIcon} tone={3}>
            {unused.slice(0, LIST_LIMIT).map(({ character }) => (
              <Row key={character.id} characters={[character]} title={character.name} detail={character.role} action={t('interview')} onAction={() => interview(character.id)} />
            ))}
            <More count={unused.length - LIST_LIMIT} />
          </Finding>
        )}

        {pending.length > 0 && (
          <Finding title={t('pending')} hint={t('pendingHint')} Icon={BoltOutlinedIcon} tone={1}>
            {pending.slice(0, LIST_LIMIT).map((bond) => {
              const a = cast.byId.get(bond.sourceId);
              const b = cast.byId.get(bond.targetId);
              return (
                <Row key={bond.id} characters={[a, b]} title={t('pair', { a: a.name, b: b.name })} detail={bond.type} action={t('imagineIt')} onAction={() => meet([a.id, b.id])} />
              );
            })}
            <More count={pending.length - LIST_LIMIT} />
          </Finding>
        )}

        {inseparablePair && (
          <Finding title={t('inseparable')} hint={t('inseparableHint', { count: inseparable[1] })} Icon={GroupsOutlinedIcon} tone={5}>
            <Row
              characters={inseparablePair}
              title={t('pair', { a: inseparablePair[0].name, b: inseparablePair[1].name })}
              action={t('shake')}
              onAction={() => meet(inseparablePair.map((c) => c.id))}
            />
          </Finding>
        )}

        {hub && (
          <Finding title={t('hub')} hint={t('hubHint')} Icon={HubOutlinedIcon} tone={0}>
            <Row characters={[hub.character]} title={hub.character.name} detail={t('bondCount', { count: hub.bonds })} action={t('interview')} onAction={() => interview(hub.character.id)} />
          </Finding>
        )}

        {loners.length > 0 && (
          <Finding title={t('loners')} Icon={PersonOffOutlinedIcon} tone={4}>
            {loners.slice(0, LIST_LIMIT).map(({ character }) => (
              <Row key={character.id} characters={[character]} title={character.name} detail={character.role} action={t('findEncounter')} onAction={() => meet([character.id])} />
            ))}
            <More count={loners.length - LIST_LIMIT} />
          </Finding>
        )}

        {incomplete.length > 0 && (
          <Finding title={t('incomplete')} hint={t('incompleteHint')} Icon={AssignmentLateOutlinedIcon} tone={2}>
            {incomplete.slice(0, LIST_LIMIT).map(({ character, missing }) => (
              <Row key={character.id} characters={[character]} title={character.name} detail={t('lacks', { items: missing.join(', ') })} action={t('finish')} onAction={() => complete(character)} />
            ))}
            <More count={incomplete.length - LIST_LIMIT} />
          </Finding>
        )}

        {(roles.length > 0 || alignments.length > 0) && (
          <Finding title={t('cast')} Icon={DonutLargeOutlinedIcon} tone={3}>
            {roles.length > 0 && (
              <Box sx={{ display: 'flex', gap: 0.8, flexWrap: 'wrap' }}>
                {roles.map(([label, count]) => <Chip key={label} size="small" label={`${label} · ${count}`} />)}
              </Box>
            )}
            {alignments.length > 0 && (
              <Box sx={{ display: 'flex', gap: 0.8, flexWrap: 'wrap' }}>
                {alignments.map(([label, count]) => <Chip key={label} size="small" variant="outlined" label={`${label} · ${count}`} />)}
              </Box>
            )}
          </Finding>
        )}
      </Box>
    </Box>
  );
}
