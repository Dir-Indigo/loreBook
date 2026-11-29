-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.profiles (
  id uuid NOT NULL,
  email text,
  full_name text,
  avatar_url text,
  role text NOT NULL DEFAULT 'writer'::text CHECK (role = ANY (ARRAY['writer'::text, 'superadmin'::text])),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT profiles_pkey PRIMARY KEY (id),
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id)
);
CREATE TABLE public.stories (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  synopsis text,
  genre text,
  belongs_to_universe_id uuid,
  is_universe_root boolean DEFAULT false,
  cover_url text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT stories_pkey PRIMARY KEY (id),
  CONSTRAINT stories_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT stories_belongs_to_universe_id_fkey FOREIGN KEY (belongs_to_universe_id) REFERENCES public.stories(id)
);
CREATE TABLE public.characters (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL,
  name text NOT NULL,
  role_archetype text DEFAULT 'Protagonista'::text,
  biography text,
  avatar_url text,
  is_template boolean DEFAULT false,
  parent_character_id uuid,
  attributes jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  color_tag text,
  is_global boolean NOT NULL DEFAULT false,
  folder_id uuid,
  custom_tag_ids ARRAY DEFAULT '{}'::uuid[],
  CONSTRAINT characters_pkey PRIMARY KEY (id),
  CONSTRAINT characters_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id),
  CONSTRAINT characters_parent_character_id_fkey FOREIGN KEY (parent_character_id) REFERENCES public.characters(id),
  CONSTRAINT characters_folder_id_fkey FOREIGN KEY (folder_id) REFERENCES public.character_folders(id)
);
CREATE TABLE public.character_relationships (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL,
  source_character_id uuid NOT NULL,
  target_character_id uuid NOT NULL,
  relationship_type text NOT NULL,
  description text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT character_relationships_pkey PRIMARY KEY (id),
  CONSTRAINT character_relationships_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id),
  CONSTRAINT character_relationships_source_character_id_fkey FOREIGN KEY (source_character_id) REFERENCES public.characters(id),
  CONSTRAINT character_relationships_target_character_id_fkey FOREIGN KEY (target_character_id) REFERENCES public.characters(id)
);
CREATE TABLE public.timeline_events (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL,
  title character varying NOT NULL,
  summary text,
  details text,
  order_index numeric NOT NULL DEFAULT 1.0000,
  pos_x numeric NOT NULL DEFAULT 100.00,
  pos_y numeric NOT NULL DEFAULT 150.00,
  color_tag text DEFAULT '#8d7b68'::text,
  importance_level text DEFAULT 'medium'::text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  board_id uuid,
  CONSTRAINT timeline_events_pkey PRIMARY KEY (id),
  CONSTRAINT timeline_events_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id),
  CONSTRAINT timeline_events_board_id_fkey FOREIGN KEY (board_id) REFERENCES public.narrative_boards(id)
);
CREATE TABLE public.event_characters (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  character_id uuid NOT NULL,
  role_in_event text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT event_characters_pkey PRIMARY KEY (id),
  CONSTRAINT event_characters_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.timeline_events(id),
  CONSTRAINT event_characters_character_id_fkey FOREIGN KEY (character_id) REFERENCES public.characters(id)
);
CREATE TABLE public.event_versions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  version_number integer NOT NULL,
  snapshot_data jsonb NOT NULL,
  note text,
  created_at timestamp with time zone DEFAULT now(),
  created_by uuid,
  CONSTRAINT event_versions_pkey PRIMARY KEY (id),
  CONSTRAINT event_versions_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.timeline_events(id),
  CONSTRAINT event_versions_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id)
);
CREATE TABLE public.event_connections (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL,
  source_event_id uuid NOT NULL,
  target_event_id uuid NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT event_connections_pkey PRIMARY KEY (id),
  CONSTRAINT event_connections_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id),
  CONSTRAINT event_connections_source_event_id_fkey FOREIGN KEY (source_event_id) REFERENCES public.timeline_events(id),
  CONSTRAINT event_connections_target_event_id_fkey FOREIGN KEY (target_event_id) REFERENCES public.timeline_events(id)
);
CREATE TABLE public.narrative_boards (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL,
  parent_board_id uuid,
  name character varying NOT NULL DEFAULT 'Nuevo tablero'::character varying,
  description text,
  color text DEFAULT '#8c6d53'::text,
  position integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT narrative_boards_pkey PRIMARY KEY (id),
  CONSTRAINT narrative_boards_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id),
  CONSTRAINT narrative_boards_parent_board_id_fkey FOREIGN KEY (parent_board_id) REFERENCES public.narrative_boards(id)
);
CREATE TABLE public.quick_notes (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  story_id uuid,
  content text NOT NULL DEFAULT ''::text,
  color text NOT NULL DEFAULT '#f5e6c8'::text,
  status text NOT NULL DEFAULT 'idea'::text CHECK (status = ANY (ARRAY['idea'::text, 'pending'::text, 'done'::text, 'discarded'::text])),
  tags ARRAY DEFAULT '{}'::text[],
  is_pinned boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT quick_notes_pkey PRIMARY KEY (id),
  CONSTRAINT quick_notes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT quick_notes_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id)
);
CREATE TABLE public.character_folders (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL,
  parent_folder_id uuid,
  name character varying NOT NULL DEFAULT 'Principal'::character varying,
  description text,
  color text DEFAULT '#8c6d53'::text,
  position integer DEFAULT 0,
  is_default boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT character_folders_pkey PRIMARY KEY (id),
  CONSTRAINT character_folders_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id),
  CONSTRAINT character_folders_parent_folder_id_fkey FOREIGN KEY (parent_folder_id) REFERENCES public.character_folders(id)
);
CREATE TABLE public.character_tags (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL,
  name text NOT NULL,
  color text DEFAULT '#8c6d53'::text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT character_tags_pkey PRIMARY KEY (id),
  CONSTRAINT character_tags_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id)
);
CREATE TABLE public.character_archetypes (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL,
  name text NOT NULL,
  color text DEFAULT '#8c6d53'::text,
  description text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT character_archetypes_pkey PRIMARY KEY (id),
  CONSTRAINT character_archetypes_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id)
);
CREATE TABLE public.chapters (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL,
  title text NOT NULL DEFAULT 'Capítulo 1'::text,
  summary text DEFAULT ''::text,
  content text DEFAULT ''::text,
  order_index integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft'::text,
  word_count integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT chapters_pkey PRIMARY KEY (id),
  CONSTRAINT chapters_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id)
);
CREATE TABLE public.chapter_versions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  chapter_id uuid NOT NULL,
  version_number integer NOT NULL DEFAULT 1,
  commit_message text NOT NULL DEFAULT 'Borrador inicial'::text,
  title_snapshot text,
  content_snapshot text NOT NULL DEFAULT ''::text,
  word_count integer NOT NULL DEFAULT 0,
  diff_stats jsonb DEFAULT '{}'::jsonb,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT chapter_versions_pkey PRIMARY KEY (id),
  CONSTRAINT chapter_versions_chapter_id_fkey FOREIGN KEY (chapter_id) REFERENCES public.chapters(id),
  CONSTRAINT chapter_versions_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id)
);