import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, Animated, Easing, ScrollView, ActivityIndicator } from 'react-native';
import { Send, Smile, X, Users, Heart, LayoutGrid, Music2, ArrowLeft, Clock, RefreshCw, Mic, Zap, Sparkles, ChevronDown, List } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useMatching } from '../hooks/useMatching';

// Extended stickers with categories
const STICKER_CATEGORIES = [
    {
        name: 'Vibes', icon: '✨',
        stickers: [
            { id: 'musico_fire', emoji: '🔥', label: 'Fire' },
            { id: 'musico_vibes', emoji: '✨', label: 'Vibes' },
            { id: 'musico_cool', emoji: '😎', label: 'Cool' },
            { id: 'musico_party', emoji: '🎉', label: 'Party' },
            { id: 'musico_100', emoji: '💯', label: 'Perfect' },
            { id: 'musico_lit', emoji: '⚡', label: 'Lit' },
        ]
    },
    {
        name: 'Music', icon: '🎵',
        stickers: [
            { id: 'musico_rock', emoji: '🤘', label: 'Rock' },
            { id: 'musico_dance', emoji: '💃', label: 'Dance' },
            { id: 'musico_headphones', emoji: '🎧', label: 'Vibing' },
            { id: 'musico_mic', emoji: '🎤', label: 'Sing' },
            { id: 'musico_guitar', emoji: '🎸', label: 'Guitar' },
            { id: 'musico_drum', emoji: '🥁', label: 'Drums' },
        ]
    },
    {
        name: 'Love', icon: '💜',
        stickers: [
            { id: 'musico_heart', emoji: '❤️', label: 'Love' },
            { id: 'musico_star', emoji: '⭐', label: 'Star' },
            { id: 'musico_kiss', emoji: '😘', label: 'Kiss' },
            { id: 'musico_hug', emoji: '🤗', label: 'Hug' },
            { id: 'musico_sparkle_heart', emoji: '💖', label: 'Sparkle' },
            { id: 'musico_eyes', emoji: '👀', label: 'Eyes' },
        ]
    },
];

const ALL_STICKERS = STICKER_CATEGORIES.flatMap(c => c.stickers);

// Quick reactions for messages
const QUICK_REACTIONS = ['🔥', '❤️', '😂', '👏', '✨', '💯'];

// Theme configs for each chat mode
const CHAT_THEMES = {
    room: {
        gradient: ['#A855F7', '#6366F1'],
        icon: '🌐',
        accentBg: 'rgba(168, 85, 247, 0.08)',
        accentBorder: 'rgba(168, 85, 247, 0.15)',
        label: 'Global Party',
        tagline: 'Everyone vibing together',
    },
    '1to1': {
        gradient: ['#EC4899', '#F43F5E'],
        icon: '💖',
        accentBg: 'rgba(236, 72, 153, 0.08)',
        accentBorder: 'rgba(236, 72, 153, 0.15)',
        label: 'Soulmate',
        tagline: 'Your musical connection',
    },
    group: {
        gradient: ['#06B6D4', '#3B82F6'],
        icon: '👥',
        accentBg: 'rgba(6, 182, 212, 0.08)',
        accentBorder: 'rgba(6, 182, 212, 0.15)',
        label: 'The Squad',
        tagline: 'Vibing with your crew',
    },
};

// Animated sound wave bars for the searching state
const SoundWave = ({ color, count = 5 }) => {
    const anims = useRef(Array.from({ length: count }, () => new Animated.Value(0.3))).current;

    useEffect(() => {
        const animations = anims.map((anim, i) =>
            Animated.loop(
                Animated.sequence([
                    Animated.timing(anim, {
                        toValue: 1,
                        duration: 400 + i * 100,
                        delay: i * 80,
                        easing: Easing.inOut(Easing.sin),
                        useNativeDriver: Platform.OS !== 'web',
                    }),
                    Animated.timing(anim, {
                        toValue: 0.3,
                        duration: 400 + i * 100,
                        easing: Easing.inOut(Easing.sin),
                        useNativeDriver: Platform.OS !== 'web',
                    }),
                ])
            )
        );
        animations.forEach(a => a.start());
        return () => animations.forEach(a => a.stop());
    }, []);

    return (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 40, gap: 4 }}>
            {anims.map((anim, i) => (
                <Animated.View
                    key={i}
                    style={{
                        width: 5,
                        borderRadius: 3,
                        backgroundColor: color,
                        transform: [{ scaleY: anim }],
                        height: 40,
                    }}
                />
            ))}
        </View>
    );
};

// Typing indicator dots
const TypingDots = ({ color }) => {
    const dots = useRef([new Animated.Value(0), new Animated.Value(0), new Animated.Value(0)]).current;

    useEffect(() => {
        const anims = dots.map((dot, i) =>
            Animated.loop(
                Animated.sequence([
                    Animated.delay(i * 200),
                    Animated.timing(dot, { toValue: 1, duration: 400, useNativeDriver: Platform.OS !== 'web' }),
                    Animated.timing(dot, { toValue: 0, duration: 400, useNativeDriver: Platform.OS !== 'web' }),
                ])
            )
        );
        anims.forEach(a => a.start());
        return () => anims.forEach(a => a.stop());
    }, []);

    return (
        <View style={{ flexDirection: 'row', gap: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
            {dots.map((dot, i) => (
                <Animated.View key={i} style={{
                    width: 6, height: 6, borderRadius: 3, backgroundColor: color,
                    opacity: dot.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }),
                    transform: [{ translateY: dot.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }],
                }} />
            ))}
        </View>
    );
};

