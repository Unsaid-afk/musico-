import React, { useState, useEffect, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, Dimensions, ActivityIndicator, Platform, Modal, Animated, Easing } from 'react-native';
import { webAlert } from '../utils/alert';
import {
    Play, Pause, SkipBack, SkipForward, MessageCircle, Video, Headphones,
    Repeat, Repeat1, Shuffle, Volume2, VolumeX, ListMusic, ChevronDown, Share2, X, Users, List, Music as MusicIcon, Disc
} from 'lucide-react-native';
import Slider from '@react-native-community/slider';
import { useTheme } from '../theme/ThemeContext';
import Player from '../components/Player';
import { lyricsService } from '../services/lyrics';
import { useJamSync } from '../hooks/useJamSync';
import { supabase } from '../lib/supabase';
import Chat from '../components/Chat';

const { width, height } = Dimensions.get('window');

const AnimatedQueueItem = ({ item, index, theme, isNext }) => {
    const slideAnim = useRef(new Animated.Value(-width)).current;
    const rotateAnim = useRef(new Animated.Value(-100)).current;
    const pulseAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Curve drop in
        Animated.parallel([
            Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
            Animated.spring(rotateAnim, { toValue: 0, tension: 40, friction: 10, useNativeDriver: true })
        ]).start();

        if (isNext) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 1, duration: 1500, useNativeDriver: false }),
                    Animated.timing(pulseAnim, { toValue: 0, duration: 1500, useNativeDriver: false })
                ])
            ).start();
        }
    }, [isNext]);

    const translateY = rotateAnim.interpolate({
        inputRange: [-100, 0],
        outputRange: [-50, 0] // curve arc
    });

    const rotate = rotateAnim.interpolate({
        inputRange: [-100, 0],
        outputRange: ['-30deg', '0deg']
    });

    return (
        <Animated.View style={{
            transform: [{ translateX: slideAnim }, { translateY }, { rotate }],
            marginBottom: 12,
            borderRadius: 16,
            backgroundColor: 'rgba(255,255,255,0.05)',
            borderWidth: 1,
            borderColor: isNext ? pulseAnim.interpolate({
                inputRange: [0, 1],
                outputRange: ['rgba(255,255,255,0.1)', theme.primary]
            }) : 'rgba(255,255,255,0.05)',
            ...(Platform.OS === 'web' && isNext ? {
                boxShadow: pulseAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0 0 0 rgba(0,0,0,0)', `0 0 20px ${theme.primaryGlow || 'rgba(187,134,252,0.4)'}`]
                })
            } : {})
        }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, gap: 16 }}>
                <Image source={{ uri: item.thumbnail }} style={{ width: 60, height: 60, borderRadius: 30 }} />
                <View style={{ flex: 1 }}>
                    <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '700' }} numberOfLines={1}>{item.title}</Text>
                    <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, marginTop: 4 }}>Added by {item.added_by?.substring(0, 8) || 'User'}</Text>
                </View>
                {isNext && <Disc size={20} color={theme.primary} />}
            </View>
        </Animated.View>
    );
};

