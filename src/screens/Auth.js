import React, { useState, useMemo, useRef, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView, Platform, Animated, Dimensions } from 'react-native';
import { webAlert } from '../utils/alert';
import { supabase } from '../lib/supabase';
import { useTheme } from '../theme/ThemeContext';
import { Music, Lightbulb, Check, Sparkles } from 'lucide-react-native';

const { width, height } = Dimensions.get('window');

const GENRES = ['Pop', 'Rock', 'Hip Hop', 'Jazz', 'Classical', 'Electronic', 'Lofi', 'R&B', 'Country', 'Metal', 'Indie', 'K-Pop'];

const GENRE_EMOJIS = {
    'Pop': '🎤', 'Rock': '🎸', 'Hip Hop': '🎧', 'Jazz': '🎷',
    'Classical': '🎻', 'Electronic': '⚡', 'Lofi': '🌙', 'R&B': '💜',
    'Country': '🤠', 'Metal': '🤘', 'Indie': '🌿', 'K-Pop': '⭐'
};

const FloatingOrb = ({ style, color, size = 150 }) => {
    const anim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(anim, { toValue: 1, duration: 4000 + Math.random() * 2000, useNativeDriver: false }),
                Animated.timing(anim, { toValue: 0, duration: 4000 + Math.random() * 2000, useNativeDriver: false })
            ])
        ).start();
    }, []);

    const translateY = anim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -30]
    });

    const scale = anim.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 1.1]
    });

    return (
        <Animated.View style={[
            style,
            {
                width: size,
                height: size,
                borderRadius: size / 2,
                backgroundColor: color,
                transform: [{ translateY }, { scale }],
                ...(Platform.OS === 'web' ? { filter: 'blur(60px)' } : { opacity: 0.2 })
            }
        ]} />
    );
};

// The Night Lamp Gateway Wrapper
const NightLampGateway = ({ children, isIgnited, onIgnite, theme, isDark, styles }) => {
    const fadeAnim = useRef(new Animated.Value(1)).current;
    const lightAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (isIgnited) {
            Animated.parallel([
                Animated.timing(fadeAnim, { toValue: 0, duration: 600, useNativeDriver: false }),
                Animated.spring(lightAnim, { toValue: 1, tension: 40, friction: 8, useNativeDriver: false })
            ]).start();
        }
    }, [isIgnited]);

    const bgOpacity = lightAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 0]
    });

    const lampScale = lightAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 0.4]
    });

    const lampTranslateY = lightAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -height / 2.5]
    });

    const lampTranslateX = lightAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, width / 2.5]
    });

    const contentOpacity = lightAnim.interpolate({
        inputRange: [0.5, 1],
        outputRange: [0, 1]
    });

    const contentTranslateY = lightAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [100, 0]
    });

    return (
        <View style={styles.gatewayContainer}>
            {/* Dark Room Background */}
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#050508', opacity: bgOpacity }]} />

            {/* Glowing Light Burst Background (Ignited state background) */}
            <Animated.View style={[StyleSheet.absoluteFill, {
                backgroundColor: theme.background,
                opacity: lightAnim,
                ...(Platform.OS === 'web' ? {
                    backgroundImage: `radial-gradient(circle at top right, ${theme.primaryGlow || 'rgba(187,134,252,0.15)'} 0%, ${theme.background} 60%)`
                } : {})
            }]} />

            {!isIgnited && (
                <Animated.View style={[styles.preIgnitionText, { opacity: fadeAnim }]}>
                    <Text style={styles.darkText}>The room is dark.</Text>
                    <Text style={styles.darkSubText}>Turn on the lamp to enter the studio.</Text>
                </Animated.View>
            )}

            <Animated.View style={[
                styles.lampWrapper,
                {
                    transform: [
                        { scale: lampScale },
                        { translateY: lampTranslateY },
                        { translateX: Platform.OS === 'web' ? lampTranslateX : 0 } // Move to corner on Web
                    ]
                }
            ]}>
                <TouchableOpacity activeOpacity={0.9} onPress={onIgnite} style={styles.lampHitbox}>
                    <View style={[styles.neomorphicLampBase, {
                        borderColor: isIgnited ? theme.primary : 'rgba(255,255,255,0.05)',
                        ...(Platform.OS === 'web' ? {
                            boxShadow: isIgnited
                                ? `0 0 80px ${theme.primary}, inset 0 0 20px ${theme.primary}`
                                : '10px 10px 30px rgba(0,0,0,0.8), -10px -10px 30px rgba(255,255,255,0.02), inset 4px 4px 10px rgba(0,0,0,0.5), inset -4px -4px 10px rgba(255,255,255,0.05)'
                        } : {})
                    }]}>
                        <Lightbulb size={64} color={isIgnited ? '#FFF' : 'rgba(255,255,255,0.2)'} fill={isIgnited ? '#FFF' : 'transparent'} />
                    </View>
                    <View style={styles.pullChain} />
                    <View style={styles.pullKnob} />
                </TouchableOpacity>
            </Animated.View>

            <Animated.View style={[StyleSheet.absoluteFill, { opacity: contentOpacity, transform: [{ translateY: contentTranslateY }], pointerEvents: isIgnited ? 'auto' : 'none' }]}>
                {children}
            </Animated.View>
        </View>
    );
};

