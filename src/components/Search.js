import React, { useState, useMemo, useRef } from 'react';
import { View, TextInput, FlatList, Text, TouchableOpacity, Image, StyleSheet, ActivityIndicator, Animated, Platform } from 'react-native';
import { Search as SearchIcon, Play, Music2, Plus } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { youtubeService } from '../services/youtube';

const ResultItem = ({ item, onSelectVideo, theme, styles, isDark }) => {
    const scale = useRef(new Animated.Value(1)).current;
    const opacity = useRef(new Animated.Value(0)).current;

    const onHoverIn = () => {
        Animated.parallel([
            Animated.spring(scale, { toValue: 1.02, useNativeDriver: Platform.OS !== 'web' }),
            Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: Platform.OS !== 'web' })
        ]).start();
    };

    const onHoverOut = () => {
        Animated.parallel([
            Animated.spring(scale, { toValue: 1, useNativeDriver: Platform.OS !== 'web' }),
            Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: Platform.OS !== 'web' })
        ]).start();
    };

    return (
        <View style={styles.resultItemWrapper}>
            <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => onSelectVideo(item, 'play')}
                onMouseEnter={Platform.OS === 'web' ? onHoverIn : undefined}
                onMouseLeave={Platform.OS === 'web' ? onHoverOut : undefined}
                style={{ flex: 1 }}
                {...(Platform.OS === 'web' ? { title: 'Play immediately' } : {})}
            >
                <Animated.View style={[styles.resultItem, { transform: [{ scale }] }]}>
                    <View style={styles.thumbnailContainer}>
                        <Image source={{ uri: item.thumbnail }} style={styles.thumbnail} />
                        {item.duration && (
                            <View style={styles.durationBadge}>
                                <Text style={styles.durationText}>{item.duration}</Text>
                            </View>
                        )}
                        <Animated.View style={[styles.playOverlay, { opacity }]}>
                            <Play size={24} color="#FFF" fill="#FFF" />
                        </Animated.View>
                    </View>
                    <View style={styles.itemInfo}>
                        <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
                        <Text style={styles.artist}>{item.channelTitle}</Text>
                    </View>
                </Animated.View>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.queueBtn}
                onPress={() => onSelectVideo(item, 'queue')}
                activeOpacity={0.8}
                {...(Platform.OS === 'web' ? { title: 'Add to queue' } : {})}
            >
                <Plus size={20} color={theme.textSecondary} />
            </TouchableOpacity>
        </View>
    );
};

const Search = ({ onSelectVideo }) => {
    const { theme, isDark } = useTheme();
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);

    const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);

    const handleSearch = async () => {
        if (!query.trim()) return;
        setLoading(true);
        const musicItems = await youtubeService.search(query);
        setResults(musicItems);
        setLoading(false);
    };

    return (
        <View style={styles.container}>
            <View style={styles.headerSection}>
                <Text style={styles.headerTitle}>Search</Text>
                <Text style={styles.headerSubtitle}>Find your next vibe</Text>
            </View>

            <View style={styles.searchBar}>
                <SearchIcon color={theme.textSecondary} size={20} />
                <TextInput
                    style={styles.input}
                    placeholder="Search for music..."
                    placeholderTextColor={theme.textMuted || theme.textSecondary}
                    value={query}
                    onChangeText={setQuery}
                    onSubmitEditing={handleSearch}
                />
                {query.length > 0 && (
                    <TouchableOpacity onPress={handleSearch} style={styles.searchBtn}>
                        <Text style={styles.searchBtnText}>Go</Text>
                    </TouchableOpacity>
                )}
            </View>

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator color={theme.primary} size="large" />
                </View>
            ) : results.length > 0 ? (
                <FlatList
                    data={results}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <ResultItem
                            item={item}
                            onSelectVideo={onSelectVideo}
                            theme={theme}
                            styles={styles}
                            isDark={isDark}
                        />
                    )}
                    contentContainerStyle={styles.listContainer}
                    showsVerticalScrollIndicator={false}
                />
            ) : (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyEmoji}>🎵</Text>
                    <Text style={styles.emptyTitle}>Search for a song</Text>
                    <Text style={styles.emptyText}>Type a song name, artist, or genre to get started.</Text>
                </View>
            )}
        </View>
    );
};

const createStyles = (theme, isDark) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.background,
    },
    headerSection: {
        paddingHorizontal: 20,
        paddingTop: 8,
        paddingBottom: 4,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '900',
        color: theme.text,
        ...(Platform.OS === 'web' ? {
            fontFamily: "'Space Grotesk', 'Inter', sans-serif",
        } : {}),
    },
    headerSubtitle: {
        fontSize: 14,
        color: theme.textSecondary,
        marginTop: 2,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: isDark ? 'rgba(30, 41, 59, 0.5)' : 'rgba(241, 245, 249, 0.8)',
        margin: 16,
        marginTop: 12,
        paddingHorizontal: 16,
        borderRadius: 16,
        height: 52,
        borderWidth: 1,
        borderColor: theme.accent,
        ...(Platform.OS === 'web' ? {
            transition: 'border-color 0.2s ease',
        } : {}),
    },
    input: {
        flex: 1,
        color: theme.text,
        marginLeft: 10,
        fontSize: 16,
    },
    searchBtn: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 10,
        ...(Platform.OS === 'web' ? {
            backgroundImage: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
        } : {
            backgroundColor: theme.primary,
        }),
    },
    searchBtnText: {
        color: '#FFF',
        fontWeight: '700',
        fontSize: 13,
    },
    listContainer: {
        padding: 16,
    },
    resultItemWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        backgroundColor: isDark ? 'rgba(20, 20, 31, 0.6)' : 'rgba(255, 255, 255, 0.8)',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: theme.accent,
        paddingRight: 8,
        ...(Platform.OS === 'web' ? {
            transition: 'border-color 0.2s ease',
            backdropFilter: 'blur(10px)',
        } : {}),
    },
    resultItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
    },
    queueBtn: {
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 12,
        backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
    },
    thumbnailContainer: {
        position: 'relative',
        borderRadius: 12,
        overflow: 'hidden',
    },
    thumbnail: {
        width: 100,
        height: 60,
        borderRadius: 12,
    },
    playOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 12,
    },
    durationBadge: {
        position: 'absolute',
        bottom: 4,
        right: 4,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        paddingHorizontal: 4,
        paddingVertical: 2,
        borderRadius: 4,
    },
    durationText: {
        color: '#FFF',
        fontSize: 10,
        fontWeight: 'bold',
    },
    itemInfo: {
        flex: 1,
        paddingHorizontal: 14,
    },
    title: {
        color: theme.text,
        fontSize: 14,
        fontWeight: '700',
        lineHeight: 20,
    },
    artist: {
        color: theme.textSecondary,
        fontSize: 12,
        marginTop: 4,
        fontWeight: '500',
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    emptyEmoji: {
        fontSize: 48,
        marginBottom: 12,
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: theme.text,
        marginBottom: 6,
    },
    emptyText: {
        fontSize: 14,
        color: theme.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
    },
});

export default Search;
