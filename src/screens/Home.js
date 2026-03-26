import React, { useMemo, useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, Animated, ImageBackground, Dimensions, Easing } from 'react-native';
import { PlayCircle, Heart, MoreHorizontal, ChevronRight, Music2, Users, Radio, Disc, Search as SearchIcon, Bell, ShoppingBag, Sparkles, Zap, HelpCircle } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { supabase } from '../lib/supabase';
import { LinearGradient } from 'expo-linear-gradient';
import HowToUse from './HowToUse';

const { width, height } = Dimensions.get('window');

const StarField = () => {
    if (Platform.OS !== 'web') return null;
    return (
        <View style={StyleSheet.absoluteFill}>
            {Array.from({ length: 50 }).map((_, i) => (
                <div
                    key={i}
                    className="star"
                    style={{
                        top: `${Math.random() * 100}%`,
                        left: `${Math.random() * 100}%`,
                        width: Math.random() * 2 + 1,
                        height: Math.random() * 2 + 1,
                        '--duration': `${3 + Math.random() * 5}s`,
                        opacity: 0.2 + Math.random() * 0.8
                    }}
                />
            ))}
        </View>
    );
};

/**
 * SonicPortal - The "Never Done Before" Creative Landing
 */
const SonicPortal = ({ onEnter }) => {
    const { theme } = useTheme();
    const portalAnim = useRef(new Animated.Value(0)).current;
    const rotateAnim = useRef(new Animated.Value(0)).current;
    const parallaxAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
    const [isEntering, setIsEntering] = useState(false);

    useEffect(() => {
        if (Platform.OS === 'web') {
            const handleMouseMove = (e) => {
                const { clientX, clientY } = e;
                const moveX = (clientX - width / 2) / 50;
                const moveY = (clientY - height / 2) / 50;
                Animated.spring(parallaxAnim, {
                    toValue: { x: moveX, y: moveY },
                    useNativeDriver: false,
                    friction: 7,
                    tension: 40
                }).start();
            };
            window.addEventListener('mousemove', handleMouseMove);
            return () => window.removeEventListener('mousemove', handleMouseMove);
        }
    }, []);

    useEffect(() => {
        // Continuous rotation for background elements
        Animated.loop(
            Animated.timing(rotateAnim, {
                toValue: 1,
                duration: 20000,
                easing: Easing.linear,
                useNativeDriver: Platform.OS !== 'web'
            })
        ).start();

        // Intro fade in
        Animated.timing(portalAnim, {
            toValue: 1,
            duration: 2000,
            useNativeDriver: Platform.OS !== 'web'
        }).start();
    }, []);

    const handleEnter = () => {
        setIsEntering(true);
        // Delay callback to match CSS animation portal-expand
        setTimeout(onEnter, 1000);
    };

    const rotation = rotateAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '360deg']
    });

    return (
        <View style={styles.portalContainer}>
            {/* Background Atmosphere */}
            <Animated.View style={[
                styles.portalBg,
                {
                    transform: [
                        { rotate: rotation },
                        { translateX: parallaxAnim.x },
                        { translateY: parallaxAnim.y }
                    ]
                }
            ]}>
                <StarField />
                <View style={[styles.bgAura, { backgroundColor: theme.primary, top: '10%', left: '10%' }]} />
                <View style={[styles.bgAura, { backgroundColor: theme.secondary, bottom: '15%', right: '15%' }]} />
                <View style={[styles.bgAura, { backgroundColor: theme.tertiary || '#06B6D4', top: '40%', right: '5%' }]} />
            </Animated.View>

            <Animated.View style={[styles.portalContent, { opacity: portalAnim }]}>
                <View style={styles.heroPoetry}>
                    <Animated.Text style={styles.entrySubtitle}>BEYOND SOUND</Animated.Text>
                    <Animated.Text style={styles.entryTitle}>Tune into the {"\n"}frequency of others.</Animated.Text>
                </View>

                {/* The Core Interactive Orb */}
                <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={handleEnter}
                    {...(Platform.OS === 'web' && isEntering ? { className: 'portal-entry-active' } : {})}
                >
                    <View style={styles.orbWrapper}>
                        <View style={styles.orbLayer1} {...(Platform.OS === 'web' ? { className: 'ripple-animate' } : {})} />
                        <View style={styles.orbLayer2} {...(Platform.OS === 'web' ? { className: 'ripple-reverse-animate' } : {})} />
                        <View style={[styles.orbLayer, styles.orbLayer3]} {...(Platform.OS === 'web' ? { className: 'orb-liquid' } : {})} >
                            <Zap size={48} color="#FFF" fill="#FFF" />
                        </View>
                        <View style={styles.orbHoverHint}>
                            <Text style={styles.hintText}>CLICK TO CONNECT</Text>
                        </View>
                    </View>
                </TouchableOpacity>

                <View style={styles.entryFooter}>
                    <View style={styles.footerStat}>
                        <Text style={styles.statNum}>1.2M+</Text>
                        <Text style={styles.statDesc}>SOUlS SYNCED</Text>
                    </View>
                    <View style={styles.footerDivider} />
                    <View style={styles.footerStat}>
                        <Text style={styles.statNum}>REAL-TIME</Text>
                        <Text style={styles.statDesc}>LATENCY FREE</Text>
                    </View>
                </View>
            </Animated.View>
        </View>
    );
};

