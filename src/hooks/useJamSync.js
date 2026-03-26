import { useEffect, useState, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export const useJamSync = (roomId, isHost) => {
    const [roomState, setRoomState] = useState(null);
    const [messages, setMessages] = useState([]);
    const [members, setMembers] = useState([]);
    const [queue, setQueue] = useState([]);
    const [djRequests, setDjRequests] = useState([]);
    const [userRole, setUserRole] = useState('listener'); // 'owner' | 'dj' | 'listener'
    const playerRef = useRef(null);
    const cleanupTimerRef = useRef(null);

    // Check if user can control playback (owner or dj)
    const canControl = userRole === 'owner' || userRole === 'dj';

    useEffect(() => {
        if (!roomId) return;

        const fetchData = async () => {
            try {
                // Fetch room state
                const { data: roomData, error: roomError } = await supabase
                    .from('rooms')
                    .select('*')
                    .eq('id', roomId)
                    .maybeSingle();

                if (roomError) {
                    console.error('Error fetching room:', roomError);
                    return;
                }
                if (roomData) setRoomState(roomData);

                // Fetch messages
                const { data: messagesData } = await supabase
                    .from('messages')
                    .select('*')
                    .eq('room_id', roomId)
                    .order('created_at', { ascending: false })
                    .limit(50);

                if (messagesData) {
                    const userIds = [...new Set(messagesData.map(m => m.user_id))];
                    const { data: profiles } = await supabase
                        .from('profiles')
                        .select('id, email, username')
                        .in('id', userIds);

                    const profileMap = (profiles || []).reduce((acc, p) => ({
                        ...acc, [p.id]: p.username || p.email?.split('@')[0] || 'Anonymous'
                    }), {});

                    setMessages(messagesData.map(m => ({
                        id: m.id,
                        content: m.content,
                        user_name: profileMap[m.user_id] || 'Anonymous',
                        created_at: m.created_at
                    })));
                }

                // Fetch members
                const { data: membersData } = await supabase
                    .from('room_members')
                    .select('*')
                    .eq('room_id', roomId)
                    .order('joined_at', { ascending: true });

                if (membersData) {
                    const userIds = [...new Set(membersData.map(m => m.user_id))];
                    const { data: profiles } = await supabase.from('profiles').select('id, username, email, avatar_url').in('id', userIds);
                    const pMap = (profiles || []).reduce((acc, p) => ({ ...acc, [p.id]: p }), {});
                    setMembers(membersData.map(m => ({ ...m, profiles: pMap[m.user_id] })));
                }

                // Fetch queue
                const { data: queueData } = await supabase
                    .from('queue')
                    .select('*')
                    .eq('room_id', roomId)
                    .eq('is_played', false)
                    .order('position', { ascending: true });

                if (queueData) setQueue(queueData);

                // Determine user role
                const { data: { user } } = await supabase.auth.getUser();
                if (user && membersData) {
                    const myMembership = membersData.find(m => m.user_id === user.id);
                    if (myMembership) {
                        setUserRole(myMembership.role);
                    } else if (roomData?.host_id === user.id) {
                        setUserRole('owner');
                    }

                    // Initial fetch of DJ requests (DISABLED)
                    setDjRequests([]);

                }
            } catch (err) {
                console.error('Unexpected error in useJamSync fetchData:', err);
            }
        };

        fetchData();

        // Subscribe to room changes, messages, members, and queue
        let subscription;
        try {
            subscription = supabase
                .channel(`room:${roomId}`)
                .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` }, (payload) => {
                    if (payload.eventType === 'DELETE') {
                        setRoomState(null); // Room was deleted
                    } else {
                        setRoomState(payload.new);
                    }
                })
                .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${roomId}` }, async (payload) => {
                    const { data: profile } = await supabase
                        .from('profiles')
                        .select('email, username')
                        .eq('id', payload.new.user_id)
                        .maybeSingle();

                    setMessages(prev => [{
                        id: payload.new.id,
                        content: payload.new.content,
                        user_name: profile?.username || profile?.email?.split('@')[0] || 'Anonymous',
                        created_at: payload.new.created_at
                    }, ...prev]);
                })
                .on('postgres_changes', { event: '*', schema: 'public', table: 'room_members', filter: `room_id=eq.${roomId}` }, async () => {
                    // Re-fetch all members on any member change
                    const { data: membersData } = await supabase
                        .from('room_members')
                        .select('*')
                        .eq('room_id', roomId)
                        .order('joined_at', { ascending: true });

                    if (membersData) {
                        const userIds = [...new Set(membersData.map(m => m.user_id))];
                        const { data: profiles } = await supabase.from('profiles').select('id, username, email, avatar_url').in('id', userIds);
                        const pMap = (profiles || []).reduce((acc, p) => ({ ...acc, [p.id]: p }), {});
                        setMembers(membersData.map(m => ({ ...m, profiles: pMap[m.user_id] })));
                    }
                })
                .on('postgres_changes', { event: '*', schema: 'public', table: 'queue', filter: `room_id=eq.${roomId}` }, async () => {
                    // Re-fetch queue on any change
                    const { data: queueData } = await supabase
                        .from('queue')
                        .select('*')
                        .eq('room_id', roomId)
                        .eq('is_played', false)
                        .order('position', { ascending: true });

                    if (queueData) setQueue(queueData);
                })
                // Disabled postgres_changes for dj_requests and banned_users to avoid DB setup errors
                .subscribe();
        } catch (err) {
            console.error('Subscription error:', err);
        }

        return () => {
            if (subscription) subscription.unsubscribe();
            if (cleanupTimerRef.current) clearInterval(cleanupTimerRef.current);
        };
    }, [roomId]);

    // Join room as a member
    const joinRoom = useCallback(async () => {
        if (!roomId) return;
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Check if banned
        const { data: banData } = await supabase
            .from('banned_users')
            .select('id')
            .eq('room_id', roomId)
            .eq('user_id', user.id)
            .maybeSingle();

        if (banData) {
            console.error('User is banned from this room');
            setRoomState(null); // Force leave
            return;
        }

        // Check if anyone else is currently in the room
        const { data: currentMembers } = await supabase
            .from('room_members')
            .select('id')
            .eq('room_id', roomId);

        const roomIsEmpty = currentMembers && currentMembers.length === 0;
        const role = (isHost || roomIsEmpty) ? 'owner' : 'listener';

        const { error } = await supabase
            .from('room_members')
            .upsert({
                room_id: roomId,
                user_id: user.id,
                role,
            }, { onConflict: 'room_id,user_id' });

        if (error) console.error('Error joining room:', error);
        else setUserRole(role);

        // If the user is assuming ownership, update the room to reflect this
        if (role === 'owner') {
            const { error: hostUpdateError } = await supabase
                .from('rooms')
                .update({
                    host_id: user.id
                })
                .eq('id', roomId);
            if (hostUpdateError) console.error('Error updating host_id:', JSON.stringify(hostUpdateError, null, 2));
        }
    }, [roomId, isHost]);

    // Leave room
    const leaveRoom = useCallback(async () => {
        if (!roomId) return;
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Remove membership
        await supabase
            .from('room_members')
            .delete()
            .eq('room_id', roomId)
            .eq('user_id', user.id);

        // If the owner is leaving, delete the room
        if (isHost) {
            await supabase
                .from('rooms')
                .delete()
                .eq('id', roomId);
        }
    }, [roomId, isHost]);

    // Update room state (play/pause, seek, change song)
    const updateRoomState = useCallback(async (updates) => {
        if (!canControl) return;

        const { error } = await supabase
            .from('rooms')
            .update({
                ...updates,
                last_updated_at: new Date().toISOString(),
            })
            .eq('id', roomId);

        if (error) console.error('Error updating room state:', JSON.stringify(error, null, 2), 'Updates:', updates);
    }, [roomId, canControl]);

    // Set member role (owner only)
    const setMemberRole = useCallback(async (userId, role) => {
        if (userRole !== 'owner') return;

        const { error } = await supabase
            .from('room_members')
            .update({ role })
            .eq('room_id', roomId)
            .eq('user_id', userId);

        if (error) console.error('Error setting member role:', error);
    }, [roomId, userRole]);

    const requestDJ = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        await supabase.from('dj_requests').upsert({
            room_id: roomId,
            user_id: user.id,
            status: 'pending'
        });
    };

    const respondDJRequest = async (userId, isApproved) => {
        if (userRole !== 'owner') return;

        await supabase
            .from('dj_requests')
            .update({ status: isApproved ? 'approved' : 'declined' })
            .eq('room_id', roomId)
            .eq('user_id', userId)
            .eq('status', 'pending');

        if (isApproved) {
            await setMemberRole(userId, 'dj');
        }
    };

    const kickUser = async (userId, reason = 'No reason provided') => {
        if (userRole !== 'owner') return;

        await supabase.from('banned_users').insert({
            room_id: roomId,
            user_id: userId,
            reason
        });

        await supabase
            .from('room_members')
            .delete()
            .eq('room_id', roomId)
            .eq('user_id', userId);
    };

    // Add song to queue (DJs and owners)
    const addToQueue = useCallback(async (song) => {
        if (!canControl) return;

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Get next position
        const maxPos = queue.length > 0 ? Math.max(...queue.map(q => q.position)) : -1;

        const { error } = await supabase
            .from('queue')
            .insert({
                room_id: roomId,
                song_id: song.id,
                title: song.title,
                thumbnail: song.thumbnail,
                channel_title: song.channelTitle,
                added_by: user.id,
                position: maxPos + 1,
            });

        if (error) console.error('Error adding to queue:', error);
    }, [roomId, canControl, queue]);

    // Remove song from queue
    const removeFromQueue = useCallback(async (queueItemId) => {
        if (!canControl) return;

        const { error } = await supabase
            .from('queue')
            .delete()
            .eq('id', queueItemId);

        if (error) console.error('Error removing from queue:', error);
    }, [canControl]);

    // Play next from queue
    const playNext = useCallback(async () => {
        if (!canControl || queue.length === 0) return;

        const nextSong = queue[0];

        // Mark as played
        await supabase
            .from('queue')
            .update({ is_played: true })
            .eq('id', nextSong.id);

        // Update room to play this song
        await updateRoomState({
            current_song_id: nextSong.song_id,
            current_song_title: nextSong.title,
            current_song_thumbnail: nextSong.thumbnail,
            is_playing: true,
            last_seek_time: 0,
        });

        return nextSong;
    }, [canControl, queue, updateRoomState]);

    // Send message
    const sendMessage = useCallback(async (content) => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;
            const userId = user.id;

            // Auto moderation
            const badWords = ['fuck', 'bitch', 'shit', 'asshole', 'cunt', 'nigger', 'fag', 'slut', 'whore', 'kill yourself', 'kys'];
            const containsBadWord = badWords.some(word => content.toLowerCase().includes(word));

            if (containsBadWord) {
                // Self ban
                await supabase.from('banned_users').insert({
                    room_id: roomId,
                    user_id: userId,
                    reason: 'Automoderation: inappropriate language'
                });

                await supabase.from('room_members').delete()
                    .eq('room_id', roomId)
                    .eq('user_id', userId);

                webAlert("Banned", "You have been kicked out of the Jam for violating community guidelines.");
                /* Kick triggered locally for auto-moderator, state will flush from room */
                return;
            }

            const { data: profile } = await supabase
                .from('profiles')
                .select('id')
                .eq('id', userId)
                .maybeSingle();

            if (!profile) {
                const { data: userData } = await supabase.auth.getUser();
                if (userData?.user) {
                    await supabase.from('profiles').insert({
                        id: userId,
                        email: userData.user.email,
                        username: userData.user.email?.split('@')[0],
                        updated_at: new Date().toISOString()
                    });
                }
            }

            const { error } = await supabase
                .from('messages')
                .insert({
                    room_id: roomId,
                    user_id: userId,
                    content,
                });

            if (error) throw error;
        } catch (error) {
            console.error('Error sending message:', error);
        }
    }, [roomId]);

    return {
        roomState,
        messages,
        members,
        queue,
        djRequests,
        userRole,
        canControl,
        joinRoom,
        leaveRoom,
        updateRoomState,
        setMemberRole,
        requestDJ,
        respondDJRequest,
        kickUser,
        addToQueue,
        removeFromQueue,
        playNext,
        sendMessage,
    };
};
