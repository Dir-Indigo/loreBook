import React, { useState } from 'react';
import { useRouter } from 'next/router';
import { Box, Typography, Container, Chip, Divider, Accordion, AccordionSummary, AccordionDetails } from '@mui/material';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import ExtensionOutlinedIcon from '@mui/icons-material/ExtensionOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import HubOutlinedIcon from '@mui/icons-material/HubOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CustomButton from '../components/common/CustomButton';
import BrandMark, { BrandName } from '../components/common/BrandMark';
import { useTranslations } from 'next-intl';
import { APP_CONFIG } from '../constants/constants';

// ── Data ──────────────────────────────────────────────────────────────────────

// Los textos de esta página están en el apartado `help` de los mensajes
const FEATURES = [
  { id: 'scenes', icon: AccountTreeOutlinedIcon, color: '#6366f1' },
  { id: 'characters', icon: PeopleOutlineIcon, color: '#ec4899' },
  { id: 'bonds', icon: HubOutlinedIcon, color: '#14b8a6' },
  { id: 'ideas', icon: LightbulbOutlinedIcon, color: '#f59e0b' },
  { id: 'chapters', icon: AutoStoriesIcon, color: '#0ea5e9' },
  { id: 'games', icon: ExtensionOutlinedIcon, color: '#ef4444' },
  { id: 'stories', icon: LayersOutlinedIcon, color: '#8b5cf6' },
  { id: 'search', icon: SearchOutlinedIcon, color: '#10b981' },
];

const FAQ = ['panel', 'global', 'clone', 'multiple', 'saga', 'autosave', 'backups', 'deleting', 'export', 'preferences', 'images'];
// Cifras que usan algunas respuestas
const FAQ_VALUES = { chapters: APP_CONFIG.MAX_CHAPTER_VERSIONS, events: APP_CONFIG.MAX_EVENT_VERSIONS };

// ── Page ──────────────────────────────────────────────────────────────────────

