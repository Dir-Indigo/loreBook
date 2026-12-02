import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { ApiService } from '../utils/ApiService';
import { useAuth } from './AuthContext';
import { useUserSettings } from './UserSettingsContext';
import { savePreference, SYNCED_PREFERENCES } from '../utils/preferences';

const ACTIVE_STORY_KEY = SYNCED_PREFERENCES.active_story;

const StoryContext = createContext({
  stories: [],
  activeStory: null,
  activeStoryId: null,
  storiesLoading: true, // <--- Añadido
  changeActiveStory: () => {},
  loadStories: async () => {},
  createStory: async () => {},
  updateStory: async () => {},
  deleteStory: async () => {},
});

export const StoryProvider = ({ children }) => {
  const { user } = useAuth();
  // Hasta que llega la configuración de la cuenta no se sabe cuál fue la última historia abierta
  const { ready: settingsReady } = useUserSettings();
  const [stories, setStories] = useState([]);
  const [activeStoryId, setActiveStoryId] = useState(null);
  const [storiesLoading, setStoriesLoading] = useState(true); // <--- Añadido

  const loadStories = useCallback(async () => {
    if (!user?.id) {
      setStoriesLoading(false);
      return;
    }
    setStoriesLoading(true);
    try {
        const { data } = await ApiService.getStories(user.id, null);
        if (data) {
          setStories(data);
          const savedStoryId = typeof window !== 'undefined' ? localStorage.getItem(ACTIVE_STORY_KEY) : null;
          if (savedStoryId && data.some((s) => s.id === savedStoryId)) {
            setActiveStoryId(savedStoryId);
          } else if (data.length > 0) {
            // Sin una guardada (o si ya se borró) se abre la primera, y esa pasa a ser la última abierta
            setActiveStoryId(data[0].id);
            savePreference(ACTIVE_STORY_KEY, data[0].id);
          }
        }
    } catch (e) {
        console.error('Error loading stories:', e);
    } finally {
        setStoriesLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (user?.id && settingsReady) loadStories();
  }, [user?.id, settingsReady, loadStories]);

  const changeActiveStory = useCallback((id) => {
    setActiveStoryId(id);
    if (typeof window !== 'undefined') {
      savePreference(ACTIVE_STORY_KEY, id);
    }
  }, []);

  const createStory = useCallback(async (storyData) => {
      if (!user?.id) return;
      const { data, error } = await ApiService.stories.create({ ...storyData, user_id: user.id }, null);
      if (!error && data) {
          await loadStories();
          changeActiveStory(data.id);
      }
      return { data, error };
  }, [user?.id, loadStories, changeActiveStory]);

  const updateStory = useCallback(async (storyId, updates) => {
      const { error } = await ApiService.stories.update(storyId, updates, null);
      if (!error) await loadStories();
      return { error };
  }, [loadStories]);

  const deleteStory = useCallback(async (storyId) => {
      const { error } = await ApiService.stories.delete(storyId, null);
      if (!error) await loadStories();
      return { error };
  }, [loadStories]);

  const activeStory = useMemo(() => stories.find((s) => s.id === activeStoryId) || null, [stories, activeStoryId]);

  const value = useMemo(
    () => ({ stories, activeStory, activeStoryId, storiesLoading, changeActiveStory, loadStories, createStory, updateStory, deleteStory }),
    [stories, activeStory, activeStoryId, storiesLoading, changeActiveStory, loadStories, createStory, updateStory, deleteStory]
  );

  return (
    <StoryContext.Provider value={value}>
      {children}
    </StoryContext.Provider>
  );
};

export const useStory = () => useContext(StoryContext);
