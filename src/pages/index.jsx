import React, { useEffect, useRef, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Box, Button, Container, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import HistoryEduIcon from '@mui/icons-material/HistoryEdu';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import BoltOutlinedIcon from '@mui/icons-material/BoltOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CloudDoneOutlinedIcon from '@mui/icons-material/CloudDoneOutlined';
import FormatBoldIcon from '@mui/icons-material/FormatBold';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import FavoriteIcon from '@mui/icons-material/Favorite';
import { useAuth } from '../context/AuthContext';
import BrandMark, { BrandName } from '../components/common/BrandMark';
import { NoteSheet, PortraitCard, SceneCard } from '../components/marketing/BoardPieces';
import { corkBoardSx, boardLabelSx, boardLineColor } from '../constants/corkStyles';

const FEATURES = [
  {
    icon: AccountTreeOutlinedIcon,
    color: '#8a5f9e',
    title: 'Estructura narrativa visual',
    text: 'Un lienzo infinito donde cada escena es una carta. Conéctalas, ordénalas y ve el hilo de tu historia de un vistazo, con varios tableros para tramas paralelas.',
  },
  {
    icon: PeopleOutlineIcon,
    color: '#b4533c',
    title: 'Personajes con memoria',
    text: 'Fichas completas con roles, etiquetas, carpetas y relaciones. Marca quién aparece en cada escena y reutiliza personajes entre historias.',
  },
  {
    icon: LightbulbOutlinedIcon,
    color: '#9a6a1c',
    title: 'Pizarra de ideas',
    text: 'Captura una idea en segundos y clasifícala: idea, pendiente, hecha o descartada. Nada se pierde entre la inspiración y el manuscrito.',
  },
  {
    icon: HistoryEduIcon,
    color: '#3f7a4d',
    title: 'Manuscrito con copias de seguridad',
    text: 'Escribe por capítulos con guardado automático y negrita. Crea copias de seguridad, compara cambios y vuelve atrás cuando quieras.',
  },
  {
    icon: PublicOutlinedIcon,
    color: '#3d7391',
    title: 'Universos y varias historias',
    text: 'Agrupa tus historias en un mismo universo y comparte personajes globales entre ellas, sin duplicar trabajo.',
  },
  {
    icon: BoltOutlinedIcon,
    color: '#9c4f24',
    title: 'Rápido y sin interrupciones',
    text: 'Los cambios se ven al instante mientras se guardan en segundo plano. Tu creatividad no espera al servidor.',
  },
];

const STEPS = [
  { n: '1', title: 'Crea tu historia', text: 'Dale título, género y una portada. Empiezas con un tablero listo para usar.' },
  { n: '2', title: 'Construye tu mundo', text: 'Suma personajes, escenas e ideas. Conecta todo en el lienzo.' },
  { n: '3', title: 'Escribe sin miedo', text: 'Redacta tus capítulos con autoguardado y crea copias de seguridad cuando quieras.' },
];

const TOPICS = ['Tramas', 'Personajes', 'Ideas', 'Capítulos', 'Universos', 'Relaciones', 'Copias de seguridad', 'Modo sepia', 'Modo noche'];

// Datos de ejemplo para las maquetas
const SCENES = [
  { number: 1, title: 'El primer día', color: '#a06c9c', top: '12%', left: '4%' },
  { number: 2, title: 'Juramento de venganza', color: '#8d5c58', top: '42%', left: '37%' },
  { number: 3, title: 'La consolidación', color: '#4f8a3c', top: '9%', left: '69%' },
  { number: 4, title: 'Secuela', color: '#b2894a', top: '67%', left: '69%' },
];

const CAST = [
  { name: 'Mara', color: '#b4533c' },
  { name: 'Kael', color: '#7356a8' },
  { name: 'Iris', color: '#3f7a4d' },
  { name: 'Bram', color: '#3d7391' },
  { name: 'Noa', color: '#9a6a1c' },
  { name: 'Lena', color: '#a8506f' },
  { name: 'Otto', color: '#2f6157' },
  { name: 'Sombra', color: '#6d6460' },
];

// Aparece con un suave desplazamiento cuando entra en pantalla
function Reveal({ children, delay = 0, sx }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Box
      ref={ref}
      sx={{
        minWidth: 0,
        opacity: visible ? 1 : 0,
        transform: visible ? 'none' : 'translateY(16px)',
        transition: `opacity 0.6s ease ${delay}ms, transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) ${delay}ms`,
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}

// Marco de las maquetas del producto, con la cabecera en el tono de la barra lateral
function Frame({ title, children }) {
  return (
    <Box aria-hidden sx={{ borderRadius: 3, border: 1, borderColor: 'divider', bgcolor: 'background.paper', overflow: 'hidden', boxShadow: '0 22px 44px -28px rgba(40, 25, 10, 0.5)' }}>
      {title && (
        <Box sx={{ px: 1.8, py: 1, borderBottom: 1, borderColor: 'divider', bgcolor: 'custom.sidebar' }}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary' }}>{title}</Typography>
        </Box>
      )}
      {children}
    </Box>
  );
}

// Lienzo de tramas: escenas conectadas sobre el corcho
function CanvasBoard({ height }) {
  return (
    <Box sx={{ position: 'relative', height, overflow: 'hidden', ...corkBoardSx }}>
      <Box component="svg" viewBox="0 0 100 100" preserveAspectRatio="none" sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', color: boardLineColor }}>
        {['M32 24 C 37 24, 32 54, 37 54', 'M65 52 C 70 52, 64 21, 69 21', 'M65 58 C 70 58, 64 79, 69 79'].map((path) => (
          <path key={path} d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />
        ))}
      </Box>
      {SCENES.map(({ top, left, ...scene }) => (
        <SceneCard key={scene.number} {...scene} sx={{ position: 'absolute', top, left, width: '28%' }} />
      ))}
    </Box>
  );
}

// Vista general del estudio: barra superior, barra lateral y lienzo
function AppMock() {
  const boards = ['El primer día', 'Juramento', 'La consolidación', 'Secuela'];
  return (
    <Frame>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 1, px: 1.4, py: 0.9, bgcolor: 'primary.main', color: 'primary.contrastText' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
          <BrandMark size={22} />
          <Typography sx={{ display: { xs: 'none', sm: 'block' }, fontSize: '0.74rem', fontWeight: 700 }}>Lorebook</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.2 }}>
          <Typography sx={{ fontSize: '0.84rem', fontWeight: 700 }}>Valle Sombrío</Typography>
          <KeyboardArrowDownIcon sx={{ fontSize: 16, opacity: 0.8 }} />
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.6 }}>
          {[0, 1, 2].map((dot) => (
            <Box key={dot} sx={{ width: 14, height: 14, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.28)' }} />
          ))}
        </Box>
      </Box>

      <Box sx={{ display: 'flex' }}>
        <Box sx={{ display: { xs: 'none', sm: 'block' }, width: 148, flexShrink: 0, bgcolor: 'custom.sidebar', borderRight: 1, borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-around', py: 1, borderBottom: 1, borderColor: 'divider' }}>
            {[LightbulbOutlinedIcon, PeopleOutlineIcon, AccountTreeOutlinedIcon, AutoStoriesOutlinedIcon].map((Icon, index) => (
              <Icon key={index} sx={{ fontSize: 17, color: index === 2 ? 'primary.main' : 'text.secondary' }} />
            ))}
          </Box>
          <Typography sx={{ px: 1.2, pt: 1.2, pb: 0.6, fontSize: '0.6rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'text.secondary' }}>
            Tableros
          </Typography>
          <Box sx={{ mx: 0.8, px: 1, py: 0.6, borderRadius: 1.5, bgcolor: 'background.paper', border: 1, borderColor: 'divider', fontSize: '0.7rem', fontWeight: 800 }}>Principal</Box>
          {boards.map((title, index) => (
            <Box key={title} sx={{ display: 'flex', alignItems: 'center', gap: 0.7, pl: 2, pr: 1, py: 0.6 }}>
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', flexShrink: 0, bgcolor: SCENES[index].color }} />
              <Typography noWrap sx={{ fontSize: '0.68rem' }}>{title}</Typography>
            </Box>
          ))}
        </Box>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <CanvasBoard height={{ xs: 230, md: 310 }} />
        </Box>
      </Box>
    </Frame>
  );
}

// Mosaico de personajes
function CharactersBoard() {
  return (
    <Box sx={{ p: { xs: 1.8, sm: 2.5 }, ...corkBoardSx }}>
      <Box sx={{ ...boardLabelSx, mx: 0, px: 1.4, py: 0.4, mb: 2 }}>
        <Typography sx={{ fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'text.secondary' }}>
          Tu reparto · {CAST.length}
        </Typography>
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(3, 1fr)', sm: 'repeat(4, 1fr)' }, gap: 1.5 }}>
        {CAST.map((person, index) => (
          // En el teléfono se muestran seis para que no queden filas a medias
          <PortraitCard key={person.name} {...person} sx={{ display: { xs: index > 5 ? 'none' : 'block', sm: 'block' } }} />
        ))}
      </Box>
    </Box>
  );
}

// Muro de ideas con la pila de las que faltan por mostrar
function IdeasBoard() {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)' }, alignItems: 'start', gap: 2.5, p: { xs: 2, sm: 3 }, pt: { xs: 3, sm: 3.5 }, ...corkBoardSx }}>
      <NoteSheet tilt={-1}>La niebla solo aparece cuando alguien miente.</NoteSheet>
      <NoteSheet tag="Pendiente" dot="#ed6c02" color="#fde8d8" tilt={0.8}>¿Quién escribió la primera carta?</NoteSheet>
      <NoteSheet tag="Hecha" dot="#2e7d32" color="#e8f5e9" tilt={-0.5}>El puente se derrumba en el capítulo 3.</NoteSheet>
      <NoteSheet color="#ede7f6" tilt={0.6}>Iris reconoce la canción antes que nadie.</NoteSheet>
      <NoteSheet color="#fff9c4" tilt={-0.8}>Un mapa dibujado al revés.</NoteSheet>
      <Box sx={{ p: 1.6, textAlign: 'center', borderRadius: '4px', bgcolor: 'background.paper', border: 1, borderColor: 'divider', boxShadow: '4px 4px 0 -1px rgba(255,246,230,0.75), 0 8px 16px -10px rgba(40,25,10,0.5)' }}>
        <Typography sx={{ fontSize: '1.6rem', fontWeight: 800, lineHeight: 1, color: 'primary.main' }}>+11</Typography>
        <Typography sx={{ mt: 0.4, fontSize: '0.76rem', fontWeight: 700 }}>ideas más en la pila</Typography>
      </Box>
    </Box>
  );
}

// Maqueta del editor del manuscrito
function ManuscriptMock() {
  return (
    <Box sx={{ p: { xs: 1.8, sm: 2.5 }, bgcolor: 'custom.canvas' }}>
      <Box sx={{ p: { xs: 2, sm: 3 }, borderRadius: 1.5, bgcolor: '#f4ecd8', color: '#433422', boxShadow: '0 1px 3px rgba(40,25,10,0.18)' }}>
        <Box sx={{ display: 'flex', gap: 0.8, mb: 2, alignItems: 'center' }}>
          <Box sx={{ width: 28, height: 28, borderRadius: 1.5, border: '1px solid #d8cba9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FormatBoldIcon sx={{ fontSize: 17 }} />
          </Box>
          <Box sx={{ px: 1, height: 28, borderRadius: 1.5, border: '1px solid #d8cba9', display: 'flex', alignItems: 'center', fontSize: '0.72rem', fontWeight: 700 }}>A−  19  A+</Box>
          <Box sx={{ px: 1.2, height: 28, borderRadius: 1.5, border: '1px solid #d8cba9', display: 'flex', alignItems: 'center', fontSize: '0.72rem', fontWeight: 700 }}>Vista ▾</Box>
        </Box>
        <Typography sx={{ fontWeight: 800, fontSize: '1.4rem', letterSpacing: '-0.02em', mb: 1.2 }}>Capítulo 1</Typography>
        <Typography sx={{ fontSize: '0.98rem', lineHeight: 1.85 }}>
          La niebla cubría el valle cuando Mara cruzó el puente. <strong>Nadie</strong> debía saber lo que llevaba consigo, ni siquiera Kael, que la esperaba al otro lado con las manos vacías y la mirada de quien ya conoce el final.
        </Typography>
        <Box sx={{ mt: 2, pt: 1.2, borderTop: '1px solid #d8cba9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.72rem', color: '#6b5b45' }}>
          <span>163 palabras</span>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <CloudDoneOutlinedIcon sx={{ fontSize: 15 }} /> Guardado automáticamente
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

const eyebrowSx = { fontSize: '0.74rem', fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'primary.main' };

// Bloque de presentación: texto + maqueta, alternando lados
function Showcase({ reverse, eyebrow, title, text, bullets, children }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: reverse ? '1.2fr 1fr' : '1fr 1.2fr' }, gap: { xs: 4, md: 7 }, alignItems: 'center' }}>
      <Reveal sx={{ order: { xs: 1, md: reverse ? 2 : 1 } }}>
        <Typography sx={{ ...eyebrowSx, mb: 1.2 }}>{eyebrow}</Typography>
        <Typography component="h3" sx={{ m: 0, fontWeight: 800, fontSize: { xs: '1.55rem', md: '2rem' }, lineHeight: 1.18, letterSpacing: '-0.02em' }}>{title}</Typography>
        <Typography sx={{ mt: 1.5, color: 'text.secondary', lineHeight: 1.7 }}>{text}</Typography>
        <Box sx={{ mt: 2.2, display: 'flex', flexDirection: 'column', gap: 1 }}>
          {bullets.map((b) => (
            <Box key={b} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <CheckCircleOutlineIcon sx={{ color: 'secondary.main', fontSize: 20 }} />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{b}</Typography>
            </Box>
          ))}
        </Box>
      </Reveal>
      <Reveal delay={120} sx={{ order: { xs: 2, md: reverse ? 1 : 2 } }}>
        {children}
      </Reveal>
    </Box>
  );
}

export default function LandingPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const isLoggedIn = Boolean(user) && !loading;

  const goPrimary = () => router.push(isLoggedIn ? '/dashboard' : '/login');
  const primaryLabel = isLoggedIn ? 'Ir a mi espacio de trabajo' : 'Comenzar ahora';
  const goFeatures = () => document.getElementById('funciones')?.scrollIntoView({ behavior: 'smooth' });

  return (
    <>
      <Head>
        <title>Lorebook Studio — Planifica, construye y escribe tus historias</title>
        <meta
          name="description"
          content="Lorebook Studio reúne estructura narrativa, personajes, ideas y manuscrito con copias de seguridad en un solo lugar para escritores y creadores de mundos."
        />
        <meta property="og:title" content="Lorebook Studio" />
        <meta property="og:description" content="Planifica, construye y escribe tus historias en un solo lugar." />
      </Head>

      {/* La app bloquea el scroll del body: la landing tiene su propio contenedor con scroll */}
      <Box sx={{ height: '100dvh', overflowY: 'auto', overflowX: 'hidden', bgcolor: 'background.default', color: 'text.primary' }}>
        {/* Barra superior */}
        <Box component="header" sx={{ position: 'sticky', top: 0, zIndex: 10, bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
          <Container maxWidth="lg" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, py: 1.2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
              <BrandMark size={34} />
              <Typography sx={{ fontWeight: 800, letterSpacing: '-0.01em' }}><BrandName /></Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button color="inherit" onClick={goFeatures} sx={{ display: { xs: 'none', md: 'inline-flex' }, textTransform: 'none', fontWeight: 700, color: 'text.secondary' }}>
                Funciones
              </Button>
              {!isLoggedIn && (
                <Button color="inherit" onClick={() => router.push('/login')} sx={{ textTransform: 'none', fontWeight: 700 }}>
                  Iniciar sesión
                </Button>
              )}
              <Button variant="contained" onClick={goPrimary} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
                {isLoggedIn ? 'Mi espacio' : 'Comenzar'}
              </Button>
            </Box>
          </Container>
        </Box>

        {/* Hero */}
        <Container maxWidth="lg" sx={{ pt: { xs: 5, md: 8 }, pb: { xs: 6, md: 9 } }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1.2fr' }, gap: { xs: 5, md: 6 }, alignItems: 'center' }}>
            <Reveal>
              <Typography sx={{ ...eyebrowSx, mb: 2 }}>Para escritores y creadores de mundos</Typography>
              <Typography component="h1" sx={{ m: 0, fontWeight: 800, fontSize: { xs: '2.2rem', md: '3.15rem' }, lineHeight: 1.1, letterSpacing: '-0.03em' }}>
                Planifica, construye y escribe tus historias{' '}
                <Box component="span" sx={{ color: 'primary.main' }}>en un solo lugar</Box>
              </Typography>
              <Typography sx={{ mt: 2.5, fontSize: { xs: '1rem', md: '1.1rem' }, color: 'text.secondary', maxWidth: 500, lineHeight: 1.7 }}>
                Lorebook Studio une el lienzo de tu trama, tus personajes, tus ideas y tu manuscrito. Menos pestañas y notas sueltas; más tiempo para contar tu historia.
              </Typography>
              <Box sx={{ mt: 3.5, display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
                <Button variant="contained" size="large" endIcon={<ArrowForwardIcon />} onClick={goPrimary} sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 2, px: 3.2, py: 1.3, fontSize: '1rem' }}>
                  {primaryLabel}
                </Button>
                <Button variant="outlined" size="large" color="inherit" onClick={goFeatures} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, px: 3, py: 1.3, borderColor: 'divider', bgcolor: 'background.paper' }}>
                  Ver qué incluye
                </Button>
              </Box>
            </Reveal>

            <Reveal delay={150}>
              <AppMock />
            </Reveal>
          </Box>
        </Container>

        {/* Franja de conceptos */}
        <Box sx={{ borderTop: 1, borderBottom: 1, borderColor: 'divider', bgcolor: 'custom.sidebar', py: 1.8 }}>
          <Container maxWidth="lg" sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 3.5, rowGap: 0.8 }}>
            {TOPICS.map((word) => (
              <Typography key={word} sx={{ fontWeight: 700, fontSize: '0.82rem', color: 'text.secondary', whiteSpace: 'nowrap' }}>{word}</Typography>
            ))}
          </Container>
        </Box>

        {/* Presentaciones */}
        <Container maxWidth="lg" sx={{ py: { xs: 7, md: 11 }, display: 'flex', flexDirection: 'column', gap: { xs: 8, md: 11 } }}>
          <Showcase
            eyebrow="Estructura narrativa"
            title="Ve el hilo de tu historia de un vistazo"
            text="Cada escena es una carta en un lienzo infinito. Arrástralas, conéctalas y organiza tramas paralelas en distintos tableros."
            bullets={['Doble clic para crear una escena al instante', 'Conexiones entre eventos y personajes presentes', 'Varios tableros para tramas paralelas']}
          >
            <Frame title="Estructura narrativa"><CanvasBoard height={{ xs: 240, md: 320 }} /></Frame>
          </Showcase>

          <Showcase
            reverse
            eyebrow="Personajes"
            title="Tu reparto, siempre a mano"
            text="Fichas completas con rol, biografía, psicología y vínculos. Organízalos en carpetas y etiquetas, y reutilízalos entre historias."
            bullets={['Carpetas, etiquetas y arquetipos propios', 'Relaciones entre personajes', 'Exporta las fichas cuando las necesites']}
          >
            <Frame title="Personajes"><CharactersBoard /></Frame>
          </Showcase>

          <Showcase
            eyebrow="Ideas"
            title="Ninguna idea se queda sin sitio"
            text="Captura una idea en segundos y clasifícala: idea, pendiente, hecha o descartada. Nada se pierde entre la inspiración y el manuscrito."
            bullets={['Vista de muro o tablero por estado', 'Cada idea puede vincularse a una historia', 'Búsqueda y filtros para encontrarla']}
          >
            <Frame title="Pizarra de ideas"><IdeasBoard /></Frame>
          </Showcase>

          <Showcase
            reverse
            eyebrow="Manuscrito"
            title="Escribe cómodo, sin miedo a perder nada"
            text="Un editor pensado para la prosa, con negrita, modo sepia y noche suave para cuidar tu vista, y autoguardado constante."
            bullets={['Autoguardado: tu texto nunca queda a medias', 'Copias de seguridad con comparación de cambios', 'Tema, fuente y espaciado a tu gusto']}
          >
            <Frame title="Capítulo 1"><ManuscriptMock /></Frame>
          </Showcase>
        </Container>

        {/* Funciones */}
        <Box sx={{ bgcolor: 'custom.sidebar', borderTop: 1, borderBottom: 1, borderColor: 'divider' }}>
          <Container id="funciones" maxWidth="lg" sx={{ py: { xs: 7, md: 10 }, scrollMarginTop: 64 }}>
            <Reveal sx={{ textAlign: 'center', mb: 5 }}>
              <Typography component="h2" sx={{ m: 0, fontWeight: 800, fontSize: { xs: '1.75rem', md: '2.3rem' }, letterSpacing: '-0.025em' }}>
                Todo lo que necesita tu historia
              </Typography>
              <Typography sx={{ mt: 1.2, color: 'text.secondary', maxWidth: 560, mx: 'auto' }}>
                Herramientas pensadas para el proceso real de escribir: desde la primera chispa hasta el último capítulo.
              </Typography>
            </Reveal>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
              {FEATURES.map(({ icon: Icon, title, text, color }, i) => (
                <Reveal key={title} delay={(i % 3) * 90}>
                  <Box sx={{ height: '100%', p: 3, borderRadius: 2.5, border: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
                    <Box sx={{ width: 44, height: 44, borderRadius: 2, bgcolor: alpha(color, 0.14), color, display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 2 }}>
                      <Icon />
                    </Box>
                    <Typography sx={{ fontWeight: 800, fontSize: '1.05rem', mb: 0.8 }}>{title}</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.7 }}>{text}</Typography>
                  </Box>
                </Reveal>
              ))}
            </Box>
          </Container>
        </Box>

        {/* Cómo funciona */}
        <Container maxWidth="lg" sx={{ py: { xs: 7, md: 10 } }}>
          <Reveal sx={{ textAlign: 'center', mb: 5 }}>
            <Typography component="h2" sx={{ m: 0, fontWeight: 800, fontSize: { xs: '1.75rem', md: '2.3rem' }, letterSpacing: '-0.025em' }}>
              Empieza en tres pasos
            </Typography>
          </Reveal>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
            {STEPS.map((step, i) => (
              <Reveal key={step.n} delay={i * 120}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, height: '100%', p: 2.5, borderRadius: 2.5, border: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
                  <Box sx={{ flexShrink: 0, width: 40, height: 40, borderRadius: 2, bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 800, fontSize: '1.05rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {step.n}
                  </Box>
                  <Box>
                    <Typography sx={{ fontWeight: 800, mb: 0.5, fontSize: '1.02rem' }}>{step.title}</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.65 }}>{step.text}</Typography>
                  </Box>
                </Box>
              </Reveal>
            ))}
          </Box>
        </Container>

        {/* Llamado final, sobre el corcho */}
        <Box sx={{ borderTop: 1, borderColor: 'divider', px: 2, py: { xs: 7, md: 9 }, ...corkBoardSx }}>
          <Reveal>
            <Box sx={{ ...boardLabelSx, maxWidth: 620, textAlign: 'center', px: { xs: 3, md: 7 }, py: { xs: 4, md: 5 } }}>
              <Typography component="h2" sx={{ m: 0, fontWeight: 800, fontSize: { xs: '1.65rem', md: '2.2rem' }, letterSpacing: '-0.025em' }}>
                Tu próxima historia empieza aquí
              </Typography>
              <Typography sx={{ mt: 1.4, color: 'text.secondary', maxWidth: 460, mx: 'auto' }}>
                Ordena tus ideas, da forma a tu mundo y escribe con la tranquilidad de que nada se pierde.
              </Typography>
              <Button variant="contained" size="large" onClick={goPrimary} endIcon={<ArrowForwardIcon />} sx={{ mt: 3, textTransform: 'none', fontWeight: 800, borderRadius: 2, px: 4, py: 1.3 }}>
                {primaryLabel}
              </Button>
            </Box>
          </Reveal>
        </Box>

        {/* Pie */}
        <Box sx={{ borderTop: 1, borderColor: 'divider', bgcolor: 'custom.sidebar' }}>
          <Container maxWidth="lg" sx={{ py: 3, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <BrandMark size={26} />
              <Typography variant="caption" color="text.secondary">
                © {new Date().getFullYear()} Lorebook Studio
              </Typography>
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.6, fontWeight: 600 }}>
              Hecho por Tu amigo Director Dorian
              <FavoriteIcon sx={{ fontSize: 14, color: '#b4533c' }} />
            </Typography>
          </Container>
        </Box>
      </Box>
    </>
  );
}
