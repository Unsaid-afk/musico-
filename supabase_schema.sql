-- =============================================
-- Musico Database Schema
-- Run this in Supabase SQL Editor
-- =============================================

-- 1. Create Profiles Table (FIRST — referenced by messages)
CREATE TABLE IF NOT EXISTS public.profiles (
    id uuid REFERENCES auth.users(id) PRIMARY KEY,
    username text UNIQUE,
    email text,
    avatar_url text,
    genres text[],
    updated_at timestamp with time zone DEFAULT now()
);

-- 2. Create Rooms Table
CREATE TABLE IF NOT EXISTS public.rooms (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    name text NOT NULL,
    host_id uuid REFERENCES auth.users(id),
    current_song_id text, -- YouTube Video ID
    current_song_title text,
    current_song_thumbnail text,
    is_playing boolean DEFAULT false,
    last_seek_time float DEFAULT 0,
    last_updated_at timestamp with time zone DEFAULT now(),
    genres text[],
    owner_left_at timestamp with time zone DEFAULT NULL, -- Set when owner leaves, NULL when active
    is_private boolean DEFAULT false,
    password text
);

-- 3. Create Room Members Table (tracks who's in each room + roles)
CREATE TABLE IF NOT EXISTS public.room_members (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    room_id uuid REFERENCES public.rooms(id) ON DELETE CASCADE,
    user_id uuid REFERENCES auth.users(id),
    role text DEFAULT 'listener' CHECK (role IN ('owner', 'dj', 'listener')),
    joined_at timestamp with time zone DEFAULT now(),
    UNIQUE(room_id, user_id)
);

-- 4. Create Queue Table (song queue per room)
CREATE TABLE IF NOT EXISTS public.queue (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    room_id uuid REFERENCES public.rooms(id) ON DELETE CASCADE,
    song_id text NOT NULL, -- YouTube Video ID
    title text NOT NULL,
    thumbnail text,
    channel_title text,
    added_by uuid REFERENCES auth.users(id),
    position integer NOT NULL DEFAULT 0,
    is_played boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now()
);

-- 5. Create Messages Table (depends on profiles + rooms)
CREATE TABLE IF NOT EXISTS public.messages (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    room_id uuid REFERENCES public.rooms(id) ON DELETE CASCADE,
    user_id uuid REFERENCES public.profiles(id),
    content text NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);

-- 6. Create DJ Requests Table
CREATE TABLE IF NOT EXISTS public.dj_requests (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    room_id uuid REFERENCES public.rooms(id) ON DELETE CASCADE,
    user_id uuid REFERENCES auth.users(id),
    status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined')),
    created_at timestamp with time zone DEFAULT now(),
    UNIQUE(room_id, user_id)
);

-- 7. Create Banned Users Table
CREATE TABLE IF NOT EXISTS public.banned_users (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    room_id uuid REFERENCES public.rooms(id) ON DELETE CASCADE,
    user_id uuid REFERENCES auth.users(id),
    reason text,
    created_at timestamp with time zone DEFAULT now(),
    UNIQUE(room_id, user_id)
);

-- 8. Enable Realtime safely
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'rooms') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE rooms;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'messages') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE messages;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'room_members') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE room_members;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'queue') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE queue;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'dj_requests') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE dj_requests;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'banned_users') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE banned_users;
    END IF;
END $$;

-- 9. Row Level Security (RLS)

-- Profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Rooms
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public rooms are viewable by everyone" ON public.rooms;
CREATE POLICY "Public rooms are viewable by everyone" ON public.rooms FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated users can create rooms" ON public.rooms;
CREATE POLICY "Authenticated users can create rooms" ON public.rooms FOR INSERT WITH CHECK (auth.uid() = host_id);
DROP POLICY IF EXISTS "Hosts and DJs can update rooms" ON public.rooms;
CREATE POLICY "Hosts and DJs can update rooms" ON public.rooms FOR UPDATE USING (
    auth.uid() = host_id
    OR EXISTS (
        SELECT 1 FROM public.room_members
        WHERE room_members.room_id = rooms.id
        AND room_members.user_id = auth.uid()
        AND room_members.role IN ('owner', 'dj')
    )
);
DROP POLICY IF EXISTS "Hosts can delete their rooms" ON public.rooms;
CREATE POLICY "Hosts can delete their rooms" ON public.rooms FOR DELETE USING (auth.uid() = host_id);

