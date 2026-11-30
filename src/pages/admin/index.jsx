import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Chip,
  IconButton,
  Tooltip,
  CircularProgress,
  Alert,
  Avatar,
} from '@mui/material';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import PeopleIcon from '@mui/icons-material/People';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import PersonIcon from '@mui/icons-material/Person';
import TimelineIcon from '@mui/icons-material/Timeline';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import SecurityIcon from '@mui/icons-material/Security';
import { useAuth } from '../../context/AuthContext';
import { ApiService } from '../../utils/ApiService';
import CustomTable from '../../components/common/CustomTable';
import CustomButton from '../../components/common/CustomButton';
import CustomLoading from '../../components/common/CustomLoading';
import { adminSectionFrom } from '../../components/admin/sections';
import MetricsPanel from '../../components/admin/MetricsPanel';
import FeedbackAdmin from '../../components/admin/FeedbackAdmin';
import BlockIcon from '@mui/icons-material/Block';
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutline';
import { useConfirm } from '../../context/FeedbackContext';
import { useLocale, useTranslations } from 'next-intl';
import { DEFAULT_LOCALE } from '../../i18n/config';

export default function AdminPage() {
  const router = useRouter();
  const confirm = useConfirm();
  // Los avisos guardan la clave del texto, así siguen el idioma elegido
  const t = useTranslations('admin');
  const locale = useLocale();
  const { user, profile, isSuperAdmin, loading: authLoading } = useAuth();

  const [profiles, setProfiles] = useState([]);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalStories: 0,
    totalCharacters: 0,
    totalEvents: 0,
  });
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [alertInfo, setAlertInfo] = useState(null);
  // Actividad por cuenta: cantidades y fechas, sin contenido
  const [activity, setActivity] = useState({});
  const [suspendingId, setSuspendingId] = useState(null);

  // RBAC route guard (RF-1.3)
  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.replace('/login');
      } else if (!isSuperAdmin) {
        router.replace('/dashboard');
      }
    }
  }, [user, isSuperAdmin, authLoading, router]);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    const [profilesRes, statsRes, activityRes] = await Promise.all([
      ApiService.getAllProfilesForAdmin(),
      ApiService.getPlatformStats(),
      ApiService.getUserActivity(),
    ]);

    if (profilesRes.data) {
      setProfiles(profilesRes.data);
    }
    if (statsRes.data) {
      setStats(statsRes.data);
    }
    if (activityRes.data) {
      setActivity(Object.fromEntries(activityRes.data.map((row) => [row.account_id, row])));
    }
    if (profilesRes.error || statsRes.error || activityRes.error) {
      setAlertInfo({
        severity: 'error',
        key: 'loadFailed',
      });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (isSuperAdmin) {
      loadAdminData();
    }
  }, [isSuperAdmin, loadAdminData]);

  const handleToggleRole = async (targetUser) => {
    const nextRole = targetUser.role === 'superadmin' ? 'writer' : 'superadmin';
    if (targetUser.id === user?.id && targetUser.role === 'superadmin') {
      const accepted = await confirm({
        title: t('demoteTitle'),
        description: t('demoteText'),
        confirmText: t('demoteConfirm'),
        tone: 'danger',
      });
      if (!accepted) return;
    }

    setUpdatingId(targetUser.id);
    const { error } = await ApiService.updateProfileRole(targetUser.id, nextRole);
    if (!error) {
      setAlertInfo({
        severity: 'success',
        key: 'roleUpdated',
        values: { email: targetUser.email, role: nextRole },
      });
      await loadAdminData();
    } else {
      setAlertInfo({
        severity: 'error',
        key: 'roleFailed',
      });
    }
    setUpdatingId(null);
  };

  const handleToggleSuspended = async (targetUser) => {
    const suspend = !targetUser.suspended_at;
    if (suspend) {
      const accepted = await confirm({
        title: t('suspension.title'),
        description: t('suspension.text', { email: targetUser.email }),
        confirmText: t('suspension.suspend'),
        tone: 'danger',
      });
      if (!accepted) return;
    }

    setSuspendingId(targetUser.id);
    const { error } = await ApiService.setUserSuspended(targetUser.id, suspend);
    if (!error) {
      setAlertInfo({
        severity: 'success',
        key: suspend ? 'suspension.done' : 'suspension.undone',
        values: { email: targetUser.email },
      });
      await loadAdminData();
    } else {
      setAlertInfo({ severity: 'error', key: 'suspension.failed' });
    }
    setSuspendingId(null);
  };

  const formatDate = (date) =>
    date ? new Date(date).toLocaleDateString(locale === DEFAULT_LOCALE ? undefined : locale) : '—';

  const tableColumns = [
    {
      id: 'user',
      label: t('columns.user'),
      minWidth: 200,
      render: (_, row) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Avatar
            src={row.avatar_url}
            sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: '0.9rem', fontWeight: 600 }}
          >
            {row.full_name?.charAt(0) || row.email?.charAt(0)}
          </Avatar>
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {row.full_name || t('noName')}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {row.email}
            </Typography>
            {row.suspended_at && (
              <Chip label={t('suspension.badge')} size="small" color="warning" sx={{ display: 'flex', width: 'fit-content', height: 20, mt: 0.4, fontSize: '0.68rem', fontWeight: 700 }} />
            )}
          </Box>
        </Box>
      ),
    },
    {
      id: 'role',
      label: t('columns.role'),
      minWidth: 140,
      render: (role) => (
        <Chip
          icon={role === 'superadmin' ? <SecurityIcon fontSize="inherit" /> : undefined}
          label={role === 'superadmin' ? 'SuperAdmin' : t('writer')}
          color={role === 'superadmin' ? 'secondary' : 'default'}
          size="small"
          sx={{ fontWeight: 600, fontSize: '0.75rem' }}
        />
      ),
    },
    {
      id: 'created_at',
      label: t('columns.registered'),
      minWidth: 110,
      render: (date) => (
        <Typography variant="caption" color="text.secondary">
          {formatDate(date)}
        </Typography>
      ),
    },
    {
      id: 'lastAccess',
      label: t('columns.lastAccess'),
      minWidth: 110,
      render: (_, row) => (
        <Typography variant="caption" color="text.secondary">
          {formatDate(activity[row.id]?.last_sign_in_at)}
        </Typography>
      ),
    },
    {
      id: 'activity',
      label: t('columns.activity'),
      minWidth: 220,
      render: (_, row) => {
        const totals = activity[row.id];
        if (!totals) return <Typography variant="caption" color="text.secondary">—</Typography>;
        return (
          <>
            <Typography variant="caption" sx={{ display: 'block', fontWeight: 700 }}>
              {[
                t('activity.stories', { count: totals.story_count }),
                t('activity.characters', { count: totals.character_count }),
                t('activity.events', { count: totals.event_count }),
              ].join(' · ')}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
              {[
                t('activity.chapters', { count: totals.chapter_count }),
                t('activity.words', { count: totals.word_count }),
                t('activity.notes', { count: totals.note_count }),
              ].join(' · ')}
            </Typography>
          </>
        );
      },
    },
    {
      id: 'actions',
      label: t('columns.actions'),
      minWidth: 170,
      align: 'right',
      render: (_, row) => (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.8 }}>
          <CustomButton
            size="small"
            variant="outlined"
            color={row.role === 'superadmin' ? 'inherit' : 'secondary'}
            startIcon={<SwapHorizIcon fontSize="small" />}
            loading={updatingId === row.id}
            disabled={Boolean(row.suspended_at)}
            onClick={() => handleToggleRole(row)}
            sx={{ fontSize: '0.75rem', py: 0.3 }}
          >
            {row.role === 'superadmin' ? t('makeWriter') : t('makeAdmin')}
          </CustomButton>
          {row.role !== 'superadmin' && (
            <CustomButton
              size="small"
              variant="outlined"
              color={row.suspended_at ? 'success' : 'error'}
              startIcon={row.suspended_at ? <PlayCircleOutlineIcon fontSize="small" /> : <BlockIcon fontSize="small" />}
              loading={suspendingId === row.id}
              onClick={() => handleToggleSuspended(row)}
              sx={{ fontSize: '0.75rem', py: 0.3 }}
            >
              {row.suspended_at ? t('suspension.reactivate') : t('suspension.suspend')}
            </CustomButton>
          )}
        </Box>
      ),
    },
  ];

  if (authLoading || (loading && !isSuperAdmin)) {
    return (
      <CustomLoading
        fullscreen
        message={t('title')}
        subtitle={t('checking')}
      />
    );
  }

  if (!isSuperAdmin) {
    return null;
  }

  // Apartado elegido en el menú lateral
  const section = adminSectionFrom(router.query);

  // El rol se guarda como código; en el aviso se muestra con su nombre
  const alertValues = alertInfo?.values?.role
    ? { ...alertInfo.values, role: alertInfo.values.role === 'superadmin' ? 'SuperAdmin' : t('writer') }
    : alertInfo?.values;

  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.default',
        overflow: 'hidden',
      }}
    >
      {/* El margen inferior deja sitio al selector de idioma de la esquina */}
      <Box sx={{ flexGrow: 1, px: { xs: 2, sm: 3 }, pt: { xs: 2, sm: 3 }, pb: 9, overflowY: 'auto' }}>
        <Box sx={{ maxWidth: 1200, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
          {/* Header */}
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 2,
                  bgcolor: 'secondary.main',
                  color: 'secondary.contrastText',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AdminPanelSettingsIcon sx={{ fontSize: 26 }} />
              </Box>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 700, letterSpacing: '-0.01em' }}>
                  {t(`nav.${section}`)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {t(`about.${section}`)}
                </Typography>
              </Box>
            </Box>
          </Box>

          {alertInfo && (
            <Alert
              severity={alertInfo.severity}
              onClose={() => setAlertInfo(null)}
              sx={{ borderRadius: 2 }}
            >
              {t(alertInfo.key, alertValues)}
            </Alert>
          )}

          {/* Metrics Grid */}
          {section === 'summary' && (
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={3}>
              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 2.5,
                  bgcolor: 'background.paper',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                }}
              >
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    bgcolor: 'background.subtle',
                    color: 'primary.main',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <PeopleIcon />
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    {t('stats.users')}
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>
                    {stats.totalUsers}
                  </Typography>
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 2.5,
                  bgcolor: 'background.paper',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                }}
              >
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    bgcolor: 'background.subtle',
                    color: 'secondary.main',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <AutoStoriesIcon />
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    {t('stats.stories')}
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>
                    {stats.totalStories}
                  </Typography>
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 2.5,
                  bgcolor: 'background.paper',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                }}
              >
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    bgcolor: 'background.subtle',
                    color: 'primary.main',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <PersonIcon />
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    {t('stats.characters')}
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>
                    {stats.totalCharacters}
                  </Typography>
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 2.5,
                  bgcolor: 'background.paper',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                }}
              >
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    bgcolor: 'background.subtle',
                    color: 'secondary.main',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <TimelineIcon />
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    {t('stats.events')}
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>
                    {stats.totalEvents}
                  </Typography>
                </Box>
              </Paper>
            </Grid>
          </Grid>
          )}
          {section === 'summary' && <MetricsPanel />}

          {/* User Management Table */}
          {section === 'users' && (
            <CustomTable
              columns={tableColumns}
              data={profiles}
              searchable={true}
              searchPlaceholder={t('search')}
              searchKeys={['email', 'full_name', 'role']}
              emptyMessage={t('empty')}
            />
          )}

          {section === 'feedback' && <FeedbackAdmin profiles={profiles} />}
        </Box>
      </Box>
    </Box>
  );
}