const NowPlaying = ({ song, roomId, isHost, isSoloMode, onSkip, onBack, onToggleChat, showChat, onLeaveRoom }) => {
    const { theme, isDark } = useTheme();
    const { roomState, updateRoomState, messages, sendMessage, queue, members, canControl, playNext, userRole } = useJamSync(roomId, !isSoloMode && isHost);

    const [localIsPlaying, setLocalIsPlaying] = useState(true);
    const [lyrics, setLyrics] = useState([]);
    const [currentLyricIndex, setCurrentLyricIndex] = useState(0);
    const [localSeekTo, setLocalSeekTo] = useState(undefined);
    const [viewMode, setViewMode] = useState('creative'); // creative, video, lyrics
    const [showQueue, setShowQueue] = useState(false);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [volume, setVolume] = useState(100);

    // Animations
    const rotateAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.loop(
            Animated.timing(rotateAnim, {
                toValue: 1,
                duration: 15000,
                easing: Easing.linear,
                useNativeDriver: Platform.OS !== 'web'
            })
        ).start();
    }, []);

    useEffect(() => {
        if (song) {
            lyricsService.getLyrics(song.title, song.channelTitle)
                .then(data => {
                    if (data && data.syncedLyrics) {
                        setLyrics(lyricsService.parseLRC(data.syncedLyrics));
                    } else {
                        setLyrics([{ time: 0, text: 'The lyrics are in the vibration...' }]);
                    }
                });
        }
    }, [song]);

    const isCurrentlyPlaying = isSoloMode ? localIsPlaying : roomState?.is_playing;
    const currentVideoId = isSoloMode ? song?.id : roomState?.current_song_id;
    const playingSong = song || { id: currentVideoId, title: roomState?.current_song_title || 'Loading...', thumbnail: roomState?.current_song_thumbnail || '' };

    const handleProgress = (progress) => {
        if (!progress || typeof progress.currentTime !== 'number') return;
        const time = progress.currentTime;
        if (time < 0 || time > 86400) return; // Ignore crazy timestamps > 24h
        setCurrentTime(time);
        if (lyrics.length > 0) {
            const index = lyrics.findIndex((l, i) => l.time <= time && (!lyrics[i + 1] || lyrics[i + 1].time > time));
            if (index !== -1) setCurrentLyricIndex(index);
        }
    };

    const rotation = rotateAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '360deg']
    });

    const formatTime = (s) => {
        if (!s || isNaN(s) || s < 0 || s > 86400) return "0:00";
        return `${Math.floor(s / 60)}:${(Math.floor(s % 60)).toString().padStart(2, '0')}`;
    };

    return (
        <View style={styles.container}>
            {/* The Visual Sanctuary Background */}
            <View style={StyleSheet.absoluteFill}>
                <Image source={{ uri: playingSong.thumbnail }} style={styles.absBlurBg} blurRadius={100} />
                <View style={[styles.bgOverlay, { backgroundColor: isDark ? 'rgba(10,5,15,0.8)' : 'rgba(255,255,255,0.8)' }]} />
            </View>

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={onBack} style={styles.headerBtn}>
                    <ChevronDown size={28} color={theme.text} />
                </TouchableOpacity>
                <View style={styles.headerTitleArea}>
                    <Text style={styles.headerSubtitle}>{isSoloMode ? 'PERSONAL JAM' : 'SQUAD SYNC'}</Text>
                    <Text style={styles.headerMainTitle} numberOfLines={1}>{playingSong.title}</Text>
                </View>
                <TouchableOpacity onPress={onToggleChat} style={styles.headerBtn}>
                    <MessageCircle size={24} color={showChat ? theme.primary : theme.text} />
                </TouchableOpacity>
            </View>

            {/* Main Creative Area */}
            <View style={styles.creativeSection}>
                {viewMode === 'creative' && (
                    <View style={styles.vibrationCenter}>
                        <Animated.View style={[styles.vinylOuter, { transform: [{ rotate: rotation }] }]}>
                            <Image source={{ uri: playingSong.thumbnail }} style={styles.vinylImage} />
                            <View style={styles.vinylHole} />
                        </Animated.View>

                        {/* Dynamic Aura Ring */}
                        <View style={[styles.auraRing, { borderColor: theme.primary }]} />
                        <View style={[styles.auraRing, styles.auraRing2, { borderColor: theme.secondary }]} />

                        {/* Floating Lyric Hint */}
                        <View style={styles.floatingLyricContainer}>
                            <Text style={styles.activeLyricMain}>{lyrics[currentLyricIndex]?.text}</Text>
                        </View>
                    </View>
                )}

                {viewMode === 'video' && (
                    <View style={styles.videoWrapper}>
                        <Player
                            videoId={currentVideoId}
                            play={isCurrentlyPlaying}
                            seekTo={localSeekTo}
                            volume={volume}
                            onProgress={handleProgress}
                            onDuration={setDuration}
                        />
                    </View>
                )}

                {viewMode === 'lyrics' && (
                    <ScrollView contentContainerStyle={styles.lyricsFullList} showsVerticalScrollIndicator={false}>
                        {lyrics.map((l, i) => (
                            <Text key={i} style={[styles.lyricItem, i === currentLyricIndex && styles.lyricItemActive]}>
                                {l.text}
                            </Text>
                        ))}
                    </ScrollView>
                )}
            </View>

            {/* Floating Player Controls */}
            <View style={styles.bottomControls}>
                <View style={styles.progressArea}>
                    <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
                    <Slider
                        style={styles.slider}
                        minimumValue={0}
                        maximumValue={duration > 0 ? duration : 100}
                        value={currentTime && duration > 0 ? Math.min(currentTime, duration) : 0}
                        minimumTrackTintColor={theme.primary}
                        maximumTrackTintColor="rgba(255,255,255,0.1)"
                        thumbTintColor={theme.primary}
                        onSlidingComplete={val => {
                            if (isSoloMode || canControl) {
                                setLocalSeekTo(val);
                                if (!isSoloMode) updateRoomState({ last_seek_time: val });
                            }
                        }}
                    />
                    <Text style={styles.timeText}>{formatTime(duration)}</Text>
                </View>

                <View style={styles.mainActionRow}>
                    <TouchableOpacity onPress={onSkip} style={styles.subCtrl}><SkipBack size={24} color={theme.text} /></TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => isSoloMode ? setLocalIsPlaying(!localIsPlaying) : updateRoomState({ is_playing: !roomState.is_playing })}
                        style={[styles.playPauseBtn, { backgroundColor: theme.primary }]}
                    >
                        {isCurrentlyPlaying ? <Pause size={32} color="#FFF" /> : <Play size={32} color="#FFF" fill="#FFF" />}
                    </TouchableOpacity>

                    <TouchableOpacity onPress={onSkip} style={styles.subCtrl}><SkipForward size={24} color={theme.text} /></TouchableOpacity>
                </View>

                {/* Aesthetic Mode Switcher */}
                <View style={styles.modeTabs}>
                    {[
                        { id: 'creative', icon: Disc, label: 'Aura' },
                        { id: 'video', icon: Video, label: 'Video' },
                        { id: 'lyrics', icon: ListMusic, label: 'Lyrics' }
                    ].map(tab => (
                        <TouchableOpacity
                            key={tab.id}
                            onPress={() => setViewMode(tab.id)}
                            style={[styles.tabItem, viewMode === tab.id && styles.tabItemActive]}
                        >
                            <tab.icon size={18} color={viewMode === tab.id ? '#FFF' : 'rgba(255,255,255,0.4)'} />
                            {viewMode === tab.id && <Text style={styles.tabLabel}>{tab.label}</Text>}
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {/* Hidden Player Engine */}
            {viewMode !== 'video' && (
                <View style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}>
                    <Player
                        videoId={currentVideoId}
                        play={isCurrentlyPlaying}
                        seekTo={localSeekTo}
                        volume={volume}
                        onProgress={handleProgress}
                        onDuration={setDuration}
                        isAudioOnly={true}
                    />
                </View>
            )}

            {showChat && !isSoloMode && (
                <View style={[StyleSheet.absoluteFill, { zIndex: 1000, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }]}>
                    <Chat
                        messages={messages}
                        songId={currentVideoId}
                        onSendMessage={(content) => sendMessage(content)}
                        onClose={onToggleChat}
                        currentTime={currentTime}
                        duration={duration}
                        onViewQueue={() => setShowQueue(true)}
                        onViewMembers={() => webAlert("Members", "Coming soon")}
                    />
                </View>
            )}
            {showQueue && !isSoloMode && (
                <View style={[StyleSheet.absoluteFill, { zIndex: 1100, backgroundColor: 'rgba(0,0,0,0.85)', padding: 24, paddingTop: 60 }]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                        <Text style={{ color: '#FFF', fontSize: 24, fontWeight: '800' }}>Up Next</Text>
                        <TouchableOpacity onPress={() => setShowQueue(false)} style={{ padding: 8, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20 }}>
                            <X size={24} color="#FFF" />
                        </TouchableOpacity>
                    </View>
                    <ScrollView showsVerticalScrollIndicator={false}>
                        {queue.map((item, i) => (
                            <AnimatedQueueItem key={item.id || i} item={item} index={i} theme={theme} isNext={i === 0} />
                        ))}
                        {queue.length === 0 && (
                            <Text style={{ color: 'rgba(255,255,255,0.5)', textAlign: 'center', marginTop: 40 }}>The queue is empty. Add songs from search!</Text>
                        )}
                    </ScrollView>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    absBlurBg: {
        ...StyleSheet.absoluteFillObject,
        width: width,
        height: height,
    },
    bgOverlay: {
        ...StyleSheet.absoluteFillObject,
    },
    header: {
        height: 100,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingTop: 40,
    },
    headerBtn: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(255,255,255,0.05)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitleArea: {
        alignItems: 'center',
        flex: 1,
    },
    headerSubtitle: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 2,
    },
    headerMainTitle: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '700',
        marginTop: 2,
    },
    creativeSection: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    vibrationCenter: {
        width: width,
        height: width,
        justifyContent: 'center',
        alignItems: 'center',
    },
    vinylOuter: {
        width: 280,
        height: 280,
        borderRadius: 140,
        padding: 5,
        backgroundColor: '#111',
        ...(Platform.OS === 'web' ? {
            boxShadow: '0 20px 60px rgba(0,0,0,0.5), inset 0 0 20px rgba(255,255,255,0.1)'
        } : {}),
    },
    vinylImage: {
        flex: 1,
        borderRadius: 140,
    },
    vinylHole: {
        position: 'absolute',
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#000',
        alignSelf: 'center',
        top: '50%',
        marginTop: -6,
    },
    auraRing: {
        position: 'absolute',
        width: 320,
        height: 320,
        borderRadius: 160,
        borderWidth: 2,
        opacity: 0.3,
        ...(Platform.OS === 'web' ? { className: 'orb-liquid' } : {}),
    },
    auraRing2: {
        width: 360,
        height: 360,
        borderRadius: 180,
    },
    floatingLyricContainer: {
        position: 'absolute',
        bottom: -height * 0.1,
        paddingHorizontal: 30,
    },
    activeLyricMain: {
        color: '#FFF',
        fontSize: 24,
        fontWeight: '800',
        textAlign: 'center',
        lineHeight: 32,
        textShadow: '0 2px 10px rgba(0,0,0,0.5)',
    },
    videoWrapper: {
        width: width * 0.9,
        aspectRatio: 16 / 9,
        borderRadius: 24,
        overflow: 'hidden',
        backgroundColor: '#000',
    },
    lyricsFullList: {
        padding: 40,
        alignItems: 'center',
    },
    lyricItem: {
        color: 'rgba(255,255,255,0.3)',
        fontSize: 24,
        fontWeight: '700',
        marginVertical: 12,
        textAlign: 'center',
    },
    lyricItemActive: {
        color: '#FFF',
        fontSize: 32,
        fontWeight: '900',
    },
    bottomControls: {
        padding: 32,
        backgroundColor: 'rgba(0,0,0,0.3)',
        borderTopLeftRadius: 40,
        borderTopRightRadius: 40,
        paddingBottom: Platform.OS === 'ios' ? 40 : 32,
    },
    progressArea: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 24,
    },
    slider: {
        flex: 1,
        height: 40,
    },
    timeText: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 12,
        fontWeight: '600',
        width: 40,
    },
    mainActionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 40,
        marginBottom: 32,
    },
    playPauseBtn: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        ...(Platform.OS === 'web' ? { boxShadow: '0 10px 30px rgba(157, 37, 244, 0.4)' } : {}),
    },
    subCtrl: {
        opacity: 0.6,
    },
    modeTabs: {
        flexDirection: 'row',
        backgroundColor: 'rgba(255,255,255,0.05)',
        padding: 8,
        borderRadius: 20,
        justifyContent: 'space-around',
    },
    tabItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 14,
    },
    tabItemActive: {
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    tabLabel: {
        color: '#FFF',
        fontSize: 12,
        fontWeight: '800',
    }
});

export default NowPlaying;
