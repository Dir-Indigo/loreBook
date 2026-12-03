import React, { useEffect, useRef, useState } from 'react';
import { Box, Typography, Chip, TextField } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import CustomButton from '../common/CustomButton';
import { useNotify } from '../../context/FeedbackContext';
import { drawCharacterImage, IMAGE_FORMATS } from '../../utils/characterImage';
import { useTranslations } from 'next-intl';

const SIGNATURE_KEY = 'lorebook_image_signature';
const BRAND = 'Novelian';

function ToggleChip({ selected, label, onClick }) {
  return (
    <Chip
      size="small"
      label={label}
      color={selected ? 'primary' : 'default'}
      variant={selected ? 'filled' : 'outlined'}
      aria-pressed={selected}
      onClick={onClick}
    />
  );
}

/**
 * La ficha como imagen para publicar: formato, textos que entran, firma y vista previa.
 * `sections` son los textos disponibles ({ key, title, text }); las notas privadas no se ofrecen.
 */
export default function CharacterImageComposer({ name, role, chips, sections, avatarUrl, color }) {
  const t = useTranslations('characterImage');
  const theme = useTheme();
  const notify = useNotify();
  const canvasRef = useRef(null);
  const [format, setFormat] = useState('portrait');
  const [excluded, setExcluded] = useState({});
  const [signature, setSignature] = useState('');
  const [photo, setPhoto] = useState({ image: null, status: avatarUrl ? 'loading' : 'none' });
  const [truncated, setTruncated] = useState(false);

  useEffect(() => {
    try {
      setSignature(localStorage.getItem(SIGNATURE_KEY) || '');
    } catch (e) {
      // sin almacenamiento, la firma se escribe cada vez
    }
  }, []);

  const changeSignature = (value) => {
    setSignature(value);
    try {
      localStorage.setItem(SIGNATURE_KEY, value);
    } catch (e) {
      // sin almacenamiento, no se recuerda
    }
  };

  useEffect(() => {
    if (!avatarUrl) {
      setPhoto({ image: null, status: 'none' });
      return undefined;
    }
    let active = true;
    const image = new window.Image();
    // Sin permiso del servidor de la foto, el navegador no dejaría descargar la imagen
    image.crossOrigin = 'anonymous';
    image.onload = () => { if (active) setPhoto({ image, status: 'ready' }); };
    image.onerror = () => { if (active) setPhoto({ image: null, status: 'failed' }); };
    setPhoto({ image: null, status: 'loading' });
    image.src = avatarUrl;
    return () => { active = false; };
  }, [avatarUrl]);

  const chosen = sections.filter((section) => !excluded[section.key]);

  // Se redibuja en cada cambio; las fuentes se esperan para que no salga con una de reemplazo
  useEffect(() => {
    let active = true;
    const draw = async () => {
      const font = window.getComputedStyle(document.body).fontFamily;
      try {
        await Promise.all([400, 700, 800].map((weight) => document.fonts.load(`${weight} 32px ${font}`)));
      } catch (e) {
        // se dibuja con la fuente disponible
      }
      if (!active || !canvasRef.current) return;
      const { palette } = theme;
      setTruncated(drawCharacterImage(canvasRef.current, {
        format,
        name,
        role,
        chips,
        sections: chosen,
        image: photo.image,
        color,
        colors: {
          background: palette.background.default,
          paper: palette.background.paper,
          text: palette.text.primary,
          soft: palette.text.secondary,
          accent: palette.primary.main,
          line: palette.divider,
        },
        font,
        signature: signature.trim(),
        brand: BRAND,
      }));
    };
    draw();
    return () => { active = false; };
  });

  const download = () => {
    const fileName = `${name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '_') || 'personaje'}.png`;
    try {
      canvasRef.current.toBlob((blob) => {
        if (!blob) {
          notify.error(t('failed'));
          return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }, 'image/png');
    } catch (e) {
      notify.error(t('failed'));
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.8 }}>
      <Box>
        <Typography variant="caption" sx={{ display: 'block', mb: 0.6, fontWeight: 800, color: 'text.secondary' }}>{t('format')}</Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.7 }}>
          {Object.keys(IMAGE_FORMATS).map((key) => (
            <ToggleChip key={key} selected={format === key} label={t(`formats.${key}`)} onClick={() => setFormat(key)} />
          ))}
        </Box>
      </Box>

      {sections.length > 0 && (
        <Box>
          <Typography variant="caption" sx={{ display: 'block', mb: 0.6, fontWeight: 800, color: 'text.secondary' }}>{t('include')}</Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.7 }}>
            {sections.map((section) => (
              <ToggleChip
                key={section.key}
                selected={!excluded[section.key]}
                label={section.title}
                onClick={() => setExcluded((current) => ({ ...current, [section.key]: !current[section.key] }))}
              />
            ))}
          </Box>
        </Box>
      )}

      <TextField
        size="small"
        label={t('signature')}
        placeholder={t('signaturePlaceholder')}
        value={signature}
        onChange={(e) => changeSignature(e.target.value)}
        inputProps={{ maxLength: 40 }}
      />

      <CustomButton startIcon={<DownloadOutlinedIcon />} disabled={photo.status === 'loading'} onClick={download}>
        {t('download')}
      </CustomButton>

      {photo.status === 'failed' && <Typography variant="caption" color="text.secondary">{t('photoFailed')}</Typography>}
      {truncated && <Typography variant="caption" color="text.secondary">{t('truncated')}</Typography>}

      <Box
        component="canvas"
        ref={canvasRef}
        role="img"
        aria-label={t('preview', { name })}
        sx={{ display: 'block', width: '100%', maxWidth: 360, height: 'auto', alignSelf: 'center', borderRadius: 2, border: 1, borderColor: 'divider' }}
      />
    </Box>
  );
}