export default function Auth({ onAuthSuccess, onGuestEntry }) {
    const { theme, isDark } = useTheme();
    const [isIgnited, setIsIgnited] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [loading, setLoading] = useState(false);
    const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'genres' | 'forgot'
    const [selectedGenres, setSelectedGenres] = useState([]);
    const [authError, setAuthError] = useState(null);
    const [infoMessage, setInfoMessage] = useState(null);

    const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);

    // Validate inputs before submitting
    function validateInputs() {
        if (!email.trim()) {
            setAuthError('Please enter your email address.');
            return false;
        }
        // Basic email format check
        if (!/\S+@\S+\.\S+/.test(email.trim())) {
            setAuthError('Please enter a valid email address.');
            return false;
        }
        if (mode !== 'forgot' && !password) {
            setAuthError('Please enter your password.');
            return false;
        }
        if (mode !== 'forgot' && password.length < 6) {
            setAuthError('Password must be at least 6 characters.');
            return false;
        }
        return true;
    }

    async function signInWithEmail() {
        if (!validateInputs()) return;
        setLoading(true);
        setAuthError(null);
        try {
            const { error, data } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password: password,
            });

            if (error) {
                console.warn('Sign In Error:', error.message);
                if (error.message === 'Email not confirmed') {
                    setAuthError('EMAIL_NOT_CONFIRMED');
                } else if (error.message === 'Invalid login credentials') {
                    setAuthError('NO_USER_FOUND');
                } else if (error.message?.includes('Failed to fetch') || error.name === 'AuthRetryableFetchError') {
                    setAuthError('CONNECTION_ERROR');
                } else {
                    setAuthError(error.message);
                }
            } else if (data?.session) {
                // Successfully signed in — ensure profile exists, then navigate
                await ensureProfile(data.session.user);
                if (onAuthSuccess) onAuthSuccess();
            }
        } catch (err) {
            console.warn('Sign-in network error:', err.message);
            setAuthError('CONNECTION_ERROR');
        }
        setLoading(false);
    }

    async function signUpWithEmail() {
        if (!validateInputs()) return;
        setLoading(true);
        setAuthError(null);
        try {
            const { error, data } = await supabase.auth.signUp({
                email: email.trim(),
                password: password,
                options: {
                    data: {
                        display_name: displayName.trim() || undefined,
                    },
                },
            });

            if (error) {
                console.warn('Sign Up Error:', error.message);
                if (error.message?.includes('already registered') || error.message?.includes('already been registered')) {
                    setAuthError('This email is already registered. Try signing in instead.');
                } else if (error.message?.includes('Failed to fetch') || error.name === 'AuthRetryableFetchError') {
                    setAuthError('CONNECTION_ERROR');
                } else {
                    setAuthError(error.message);
                }
            } else if (!data?.session) {
                // Email confirmation required
                setInfoMessage('A confirmation link has been sent to your email. Please verify your account, then sign in.');
                setMode('login');
            } else {
                // Auto-confirmed — session is active, go to genre picker
                await ensureProfile(data.session.user);
                setMode('genres');
            }
        } catch (err) {
            console.warn('Sign-up network error:', err.message);
            setAuthError('CONNECTION_ERROR');
        }
        setLoading(false);
    }

    async function handleForgotPassword() {
        if (!email.trim()) {
            setAuthError('Please enter your email address first.');
            return;
        }
        if (!/\S+@\S+\.\S+/.test(email.trim())) {
            setAuthError('Please enter a valid email address.');
            return;
        }
        setLoading(true);
        setAuthError(null);
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
                redirectTo: typeof window !== 'undefined' ? `${window.location.origin}` : undefined,
            });
            if (error) {
                setAuthError(error.message);
            } else {
                setInfoMessage('Password reset link sent! Check your email inbox.');
                setMode('login');
            }
        } catch (err) {
            console.error('Reset password error:', err);
            setAuthError('CONNECTION_ERROR');
        }
        setLoading(false);
    }

    async function resendConfirmation() {
        if (!email.trim()) {
            webAlert('Error', 'Please enter your email address first.');
            return;
        }
        setLoading(true);
        try {
            const { error } = await supabase.auth.resend({
                type: 'signup',
                email: email.trim(),
            });
            if (error) webAlert('Error', error.message);
            else webAlert('Success', 'Confirmation email resent! Check your inbox.');
        } catch (err) {
            webAlert('Error', 'Could not resend. Please try again later.');
        }
        setLoading(false);
    }

    // Create or verify profile exists in the profiles table
    async function ensureProfile(user) {
        if (!user) return;
        try {
            const { data: existingProfile } = await supabase
                .from('profiles')
                .select('id')
                .eq('id', user.id)
                .maybeSingle();

            if (!existingProfile) {
                await supabase.from('profiles').upsert({
                    id: user.id,
                    email: user.email,
                    username: user.user_metadata?.display_name || user.email?.split('@')[0] || null,
                    updated_at: new Date().toISOString(),
                });
            }
        } catch (err) {
            console.warn('Could not ensure profile (table may not exist yet):', err);
        }
    }

    async function saveProfile() {
        setLoading(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();

            if (!user) {
                setLoading(false);
                return;
            }

            const { error } = await supabase
                .from('profiles')
                .upsert({
                    id: user.id,
                    email: user.email,
                    username: displayName.trim() || user.email?.split('@')[0] || null,
                    genres: selectedGenres,
                    updated_at: new Date().toISOString(),
                });

            if (error) {
                console.error('Error saving profile:', error);
                if (error.message?.includes('not found') || error.code === '42P01') {
                    webAlert(
                        'Database Setup Required',
                        'The "profiles" table was not found. Please ensure you have run the SQL schema in your Supabase dashboard.'
                    );
                } else {
                    webAlert('Error', error.message);
                }
            } else {
                // Profile saved — navigate to the app
                if (onAuthSuccess) onAuthSuccess();
            }
        } catch (err) {
            console.error('Profile save error:', err);
            webAlert('Error', 'Something went wrong. Please try again.');
        }
        setLoading(false);
    }

    const toggleGenre = (genre) => {
        if (selectedGenres.includes(genre)) {
            setSelectedGenres(prev => prev.filter(g => g !== genre));
        } else {
            setSelectedGenres(prev => [...prev, genre]);
        }
    };

    const renderGenres = () => (
        <View style={styles.container}>
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
                <FloatingOrb style={{ position: 'absolute', top: -60, right: -60 }} color={theme.primaryGlow || 'rgba(168,85,247,0.15)'} />
                <FloatingOrb style={{ position: 'absolute', bottom: '10%', left: -80 }} color={theme.secondaryGlow || 'rgba(236,72,153,0.1)'} size={250} />
            </View>
            <View style={styles.genreContent}>
                <Sparkles size={40} color={theme.primary} style={{ marginBottom: 16 }} />
                <Text style={styles.title}>Your Taste</Text>
                <Text style={styles.subtitle}>Pick genres you love for better matchings.</Text>

                <ScrollView contentContainerStyle={styles.genreGrid} style={{ maxHeight: 400, marginTop: 28 }} showsVerticalScrollIndicator={false}>
                    {GENRES.map(genre => (
                        <TouchableOpacity
                            key={genre}
                            style={[
                                styles.genreItem,
                                selectedGenres.includes(genre) && styles.genreItemSelected
                            ]}
                            onPress={() => toggleGenre(genre)}
                            activeOpacity={0.8}
                        >
                            <Text style={styles.genreEmoji}>{GENRE_EMOJIS[genre]}</Text>
                            <Text style={[
                                styles.genreText,
                                selectedGenres.includes(genre) && styles.genreTextSelected
                            ]}>{genre}</Text>
                            {selectedGenres.includes(genre) && <Check size={16} color="#FFF" />}
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                <TouchableOpacity
                    style={[styles.button, styles.primaryButton, { marginTop: 28 }, selectedGenres.length === 0 && { opacity: 0.5 }]}
                    onPress={saveProfile}
                    disabled={loading || selectedGenres.length === 0}
                    activeOpacity={0.85}
                >
                    {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.buttonText}>Finish Setup</Text>}
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={() => { if (onAuthSuccess) onAuthSuccess(); }}
                    style={{ marginTop: 16, alignItems: 'center' }}
                >
                    <Text style={{ color: theme.textSecondary, fontSize: 14, fontWeight: '600' }}>Skip for now</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderForgot = () => (
        <View style={styles.container}>
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
                <FloatingOrb style={{ position: 'absolute', top: -80, right: -80 }} color={theme.primaryGlow || 'rgba(168,85,247,0.15)'} size={300} />
                <FloatingOrb style={{ position: 'absolute', bottom: -60, left: -100 }} color={theme.secondaryGlow || 'rgba(236,72,153,0.1)'} size={280} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <View style={styles.logoContainer}>
                        <Music size={36} color="#FFF" />
                    </View>
                    <Text style={styles.title}>Musico</Text>
                    <Text style={styles.subtitle}>Reset your password</Text>
                </View>

                <View style={styles.form}>
                    <View style={styles.formCard}>
                        <Text style={styles.formTitle}>Forgot Password</Text>
                        <Text style={[styles.subtitle, { marginBottom: 8 }]}>
                            Enter your email and we'll send you a reset link.
                        </Text>

                        <Text style={styles.label}>Email Address</Text>
                        <View style={styles.inputWrapper}>
                            <TextInput
                                style={styles.input}
                                onChangeText={(text) => { setEmail(text); setAuthError(null); }}
                                value={email}
                                placeholder="email@address.com"
                                placeholderTextColor={theme.textMuted || theme.textSecondary}
                                autoCapitalize={'none'}
                                keyboardType="email-address"
                            />
                        </View>

                        {authError && authError !== 'EMAIL_NOT_CONFIRMED' && authError !== 'CONNECTION_ERROR' && (
                            <View style={styles.errorContainer}>
                                <Text style={styles.errorText}>{authError}</Text>
                            </View>
                        )}

                        {authError === 'CONNECTION_ERROR' && (
                            <View style={styles.errorContainer}>
                                <Text style={styles.errorText}>⚠️ Server Unreachable</Text>
                                <Text style={[styles.tipText, { marginTop: 8, fontStyle: 'normal' }]}>
                                    Could not connect to the backend. Please check your connection.
                                </Text>
                            </View>
                        )}

                        <TouchableOpacity
                            style={[styles.button, styles.primaryButton, { marginTop: 28 }]}
                            disabled={loading}
                            onPress={handleForgotPassword}
                            activeOpacity={0.85}
                        >
                            {loading ? (
                                <ActivityIndicator color="#FFF" />
                            ) : (
                                <Text style={styles.buttonText}>Send Reset Link</Text>
                            )}
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => { setMode('login'); setAuthError(null); setInfoMessage(null); }}
                            style={styles.switchMode}
                        >
                            <Text style={styles.switchText}>
                                Back to{' '}
                                <Text style={{ color: theme.primary, fontWeight: '800' }}>Sign In</Text>
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>
        </View>
    );

    const renderLoginSignup = () => (
        <View style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <View style={styles.logoContainer}>
                        <Music size={36} color="#FFF" />
                    </View>
                    <Text style={styles.title}>Musico</Text>
                    <Text style={styles.subtitle}>Stream together, anywhere.</Text>
                </View>

                <View style={styles.form}>
                    <View style={styles.formCard}>
                        <Text style={styles.formTitle}>{mode === 'login' ? 'Welcome Back' : 'Create Account'}</Text>

                        {/* Success/Info message banner */}
                        {infoMessage && (
                            <View style={styles.infoContainer}>
                                <Text style={styles.infoText}>✅ {infoMessage}</Text>
                            </View>
                        )}

                        {mode === 'signup' && (
                            <>
                                <Text style={styles.label}>Display Name</Text>
                                <View style={styles.inputWrapper}>
                                    <TextInput
                                        style={styles.input}
                                        onChangeText={(text) => { setDisplayName(text); setAuthError(null); }}
                                        value={displayName}
                                        placeholder="Your name (optional)"
                                        placeholderTextColor={theme.textMuted || theme.textSecondary}
                                        autoCapitalize={'words'}
                                    />
                                </View>
                            </>
                        )}

                        <Text style={styles.label}>Email Address</Text>
                        <View style={styles.inputWrapper}>
                            <TextInput
                                style={styles.input}
                                onChangeText={(text) => { setEmail(text); setAuthError(null); setInfoMessage(null); }}
                                value={email}
                                placeholder="email@address.com"
                                placeholderTextColor={theme.textMuted || theme.textSecondary}
                                autoCapitalize={'none'}
                                keyboardType="email-address"
                            />
                        </View>

                        <Text style={styles.label}>Password</Text>
                        <View style={styles.inputWrapper}>
                            <TextInput
                                style={styles.input}
                                onChangeText={(text) => { setPassword(text); setAuthError(null); }}
                                value={password}
                                secureTextEntry={true}
                                placeholder="••••••••"
                                placeholderTextColor={theme.textMuted || theme.textSecondary}
                                autoCapitalize={'none'}
                            />
                        </View>

                        {/* Forgot password link (login mode only) */}
                        {mode === 'login' && (
                            <TouchableOpacity
                                onPress={() => { setMode('forgot'); setAuthError(null); setInfoMessage(null); }}
                                style={{ alignSelf: 'flex-end', marginTop: 8 }}
                            >
                                <Text style={{ color: theme.primary, fontSize: 13, fontWeight: '600' }}>Forgot password?</Text>
                            </TouchableOpacity>
                        )}

                        {/* Error messages */}
                        {authError && authError !== 'EMAIL_NOT_CONFIRMED' && authError !== 'CONNECTION_ERROR' && authError !== 'NO_USER_FOUND' && (
                            <View style={styles.errorContainer}>
                                <Text style={styles.errorText}>{authError}</Text>
                            </View>
                        )}

                        {authError === 'NO_USER_FOUND' && (
                            <View style={styles.errorContainer}>
                                <Text style={styles.errorText}>
                                    🔍 No account found
                                </Text>
                                <Text style={[styles.tipText, { marginTop: 6, fontStyle: 'normal' }]}>
                                    No account exists with this email, or the password is incorrect.
                                </Text>
                                <TouchableOpacity
                                    onPress={() => { setMode('signup'); setAuthError(null); }}
                                    style={[styles.resendLink, { marginTop: 10 }]}
                                >
                                    <Text style={styles.resendLinkText}>Sign Up instead →</Text>
                                </TouchableOpacity>
                            </View>
                        )}

                        {authError === 'EMAIL_NOT_CONFIRMED' && (
                            <View style={styles.errorContainer}>
                                <Text style={styles.errorText}>
                                    Your email is not confirmed. Please check your inbox or spam folder.
                                </Text>
                                <TouchableOpacity onPress={resendConfirmation} style={styles.resendLink}>
                                    {loading ? <ActivityIndicator size="small" color={theme.primary} /> : <Text style={styles.resendLinkText}>Resend Confirmation Email</Text>}
                                </TouchableOpacity>

                                <View style={styles.tipBox}>
                                    <Text style={styles.tipText}>
                                        Tip: You can disable "Confirm Email" in your Supabase Auth settings to skip this step during development.
                                    </Text>
                                </View>
                            </View>
                        )}

                        {authError === 'CONNECTION_ERROR' && (
                            <View style={styles.errorContainer}>
                                <Text style={styles.errorText}>
                                    ⚠️ Server Unreachable
                                </Text>
                                <Text style={[styles.tipText, { marginTop: 8, fontStyle: 'normal' }]}>
                                    Could not connect to the backend. Common causes:{'\n'}
                                    • Supabase project is paused (free tier){'\n'}
                                    • No internet connection{'\n'}
                                    • Invalid Supabase URL in .env
                                </Text>
                            </View>
                        )}

                        <TouchableOpacity
                            style={[styles.button, styles.primaryButton, { marginTop: 28 }]}
                            disabled={loading}
                            onPress={() => mode === 'login' ? signInWithEmail() : signUpWithEmail()}
                            activeOpacity={0.85}
                        >
                            {loading ? (
                                <ActivityIndicator color="#FFF" />
                            ) : (
                                <Text style={styles.buttonText}>
                                    {mode === 'login' ? 'Enter Studio' : 'Create Credentials'}
                                </Text>
                            )}
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => { setMode(mode === 'login' ? 'signup' : 'login'); setAuthError(null); setInfoMessage(null); }}
                            style={styles.switchMode}
                        >
                            <Text style={styles.switchText}>
                                {mode === 'login'
                                    ? "Don't have an account? "
                                    : "Already have an account? "}
                                <Text style={{ color: theme.primary, fontWeight: '800' }}>
                                    {mode === 'login' ? 'Sign Up' : 'Sign In'}
                                </Text>
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => { if (onGuestEntry) onGuestEntry(); }}
                            style={{ alignSelf: 'center', marginTop: 24, paddingVertical: 12 }}
                        >
                            <Text style={{ color: theme.textSecondary, fontSize: 13, fontWeight: '700', textDecorationLine: 'underline' }}>
                                Bypass / Enter as Guest
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>
        </View>
    );

    return (
        <NightLampGateway isIgnited={isIgnited} onIgnite={() => setIsIgnited(true)} theme={theme} isDark={isDark} styles={styles}>
            {mode === 'genres' && renderGenres()}
            {mode === 'forgot' && renderForgot()}
            {(mode === 'login' || mode === 'signup') && renderLoginSignup()}
        </NightLampGateway>
    );
}