/**
 * Dashboard Components (Previously implemented)
 */
const FeatureSongRow = ({ title, artist, time, imageUrl, theme, styles }) => (
    <TouchableOpacity style={styles.songRowItem} activeOpacity={0.8}>
        <ImageBackground source={{ uri: imageUrl }} style={styles.songRowImage} imageStyle={{ borderRadius: 8 }} />
        <View style={styles.songRowInfo}>
            <Text style={styles.songRowTitle} numberOfLines={1}>{title}</Text>
            <Text style={styles.songRowArtist} numberOfLines={1}>{artist}</Text>
        </View>
        <View style={styles.songRowActions}>
            <Heart size={16} color={theme.textSecondary} />
            <MoreHorizontal size={16} color={theme.textSecondary} />
            <Text style={styles.songRowTime}>{time}</Text>
        </View>
    </TouchableOpacity>
);

const PlaylistCard = ({ title, desc, imageUrl, theme, styles }) => (
    <TouchableOpacity style={styles.playlistCard} activeOpacity={0.85} >
        <ImageBackground source={{ uri: imageUrl }} style={styles.playlistImage} imageStyle={{ borderRadius: 16 }}>
            <View style={styles.playlistImageOverlay}>
                <View style={styles.playlistPlayBtn}>
                    <PlayCircle size={28} color={theme.primary} fill="#FFF" />
                </View>
            </View>
        </ImageBackground>
        <Text style={styles.playlistTitle} numberOfLines={1}>{title}</Text>
        <Text style={styles.playlistDesc} numberOfLines={1}>{desc}</Text>
    </TouchableOpacity>
);

