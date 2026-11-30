import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import { Badge, Box, Typography } from '@mui/material';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import { useTranslations } from 'next-intl';
import { useAuth } from '../../context/AuthContext';
import { useFeedbackUnread } from '../../hooks/useFeedbackUnread';
import BrandMark from '../common/BrandMark';
import CustomButton from '../common/CustomButton';
import LanguageSelector from '../common/LanguageSelector';

const FeedbackDrawer = dynamic(() => import('../feedback/FeedbackDrawer'), { ssr: false });

/** Lo que ve una cuenta suspendida: el motivo en general, el buzón y cerrar sesión. */
export default function SuspendedScreen() {
  const router = useRouter();
  const t = useTranslations('suspended');
  const { signOut } = useAuth();
  const [unread, clearUnread] = useFeedbackUnread();
  const [feedbackOpen, setFeedbackOpen] = useState(null);

  const handleSignOut = async () => {
    await signOut();
    router.push('/login');
  };

  return (
    <Box sx={{ height: '100dvh', overflowY: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 3, bgcolor: 'background.default', color: 'text.primary' }}>
      <Box sx={{ width: '100%', maxWidth: 440, my: 'auto', p: 4, textAlign: 'center', bgcolor: 'background.paper', border: 1, borderColor: 'divider', borderRadius: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
          <BrandMark size={48} />
        </Box>
        <Typography component="h1" sx={{ fontWeight: 800, fontSize: '1.35rem' }}>{t('title')}</Typography>
        <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>{t('text')}</Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2 }}>
          <CustomButton
            onClick={() => setFeedbackOpen(true)}
            startIcon={
              <Badge variant="dot" color="error" invisible={!unread}>
                <ForumOutlinedIcon fontSize="small" />
              </Badge>
            }
          >
            {t('write')}
          </CustomButton>
          <CustomButton variant="outlined" color="inherit" onClick={handleSignOut} startIcon={<LogoutIcon fontSize="small" />}>
            {t('signOut')}
          </CustomButton>
        </Box>
      </Box>

      <LanguageSelector compact corner />
      {feedbackOpen !== null && <FeedbackDrawer open={feedbackOpen} onClose={() => setFeedbackOpen(false)} onSeen={clearUnread} />}
    </Box>
  );
}
