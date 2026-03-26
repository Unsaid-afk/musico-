import React, { useState, useEffect, useMemo, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput, Modal, ActivityIndicator, ScrollView, Platform, Image, Animated, Easing } from 'react-native';
import { webAlert } from '../utils/alert';
import { Plus, Users, Music as MusicIcon, LogOut, Star, Check, Search, Disc, Radio, Sparkles, Headphones, Lock, Zap, Info } from 'lucide-react-native';
import { supabase } from '../lib/supabase';
import { useTheme } from '../theme/ThemeContext';
import { youtubeService } from '../services/youtube';

const GENRES = ['Pop', 'Rock', 'Hip Hop', 'Jazz', 'Classical', 'Electronic', 'Lofi', 'R&B', 'Country', 'Metal', 'Indie', 'K-Pop'];

const GENRE_EMOJIS = {
    'Pop': '🎤', 'Rock': '🎸', 'Hip Hop': '🎧', 'Jazz': '🎷',
    'Classical': '🎻', 'Electronic': '⚡', 'Lofi': '🌙', 'R&B': '💜',
    'Country': '🤠', 'Metal': '🤘', 'Indie': '🌿', 'K-Pop': '⭐'
};

const StarField = () => {
    if (Platform.OS !== 'web') return null;
    return (
        <View style={StyleSheet.absoluteFill}>
            {Array.from({ length: 40 }).map((_, i) => (
                <div
                    key={i}
                    className="star"
                    style={{
                        top: `${Math.random() * 100}%`,
                        left: `${Math.random() * 100}%`,
                        width: Math.random() * 3,
                        height: Math.random() * 3,
                        '--duration': `${2 + Math.random() * 4}s`,
                        opacity: 0.3 + Math.random() * 0.7
                    }}
                />
            ))}
        </View>
    );
};

const RoomOrb = ({ item, theme, styles, onJoinRoom, isDark, index }) => {
    const floatAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(floatAnim, {
                    toValue: 1,
                    duration: 3000 + (index * 400),
                    easing: Easing.inOut(Easing.sin),
                    useNativeDriver: Platform.OS !== 'web'
                }),
                Animated.timing(floatAnim, {
                    toValue: 0,
                    duration: 3000 + (index * 400),
                    easing: Easing.inOut(Easing.sin),
                    useNativeDriver: Platform.OS !== 'web'
                })
            ])
        ).start();
    }, []);

    const translateY = floatAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -15 - (index % 3) * 5]
    });

    const genreEmoji = item.genres?.[0] ? GENRE_EMOJIS[item.genres[0]] : '🎵';

    return (
        <Animated.View style={[styles.orbContainer, { transform: [{ translateY }] }]}>
            <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => onJoinRoom(item)}
                style={styles.orbButton}
            >
                <View style={[styles.orbInner, { borderColor: index % 2 === 0 ? theme.primary : theme.secondary }]}>
                    <Text style={styles.orbEmoji}>{genreEmoji}</Text>
                    <View style={styles.orbInfo}>
                        <Text style={styles.orbName} numberOfLines={1}>{item.name}</Text>
                        <View style={styles.orbMeta}>
                            <Users size={10} color={theme.textSecondary} />
                            <Text style={styles.orbOnline}>LIVE</Text>
                        </View>
                    </View>
                    {item.is_private && <Lock size={12} color={theme.textSecondary} style={styles.orbLock} />}
                </View>
            </TouchableOpacity>
        </Animated.View>
    );
};