// Animated message component for smooth entrance
const AnimatedMessage = ({ children, index }) => {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: Platform.OS !== 'web' }),
            Animated.spring(slideAnim, { toValue: 0, tension: 80, friction: 10, useNativeDriver: Platform.OS !== 'web' }),
        ]).start();
    }, []);

    return (
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
            {children}
        </Animated.View>
    );
};

const Chat = ({ messages: roomMessages, onSendMessage, onClose, songId, currentTime, duration, nextSong, onViewQueue, onViewMembers }) => {
    const { theme, isDark } = useTheme();
    const [inputText, setInputText] = useState('');
    const [showStickers, setShowStickers] = useState(false);
    const [stickerCategory, setStickerCategory] = useState(0);
    const stickerAnim = useRef(new Animated.Value(0)).current;
    const [showWarning, setShowWarning] = useState(false);
    const [reactions, setReactions] = useState({}); // { messageId: ['🔥', '❤️'] }
    const [showReactionPicker, setShowReactionPicker] = useState(null); // messageId or null
    const inputRef = useRef(null);

    const [flowStep, setFlowStep] = useState('select');
    const {
        match, isSearching, isTimeout, retryMatching, matchingMode, setMatchingMode,
        preferences, setPreferences, matchedMessages, sendMatchedMessage
    } = useMatching(songId);

    const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
    const chatTheme = CHAT_THEMES[matchingMode] || CHAT_THEMES.room;

    useEffect(() => {
        if (matchingMode && matchingMode !== 'room' && duration > 0 && (duration - currentTime) < 10) {
            setShowWarning(true);
        } else {
            setShowWarning(false);
        }
    }, [currentTime, duration, matchingMode]);

    const toggleStickers = () => {
        const toValue = showStickers ? 0 : 1;
        setShowStickers(!showStickers);
        Animated.spring(stickerAnim, {
            toValue,
            useNativeDriver: Platform.OS !== 'web',
            tension: 65,
            friction: 8
        }).start();
    };

    const handleSend = useCallback((messageOverride) => {
        const text = (typeof messageOverride === 'string' && messageOverride) ? messageOverride : inputText.trim();
        if (!text) return;

        if (matchingMode === 'room') {
            onSendMessage(text);
        } else {
            sendMatchedMessage(text);
        }

        setInputText('');
        if (showStickers) toggleStickers();
    }, [inputText, matchingMode, showStickers, onSendMessage, sendMatchedMessage]);

    const handleReaction = (messageId, emoji) => {
        setReactions(prev => {
            const existing = prev[messageId] || [];
            if (existing.includes(emoji)) {
                return { ...prev, [messageId]: existing.filter(e => e !== emoji) };
            }
            return { ...prev, [messageId]: [...existing, emoji] };
        });
        setShowReactionPicker(null);
    };

    const handleSelectOption = (mode) => {
        if (mode === 'room') {
            setMatchingMode('room');
            setFlowStep('active');
        } else if (mode === '1to1') {
            setMatchingMode('1to1');
            setFlowStep('gender');
        } else {
            setMatchingMode('group');
            setFlowStep('active');
        }
    };

    const activeMessages = matchingMode === 'room' ? roomMessages : matchedMessages;

    const formatTimestamp = (dateStr) => {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        const now = new Date();
        const diff = (now - d) / 1000;
        if (diff < 60) return 'now';
        if (diff < 3600) return `${Math.floor(diff / 60)}m`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
        return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    };

    const renderMessage = ({ item, index }) => {
        const isSticker = item.content?.startsWith('[sticker:');
        const stickerEmoji = isSticker ? ALL_STICKERS.find(s => `[sticker:${s.id}]` === item.content)?.emoji : null;
        const isMe = item.user_name === 'Me';
        const messageReactions = reactions[item.id] || [];
        const isReactionOpen = showReactionPicker === item.id;

        return (
            <AnimatedMessage index={index}>
                <TouchableOpacity
                    activeOpacity={0.9}
                    onLongPress={() => setShowReactionPicker(isReactionOpen ? null : item.id)}
                    delayLongPress={300}
                >
                    <View style={[styles.messageWrapper, isMe && styles.myMessageWrapper]}>
                        {!isMe && (
                            <View style={[styles.avatarCircle, {
                                ...(Platform.OS === 'web' ? {
                                    backgroundImage: `linear-gradient(135deg, ${chatTheme.gradient[0]}88, ${chatTheme.gradient[1]}88)`,
                                } : {
                                    backgroundColor: chatTheme.accentBorder,
                                }),
                            }]}>
                                <Text style={styles.avatarText}>{item.user_name?.[0]?.toUpperCase() || 'A'}</Text>
                            </View>
                        )}
                        <View style={[styles.messageContent, isMe && styles.myMessageContent]}>
                            <View style={styles.messageMetaRow}>
                                <Text style={[styles.userName, isMe && styles.myUserName]}>
                                    {isMe ? 'You' : item.user_name || 'Anonymous'}
                                </Text>
                                <Text style={styles.timestamp}>{formatTimestamp(item.created_at)}</Text>
                            </View>
                            {isSticker ? (
                                <View style={styles.stickerBubble}>
                                    <Text style={styles.stickerMessage}>{stickerEmoji || '❓'}</Text>
                                </View>
                            ) : (
                                <View style={[styles.bubble, isMe && styles.myBubble]}>
                                    <Text style={[styles.messageText, isMe && styles.myMessageText]}>{item.content}</Text>
                                </View>
                            )}

                            {/* Reactions display */}
                            {messageReactions.length > 0 && (
                                <View style={styles.reactionsContainer}>
                                    {messageReactions.map((emoji, i) => (
                                        <TouchableOpacity
                                            key={i}
                                            style={styles.reactionBubble}
                                            onPress={() => handleReaction(item.id, emoji)}
                                        >
                                            <Text style={styles.reactionEmoji}>{emoji}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            )}
                        </View>
                        {isMe && (
                            <View style={[styles.avatarCircle, styles.myAvatar]}>
                                <Text style={styles.avatarText}>{item.user_name?.[0]?.toUpperCase() || 'Y'}</Text>
                            </View>
                        )}
                    </View>

                    {/* Quick reaction picker */}
                    {isReactionOpen && (
                        <View style={[styles.reactionPicker, isMe && styles.reactionPickerRight]}>
                            {QUICK_REACTIONS.map(emoji => (
                                <TouchableOpacity
                                    key={emoji}
                                    style={styles.reactionOption}
                                    onPress={() => handleReaction(item.id, emoji)}
                                    activeOpacity={0.7}
                                >
                                    <Text style={styles.reactionOptionEmoji}>{emoji}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                </TouchableOpacity>
            </AnimatedMessage>
        );
    };

    // --- Selection Screen ---
    const renderSelection = () => (
        <View style={styles.stepContainer}>
            <View style={styles.stepHeader}>
                <View style={styles.stepEmojiCircle}>
                    <Text style={styles.stepEmoji}>🎵</Text>
                </View>
                <Text style={styles.stepTitle}>Choose your Vibe</Text>
                <Text style={styles.stepSubtitle}>How do you want to connect?</Text>
            </View>

            {[
                { mode: 'room', icon: Users, label: 'Global Party', desc: 'Chat with everyone in the room', emoji: '🌐', gradient: ['#A855F7', '#6366F1'] },
                { mode: '1to1', icon: Heart, label: 'Soulmate Search', desc: 'Intimate 1-on-1 song matching', emoji: '💖', gradient: ['#EC4899', '#F43F5E'] },
                { mode: 'group', icon: LayoutGrid, label: 'The Squad', desc: 'Vibe with a group of 4', emoji: '👥', gradient: ['#06B6D4', '#3B82F6'] },
            ].map(opt => (
                <TouchableOpacity key={opt.mode} style={styles.optionCard} onPress={() => handleSelectOption(opt.mode)} activeOpacity={0.8}>
                    <View style={[styles.optionIcon, {
                        ...(Platform.OS === 'web' ? {
                            backgroundImage: `linear-gradient(135deg, ${opt.gradient[0]}, ${opt.gradient[1]})`,
                            boxShadow: `0 4px 14px ${opt.gradient[0]}40`,
                        } : { backgroundColor: opt.gradient[0] }),
                    }]}>
                        <opt.icon size={22} color="#FFF" />
                    </View>
                    <View style={styles.optionInfo}>
                        <Text style={styles.optionTitle}>{opt.label}</Text>
                        <Text style={styles.optionDesc}>{opt.desc}</Text>
                    </View>
                    <View style={styles.optionArrowCircle}>
                        <Text style={styles.optionArrow}>→</Text>
                    </View>
                </TouchableOpacity>
            ))}
        </View>
    );

    // --- Gender Selection ---
    const renderGenderSelection = () => (
        <View style={styles.stepContainer}>
            <TouchableOpacity onPress={() => setFlowStep('select')} style={styles.backBtn}>
                <ArrowLeft size={20} color={theme.textSecondary} />
                <Text style={styles.backBtnText}>Back</Text>
            </TouchableOpacity>

            <View style={styles.genderSection}>
                <Text style={styles.genderLabel}>I am</Text>
                <View style={styles.genderRow}>
                    {[
                        { val: 'Male', emoji: '👨' },
                        { val: 'Female', emoji: '👩' },
                        { val: 'Other', emoji: '🧑' },
                    ].map(g => (
                        <TouchableOpacity
                            key={g.val}
                            style={[styles.genderPill, preferences?.gender === g.val && styles.activePill]}
                            onPress={() => setPreferences({ ...preferences, gender: g.val })}
                        >
                            <Text style={styles.genderEmojiText}>{g.emoji}</Text>
                            <Text style={[styles.genderText, preferences?.gender === g.val && styles.activePillText]}>{g.val}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            <View style={styles.genderSection}>
                <Text style={styles.genderLabel}>Looking for</Text>
                <View style={styles.genderRow}>
                    {[
                        { val: 'Male', emoji: '👨' },
                        { val: 'Female', emoji: '👩' },
                        { val: 'Anyone', emoji: '🌈' },
                    ].map(g => (
                        <TouchableOpacity
                            key={g.val}
                            style={[styles.genderPill, preferences?.preference === g.val && styles.activePill]}
                            onPress={() => setPreferences({ ...preferences, preference: g.val })}
                        >
                            <Text style={styles.genderEmojiText}>{g.emoji}</Text>
                            <Text style={[styles.genderText, preferences?.preference === g.val && styles.activePillText]}>{g.val}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            <TouchableOpacity
                style={[styles.startBtn, !preferences?.gender && styles.disabledBtn]}
                onPress={() => setFlowStep('active')}
                disabled={!preferences?.gender}
                activeOpacity={0.85}
            >
                <Sparkles size={18} color="#FFF" />
                <Text style={styles.startBtnText}>Start Matching</Text>
            </TouchableOpacity>
        </View>
    );

    const chatPulseAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (activeMessages?.length > 0) {
            chatPulseAnim.setValue(0);
            Animated.sequence([
                Animated.timing(chatPulseAnim, { toValue: 1, duration: 150, useNativeDriver: false }),
                Animated.timing(chatPulseAnim, { toValue: 0, duration: 350, useNativeDriver: false })
            ]).start();
        }
    }, [activeMessages]);

    useEffect(() => {
        if (flowStep === 'active' && !isSearching && match) {
            // Matched!
        }
    }, [flowStep, isSearching, match]);

    const stickerTranslateY = stickerAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [300, 0]
    });

    const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

    // --- Selection Screen ---
    if (flowStep === 'select') return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <Text style={styles.headerEmoji}>🎵</Text>
                    <View>
                        <Text style={styles.headerTitle}>Musico Chat</Text>
                        <Text style={styles.headerSubtitle}>Choose your vibe</Text>
                    </View>
                </View>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}><X size={20} color={theme.textSecondary} /></TouchableOpacity>
            </View>
            {renderSelection()}
        </View>
    );

    // --- Gender Screen ---
    if (flowStep === 'gender') return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <Text style={styles.headerEmoji}>{chatTheme.icon}</Text>
                    <View>
                        <Text style={styles.headerTitle}>Personalize</Text>
                        <Text style={styles.headerSubtitle}>Find your match</Text>
                    </View>
                </View>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}><X size={20} color={theme.textSecondary} /></TouchableOpacity>
            </View>
            {renderGenderSelection()}
        </View>
    );

    // --- Active Chat ---
    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1, justifyContent: 'flex-end', height: 540 }}
        >
            <Animated.View style={[styles.container, {
                transform: [{
                    translateX: chatPulseAnim.interpolate({
                        inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1],
                        outputRange: [0, -3, 3, -3, 3, 0]
                    })
                }],
                backgroundColor: chatPulseAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [isDark ? 'rgba(10, 10, 15, 0.98)' : 'rgba(250, 251, 255, 0.98)', theme.primaryGlow || 'rgba(187,134,252,0.15)']
                }),
                ...(Platform.OS === 'web' ? {
                    boxShadow: chatPulseAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [
                            isDark ? '0 -16px 48px rgba(0,0,0,0.5)' : '0 -16px 48px rgba(0,0,0,0.08)',
                            '0 -16px 80px rgba(187,134,252,0.6)'
                        ]
                    })
                } : {})
            }]}>
                {/* Theme-colored progress bar */}
                <View style={[styles.progressBorder, {
                    width: `${progressPercent}%`,
                    ...(Platform.OS === 'web' ? {
                        backgroundImage: `linear-gradient(90deg, ${chatTheme.gradient[0]}, ${chatTheme.gradient[1]})`,
                        boxShadow: `0 0 12px ${chatTheme.gradient[0]}88`,
                    } : {
                        backgroundColor: chatTheme.gradient[0],
                    }),
                }]} />

                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.headerLeft}>
                        <TouchableOpacity onPress={() => setFlowStep('select')} style={styles.miniBackBtn}>
                            <ArrowLeft size={18} color={theme.textSecondary} />
                        </TouchableOpacity>
                        <Text style={styles.headerEmoji}>{chatTheme.icon}</Text>
                        <View>
                            <Text style={styles.headerTitle}>
                                {matchingMode === 'room' ? chatTheme.label : (isSearching ? 'Seeking...' : (isTimeout ? 'No match' : chatTheme.label))}
                            </Text>
                            <Text style={styles.headerSubtitle}>
                                {matchingMode === 'room' ? chatTheme.tagline : (isSearching ? 'Tuning frequencies...' : (isTimeout ? 'Try again?' : chatTheme.tagline))}
                            </Text>
                        </View>
                    </View>
                    <View style={styles.headerRight}>
                        {matchingMode === 'room' && (
                            <View style={{ flexDirection: 'row', gap: 6 }}>
                                <TouchableOpacity onPress={onViewQueue} style={styles.closeBtn}>
                                    <List size={18} color={theme.textSecondary} />
                                </TouchableOpacity>
                                <TouchableOpacity onPress={onViewMembers} style={styles.closeBtn}>
                                    <Users size={18} color={theme.textSecondary} />
                                </TouchableOpacity>
                            </View>
                        )}
                        {!isSearching && !isTimeout && (
                            <View style={[styles.syncBadge, {
                                backgroundColor: chatTheme.accentBg,
                                borderColor: chatTheme.accentBorder,
                            }]}>
                                <View style={[styles.syncDot, { backgroundColor: chatTheme.gradient[0] }]} />
                                <Text style={[styles.syncText, { color: chatTheme.gradient[0] }]}>LIVE</Text>
                            </View>
                        )}
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <X size={20} color={theme.textSecondary} />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Song ending warning toast */}
                {showWarning && (
                    <View style={styles.warningToast}>
                        <Clock size={14} color="#FFF" />
                        <Text style={styles.warningText}>Song ending soon... enjoy the last moments! 🎵</Text>
                    </View>
                )}

                {/* Content */}
                {isTimeout && matchingMode !== 'room' ? (
                    <View style={styles.searchingContainer}>
                        <Text style={styles.searchEmoji}>🎭</Text>
                        <Text style={styles.searchingTitle}>No frequency found</Text>
                        <Text style={styles.searchingText}>Maybe try another song or expand your search?</Text>
                        <TouchableOpacity style={styles.retryBtn} onPress={retryMatching} activeOpacity={0.85}>
                            <RefreshCw size={18} color="#FFF" />
                            <Text style={styles.retryBtnText}>Try Again</Text>
                        </TouchableOpacity>
                    </View>
                ) : isSearching && matchingMode !== 'room' ? (
                    <View style={styles.searchingContainer}>
                        <SoundWave color={chatTheme.gradient[0]} count={7} />
                        <Text style={styles.searchingTitle}>Tuning in to your frequency...</Text>
                        <TypingDots color={chatTheme.gradient[0]} />
                        <View style={styles.songMatchBox}>
                            <Music2 size={14} color={chatTheme.gradient[0]} />
                            <Text style={[styles.songMatchText, { color: chatTheme.gradient[0] }]} numberOfLines={1}>Matching on: {songId}</Text>
                        </View>
                    </View>
                ) : (
                    <>
                        <FlatList
                            data={activeMessages}
                            keyExtractor={(item, index) => item.id?.toString() || index.toString()}
                            renderItem={renderMessage}
                            style={styles.list}
                            inverted
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={styles.listContent}
                            ListEmptyComponent={
                                <View style={styles.emptyState}>
                                    <View style={[styles.emptyIconCircle, {
                                        ...(Platform.OS === 'web' ? {
                                            backgroundImage: `linear-gradient(135deg, ${chatTheme.gradient[0]}22, ${chatTheme.gradient[1]}22)`,
                                            boxShadow: `0 8px 32px ${chatTheme.gradient[0]}15`,
                                        } : {
                                            backgroundColor: chatTheme.accentBg,
                                        }),
                                    }]}>
                                        <Text style={styles.emptyEmoji}>
                                            {matchingMode === 'room' ? '🎶' : '✨'}
                                        </Text>
                                    </View>
                                    <Text style={styles.emptyTitle}>
                                        {matchingMode === 'room' ? 'Start the party! 🎉' : 'Frequency matched!'}
                                    </Text>
                                    <Text style={styles.emptyText}>
                                        {matchingMode === 'room' ? 'Drop a message or sticker to start vibing...' : 'Say hi to your music soulmate 👋'}
                                    </Text>

                                    {/* Quick start suggestions */}
                                    <View style={styles.quickStartRow}>
                                        {['Hey! 👋', '🔥', 'This song slaps!', '✨'].map(msg => (
                                            <TouchableOpacity
                                                key={msg}
                                                style={[styles.quickStartChip, {
                                                    borderColor: chatTheme.accentBorder,
                                                }]}
                                                onPress={() => handleSend(msg)}
                                                activeOpacity={0.7}
                                            >
                                                <Text style={[styles.quickStartText, { color: chatTheme.gradient[0] }]}>{msg}</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>
                            }
                        />

                        {/* Sticker panel */}
                        {showStickers && (
                            <Animated.View style={[styles.stickerPanel, { transform: [{ translateY: stickerTranslateY }] }]}>
                                {/* Category tabs */}
                                <View style={styles.stickerCategoryRow}>
                                    {STICKER_CATEGORIES.map((cat, i) => (
                                        <TouchableOpacity
                                            key={cat.name}
                                            style={[styles.stickerCategoryTab, stickerCategory === i && styles.stickerCategoryTabActive]}
                                            onPress={() => setStickerCategory(i)}
                                        >
                                            <Text style={styles.stickerCategoryIcon}>{cat.icon}</Text>
                                            <Text style={[styles.stickerCategoryName, stickerCategory === i && { color: chatTheme.gradient[0] }]}>{cat.name}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                                <View style={styles.stickerGrid}>
                                    {STICKER_CATEGORIES[stickerCategory]?.stickers.map((sticker) => (
                                        <TouchableOpacity
                                            key={sticker.id}
                                            style={styles.stickerItem}
                                            onPress={() => handleSend(`[sticker:${sticker.id}]`)}
                                            activeOpacity={0.6}
                                        >
                                            <Text style={styles.stickerEmoji}>{sticker.emoji}</Text>
                                            <Text style={styles.stickerLabel}>{sticker.label}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </Animated.View>
                        )}

                        {/* Input area */}
                        <View style={styles.inputArea}>
                            <View style={[styles.inputContainer, {
                                borderColor: inputText.trim() ? chatTheme.gradient[0] + '60' : (showStickers ? chatTheme.gradient[0] : theme.accent),
                            }]}>
                                <TouchableOpacity onPress={toggleStickers} style={styles.iconButton}>
                                    <Smile size={22} color={showStickers ? chatTheme.gradient[0] : theme.textSecondary} />
                                </TouchableOpacity>
                                <TextInput
                                    ref={inputRef}
                                    style={styles.input}
                                    placeholder="Say something..."
                                    placeholderTextColor={theme.textMuted || theme.textSecondary}
                                    value={inputText}
                                    onChangeText={setInputText}
                                    onSubmitEditing={handleSend}
                                    returnKeyType="send"
                                />
                                <TouchableOpacity
                                    onPress={handleSend}
                                    style={[styles.sendButton, inputText.trim() && {
                                        ...(Platform.OS === 'web' ? {
                                            backgroundImage: `linear-gradient(135deg, ${chatTheme.gradient[0]}, ${chatTheme.gradient[1]})`,
                                            boxShadow: `0 4px 12px ${chatTheme.gradient[0]}40`,
                                        } : {
                                            backgroundColor: chatTheme.gradient[0],
                                        }),
                                    }]}
                                    disabled={!inputText.trim()}
                                    activeOpacity={0.8}
                                >
                                    <Send size={16} color={inputText.trim() ? '#FFF' : theme.textSecondary} />
                                </TouchableOpacity>
                            </View>
                        </View>
                    </>
                )}
            </Animated.View>
        </KeyboardAvoidingView>
    );
};

const createStyles = (theme, isDark) => StyleSheet.create({
    container: {
        height: 540,
        backgroundColor: isDark ? 'rgba(10, 10, 15, 0.98)' : 'rgba(250, 251, 255, 0.98)',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: isDark ? 'rgba(168, 85, 247, 0.12)' : theme.accent,
        ...(Platform.OS === 'web' ? {
            backdropFilter: 'blur(30px)',
            WebkitBackdropFilter: 'blur(30px)',
            boxShadow: isDark
                ? '0 -16px 48px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)'
                : '0 -16px 48px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.6)',
        } : {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -10 },
            shadowOpacity: 0.25,
            shadowRadius: 30,
        }),
    },
    // Header
    header: {
        paddingVertical: 12,
        paddingHorizontal: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        flex: 1,
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    headerEmoji: {
        fontSize: 20,
    },
    headerTitle: {
        color: theme.text,
        fontSize: 15,
        fontWeight: '800',
        ...(Platform.OS === 'web' ? {
            fontFamily: "'Space Grotesk', 'Inter', sans-serif",
        } : {}),
    },
    headerSubtitle: {
        color: theme.textSecondary,
        fontSize: 11,
        fontWeight: '500',
        marginTop: 1,
    },
    closeBtn: {
        width: 34,
        height: 34,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 10,
        backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
        ...(Platform.OS === 'web' ? {
            transition: 'background-color 0.15s ease',
        } : {}),
    },
    miniBackBtn: {
        padding: 4,
        marginRight: -2,
    },
    syncBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
        gap: 5,
    },
    syncDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    syncText: {
        fontSize: 9,
        fontWeight: '900',
        letterSpacing: 1,
    },
    // Progress bar
    progressBorder: {
        position: 'absolute',
        top: 0,
        left: 0,
        height: 3,
        zIndex: 2000,
        borderRadius: 2,
        ...(Platform.OS === 'web' ? {
            transition: 'width 1s linear',
        } : {}),
    },
    // Selection step
    stepContainer: {
        padding: 20,
        flex: 1,
    },
    stepHeader: {
        alignItems: 'center',
        marginBottom: 24,
    },
    stepEmojiCircle: {
        width: 56,
        height: 56,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
        backgroundColor: isDark ? 'rgba(168, 85, 247, 0.1)' : 'rgba(139, 92, 246, 0.08)',
        ...(Platform.OS === 'web' ? {
            boxShadow: '0 4px 20px rgba(168, 85, 247, 0.15)',
        } : {}),
    },
    stepEmoji: {
        fontSize: 28,
    },
    stepTitle: {
        color: theme.text,
        fontSize: 20,
        fontWeight: '800',
        marginBottom: 4,
        ...(Platform.OS === 'web' ? {
            fontFamily: "'Space Grotesk', 'Inter', sans-serif",
        } : {}),
    },
    stepSubtitle: {
        color: theme.textSecondary,
        fontSize: 13,
    },
    optionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: isDark ? 'rgba(20, 20, 31, 0.6)' : 'rgba(255, 255, 255, 0.8)',
        padding: 14,
        borderRadius: 16,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: isDark ? 'rgba(255,255,255,0.06)' : theme.accent,
        ...(Platform.OS === 'web' ? {
            transition: 'all 0.2s ease',
            cursor: 'pointer',
            backdropFilter: 'blur(8px)',
        } : {}),
    },
    optionIcon: {
        width: 44,
        height: 44,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    optionInfo: {
        flex: 1,
    },
    optionTitle: {
        color: theme.text,
        fontSize: 15,
        fontWeight: '700',
    },
    optionDesc: {
        color: theme.textSecondary,
        fontSize: 12,
        marginTop: 2,
    },
    optionArrowCircle: {
        width: 28,
        height: 28,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
    },
    optionArrow: {
        color: theme.textSecondary,
        fontSize: 14,
        fontWeight: '600',
    },
    // Gender selection
    backBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
        gap: 6,
    },
    backBtnText: {
        color: theme.textSecondary,
        fontWeight: '600',
        fontSize: 14,
    },
    genderSection: {
        marginBottom: 24,
    },
    genderLabel: {
        color: theme.text,
        fontSize: 17,
        fontWeight: '800',
        marginBottom: 12,
        ...(Platform.OS === 'web' ? {
            fontFamily: "'Space Grotesk', 'Inter', sans-serif",
        } : {}),
    },
    genderRow: {
        flexDirection: 'row',
        gap: 10,
    },
    genderPill: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: isDark ? 'rgba(255,255,255,0.08)' : theme.accent,
        backgroundColor: isDark ? 'rgba(20, 20, 31, 0.6)' : theme.background,
        alignItems: 'center',
        gap: 4,
        ...(Platform.OS === 'web' ? {
            transition: 'all 0.2s ease',
            cursor: 'pointer',
        } : {}),
    },
    activePill: {
        borderColor: theme.primary,
        ...(Platform.OS === 'web' ? {
            backgroundImage: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
            boxShadow: `0 4px 16px ${theme.primaryGlow || 'rgba(168,85,247,0.3)'}`,
        } : {
            backgroundColor: theme.primary,
        }),
    },
    genderEmojiText: {
        fontSize: 22,
    },
    genderText: {
        color: theme.text,
        fontWeight: '600',
        fontSize: 13,
    },
    activePillText: {
        color: '#FFF',
    },
    startBtn: {
        marginTop: 'auto',
        height: 52,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'row',
        gap: 8,
        marginBottom: 12,
        ...(Platform.OS === 'web' ? {
            backgroundImage: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
            boxShadow: `0 8px 24px ${theme.primaryGlow || 'rgba(168,85,247,0.3)'}`,
            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
            cursor: 'pointer',
        } : {
            backgroundColor: theme.primary,
        }),
    },
    startBtnText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '800',
    },
    disabledBtn: {
        opacity: 0.4,
    },
    // Searching state
    searchingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
        gap: 14,
    },
    searchEmoji: {
        fontSize: 48,
        marginBottom: 4,
    },
    searchingTitle: {
        color: theme.text,
        fontSize: 18,
        fontWeight: '800',
        textAlign: 'center',
        ...(Platform.OS === 'web' ? {
            fontFamily: "'Space Grotesk', 'Inter', sans-serif",
        } : {}),
    },
    searchingText: {
        color: theme.textSecondary,
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 22,
    },
    songMatchBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: isDark ? 'rgba(168, 85, 247, 0.06)' : 'rgba(139, 92, 246, 0.05)',
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 12,
        marginTop: 8,
        gap: 8,
        maxWidth: '100%',
        borderWidth: 1,
        borderColor: isDark ? 'rgba(168, 85, 247, 0.12)' : 'rgba(139, 92, 246, 0.08)',
    },
    songMatchText: {
        fontSize: 12,
        fontWeight: '700',
    },
    retryBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 14,
        borderRadius: 16,
        marginTop: 8,
        gap: 8,
        ...(Platform.OS === 'web' ? {
            backgroundImage: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
            boxShadow: `0 6px 20px ${theme.primaryGlow || 'rgba(168,85,247,0.3)'}`,
            cursor: 'pointer',
        } : {
            backgroundColor: theme.primary,
        }),
    },
    retryBtnText: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: '800',
    },
    // Messages
    list: {
        flex: 1,
    },
    listContent: {
        paddingHorizontal: 14,
        paddingVertical: 10,
    },
    messageWrapper: {
        flexDirection: 'row',
        marginBottom: 14,
        alignItems: 'flex-end',
    },
    myMessageWrapper: {
        justifyContent: 'flex-end',
    },
    avatarCircle: {
        width: 30,
        height: 30,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
    },
    myAvatar: {
        marginRight: 0,
        marginLeft: 8,
        ...(Platform.OS === 'web' ? {
            backgroundImage: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
        } : {
            backgroundColor: theme.primary,
        }),
    },
    avatarText: {
        color: '#FFF',
        fontSize: 11,
        fontWeight: '800',
    },
    messageContent: {
        maxWidth: '75%',
    },
    myMessageContent: {
        alignItems: 'flex-end',
    },
    messageMetaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 3,
    },
    userName: {
        color: theme.textSecondary,
        fontSize: 11,
        fontWeight: '700',
    },
    myUserName: {
        textAlign: 'right',
    },
    timestamp: {
        color: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)',
        fontSize: 10,
        fontWeight: '500',
    },
    bubble: {
        backgroundColor: isDark ? 'rgba(30, 41, 59, 0.5)' : 'rgba(241, 245, 249, 0.9)',
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderRadius: 16,
        borderTopLeftRadius: 4,
        borderWidth: 1,
        borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
    },
    myBubble: {
        borderTopLeftRadius: 16,
        borderTopRightRadius: 4,
        borderColor: 'transparent',
        ...(Platform.OS === 'web' ? {
            backgroundImage: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
            boxShadow: `0 4px 14px ${theme.primaryGlow || 'rgba(168,85,247,0.25)'}`,
        } : {
            backgroundColor: theme.primary,
        }),
    },
    messageText: {
        color: theme.text,
        fontSize: 14,
        lineHeight: 20,
    },
    myMessageText: {
        color: '#FFF',
    },
    stickerBubble: {
        padding: 4,
    },
    stickerMessage: {
        fontSize: 44,
    },
    // Reactions
    reactionsContainer: {
        flexDirection: 'row',
        gap: 4,
        marginTop: 4,
        flexWrap: 'wrap',
    },
    reactionBubble: {
        backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
    },
    reactionEmoji: {
        fontSize: 14,
    },
    reactionPicker: {
        flexDirection: 'row',
        backgroundColor: isDark ? 'rgba(20, 20, 31, 0.95)' : 'rgba(255, 255, 255, 0.95)',
        borderRadius: 20,
        paddingHorizontal: 8,
        paddingVertical: 6,
        gap: 2,
        marginLeft: 38,
        marginBottom: 4,
        alignSelf: 'flex-start',
        borderWidth: 1,
        borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
        ...(Platform.OS === 'web' ? {
            backdropFilter: 'blur(20px)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
        } : {
            elevation: 8,
        }),
    },
    reactionPickerRight: {
        alignSelf: 'flex-end',
        marginLeft: 0,
        marginRight: 38,
    },
    reactionOption: {
        width: 34,
        height: 34,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 10,
        ...(Platform.OS === 'web' ? {
            transition: 'transform 0.15s ease',
        } : {}),
    },
    reactionOptionEmoji: {
        fontSize: 18,
    },
    // Empty state
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 40,
    },
    emptyIconCircle: {
        width: 72,
        height: 72,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    emptyEmoji: {
        fontSize: 36,
    },
    emptyTitle: {
        color: theme.text,
        fontSize: 17,
        fontWeight: '800',
        marginBottom: 6,
        ...(Platform.OS === 'web' ? {
            fontFamily: "'Space Grotesk', 'Inter', sans-serif",
        } : {}),
    },
    emptyText: {
        color: theme.textSecondary,
        fontSize: 13,
        fontWeight: '500',
        textAlign: 'center',
        maxWidth: 260,
        lineHeight: 20,
    },
    quickStartRow: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 20,
        flexWrap: 'wrap',
        justifyContent: 'center',
    },
    quickStartChip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        ...(Platform.OS === 'web' ? {
            cursor: 'pointer',
            transition: 'all 0.2s ease',
        } : {}),
    },
    quickStartText: {
        fontSize: 13,
        fontWeight: '600',
    },
    // Sticker panel
    stickerPanel: {
        position: 'absolute',
        bottom: 68,
        left: 0,
        right: 0,
        backgroundColor: isDark ? 'rgba(14, 14, 20, 0.98)' : 'rgba(250, 251, 255, 0.98)',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingBottom: 4,
        zIndex: 1000,
        borderTopWidth: 1,
        borderTopColor: isDark ? 'rgba(255,255,255,0.06)' : theme.accent,
        ...(Platform.OS === 'web' ? { backdropFilter: 'blur(20px)' } : {}),
    },
    stickerCategoryRow: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        paddingVertical: 10,
        gap: 4,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
    },
    stickerCategoryTab: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 10,
        gap: 4,
    },
    stickerCategoryTabActive: {
        backgroundColor: isDark ? 'rgba(168, 85, 247, 0.1)' : 'rgba(139, 92, 246, 0.08)',
    },
    stickerCategoryIcon: {
        fontSize: 14,
    },
    stickerCategoryName: {
        color: theme.textSecondary,
        fontSize: 12,
        fontWeight: '600',
    },
    stickerGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: 12,
        paddingTop: 8,
    },
    stickerItem: {
        alignItems: 'center',
        width: `${100 / 6}%`,
        paddingVertical: 8,
        ...(Platform.OS === 'web' ? {
            cursor: 'pointer',
            transition: 'transform 0.15s ease',
        } : {}),
    },
    stickerEmoji: {
        fontSize: 28,
    },
    stickerLabel: {
        color: theme.textSecondary,
        fontSize: 9,
        marginTop: 2,
        fontWeight: '600',
    },
    // Input area
    inputArea: {
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderTopWidth: 1,
        borderTopColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
    },
    inputContainer: {
        flexDirection: 'row',
        backgroundColor: isDark ? 'rgba(30, 41, 59, 0.35)' : 'rgba(241, 245, 249, 0.8)',
        borderRadius: 22,
        alignItems: 'center',
        paddingHorizontal: 5,
        paddingVertical: 3,
        height: 46,
        borderWidth: 1.5,
        ...(Platform.OS === 'web' ? {
            transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
        } : {}),
    },
    input: {
        flex: 1,
        color: theme.text,
        paddingHorizontal: 8,
        fontSize: 14,
        ...(Platform.OS === 'web' ? {
            outlineWidth: 0,
        } : {}),
    },
    iconButton: {
        padding: 7,
    },
    sendButton: {
        width: 34,
        height: 34,
        borderRadius: 17,
        justifyContent: 'center',
        alignItems: 'center',
        ...(Platform.OS === 'web' ? {
            transition: 'all 0.2s ease',
            cursor: 'pointer',
        } : {}),
    },
    // Warning toast
    warningToast: {
        position: 'absolute',
        top: 60,
        left: 12,
        right: 12,
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        zIndex: 3000,
        ...(Platform.OS === 'web' ? {
            backgroundImage: 'linear-gradient(135deg, #EF4444, #DC2626)',
            boxShadow: '0 4px 16px rgba(239, 68, 68, 0.3)',
        } : {
            backgroundColor: '#EF4444',
        }),
    },
    warningText: {
        color: '#FFF',
        fontSize: 12,
        fontWeight: '700',
    },
});

export default Chat;