const Dashboard = ({ onBack, onGetStarted, theme, isDark, onNavigate }) => {
    const dsStyles = useMemo(() => createDashboardStyles(theme, isDark), [theme, isDark]);

    return (
        <View style={dsStyles.container}>
            {/* Background Orbs */}
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
                <View style={[dsStyles.orb, { top: '-10%', left: '-10%', backgroundColor: theme.primary, width: 500, height: 500 }]} />
                <View style={[dsStyles.orb, { bottom: '10%', right: '5%', backgroundColor: theme.secondary, width: 400, height: 400 }]} />
            </View>

            <View style={dsStyles.layout}>
                {Platform.OS === 'web' && (
                    <View style={dsStyles.sidebar}>
                        <View style={dsStyles.sidebarHeader}>
                            <TouchableOpacity onPress={onBack} style={dsStyles.logoIcon}>
                                <Disc size={24} color="#FFF" />
                            </TouchableOpacity>
                            <View>
                                <Text style={dsStyles.logoText}>Musico</Text>
                                <Text style={dsStyles.premiumText}>PREMIUM</Text>
                            </View>
                        </View>

                        <View style={dsStyles.navMenu}>
                            <TouchableOpacity style={[dsStyles.navItem, dsStyles.navItemActive]}>
                                <Music2 size={20} color="#FFF" />
                                <Text style={[dsStyles.navText, dsStyles.navTextActive]}>Home</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={dsStyles.navItem} onPress={onGetStarted}>
                                <Radio size={20} color={theme.textSecondary} />
                                <Text style={dsStyles.navText}>Jams</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={dsStyles.navItem}>
                                <Users size={20} color={theme.textSecondary} />
                                <Text style={dsStyles.navText}>Squads</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={dsStyles.navItem}>
                                <Heart size={20} color={theme.textSecondary} />
                                <Text style={dsStyles.navText}>Liked Songs</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={dsStyles.navItem} onPress={() => onNavigate('HOW_TO_USE')}>
                                <HelpCircle size={20} color={theme.textSecondary} />
                                <Text style={dsStyles.navText}>How to Use</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={dsStyles.sidebarFooter}>
                            <View style={dsStyles.proBanner}>
                                <Text style={dsStyles.proTitle}>UPGRADE TO PRO</Text>
                                <Text style={dsStyles.proDesc}>Get ad-free music and high quality audio.</Text>
                                <TouchableOpacity style={dsStyles.proButton}>
                                    <Text style={dsStyles.proButtonText}>Learn More</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                )}

                <View style={dsStyles.mainArea}>
                    <View style={dsStyles.topHeader}>
                        <View style={dsStyles.searchContainer}>
                            <SearchIcon size={18} color={theme.textSecondary} style={dsStyles.searchIcon} />
                            <Text style={dsStyles.searchTextPlaceholder}>Search songs, artists, albums...</Text>
                        </View>
                        <View style={dsStyles.headerActions}>
                            <TouchableOpacity style={dsStyles.iconButton} onPress={() => onNavigate('HOW_TO_USE')}>
                                <HelpCircle size={20} color={theme.textSecondary} />
                            </TouchableOpacity>
                            <TouchableOpacity style={dsStyles.iconButton}>
                                <Bell size={20} color={theme.textSecondary} />
                            </TouchableOpacity>
                            <TouchableOpacity style={dsStyles.storeButton}>
                                <ShoppingBag size={18} color={theme.text} />
                                <Text style={dsStyles.storeText}>Store</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    <ScrollView style={dsStyles.scrollArea} contentContainerStyle={dsStyles.scrollContent} showsVerticalScrollIndicator={false}>
                        <ImageBackground
                            source={{ uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuANc5R7jEvYMNXNu14QWuOOkHLKsIrLmc_bmb4cXWzi5lQo_GG5-Jp0OS-NaBDT8aCieS1fKrMbYtCpk3ebE7wNT-OYXlNHSy4UABX4tE4vRJKDtZN8sAP-X4pydorYohbksLqM5kpNbbLvcq7BXt8XsOocPoMp_5F7u7pR69a2UdcX5WSczdd1l93p37hkufkSHRkYynIVcAVg7V-jX2xEkkbsuv5dkG8GqgwN1s4S6-R1OL5dCr5PY7F1LNv1M2c9ZnzeztDYaeg' }}
                            style={dsStyles.heroBanner}
                            imageStyle={{ borderRadius: 24 }}
                        >
                            <LinearGradient colors={['transparent', isDark ? 'rgba(26,16,34,0.9)' : 'rgba(247,245,248,0.9)']} style={dsStyles.heroGradient} />
                            <View style={dsStyles.heroContent}>
                                <View style={dsStyles.heroBadge}><Text style={dsStyles.heroBadgeText}>NEW RELEASE</Text></View>
                                <Text style={dsStyles.heroTitle}>Aura</Text>
                                <Text style={dsStyles.heroSubtitle}>Dive into the latest immersive audio experience by digital pioneer Aura. A journey through synthesized dreamscapes.</Text>
                                <View style={dsStyles.heroActions}>
                                    <TouchableOpacity style={dsStyles.playAlbumBtn} onPress={onGetStarted}>
                                        <PlayCircle size={24} color="#FFF" fill="#FFF" />
                                        <Text style={dsStyles.playAlbumText}>Start Jamming</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={dsStyles.howToUseBtn} onPress={() => onNavigate('HOW_TO_USE')}>
                                        <HelpCircle size={24} color="#FFF" />
                                        <Text style={dsStyles.howToText}>How to Use</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </ImageBackground>

                        <View style={dsStyles.section}>
                            <View style={dsStyles.sectionHeader}>
                                <Text style={dsStyles.sectionTitle}>Global Pulse</Text>
                                <View style={dsStyles.pulseIndicator} />
                            </View>
                            <View style={dsStyles.pulseGrid}>
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(i => (
                                    <View
                                        key={i}
                                        style={[dsStyles.pulseBar, { height: 10 + Math.random() * 30 }]}
                                        {...(Platform.OS === 'web' ? {
                                            className: 'pulse-animate',
                                            dataSet: { animationDelay: `${i * 0.1}s` }
                                        } : {})}
                                    />
                                ))}
                            </View>
                        </View>

                        <View style={dsStyles.section}>
                            <View style={dsStyles.sectionHeader}>
                                <Text style={dsStyles.sectionTitle}>Featured Playlists</Text>
                                <TouchableOpacity><Text style={dsStyles.viewAllText}>View All</Text></TouchableOpacity>
                            </View>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={dsStyles.playlistsScroll}>
                                <PlaylistCard title="Chill Hits" desc="Relaxing beats" imageUrl="https://lh3.googleusercontent.com/aida-public/AB6AXuAUsvCJqT8QxU1sCyi4t9NnqHkRw4gqrPIw-tRDB8yK-6wGfs2ARbSvv1TcoOaBTPi2dU8yBFeXpSLJCndOhpGpvrjUSiQBf0Cfu9WcqOYo8Vw8XJhP6yWprNNfxDArCoziCjZxaOWTs2Apz9bfu8AtamJX-TrrK1LTdSrgXuS2aM-pIwmtdOPuyeKJP_SsK20cvl6v-qOBqd1uz4xXiVZ6cPDDny8D7paUv1kDq1KJ0F4xdFzuJpywaRI_N89r9D_7eT_iqH_PCrU" theme={theme} styles={dsStyles} />
                                <PlaylistCard title="Top 50 Global" desc="Current favorites" imageUrl="https://lh3.googleusercontent.com/aida-public/AB6AXuBd0eu_NDK1U39f-JkEhc3HTNshbyaYpOF6y90jxDWADGNSEgWGLSWyMUPWrGf1V8LUH8K8XfMAaQv-4WWsoZvrvsWPTWWUlqsJT_n-0oi9mNSdzFwoy2dqRpNkqu9_ByXw8lRtIS-ofgI8Oh9z04Nku5IlMNBbl1bBCwKbbjtAPLMZ5if6eHAfJQTmbdsO51vskBtzw5uq-hiViIbsGedafYiIrZNozgCbDyEUUu7GB4b5b3h_Vy_zQZ6f49GyG3yhiadxxWEsP5M" theme={theme} styles={dsStyles} />
                            </ScrollView>
                        </View>
                    </ScrollView>
                </View>
            </View>
        </View>
    );
};

const Home = ({ onGetStarted }) => {
    const { theme, isDark } = useTheme();
    const [view, setView] = useState('PORTAL');

    if (view === 'DASHBOARD') {
        return <Dashboard onBack={() => setView('PORTAL')} onGetStarted={onGetStarted} theme={theme} isDark={isDark} onNavigate={setView} />;
    }

    if (view === 'HOW_TO_USE') {
        return <HowToUse onBack={() => setView('DASHBOARD')} />;
    }

    return <SonicPortal onEnter={() => setView('DASHBOARD')} />;
};

const styles = StyleSheet.create({
    portalContainer: {
        flex: 1,
        backgroundColor: '#0a050f',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    portalBg: {
        ...StyleSheet.absoluteFillObject,
        opacity: 0.6,
    },
    bgAura: {
        position: 'absolute',
        width: 600,
        height: 600,
        borderRadius: 300,
        opacity: 0.2,
        ...(Platform.OS === 'web' ? { filter: 'blur(120px)' } : {}),
    },
    portalContent: {
        alignItems: 'center',
        zIndex: 10,
        width: '100%',
    },
    heroPoetry: {
        alignItems: 'center',
        marginBottom: 60,
    },
    entrySubtitle: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 4,
        marginBottom: 16,
    },
    entryTitle: {
        color: '#FFF',
        fontSize: 56,
        fontWeight: '900',
        textAlign: 'center',
        lineHeight: 64,
        letterSpacing: -2,
    },
    orbWrapper: {
        width: 280,
        height: 280,
        justifyContent: 'center',
        alignItems: 'center',
        alignItems: 'center',
    },
    orbLayer: {
        position: 'absolute',
        borderRadius: 999,
        borderWidth: 1,
    },
    orbLayer1: {
        position: 'absolute',
        borderRadius: 999,
        borderWidth: 1,
        width: 280,
        height: 280,
        borderColor: 'rgba(157, 37, 244, 0.2)',
        backgroundColor: 'rgba(157, 37, 244, 0.05)',
        ...(Platform.OS === 'web' ? {
            boxShadow: '0 0 40px rgba(157, 37, 244, 0.2)'
        } : {}),
    },
    orbLayer2: {
        position: 'absolute',
        borderRadius: 999,
        borderWidth: 1,
        width: 200,
        height: 200,
        borderColor: 'rgba(217, 70, 239, 0.3)',
        backgroundColor: 'rgba(217, 70, 239, 0.1)',
        ...(Platform.OS === 'web' ? {
            boxShadow: '0 0 30px rgba(217, 70, 239, 0.15)'
        } : {}),
    },
    orbLayer3: {
        width: 120,
        height: 120,
        backgroundColor: '#9d25f4',
        justifyContent: 'center',
        alignItems: 'center',
        ...(Platform.OS === 'web' ? {
            boxShadow: '0 0 60px #9d25f4',
            transition: 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
        } : {}),
    },
    orbHoverHint: {
        position: 'absolute',
        bottom: -60,
    },
    hintText: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 2,
    },
    portalActive: {},
    entryFooter: {
        position: 'absolute',
        bottom: -height * 0.2,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 40,
    },
    footerStat: {
        alignItems: 'center',
    },
    statNum: {
        color: '#FFF',
        fontSize: 18,
        fontWeight: '900',
    },
    statDesc: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 9,
        fontWeight: '700',
        letterSpacing: 1,
    },
    footerDivider: {
        width: 1,
        height: 30,
        backgroundColor: 'rgba(255,255,255,0.1)',
    }
});