export default function RoomBrowser({ onJoinRoom, onSoloPlay, onShowHowToUse }) {
    const { theme, isDark } = useTheme();
    const [rooms, setRooms] = useState([]);
    const [userProfile, setUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [newRoomName, setNewRoomName] = useState('');
    const [selectedGenres, setSelectedGenres] = useState([]);
    const [creating, setCreating] = useState(false);
    const [isPrivate, setIsPrivate] = useState(false);
    const [password, setPassword] = useState('');
    const [roomPasswordPrompt, setRoomPasswordPrompt] = useState(null);
    const [enteredPassword, setEnteredPassword] = useState('');

    const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);

    useEffect(() => {
        fetchProfileAndRooms();
        const subscription = supabase.channel('public:rooms').on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, fetchProfileAndRooms).subscribe();
        return () => subscription.unsubscribe();
    }, []);

    async function fetchProfileAndRooms() {
        setLoading(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            const userId = user?.id;

            if (userId) {
                const { data: profile } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
                setUserProfile(profile);
            }

            const { data: roomsData, error: roomsError } = await supabase.from('rooms')
                .select('id, name, host_id, current_song_id, current_song_title, current_song_thumbnail, is_playing, last_seek_time, last_updated_at, genres, is_private')
                .order('last_updated_at', { ascending: false });
            if (roomsError) {
                console.error('Galaxy Room Fetch Error:', JSON.stringify(roomsError, null, 2));
            }
            if (roomsData) setRooms(roomsData);
        } finally {
            setLoading(false);
        }
    }

    const handleRoomClick = (item) => {
        if (item.is_private) setRoomPasswordPrompt(item);
        else onJoinRoom(item);
    };

    const confirmJoinPrivate = async () => {
        if (!roomPasswordPrompt || !enteredPassword) return;

        try {
            setLoading(true);
            const { data: isValid, error } = await supabase.rpc('verify_room_password', {
                p_room_id: roomPasswordPrompt.id,
                p_password: enteredPassword
            });

            if (error || !isValid) {
                webAlert('Denied', 'Incorrect password');
                return;
            }

            onJoinRoom(roomPasswordPrompt);
            setRoomPasswordPrompt(null);
            setEnteredPassword('');
        } catch (e) {
            webAlert('Error', 'Failed to verify password');
        } finally {
            setLoading(false);
        }
    };

    const handleFindSquad = async () => {
        if (!userProfile?.genres?.length) {
            webAlert('No Vibe Set', 'Please update your profile with your favorite genres first to find your squad.');
            return;
        }

        setLoading(true);
        // Pick one of the user's genres randomly to match with
        const targetGenre = userProfile.genres[Math.floor(Math.random() * userProfile.genres.length)];

        // Search open rooms for squad related this genre
        const existingSquad = rooms.find(r => r.name.toLowerCase().includes('squad') && r.genres?.includes(targetGenre) && !r.is_private);

        if (existingSquad) {
            onJoinRoom(existingSquad);
        } else {
            // Create a new squad room
            const { data: { user } } = await supabase.auth.getUser();
            const { data, error } = await supabase.from('rooms').insert({
                name: `${targetGenre} Squad`,
                host_id: user.id,
                genres: [targetGenre],
                is_private: false
            }).select().maybeSingle();

            if (error) {
                webAlert('Matching Failed', error.message);
            } else if (data) {
                onJoinRoom(data);
            }
        }
        setLoading(false);
    };

    async function createRoom() {
        if (!newRoomName.trim()) return;
        setCreating(true);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data, error } = await supabase.from('rooms').insert({
            name: newRoomName,
            host_id: user.id,
            genres: selectedGenres,
            is_private: isPrivate,
            password: password
        }).select().maybeSingle();

        if (error) {
            console.error('Galaxy Room Create Error:', JSON.stringify(error, null, 2));
            webAlert('Launch Failed', error.message || 'Check your transmission signal.');
        }
        if (data) {
            setModalVisible(false);
            onJoinRoom(data);
        }
        setCreating(false);
    }

    return (
        <View style={styles.container}>
            {/* Background Atmosphere */}
            <View style={StyleSheet.absoluteFill}>
                <StarField />
                <View style={[styles.bgAura, { backgroundColor: theme.primary, top: '10%', left: '-10%' }]} />
                <View style={[styles.bgAura, { backgroundColor: theme.secondary, bottom: '10%', right: '-10%' }]} />
                <View style={[styles.bgAura, { backgroundColor: theme.tertiary || '#06B6D4', top: '40%', right: '5%' }]} />
            </View>

            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>The Galaxy</Text>
                    <Text style={styles.headerSubtitle}>Floating through {rooms.length} active vibes</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                    <TouchableOpacity onPress={onShowHowToUse} style={styles.logoutBtn}>
                        <Info size={20} color={theme.textSecondary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => supabase.auth.signOut()} style={styles.logoutBtn}>
                        <LogOut size={20} color={theme.textSecondary} />
                    </TouchableOpacity>
                </View>
            </View>

            {loading ? (
                <View style={styles.center}><ActivityIndicator color={theme.primary} size="large" /></View>
            ) : (
                <ScrollView contentContainerStyle={styles.orbGrid} showsVerticalScrollIndicator={false}>
                    {rooms.map((room, idx) => (
                        <RoomOrb
                            key={room.id}
                            item={room}
                            index={idx}
                            theme={theme}
                            styles={styles}
                            onJoinRoom={handleRoomClick}
                            isDark={isDark}
                        />
                    ))}
                    {rooms.length === 0 && (
                        <View style={styles.emptyContainer}>
                            <Sparkles size={48} color={theme.primary} />
                            <Text style={styles.emptyTitle}>Empty Space</Text>
                            <Text style={styles.emptyText}>Create the first ripple in the galaxy.</Text>
                        </View>
                    )}
                </ScrollView>
            )}

            <TouchableOpacity style={styles.fabSecondary} onPress={handleFindSquad}>
                <Users size={24} color="#FFF" />
            </TouchableOpacity>

            <TouchableOpacity style={[styles.fabSecondary, { right: 120 }]} onPress={onSoloPlay}>
                <Headphones size={24} color="#FFF" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.fabMain} onPress={() => setModalVisible(true)}>
                <Plus size={32} color="#FFF" />
            </TouchableOpacity>
            {/* Create Room Modal - Creative Version */}
            <Modal visible={modalVisible} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Initiate Vibe</Text>
                        <TextInput
                            style={styles.creativeInput}
                            placeholder="NAME YOUR REALM..."
                            placeholderTextColor="rgba(255,255,255,0.3)"
                            value={newRoomName}
                            onChangeText={setNewRoomName}
                            autoFocus
                        />
                        <ScrollView horizontal style={styles.genreScroll} showsHorizontalScrollIndicator={false}>
                            {GENRES.map(g => (
                                <TouchableOpacity
                                    key={g}
                                    onPress={() => setSelectedGenres(prev => prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g])}
                                    style={[styles.genreBubble, selectedGenres.includes(g) && styles.genreBubbleActive]}
                                >
                                    <Text style={styles.genreText}>{g}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>

                        <View style={styles.modalActions}>
                            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.modalBtnCancel}>
                                <Text style={styles.btnTextThin}>ABORT</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={createRoom} style={styles.modalBtnCreate}>
                                {creating ? <ActivityIndicator color="#FFF" /> : <Text style={styles.btnTextBold}>LAUNCH</Text>}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View >
    );
}