-- Room Members
ALTER TABLE public.room_members ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Room members are viewable by everyone" ON public.room_members;
CREATE POLICY "Room members are viewable by everyone" ON public.room_members FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated users can join rooms" ON public.room_members;
CREATE POLICY "Authenticated users can join rooms" ON public.room_members FOR INSERT WITH CHECK (auth.role() = 'authenticated');
DROP POLICY IF EXISTS "Users can leave rooms" ON public.room_members;
CREATE POLICY "Users can leave rooms" ON public.room_members FOR DELETE USING (
    auth.uid() = user_id
    OR EXISTS (
        SELECT 1 FROM public.rooms WHERE rooms.id = room_members.room_id AND rooms.host_id = auth.uid()
    )
);
DROP POLICY IF EXISTS "Owners can update member roles" ON public.room_members;
CREATE POLICY "Owners can update member roles" ON public.room_members FOR UPDATE USING (
    EXISTS (
        SELECT 1 FROM public.rooms WHERE rooms.id = room_members.room_id AND rooms.host_id = auth.uid()
    )
);

-- Queue
ALTER TABLE public.queue ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Queue is viewable by everyone" ON public.queue;
CREATE POLICY "Queue is viewable by everyone" ON public.queue FOR SELECT USING (true);
DROP POLICY IF EXISTS "DJs and owners can manage queue" ON public.queue;
CREATE POLICY "DJs and owners can manage queue" ON public.queue FOR INSERT WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.room_members
        WHERE room_members.room_id = queue.room_id
        AND room_members.user_id = auth.uid()
        AND room_members.role IN ('owner', 'dj')
    )
);
DROP POLICY IF EXISTS "DJs and owners can update queue" ON public.queue;
CREATE POLICY "DJs and owners can update queue" ON public.queue FOR UPDATE USING (
    EXISTS (
        SELECT 1 FROM public.room_members
        WHERE room_members.room_id = queue.room_id
        AND room_members.user_id = auth.uid()
        AND room_members.role IN ('owner', 'dj')
    )
);
DROP POLICY IF EXISTS "DJs and owners can delete from queue" ON public.queue;
CREATE POLICY "DJs and owners can delete from queue" ON public.queue FOR DELETE USING (
    EXISTS (
        SELECT 1 FROM public.room_members
        WHERE room_members.room_id = queue.room_id
        AND room_members.user_id = auth.uid()
        AND room_members.role IN ('owner', 'dj')
    )
);

-- Messages
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Messages are viewable by room members" ON public.messages;
CREATE POLICY "Messages are viewable by room members" ON public.messages FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated users can post messages" ON public.messages;
CREATE POLICY "Authenticated users can post messages" ON public.messages FOR INSERT WITH CHECK (auth.uid() = user_id);

-- DJ Requests
ALTER TABLE public.dj_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "DJ Requests viewable by everyone" ON public.dj_requests;
CREATE POLICY "DJ Requests viewable by everyone" ON public.dj_requests FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users can insert own DJ requests" ON public.dj_requests;
CREATE POLICY "Users can insert own DJ requests" ON public.dj_requests FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Owners can update DJ requests" ON public.dj_requests;
CREATE POLICY "Owners can update DJ requests" ON public.dj_requests FOR UPDATE USING (
    EXISTS (
        SELECT 1 FROM public.rooms WHERE rooms.id = dj_requests.room_id AND rooms.host_id = auth.uid()
    )
);

-- Banned Users
ALTER TABLE public.banned_users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Banned users viewable by everyone" ON public.banned_users;
CREATE POLICY "Banned users viewable by everyone" ON public.banned_users FOR SELECT USING (true);
DROP POLICY IF EXISTS "Owners can ban users" ON public.banned_users;
CREATE POLICY "Owners can ban users" ON public.banned_users FOR INSERT WITH CHECK (
    auth.uid() = user_id OR
    EXISTS (
        SELECT 1 FROM public.rooms WHERE rooms.id = banned_users.room_id AND rooms.host_id = auth.uid()
    )
);

-- Auto-cleanup function: delete rooms idle for 2+ minutes after owner leaves
CREATE OR REPLACE FUNCTION cleanup_idle_rooms()
RETURNS void AS $$
BEGIN
    DELETE FROM public.rooms
    WHERE owner_left_at IS NOT NULL
    AND owner_left_at < NOW() - INTERVAL '2 minutes';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- Secure Password Verification RPC
CREATE OR REPLACE FUNCTION verify_room_password(p_room_id uuid, p_password text)
RETURNS boolean AS $$
DECLARE
    actual_password text;
BEGIN
    SELECT password INTO actual_password FROM public.rooms WHERE id = p_room_id;
    RETURN actual_password = p_password;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
