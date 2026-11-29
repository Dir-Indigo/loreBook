import React, { useState } from 'react';
import { Box, Typography, Button } from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import LockOpenOutlinedIcon from '@mui/icons-material/LockOpenOutlined';
import ShuffleOutlinedIcon from '@mui/icons-material/ShuffleOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import BoltOutlinedIcon from '@mui/icons-material/BoltOutlined';
import LinkOutlinedIcon from '@mui/icons-material/LinkOutlined';
import LinkOffOutlinedIcon from '@mui/icons-material/LinkOffOutlined';
import CustomButton from '../../../components/common/CustomButton';
import IconAction from '../../../components/common/IconAction';
import { CharacterAvatar, CharacterSelect, PortraitCard, GamePanel, IconTile, SectionLabel, AnswerField, SaveIdeaButton, useTone } from '../ui';
import { pick, pickOther, shuffle } from '../random';

const PLACES = [
  'un ascensor detenido entre dos pisos',
  'una taberna a punto de cerrar',
  'un puente que empieza a ceder',
  'la sala de espera de alguien muy poderoso',
  'un refugio en plena tormenta',
  'el funeral de alguien a quien apenas conocían',
  'una caravana que cruza territorio hostil',
  'una biblioteca prohibida',
  'una celda compartida',
  'un mercado antes del amanecer',
  'un tren que no anuncia sus paradas',
  'una fiesta a la que nadie les invitó',
  'las ruinas de un lugar que antes era hogar',
  'una barca sin remos',
];

const TWISTS = [
  'Alguien sabe un secreto de otro y todavía no lo ha dicho.',
  'Solo hay salida para una persona.',
  'Llega alguien buscando justo a quien menos se espera.',
  'Tienen que fingir que no se conocen.',
  'Hay que pedir ayuda, y hacerlo cuesta más que cualquier herida.',
  'Lo que ambos quieren está en la misma habitación.',
  'Les queda una hora.',
  'Todo lo que digan está siendo escuchado.',
  'Deben ponerse de acuerdo en una mentira.',
  'Alguien acaba de tomar una decisión sin vuelta atrás.',
  'Despiertan con las manos manchadas y sin recordar por qué.',
  'Lo que parecía una casualidad estaba planeado.',
];

// Completa el grupo con personajes al azar, sin repetir
const fillSlots = (base, size, ids) => {
  const kept = base.slice(0, size);
  const pool = shuffle(ids.filter((id) => !kept.includes(id)));
  while (kept.length < size && pool.length) kept.push(pool.shift());
  return kept;
};

// Lo más revelador que haya en la ficha
const snippetOf = (c) => {
  if (c.goal) return `Busca: ${c.goal}`;
  if (c.flaws) return `Punto débil: ${c.flaws}`;
  if (c.conflict) return `Carga con: ${c.conflict}`;
  return 'Sin objetivo, conflicto ni punto débil en su ficha.';
};