const createStyles = (theme, isDark) => StyleSheet.create({
    gatewayContainer: {
        flex: 1,
        backgroundColor: '#0a0a0f',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    preIgnitionText: {
        position: 'absolute',
        top: '25%',
        alignItems: 'center',
    },
    darkText: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 24,
        fontWeight: '700',
        letterSpacing: 2,
    },
    darkSubText: {
        color: 'rgba(255,255,255,0.3)',
        fontSize: 14,
        marginTop: 8,
    },
    lampWrapper: {
        position: 'absolute',
        zIndex: 50,
        justifyContent: 'center',
        alignItems: 'center',
    },
    lampHitbox: {
        alignItems: 'center',
        padding: 20,
    },
    neomorphicLampBase: {
        width: 140,
        height: 140,
        borderRadius: 70,
        backgroundColor: '#111',
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2,
    },
    pullChain: {
        width: 4,
        height: 60,
        backgroundColor: 'rgba(255,255,255,0.1)',
        marginTop: -10,
        zIndex: 1,
    },
    pullKnob: {
        width: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: 'rgba(255,255,255,0.3)',
    },
    container: {
        flex: 1,
        backgroundColor: theme.background,
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        padding: 24,
    },
    genreContent: {
        flex: 1,
        justifyContent: 'center',
        padding: 32,
    },
    header: {
        alignItems: 'center',
        marginBottom: 36,
    },
    logoContainer: {
        width: 72,
        height: 72,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
        ...(Platform.OS === 'web' ? {
            backgroundImage: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
            boxShadow: `0 8px 24px ${theme.primaryGlow || 'rgba(168,85,247,0.3)'}`,
        } : {
            backgroundColor: theme.primary,
        }),
    },
    title: {
        fontSize: 30,
        fontWeight: '900',
        color: theme.text,
        letterSpacing: 1,
        ...(Platform.OS === 'web' ? {
            fontFamily: "'Space Grotesk', 'Inter', sans-serif",
        } : {}),
    },
    subtitle: {
        fontSize: 15,
        color: theme.textSecondary,
        marginTop: 8,
    },
    form: {
        width: '100%',
        maxWidth: 420,
        alignSelf: 'center',
    },
    formCard: {
        backgroundColor: isDark ? 'rgba(20, 20, 31, 0.6)' : 'rgba(255, 255, 255, 0.8)',
        borderRadius: 24,
        padding: 28,
        borderWidth: 1,
        borderColor: theme.accent,
        ...(Platform.OS === 'web' ? {
            backdropFilter: 'blur(20px)',
            boxShadow: isDark
                ? '0 20px 50px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.05)'
                : '0 20px 50px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.5)',
        } : {}),
    },
    formTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: theme.text,
        marginBottom: 24,
        ...(Platform.OS === 'web' ? {
            fontFamily: "'Space Grotesk', 'Inter', sans-serif",
        } : {}),
    },
    label: {
        color: theme.textSecondary,
        fontSize: 13,
        fontWeight: '700',
        marginBottom: 8,
        marginTop: 16,
        letterSpacing: 0.3,
        textTransform: 'uppercase',
    },
    inputWrapper: {
        borderRadius: 14,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: theme.accent,
        ...(Platform.OS === 'web' ? {
            transition: 'border-color 0.2s ease',
        } : {}),
    },
    input: {
        backgroundColor: isDark ? 'rgba(30, 41, 59, 0.5)' : 'rgba(241, 245, 249, 0.8)',
        color: theme.text,
        padding: 16,
        fontSize: 16,
    },
    button: {
        height: 54,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    primaryButton: {
        ...(Platform.OS === 'web' ? {
            backgroundImage: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
            boxShadow: `0 8px 24px ${theme.primaryGlow || 'rgba(168,85,247,0.3)'}`,
            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        } : {
            backgroundColor: theme.primary,
        }),
    },
    buttonText: {
        color: '#FFF',
        fontSize: 17,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    switchMode: {
        marginTop: 24,
        alignItems: 'center',
    },
    switchText: {
        color: theme.textSecondary,
        fontSize: 14,
        fontWeight: '600',
    },
    infoContainer: {
        marginTop: 16,
        marginBottom: 8,
        padding: 16,
        backgroundColor: 'rgba(16, 185, 129, 0.08)',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: 'rgba(16, 185, 129, 0.2)',
    },
    infoText: {
        color: '#10B981',
        fontSize: 14,
        textAlign: 'center',
        fontWeight: '600',
        lineHeight: 20,
    },
    errorContainer: {
        marginTop: 16,
        padding: 16,
        backgroundColor: 'rgba(239, 68, 68, 0.08)',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.2)',
    },
    errorText: {
        color: '#EF4444',
        fontSize: 14,
        textAlign: 'center',
        fontWeight: '600',
    },
    resendLink: {
        marginTop: 12,
        alignItems: 'center',
    },
    resendLinkText: {
        color: theme.primary,
        fontSize: 14,
        fontWeight: '700',
        textDecorationLine: 'underline',
    },
    tipBox: {
        marginTop: 16,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: 'rgba(239, 68, 68, 0.15)',
    },
    tipText: {
        color: theme.textSecondary,
        fontSize: 12,
        fontStyle: 'italic',
        textAlign: 'center',
    },
    genreGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        paddingVertical: 12,
    },
    genreItem: {
        paddingHorizontal: 18,
        paddingVertical: 12,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: theme.accent,
        backgroundColor: isDark ? 'rgba(20, 20, 31, 0.6)' : 'rgba(255, 255, 255, 0.8)',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        ...(Platform.OS === 'web' ? {
            backdropFilter: 'blur(10px)',
            transition: 'all 0.2s ease',
        } : {}),
    },
    genreItemSelected: {
        borderColor: theme.primary,
        ...(Platform.OS === 'web' ? {
            backgroundImage: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
            boxShadow: `0 4px 12px ${theme.primaryGlow || 'rgba(168,85,247,0.3)'}`,
        } : {
            backgroundColor: theme.primary,
        }),
    },
    genreEmoji: {
        fontSize: 18,
    },
    genreText: {
        color: theme.text,
        fontWeight: '600',
        fontSize: 14,
    },
    genreTextSelected: {
        color: '#FFF',
    },
});