const createStyles = (theme, isDark) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0514',
    },
    bgAura: {
        position: 'absolute',
        width: 500,
        height: 500,
        borderRadius: 250,
        opacity: 0.1,
        ...(Platform.OS === 'web' ? { filter: 'blur(100px)' } : {}),
    },
    header: {
        padding: 32,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 32,
        fontWeight: '900',
        color: '#FFF',
        letterSpacing: -1,
    },
    headerSubtitle: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.4)',
        marginTop: 4,
    },
    logoutBtn: {
        padding: 12,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.05)',
    },
    orbGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        padding: 20,
        gap: 20,
    },
    orbContainer: {
        width: 160,
        height: 160,
    },
    orbButton: {
        flex: 1,
    },
    orbInner: {
        flex: 1,
        borderRadius: 80,
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderWidth: 1.5,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 10,
        ...(Platform.OS === 'web' ? {
            backdropFilter: 'blur(10px)',
            transition: 'all 0.4s ease',
        } : {}),
    },
    orbEmoji: {
        fontSize: 24,
        marginBottom: 8,
    },
    orbInfo: {
        alignItems: 'center',
    },
    orbName: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: '800',
        textAlign: 'center',
    },
    orbMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: 4,
    },
    orbOnline: {
        color: theme.primary,
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 1,
    },
    orbLock: {
        position: 'absolute',
        bottom: 20,
    },
    fabMain: {
        position: 'absolute',
        bottom: 40,
        right: 40,
        width: 70,
        height: 70,
        borderRadius: 35,
        backgroundColor: theme.primary,
        justifyContent: 'center',
        alignItems: 'center',
        ...(Platform.OS === 'web' ? { boxShadow: `0 10px 30px ${theme.primary}40` } : {}),
    },
    fabSecondary: {
        position: 'absolute',
        bottom: 45,
        right: 120,
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)'
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.9)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        width: '100%',
        maxWidth: 500,
        alignItems: 'center',
    },
    modalTitle: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 4,
        marginBottom: 20,
    },
    creativeInput: {
        width: '100%',
        fontSize: 32,
        fontWeight: '900',
        color: '#FFF',
        textAlign: 'center',
        marginBottom: 40,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.1)',
        paddingVertical: 10,
    },
    genreScroll: {
        flexGrow: 0,
        marginBottom: 40,
    },
    genreBubble: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        marginRight: 10,
    },
    genreBubbleActive: {
        backgroundColor: theme.primary,
        borderColor: theme.primary,
    },
    genreText: {
        color: '#FFF',
        fontWeight: '700',
    },
    modalActions: {
        flexDirection: 'row',
        gap: 20,
    },
    modalBtnCancel: {
        paddingHorizontal: 30,
        paddingVertical: 16,
    },
    modalBtnCreate: {
        backgroundColor: '#FFF',
        paddingHorizontal: 40,
        paddingVertical: 16,
        borderRadius: 30,
    },
    btnTextThin: {
        color: 'rgba(255,255,255,0.5)',
        fontWeight: '800',
        letterSpacing: 2,
    },
    btnTextBold: {
        color: '#000',
        fontWeight: '900',
        letterSpacing: 1,
    },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' }
});
