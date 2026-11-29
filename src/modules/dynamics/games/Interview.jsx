import React, { useState } from 'react';
import { Box, Typography, Button, Chip, LinearProgress } from '@mui/material';
import CustomButton from '../../../components/common/CustomButton';
import { useConfirm } from '../../../context/FeedbackContext';
import { CharacterAvatar, CharacterSelect, GamePanel, SectionLabel, AnswerField, SaveIdeaButton, useTone, tint } from '../ui';
import { pick, shuffle } from '../random';

const OPEN_QUESTIONS = [
  '¿Qué guardas aunque no sirva para nada?',
  '¿Cuál es la mentira que más repites?',
  '¿Qué harías con un día sin consecuencias?',
  '¿A quién llamarías a las tres de la mañana?',
  '¿Qué olor te devuelve a la infancia?',
  '¿De qué te arrepientes sin reconocerlo?',
  '¿Qué crees que dirán de ti cuando ya no estés?',
  '¿Qué es lo más extraño que has hecho por miedo?',
  '¿Qué regla propia nunca has roto?',
  '¿Qué te gustaría que alguien te preguntara?',
];

const bondQuestion = ({ type, other }) => {
  if (type === 'Rival' || type === 'Enemigo') return `¿Qué admiras de ${other.name}, aunque no lo reconozcas?`;
  if (type === 'Familia') return `¿Qué heredaste de ${other.name} que preferirías no tener?`;
  if (type === 'Romance') return `¿Cuándo supiste lo que sentías por ${other.name}?`;
  if (type === 'Mentor / Aprendiz') return `¿Qué te enseñó ${other.name} sin querer?`;
  return `¿Qué es lo que nunca le has dicho a ${other.name}?`;
};

// Primero las preguntas nacidas de su ficha, sus vínculos y sus eventos; después las abiertas
const questionsFor = (character, cast) => {
  if (!character) return [];
  const own = [
    character.flaws && `Dicen que tu punto débil es «${character.flaws}». ¿Cuándo te costó algo importante?`,
    character.strengths && `Hablan de «${character.strengths}». ¿Quién te lo enseñó?`,
    character.goal && `Buscas «${character.goal}». ¿Qué no harías jamás para conseguirlo?`,
    character.conflict && `Sobre «${character.conflict}»: ¿de quién es la culpa, de verdad?`,
    ...cast.relationsOf(character.id).slice(0, 3).map(bondQuestion),
    ...cast.eventsOf(character.id).slice(0, 2).map((event) => `En «${event.title}», ¿qué viste que nadie más notó?`),
  ].filter(Boolean);
  return [...new Set([...shuffle(own), ...shuffle(OPEN_QUESTIONS)])];
};

const startWith = (cast, id) => ({ id, questions: questionsFor(cast.byId.get(id), cast), index: 0, answers: [], draft: '' });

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
  const confirm = useConfirm();
  const tone = useTone(1);
  const [session, setSession] = useState(() => {
    const preferred = preset?.ids?.find((id) => cast.byId.has(id));
    return startWith(cast, preferred || pick(cast.characters).id);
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
        title: 'Cambiar de personaje',
        description: 'Las respuestas de esta entrevista se perderán si no las guardaste como idea.',
        confirmText: 'Cambiar',
        cancelText: 'Seguir aquí',
        tone: 'danger',
      });
      if (!accepted) return;
    }
    setSession(startWith(cast, id));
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
              <Chip size="small" label={character.role || 'Sin rol'} />
              {character.vitalStatus && <Chip size="small" variant="outlined" label={character.vitalStatus} />}
            </Box>
            <Typography variant="body2" color="text.secondary">
              {character.vitalStatus === 'Fallecido' ? 'Entrevista desde el otro lado. ' : ''}
              Responde con su voz, no con la tuya.
            </Typography>
          </Box>
          <CharacterSelect compact label="A quién entrevistas" value={character.id} characters={cast.characters} onChange={changeCharacter} />
        </Box>
        <LinearProgress variant="determinate" value={total ? (Math.min(session.index, total) / total) * 100 : 0} sx={{ mt: 2, height: 6, borderRadius: 3 }} />
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.6 }}>
          {question ? `Pregunta ${session.index + 1} de ${total}` : 'Entrevista terminada'} · {transcript.length} {transcript.length === 1 ? 'respuesta' : 'respuestas'}
        </Typography>
      </GamePanel>

      <GamePanel>
        {question ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Bubble own tone={tone}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800 }}>Tú preguntas</Typography>
              <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.4 }}>{question}</Typography>
            </Bubble>
            <Box sx={{ display: 'flex', gap: 1.2, alignItems: 'flex-start' }}>
              <CharacterAvatar character={character} size={40} />
              <AnswerField label={`Responde ${character.name}`} value={session.draft} onChange={(draft) => setSession((s) => ({ ...s, draft }))} />
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, flexWrap: 'wrap' }}>
              <Button color="inherit" onClick={() => setSession((s) => ({ ...s, draft: '', index: s.index + 1 }))}>Prefiere no contestar</Button>
              <CustomButton onClick={advance} disabled={!session.draft.trim()}>Siguiente pregunta</CustomButton>
            </Box>
          </Box>
        ) : (
          <Typography variant="body1">No quedan preguntas para {character.name}.</Typography>
        )}
      </GamePanel>

      {transcript.length > 0 && (
        <GamePanel>
          <SectionLabel>Lo que ha contado</SectionLabel>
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
            label="Guardar entrevista como idea"
            resultKey={JSON.stringify(transcript)}
            onSave={() => saveIdea(`Entrevista a ${character.name}`, transcript.map((item) => `\n— ${item.question}\n${item.answer}`))}
          />
        </GamePanel>
      )}
    </Box>
  );
}
