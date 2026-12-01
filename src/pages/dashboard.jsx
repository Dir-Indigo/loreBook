import React, { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../context/AuthContext';
import { useStory } from '../context/StoryContext';
import { useStorySelector } from '../context/StorySelectorContext';
import { useWorkspaceData } from '../context/WorkspaceContext';
import WorkspaceContainer from '../components/workspace/WorkspaceContainer';
import WorkspaceSkeleton from '../components/common/WorkspaceSkeleton';

export default function DashboardPage() {
  const router = useRouter();
  const onOpenStorySelector = useStorySelector();
  const { user, loading: authLoading } = useAuth();
  const { activeStory, activeStoryId, storiesLoading } = useStory();
  // WorkspaceProvider es el único responsable de cargar los datos de la historia activa
  const { dataLoading, settledStoryId } = useWorkspaceData();

  // Redirigir a login si no está autenticado
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    }
  }, [user, authLoading, router]);

  const storyPending = Boolean(activeStoryId) && settledStoryId !== activeStoryId;

  if (authLoading || !user || storiesLoading || dataLoading || storyPending) {
    return <WorkspaceSkeleton storyTitle={activeStory?.title} />;
  }

  return (
    <WorkspaceContainer onOpenStorySelector={onOpenStorySelector} />
  );
}