function SituationCard({ Icon, tone, label, text, action, onAction }) {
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

export default function UnexpectedEncounter({ cast, saveIdea, preset }) {
  const ids = cast.characters.map((c) => c.id);
  const initial = (preset?.ids || []).filter((id) => cast.byId.has(id));
  const [slots, setSlots] = useState(() => fillSlots(initial, initial.length === 3 ? 3 : 2, ids));
  const [locked, setLocked] = useState({});
  const [place, setPlace] = useState(() => pick(PLACES));
  const [twist, setTwist] = useState(() => pick(TWISTS));
  const [answer, setAnswer] = useState('');
  const placeTone = useTone(1);
  const twistTone = useTone(2);

  const participants = slots.map((id) => cast.byId.get(id)).filter(Boolean);

  // Lo que ya se sabe de cada par: su vínculo y si han coincidido
  const pairs = participants.flatMap((a, i) => participants.slice(i + 1).map((b) => {
    const bonds = cast.relationsBetween(a.id, b.id);
    const shared = cast.sharedEvents(a.id, b.id);
    return {
      key: `${a.id}-${b.id}`,
      a,
      b,
      linked: bonds.length > 0,
      bond: bonds.length
        ? bonds.map((bond) => (bond.description ? `${bond.type} (${bond.description})` : bond.type)).join(', ')
        : 'Sin vínculo definido',
      shared: shared.length ? `Coincidieron en «${shared[0].title}»` : 'Nunca han compartido un evento',
    };
  }));

  const changeSize = (size) => setSlots((current) => fillSlots(current, size, ids));

  // Elegir a mano; si ya estaba en otro hueco, se intercambian
  const setSlot = (index, id) => setSlots((current) => current.map((value, i) => {
    if (i === index) return id;
    return value === id ? current[index] : value;
  }));

  const reshuffle = () => {
    setSlots((current) => {
      const kept = current.map((id, i) => (locked[i] ? id : null));
      const pool = shuffle(ids.filter((id) => !kept.includes(id)));
      return kept.map((id) => id || pool.shift());
    });
    setPlace((current) => pickOther(PLACES, current));
    setTwist((current) => pickOther(TWISTS, current));
    setAnswer('');
  };

  const save = () => saveIdea(`Encuentro: ${participants.map((c) => c.name).join(' y ')}`, [
    `Lugar: ${place}.`,
    `Giro: ${twist}`,
    ...pairs.map((pair) => `${pair.a.name} y ${pair.b.name}: ${pair.bond}. ${pair.shared}.`),
    answer.trim() && `\n${answer.trim()}`,
  ]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        {ids.length >= 3 ? (
          <Box sx={{ display: 'flex', gap: 0.5, p: '3px', borderRadius: 2, bgcolor: 'background.paper', border: 1, borderColor: 'divider' }}>
            {[2, 3].map((size) => (
              <Button key={size} size="small" color={slots.length === size ? 'primary' : 'inherit'} variant={slots.length === size ? 'contained' : 'text'} aria-pressed={slots.length === size} onClick={() => changeSize(size)}>
                {size} personajes
              </Button>
            ))}
          </Box>
        ) : <span />}
        <CustomButton startIcon={<ShuffleOutlinedIcon />} onClick={reshuffle}>Barajar de nuevo</CustomButton>
      </Box>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: `repeat(${slots.length}, minmax(0, 1fr))` } }}>
        {slots.map((slotId, index) => {
          const character = cast.byId.get(slotId);
          if (!character) return null;
          return (
            <PortraitCard key={index} character={character}>
              <Typography variant="body2" color="text.secondary" sx={{ flex: 1, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                {snippetOf(character)}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                <CharacterSelect compact label="Quién entra en escena" value={slotId} characters={cast.characters} onChange={(id) => setSlot(index, id)} />
                <IconAction
                  label={locked[index] ? 'Dejar que cambie al barajar' : 'Fijar: no cambia al barajar'}
                  size="small"
                  color={locked[index] ? 'primary' : 'default'}
                  aria-pressed={Boolean(locked[index])}
                  onClick={() => setLocked((current) => ({ ...current, [index]: !current[index] }))}
                >
                  {locked[index] ? <LockOutlinedIcon fontSize="small" /> : <LockOpenOutlinedIcon fontSize="small" />}
                </IconAction>
              </Box>
            </PortraitCard>
          );
        })}
      </Box>

      <GamePanel>
        <SectionLabel>Entre ellos</SectionLabel>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.4 }}>
          {pairs.map((pair) => (
            <Box key={pair.key} sx={{ display: 'flex', alignItems: 'center', gap: 1.4 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, flexShrink: 0 }}>
                <CharacterAvatar character={pair.a} size={34} />
                {pair.linked
                  ? <LinkOutlinedIcon sx={{ fontSize: 18, color: 'primary.main' }} />
                  : <LinkOffOutlinedIcon sx={{ fontSize: 18, color: 'text.disabled' }} />}
                <CharacterAvatar character={pair.b} size={34} />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 800 }}>{pair.bond}</Typography>
                <Typography variant="caption" color="text.secondary">{pair.shared}</Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </GamePanel>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' } }}>
        <SituationCard Icon={PlaceOutlinedIcon} tone={placeTone} label="El lugar" text={`En ${place}.`} action="Otro lugar" onAction={() => setPlace((current) => pickOther(PLACES, current))} />
        <SituationCard Icon={BoltOutlinedIcon} tone={twistTone} label="El giro" text={twist} action="Otro giro" onAction={() => setTwist((current) => pickOther(TWISTS, current))} />
      </Box>

      <GamePanel>
        <SectionLabel>Tu turno</SectionLabel>
        <AnswerField label="¿Qué pasa?" placeholder="Escribe el primer choque, la primera frase, lo que se te ocurra…" value={answer} onChange={setAnswer} />
        <Box sx={{ mt: 2 }}>
          <SaveIdeaButton onSave={save} resultKey={[slots.join(), place, twist, answer].join('|')} />
        </Box>
      </GamePanel>
    </Box>
  );
}
