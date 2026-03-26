import { useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabase';

export const useMatching = (songId) => {
    const [match, setMatch] = useState(null);
    const [matchingMode, setMatchingMode] = useState(null); // 'room', '1to1', 'group'
    const [preferences, setPreferences] = useState(null); // { gender: 'male', preference: 'female' }
    const [isSearching, setIsSearching] = useState(false);
    const [isTimeout, setIsTimeout] = useState(false);
    const [matchedMessages, setMatchedMessages] = useState([]);
    const channelRef = useRef(null);
    const timeoutRef = useRef(null);

    useEffect(() => {
        if (!songId || !matchingMode || matchingMode === 'room') return;

        const startMatching = async () => {
            setIsSearching(true);
            setIsTimeout(false);
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // Start 169s timeout
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
            timeoutRef.current = setTimeout(() => {
                setIsSearching(false);
                setIsTimeout(true);
            }, 169000);

            const { data: profile } = await supabase.from('profiles').select('genres').eq('id', user.id).maybeSingle();
            const myGenres = profile?.genres || [];

            const channel = supabase.channel(`matching:${songId}`, {
                config: { presence: { key: user.id } }
            });

            channelRef.current = channel;

            channel
                .on('presence', { event: 'sync' }, () => {
                    const state = channel.presenceState();
                    findMatch(user.id, state, myGenres);
                })
                .on('broadcast', { event: 'message' }, ({ payload }) => {
                    if (!payload || !payload.content) return;
                    setMatchedMessages(prev => [{
                        id: Date.now(),
                        content: payload.content,
                        user_name: payload.userName || 'Anonymous',
                        created_at: new Date().toISOString()
                    }, ...prev]);
                })
                .subscribe(async (status) => {
                    if (status === 'SUBSCRIBED') {
                        await channel.track({
                            user_id: user.id,
                            song_id: songId,
                            mode: matchingMode,
                            gender: preferences?.gender,
                            preference: preferences?.preference,
                            genres: myGenres,
                            userName: user.email?.split('@')[0] || 'Anonymous',
                            online_at: new Date().toISOString(),
                        });
                    }
                });
        };

        const findMatch = (myId, presenceState, myGenres = []) => {
            const users = Object.values(presenceState).flat();

            if (matchingMode === '1to1') {
                const candidate = users.find(u =>
                    u.user_id !== myId &&
                    u.mode === '1to1' &&
                    (preferences?.preference === 'Anyone' || !preferences?.preference || u.gender === preferences.preference) &&
                    (u.preference === 'Anyone' || !u.preference || u.preference === preferences?.gender)
                );

                if (candidate) {
                    setMatch(candidate);
                    setIsSearching(false);
                    setIsTimeout(false);
                    if (timeoutRef.current) clearTimeout(timeoutRef.current);
                } else {
                    setTimeout(() => {
                        const currentUsers = Object.values(channelRef.current?.presenceState() || {}).flat();
                        const stillExists = currentUsers.some(u => u.user_id === match?.user_id);
                        if (!stillExists) {
                            setMatch(null);
                            // Don't set isSearching to true if timeout reached
                        }
                    }, 5000);
                }
            } else if (matchingMode === 'group') {
                const candidateGroup = users.filter(u => {
                    if (u.mode !== 'group') return false;
                    if (u.user_id === myId) return true; // Always include self
                    const theirGenres = u.genres || [];
                    // Match if they have at least one genre in common, or if either user has no genres set
                    return myGenres.length === 0 || theirGenres.length === 0 || theirGenres.some(g => myGenres.includes(g));
                }).slice(0, 4);

                if (candidateGroup.length >= 2) {
                    setMatch({ id: `group-${songId}`, members: candidateGroup });
                    setIsSearching(false);
                    setIsTimeout(false);
                    if (timeoutRef.current) clearTimeout(timeoutRef.current);
                }
            }
        };

        startMatching();

        return () => {
            if (channelRef.current) {
                channelRef.current.unsubscribe();
            }
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, [songId, matchingMode, preferences]);


    const retryMatching = () => {
        setIsTimeout(false);
        setIsSearching(true);
        // Force re-run of effect
        const currentMode = matchingMode;
        setMatchingMode(null);
        setTimeout(() => setMatchingMode(currentMode), 10);
    };

    const sendMatchedMessage = async (content) => {
        if (!channelRef.current || !match) return;

        const { data: { user } } = await supabase.auth.getUser();

        // Broadcast message to the song-based channel
        channelRef.current.send({
            type: 'broadcast',
            event: 'message',
            payload: {
                content,
                userId: user.id,
                userName: user.email.split('@')[0]
            }
        });

        // Add to local state
        setMatchedMessages(prev => [{
            id: Date.now(),
            content,
            user_name: 'Me',
            created_at: new Date().toISOString()
        }, ...prev]);
    };

    return {
        match,
        isSearching,
        isTimeout,
        retryMatching,
        matchingMode,
        setMatchingMode,
        preferences,
        setPreferences,
        matchedMessages,
        sendMatchedMessage
    };
};
