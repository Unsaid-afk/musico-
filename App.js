import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, StatusBar, SafeAreaView, TouchableOpacity, Text, Platform, Animated } from 'react-native';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { ChevronLeft, Sun, Moon } from 'lucide-react-native';
import { supabase } from './src/lib/supabase';
import { webAlert } from './src/utils/alert';
import Auth from './src/screens/Auth';
import RoomBrowser from './src/screens/RoomBrowser';
import Search from './src/components/Search';
import NowPlaying from './src/screens/NowPlaying';
import Chat from './src/components/Chat';
import Home from './src/screens/Home';
import HowToUse from './src/screens/HowToUse';

// Suppress known benign warnings to keep console clean
if (typeof console !== 'undefined') {
  const originalWarn = console.warn;
  console.warn = (...args) => {
    if (typeof args[0] === 'string' && (
      args[0].includes('props.pointerEvents is deprecated') ||
      args[0].includes('Failed to execute')
    )) return;
    originalWarn(...args);
  };
}
const Splash = ({ theme, isDark }) => {
  const pulseAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: Platform.OS !== 'web'
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.8,
          duration: 1000,
          useNativeDriver: Platform.OS !== 'web'
        })
      ])
    ).start();
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }}>
      <Animated.View style={{ transform: [{ scale: pulseAnim }], opacity: pulseAnim }}>
        <Text style={{
          fontWeight: '900',
          fontSize: 36,
          letterSpacing: 8,
          ...(Platform.OS === 'web' ? {
            fontFamily: "'Space Grotesk', 'Inter', sans-serif",
            backgroundImage: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary || theme.primary})`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          } : {
            color: theme.primary,
          }),
        }}>MUSICO</Text>
      </Animated.View>
    </View>
  );
};

const MainApp = () => {
  const { isDark, theme, toggleTheme } = useTheme();
  const [session, setSession] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [currentScreen, setCurrentScreen] = useState('home');
  const [currentRoom, setCurrentRoom] = useState(null);
  const [selectedSong, setSelectedSong] = useState(null);
  const [showChat, setShowChat] = useState(false);
  // solo mode: play music without a room
  const [isSoloMode, setIsSoloMode] = useState(false);

  useEffect(() => {
    const initSession = async () => {
      try {
        const { error, data } = await supabase.auth.getSession();
        if (error) {
          console.warn('Session init error:', error);
          await supabase.auth.signOut().catch(() => {}); // Force clear invalid sessions
          setSession(null);
          // Stay on home/auth
        } else {
          setSession(data.session);
        }
      } catch (err) {
        console.warn('Unhandled session error:', err);
        setSession(null);
      } finally {
        setIsInitializing(false);
      }
    };

    initSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        setCurrentScreen(prev => {
          if (prev === 'auth' || prev === 'home') return 'rooms';
          return prev;
        });
      } else if (event === 'SIGNED_OUT') {
        setCurrentScreen('auth');
        setCurrentRoom(null);
        setSelectedSong(null);
        setShowChat(false);
        setIsSoloMode(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Sync current room membership in the database
  useEffect(() => {
    if (!currentRoom || isSoloMode || !session?.user?.id || session.user.id === 'guest-user') return;

    const joinInDb = async () => {
      try {
        const { data: currentMembers } = await supabase
          .from('room_members')
          .select('id')
          .eq('room_id', currentRoom.id);

        const roomIsEmpty = currentMembers && currentMembers.length === 0;
        const role = (currentRoom.host_id === session.user.id || roomIsEmpty) ? 'owner' : 'listener';

        await supabase
          .from('room_members')
          .upsert({
            room_id: currentRoom.id,
            user_id: session.user.id,
            role,
          }, { onConflict: 'room_id,user_id' });
      } catch (err) {
        console.warn('Silent member sync failure:', err);
      }
    };

    joinInDb();
  }, [currentRoom, session, isSoloMode]);

  const handleJoinRoom = (room, song = null) => {
    setCurrentRoom(room);
    setIsSoloMode(false);
    if (song) {
      setSelectedSong(song);
      setCurrentScreen('player');
    } else {
      setCurrentScreen('search');
    }
  };

  const handleSoloPlay = () => {
    setIsSoloMode(true);
    setCurrentRoom(null);
    setCurrentScreen('search');
  };

  const handleSelectVideo = async (video, action = 'play') => {
    if (action === 'queue') {
      if (isSoloMode) {
        webAlert("Not Supported", "Queues are currently available in Jam Sessions only.");
        return;
      }
      if (currentRoom) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Find max position
        const { data: maxPosData } = await supabase
          .from('queue')
          .select('position')
          .eq('room_id', currentRoom.id)
          .order('position', { ascending: false })
          .limit(1);

        const maxPos = maxPosData?.[0]?.position ?? -1;

        const { error } = await supabase.from('queue').insert({
          room_id: currentRoom.id,
          song_id: video.id,
          title: video.title,
          thumbnail: video.thumbnail,
          channel_title: video.channelTitle,
          added_by: user.id,
          position: maxPos + 1
        });

        if (error) {
          console.error("Queue error:", error.message || JSON.stringify(error));
          webAlert("Error", "Could not add to queue. Do you have DJ permissions?");
        } else {
          webAlert("Added", "Song added to the active queue.");
        }
      }
      return;
    }

    setSelectedSong(video);

    if (isSoloMode) {
      // Solo mode: just play directly, no room updates
      setCurrentScreen('player');
      return;
    }

    if (currentRoom && session) {
      // Send update request. If user is a Listener, Supabase RLS will simply 
      // reject this update silently. If they are Owner or DJ, it succeeds.
      const { error: roomUpdateError } = await supabase
        .from('rooms')
        .update({
          current_song_id: video.id,
          current_song_title: video.title,
          current_song_thumbnail: video.thumbnail,
          is_playing: true,
          last_updated_at: new Date().toISOString()
        })
        .eq('id', currentRoom.id);

      if (roomUpdateError) {
        console.error('App.js Room update Error:', roomUpdateError.message || JSON.stringify(roomUpdateError));
      }
    }
    setCurrentScreen('player');
  };

  const handleLeaveRoom = async () => {
    // If leaving a jam room, handle cleanup
    if (currentRoom && !isSoloMode) {
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        // Remove membership
        await supabase
          .from('room_members')
          .delete()
          .eq('room_id', currentRoom.id)
          .eq('user_id', user.id);

        // Verified they are the *current* owner of the live room dataset
        const { data: liveRoom } = await supabase
          .from('rooms')
          .select('host_id')
          .eq('id', currentRoom.id)
          .maybeSingle();

        // If owner is leaving, delete the room immediately
        if (liveRoom && liveRoom.host_id === user.id) {
          await supabase
            .from('rooms')
            .delete()
            .eq('id', currentRoom.id);
        }
      }
    }

    setCurrentRoom(null);
    setSelectedSong(null);
    setIsSoloMode(false);
    setCurrentScreen('rooms');
  };

  const handleGetStarted = () => {
    if (session) {
      setCurrentScreen('rooms');
    } else {
      setCurrentScreen('auth');
    }
  };

  const getBackLabel = () => {
    if (currentScreen === 'auth' || currentScreen === 'rooms') return 'Gateway';
    if (currentScreen === 'search' && isSoloMode) return 'Jams';
    if (currentScreen === 'search') return 'Leave Room';
    return 'Back';
  };

  const handleBackPress = () => {
    if (currentScreen === 'auth') setCurrentScreen('auth');
    else if (currentScreen === 'search' && isSoloMode) {
      setIsSoloMode(false);
      setCurrentScreen('rooms');
    }
    else if (currentScreen === 'search') handleLeaveRoom();
    else if (currentScreen === 'rooms') setCurrentScreen('auth');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />

      {isInitializing ? (
        <Splash theme={theme} isDark={isDark} />
      ) : (
        <>
          {currentScreen !== 'player' && currentScreen !== 'home' && (
            <View style={styles.topNav}>
              <View style={styles.navRow}>
                {currentScreen === 'search' || currentScreen === 'auth' || currentScreen === 'rooms' ? (
                  <TouchableOpacity
                    style={styles.backButton}
                    onPress={handleBackPress}
                  >
                    <ChevronLeft color={theme.text} size={22} />
                    <Text style={[styles.backText, { color: theme.text }]}>
                      {getBackLabel()}
                    </Text>
                  </TouchableOpacity>
                ) : <View style={{ width: 40 }} />}

                <TouchableOpacity
                  style={[styles.themeToggle, {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
                    borderWidth: 1,
                    borderColor: theme.accent,
                  }]}
                  onPress={toggleTheme}
                >
                  {isDark ? <Sun color={theme.primary} size={18} /> : <Moon color={theme.primary} size={18} />}
                </TouchableOpacity>
              </View>
            </View>
          )}

          {currentScreen === 'home' && (
            <Home onGetStarted={handleGetStarted} />
          )}

          {currentScreen === 'auth' && !session && (
            <Auth
              onAuthSuccess={() => setCurrentScreen('rooms')}
              onGuestEntry={() => {
                setSession({ user: { id: 'guest-user', email: 'guest@musico.test', user_metadata: { display_name: 'Guest Player' } } });
                setCurrentScreen('rooms');
              }}
            />
          )}

          {currentScreen === 'rooms' && session && (
            <RoomBrowser
              onJoinRoom={handleJoinRoom}
              onSoloPlay={handleSoloPlay}
              onShowHowToUse={() => setCurrentScreen('howToUse')}
            />
          )}

          {currentScreen === 'howToUse' && session && (
            <HowToUse onBack={() => setCurrentScreen('rooms')} />
          )}

          {currentScreen === 'search' && session && (
            <Search
              onSelectVideo={handleSelectVideo}
              isSoloMode={isSoloMode}
            />
          )}

          {currentScreen === 'player' && session && (
            <NowPlaying
              song={selectedSong}
              roomId={isSoloMode ? null : currentRoom?.id}
              isHost={isSoloMode || session?.user?.id === currentRoom?.host_id}
              isSoloMode={isSoloMode}
              onSkip={() => setCurrentScreen('search')}
              onBack={() => {
                if (isSoloMode) {
                  setCurrentScreen('search');
                } else {
                  setCurrentScreen('search');
                }
              }}
              onToggleChat={() => setShowChat(!showChat)}
              showChat={showChat}
              onLeaveRoom={handleLeaveRoom}
            />
          )}
        </>
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <MainApp />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topNav: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backText: {
    fontSize: 15,
    fontWeight: '600',
  },
  themeToggle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 100,
  },
});
