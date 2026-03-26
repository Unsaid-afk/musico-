import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { ChevronLeft, Info, Music2, Users, Radio, Disc, Zap } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';

const FeatureSection = ({ title, icon: Icon, description, items, theme, isDark }) => (
    <View style={[styles.section, { backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : '#fff', borderColor: isDark ? 'rgba(255,255,255,0.05)' : '#eee' }]}>
        <View style={styles.sectionHeader}>
            <View style={[styles.iconBox, { backgroundColor: theme.primary + '20' }]}>
                <Icon color={theme.primary} size={24} />
            </View>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
        </View>
        <Text style={[styles.sectionDesc, { color: theme.textSecondary }]}>{description}</Text>

        <View style={styles.itemsList}>
            {items.map((item, idx) => (
                <View key={idx} style={styles.listItem}>
                    <View style={[styles.bullet, { backgroundColor: theme.primary }]} />
                    <View>
                        <Text style={[styles.itemTitle, { color: theme.text }]}>{item.title}</Text>
                        <Text style={[styles.itemDesc, { color: theme.textMuted }]}>{item.desc}</Text>
                    </View>
                </View>
            ))}
        </View>
    </View>
);

const HowToUse = ({ onBack }) => {
    const { theme, isDark } = useTheme();

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <View style={[styles.header, { borderBottomColor: isDark ? 'rgba(255,255,255,0.05)' : '#f0f0f0' }]}>
                <TouchableOpacity onPress={onBack} style={styles.backBtn}>
                    <ChevronLeft color={theme.text} size={24} />
                    <Text style={[styles.backText, { color: theme.text }]}>Back to Dashboard</Text>
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.heroSection}>
                    <Info size={48} color={theme.primary} style={{ marginBottom: 16 }} />
                    <Text style={[styles.heroTitle, { color: theme.text }]}>How to Use Musico</Text>
                    <Text style={[styles.heroSubtitle, { color: theme.textSecondary }]}>
                        Welcome to Musico - the ultimate collaborative music and jamming platform.
                        Here is everything you need to know about using all the features of the app.
                    </Text>
                </View>

                <FeatureSection
                    title="Jams (Room Browser)"
                    icon={Radio}
                    theme={theme}
                    isDark={isDark}
                    description="Join public or private rooms to listen to music simultaneously with friends and others."
                    items={[
                        { title: "Browse Rooms", desc: "View all active public rooms. See what song is currently playing and how many listeners are attending." },
                        { title: "Create a Room", desc: "Start your own Jam. Set a custom name, choose privacy (public/private) with passwords, and become the Host." },
                        { title: "Join Private Room", desc: "Use the custom private room ID or password from your friend to join their exclusive jam session." },
                        { title: "Solo Mode", desc: "Want to listen alone? Use Personal Mode to jam without creating a room or syncing with others." }
                    ]}
                />

                <FeatureSection
                    title="Jam Session / Player"
                    icon={Disc}
                    theme={theme}
                    isDark={isDark}
                    description="The main interface once you are inside a Jam. Syncs music universally across all users."
                    items={[
                        { title: "Video Player", desc: "Watch the music video with the group. Perfect sync across all devices." },
                        { title: "Aura / Creative Mode", desc: "Experience the immersive vinyl visualizer and dynamic aura ring that pulses with the music vibe." },
                        { title: "Lyrics Mode", desc: "Follow along with real-time synced lyrics parsed automatically or read standard lyrical text." },
                        { title: "Player Controls", desc: "Only the Host and granted DJs can pause, play, skip, or change the time. Actions sync automatically for everyone." }
                    ]}
                />

                <FeatureSection
                    title="Search & Queue"
                    icon={Music2}
                    theme={theme}
                    isDark={isDark}
                    description="Find and play songs from a massive repository."
                    items={[
                        { title: "Search Songs", desc: "Type in any artist, title, or album. Musico pulls results directly from YouTube in real-time." },
                        { title: "Play Now", desc: "Hosts and DJs can tap on a song to instantly swap the current track for everyone in the room." },
                        { title: "Queue Songs", desc: "Add songs to a collaborative queue for continuous playback. Users can take turns queueing tracks." }
                    ]}
                />

                <FeatureSection
                    title="Squads & Chat"
                    icon={Users}
                    theme={theme}
                    isDark={isDark}
                    description="Connect with your community. Discuss the music inside Jam sessions or Squads."
                    items={[
                        { title: "Live Chat", desc: "Tap the chat icon during a jam to open the sidebar chat. Chat persists and relates directly to the current room." },
                        { title: "Host Moderation", desc: "Hosts can manage the room, kick members, grant DJ access, or delete the room instantly." },
                        { title: "Member List", desc: "View who is currently vibing with you in the session." }
                    ]}
                />

                <FeatureSection
                    title="Pro Features"
                    icon={Zap}
                    theme={theme}
                    isDark={isDark}
                    description="Enhance your experience with premium options (upcoming)."
                    items={[
                        { title: "Ad-free experience", desc: "Uninterrupted sessions." },
                        { title: "High-Fidelity Audio", desc: "Better bitrate for true audiophiles." },
                        { title: "Store & Merch", desc: "Explore the internal store for exclusive badges, skins, and merchandise." }
                    ]}
                />

            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        height: 70,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 24,
        borderBottomWidth: 1,
        ...(Platform.OS === 'web' ? { backdropFilter: 'blur(10px)' } : {}),
    },
    backBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    backText: {
        fontSize: 16,
        fontWeight: '600',
    },
    content: {
        padding: 32,
        maxWidth: 1000,
        alignSelf: 'center',
        width: '100%',
        paddingBottom: 80,
    },
    heroSection: {
        alignItems: 'center',
        marginBottom: 48,
        marginTop: 24,
    },
    heroTitle: {
        fontSize: 40,
        fontWeight: '900',
        marginBottom: 16,
        textAlign: 'center',
    },
    heroSubtitle: {
        fontSize: 16,
        lineHeight: 26,
        textAlign: 'center',
        maxWidth: 600,
    },
    section: {
        padding: 32,
        borderRadius: 24,
        borderWidth: 1,
        marginBottom: 24,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        marginBottom: 12,
    },
    iconBox: {
        width: 48,
        height: 48,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    sectionTitle: {
        fontSize: 24,
        fontWeight: '800',
    },
    sectionDesc: {
        fontSize: 15,
        marginBottom: 24,
        lineHeight: 22,
    },
    itemsList: {
        gap: 20,
    },
    listItem: {
        flexDirection: 'row',
        gap: 16,
    },
    bullet: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginTop: 6,
    },
    itemTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 4,
    },
    itemDesc: {
        fontSize: 14,
        lineHeight: 20,
    }
});

export default HowToUse;