export default function HelpPage() {
  const router = useRouter();
  const t = useTranslations('help');
  const [expanded, setExpanded] = useState(false);

  const handleAccordion = (panel) => (_, isExpanded) => {
    setExpanded(isExpanded ? panel : false);
  };

  return (
    <Box
      sx={{
        height: '100%',
        width: '100%',
        overflowY: 'auto',
        bgcolor: 'background.default',
      }}
    >
      <Container maxWidth="md" sx={{ py: { xs: 4, sm: 7 }, px: { xs: 2, sm: 3 } }}>

        {/* Back button */}
        <CustomButton
          variant="text"
          color="inherit"
          size="small"
          startIcon={<ArrowBackIcon fontSize="small" />}
          onClick={() => router.back()}
          sx={{ mb: 4, fontWeight: 600, opacity: 0.65, '&:hover': { opacity: 1 } }}
        >
          {t('back')}
        </CustomButton>

        {/* Hero */}
        <Box sx={{ mb: 7, textAlign: 'center' }}>
          <BrandMark
            size={72}
            sx={{ display: 'inline-flex', mb: 3, boxShadow: (t) => `0 8px 28px ${t.palette.primary.main}55` }}
          />

          <Typography
            variant="h3"
            sx={{ fontWeight: 900, letterSpacing: '-0.03em', mb: 1.5, fontSize: { xs: '2rem', sm: '2.6rem' } }}
          >
            <BrandName />
          </Typography>

          <Typography
            variant="h6"
            color="text.secondary"
            sx={{ fontWeight: 400, maxWidth: 520, mx: 'auto', lineHeight: 1.6, fontSize: { xs: '1rem', sm: '1.15rem' } }}
          >
            {t('tagline')}
          </Typography>

          <Box sx={{ mt: 2.5, display: 'flex', gap: 1, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Chip label={t('chips.writers')} size="small" variant="outlined" sx={{ fontWeight: 600 }} />
            <Chip label={t('chips.screenwriters')} size="small" variant="outlined" sx={{ fontWeight: 600 }} />
            <Chip label={t('chips.worldbuilding')} size="small" variant="outlined" sx={{ fontWeight: 600 }} />
            <Chip label={t('chips.series')} size="small" variant="outlined" sx={{ fontWeight: 600 }} />
          </Box>
        </Box>

        <Divider sx={{ mb: 7 }} />

        {/* What is it */}
        <Box sx={{ mb: 7 }}>
          <Typography variant="overline" sx={{ fontWeight: 800, color: 'primary.main', letterSpacing: '0.1em' }}>
            {t('aboutEyebrow')}
          </Typography>
          <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.5, mb: 2 }}>
            {t('aboutTitle')}
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.9, maxWidth: 640 }}>
            {t('aboutText')}
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.9, maxWidth: 640, mt: 1.5 }}>
            {t('aboutAudience')}
          </Typography>
        </Box>

        {/* Features grid */}
        <Box sx={{ mb: 7 }}>
          <Typography variant="overline" sx={{ fontWeight: 800, color: 'primary.main', letterSpacing: '0.1em' }}>
            {t('toolsEyebrow')}
          </Typography>
          <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.5, mb: 4 }}>
            {t('toolsTitle')}
          </Typography>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: 2.5,
            }}
          >
            {FEATURES.map(({ id, icon: Icon, color }) => (
              <Box
                key={id}
                sx={{
                  p: 2.8,
                  borderRadius: 3.5,
                  border: '1px solid',
                  borderColor: 'divider',
                  bgcolor: 'background.paper',
                  transition: 'all 0.18s ease',
                  '&:hover': {
                    borderColor: color,
                    boxShadow: `0 4px 20px ${color}22`,
                    transform: 'translateY(-2px)',
                  },
                }}
              >
                <Box
                  sx={{
                    display: 'inline-flex',
                    p: 1,
                    borderRadius: 2,
                    bgcolor: `${color}18`,
                    mb: 1.5,
                  }}
                >
                  <Icon sx={{ fontSize: 22, color }} />
                </Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 0.6 }}>
                  {t(`features.${id}.title`)}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7, fontSize: '0.88rem' }}>
                  {t(`features.${id}.description`)}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>

        {/* Quick start */}
        <Box
          sx={{
            mb: 7,
            p: { xs: 2.5, sm: 3.5 },
            borderRadius: 4,
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              top: -30,
              right: -30,
              width: 160,
              height: 160,
              borderRadius: '50%',
              bgcolor: 'rgba(255,255,255,0.06)',
            }}
          />
          <Typography variant="overline" sx={{ fontWeight: 800, opacity: 0.7, letterSpacing: '0.1em' }}>
            {t('quickEyebrow')}
          </Typography>
          <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.5, mb: 3 }}>
            {t('quickTitle')}
          </Typography>

          {[
            { n: '01', id: 'story' },
            { n: '02', id: 'characters' },
            { n: '03', id: 'scenes' },
          ].map(({ n, id }) => (
            <Box key={n} sx={{ display: 'flex', gap: 2, mb: 2.5, '&:last-child': { mb: 0 } }}>
              <Typography
                sx={{
                  fontWeight: 900,
                  fontSize: '1.8rem',
                  lineHeight: 1,
                  opacity: 0.25,
                  minWidth: 42,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {n}
              </Typography>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 0.3 }}>
                  {t(`steps.${id}.title`)}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.82, lineHeight: 1.7 }}>
                  {t(`steps.${id}.text`)}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>

        {/* FAQ */}
        <Box sx={{ mb: 7 }}>
          <Typography variant="overline" sx={{ fontWeight: 800, color: 'primary.main', letterSpacing: '0.1em' }}>
            {t('faqEyebrow')}
          </Typography>
          <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.5, mb: 3 }}>
            {t('faqTitle')}
          </Typography>

          {FAQ.map((id, i) => (
            <Accordion
              key={i}
              expanded={expanded === i}
              onChange={handleAccordion(i)}
              elevation={0}
              disableGutters
              sx={{
                border: '1px solid',
                borderColor: expanded === i ? 'primary.main' : 'divider',
                borderRadius: '12px !important',
                mb: 1.5,
                overflow: 'hidden',
                '&:before': { display: 'none' },
                transition: 'border-color 0.15s ease',
              }}
            >
              <AccordionSummary
                expandIcon={<ExpandMoreIcon />}
                sx={{
                  px: 2.5,
                  py: 0.5,
                  '& .MuiAccordionSummary-content': { my: 1.5 },
                }}
              >
                <Typography variant="body1" sx={{ fontWeight: 700, fontSize: '0.95rem' }}>
                  {t(`faq.${id}.q`)}
                </Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ px: 2.5, pb: 2.5, pt: 0 }}>
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.8 }}>
                  {t(`faq.${id}.a`, FAQ_VALUES)}
                </Typography>
              </AccordionDetails>
            </Accordion>
          ))}
        </Box>

        <Divider sx={{ mb: 5 }} />

        {/* Footer */}
        <Box sx={{ textAlign: 'center', pb: 4 }}>
          <Typography variant="body2" color="text.disabled" sx={{ fontWeight: 600, mb: 0.5 }}>
            Novelian
          </Typography>
          <Typography variant="caption" color="text.disabled">
            {t.rich('madeBy', { strong: (chunks) => <strong>{chunks}</strong> })}
          </Typography>
        </Box>

      </Container>
    </Box>
  );
}