const createDashboardStyles = (theme, isDark) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.background,
    },
    orb: {
        position: 'absolute',
        borderRadius: 9999,
        opacity: 0.15,
        ...(Platform.OS === 'web' ? { filter: 'blur(100px)' } : { opacity: 0.05 }),
    },
    layout: {
        flex: 1,
        flexDirection: 'row',
    },
    sidebar: {
        width: 256,
        backgroundColor: isDark ? 'rgba(26, 16, 34, 0.7)' : 'rgba(255, 255, 255, 0.6)',
        borderRightWidth: 1,
        borderColor: isDark ? 'rgba(157, 37, 244, 0.1)' : 'rgba(0,0,0,0.05)',
        ...(Platform.OS === 'web' ? { backdropFilter: 'blur(12px)' } : {}),
        flexDirection: 'column',
        display: Platform.OS === 'web' ? 'flex' : 'none',
    },
    sidebarHeader: {
        padding: 24,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    logoIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: theme.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    logoText: {
        fontSize: 20,
        fontWeight: '800',
        color: theme.text,
        letterSpacing: -0.5,
    },
    premiumText: {
        fontSize: 10,
        fontWeight: '700',
        color: theme.primary,
        letterSpacing: 1.5,
    },
    navMenu: {
        flex: 1,
        paddingHorizontal: 16,
        paddingTop: 16,
        gap: 4,
    },
    navItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 12,
        gap: 12,
    },
    navItemActive: {
        backgroundColor: theme.primary,
    },
    navText: {
        fontSize: 14,
        fontWeight: '600',
        color: theme.textSecondary,
    },
    navTextActive: {
        color: '#FFF',
    },
    sidebarFooter: {
        padding: 24,
    },
    proBanner: {
        padding: 16,
        borderRadius: 16,
        backgroundColor: isDark ? 'rgba(157, 37, 244, 0.1)' : 'rgba(157, 37, 244, 0.05)',
        borderWidth: 1,
        borderColor: 'rgba(157, 37, 244, 0.2)',
    },
    proTitle: {
        fontSize: 12,
        fontWeight: '800',
        color: theme.primary,
        marginBottom: 4,
    },
    proDesc: {
        fontSize: 12,
        color: theme.textSecondary,
        marginBottom: 12,
    },
    proButton: {
        backgroundColor: theme.primary,
        paddingVertical: 8,
        borderRadius: 8,
        alignItems: 'center',
    },
    proButtonText: {
        color: '#FFF',
        fontSize: 12,
        fontWeight: '700',
    },
    mainArea: {
        flex: 1,
        overflow: 'hidden',
    },
    topHeader: {
        height: 80,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 32,
        backgroundColor: isDark ? 'rgba(26, 16, 34, 0.8)' : 'rgba(247, 245, 248, 0.8)',
        zIndex: 10,
        ...(Platform.OS === 'web' ? { backdropFilter: 'blur(12px)' } : {}),
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: isDark ? 'rgba(157, 37, 244, 0.05)' : 'rgba(0,0,0,0.04)',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 999,
        width: 380,
    },
    searchIcon: {
        marginRight: 8,
    },
    searchTextPlaceholder: {
        color: theme.textMuted,
        fontSize: 14,
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    iconButton: {
        padding: 8,
    },
    storeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 999,
        gap: 8,
    },
    storeText: {
        color: theme.text,
        fontSize: 14,
        fontWeight: '600',
    },
    scrollArea: {
        flex: 1,
    },
    scrollContent: {
        padding: 32,
        paddingBottom: 120,
        gap: 40,
    },
    heroBanner: {
        minHeight: 380,
        borderRadius: 24,
        overflow: 'hidden',
        justifyContent: 'flex-end',
        padding: 40,
    },
    heroGradient: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: '80%',
    },
    heroContent: {
        zIndex: 10,
        maxWidth: 600,
    },
    heroBadge: {
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 999,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
        marginBottom: 16,
    },
    heroBadgeText: {
        color: '#FFF',
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 1,
    },
    heroTitle: {
        fontSize: 64,
        fontWeight: '900',
        color: '#FFF',
        marginBottom: 16,
        letterSpacing: -2,
    },
    heroSubtitle: {
        fontSize: 18,
        color: 'rgba(255,255,255,0.8)',
        lineHeight: 28,
        marginBottom: 32,
    },
    heroActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    playAlbumBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.primary,
        paddingHorizontal: 32,
        paddingVertical: 16,
        borderRadius: 16,
        gap: 12,
    },
    playAlbumText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '800',
    },
    howToUseBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.15)',
        paddingHorizontal: 24,
        paddingVertical: 16,
        borderRadius: 16,
        gap: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    howToText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '800',
    },
    section: {
        gap: 24,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    sectionTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: theme.text,
        letterSpacing: -0.5,
    },
    viewAllText: {
        fontSize: 14,
        fontWeight: '700',
        color: theme.primary,
    },
    pulseIndicator: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#22c55e',
        ...(Platform.OS === 'web' ? { boxShadow: '0 0 10px #22c55e' } : {}),
    },
    pulseGrid: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        height: 60,
    },
    pulseBar: {
        width: 4,
        borderRadius: 2,
        backgroundColor: theme.primary,
    },
    playlistsScroll: {
        gap: 24,
        paddingBottom: 16,
    },
    playlistCard: {
        width: 200,
    },
    playlistImage: {
        width: 200,
        height: 200,
        borderRadius: 16,
        marginBottom: 16,
    },
    playlistImageOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.2)',
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        opacity: 0,
    },
    playlistPlayBtn: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#FFF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    playlistTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: theme.text,
        marginBottom: 4,
    },
    playlistDesc: {
        fontSize: 12,
        color: theme.textSecondary,
        fontWeight: '500',
    },
    songRowItem: {
        width: Platform.OS === 'web' ? '30%' : '100%',
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 16,
        backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
        gap: 16,
    },
    songRowImage: {
        width: 56,
        height: 56,
        borderRadius: 12,
    },
    songRowInfo: {
        flex: 1,
    },
    songRowTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: theme.text,
        marginBottom: 4,
    },
    songRowArtist: {
        fontSize: 12,
        color: theme.textSecondary,
    },
    songRowActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    songRowTime: {
        fontSize: 12,
        color: theme.textSecondary,
        marginLeft: 8,
    },
});

export default Home;
