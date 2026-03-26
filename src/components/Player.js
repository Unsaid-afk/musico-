import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { View, StyleSheet, Dimensions, Platform } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

const { width } = Dimensions.get('window');

// Conditional import for Native
let YoutubePlayer;
if (Platform.OS !== 'web') {
    YoutubePlayer = require('react-native-youtube-iframe').default;
}

const Player = ({ videoId, play, onStateChange, onProgress, onDuration, seekTo, isAudioOnly, volume = 100, playbackRate = 1 }) => {
    const { theme } = useTheme();
    const playerRef = useRef(null);
    const intervalRef = useRef(null);
    const onProgressRef = useRef(onProgress);
    const onStateChangeRef = useRef(onStateChange);
    const onDurationRef = useRef(onDuration);

    useEffect(() => {
        onProgressRef.current = onProgress;
        onStateChangeRef.current = onStateChange;
        onDurationRef.current = onDuration;
    }, [onProgress, onStateChange, onDuration]);

    // --- Web Implementation ---
    const initWebPlayer = () => {
        if (playerRef.current || !window.YT || !videoId) return;

        playerRef.current = new window.YT.Player(`youtube-player-${videoId}`, {
            height: '100%',
            width: '100%',
            videoId: videoId,
            playerVars: {
                autoplay: play ? 1 : 0,
                controls: 0,
                modestbranding: 1,
                rel: 0,
                showinfo: 0,
                iv_load_policy: 3,
                cc_load_policy: 0,
                playsinline: 1,
                origin: window.location.origin,
            },
            events: {
                onReady: (event) => {
                    if (onDurationRef.current) onDurationRef.current(event.target.getDuration());
                    event.target.setVolume(volume);
                    event.target.setPlaybackRate(playbackRate);
                    if (play) event.target.playVideo();
                },
                onStateChange: (event) => {
                    const states = {
                        '-1': 'unstarted',
                        '0': 'ended',
                        '1': 'playing',
                        '2': 'paused',
                        '3': 'buffering',
                        '5': 'cued'
                    };
                    const stateName = states[event.data] || 'unknown';
                    if (onStateChangeRef.current) onStateChangeRef.current(stateName);

                    // Force progress update when state changes to playing to sync UI
                    if (stateName === 'playing' && onProgressRef.current && playerRef.current && playerRef.current.getCurrentTime) {
                        onProgressRef.current({ currentTime: playerRef.current.getCurrentTime() });
                    }
                }
            }
        });

        intervalRef.current = setInterval(() => {
            if (playerRef.current && playerRef.current.getCurrentTime && onProgressRef.current) {
                const currentTime = playerRef.current.getCurrentTime();
                onProgressRef.current({ currentTime });
            }
        }, 150);
    };

    useEffect(() => {
        if (Platform.OS === 'web') {
            const loadAndInit = () => {
                if (!window.YT || !window.YT.Player) {
                    if (!document.getElementById('yt-iframe-api')) {
                        const tag = document.createElement('script');
                        tag.id = 'yt-iframe-api';
                        tag.src = 'https://www.youtube.com/iframe_api';
                        const firstScriptTag = document.getElementsByTagName('script')[0];
                        if (firstScriptTag && firstScriptTag.parentNode) {
                            firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
                        } else {
                            document.head.appendChild(tag);
                        }
                    }

                    // Polling instead of global callback to avoid racing
                    const checker = setInterval(() => {
                        if (window.YT && window.YT.Player) {
                            clearInterval(checker);
                            initWebPlayer();
                        }
                    }, 100);
                } else {
                    initWebPlayer();
                }
            };

            loadAndInit();

            return () => {
                if (playerRef.current && playerRef.current.destroy) {
                    playerRef.current.destroy();
                    playerRef.current = null;
                }
                if (intervalRef.current) {
                    clearInterval(intervalRef.current);
                    intervalRef.current = null;
                }
            };
        }
    }, [videoId]);

    // Web Effect Handlers
    useEffect(() => {
        if (Platform.OS === 'web' && playerRef.current && playerRef.current.getPlayerState) {
            if (play) playerRef.current.playVideo();
            else playerRef.current.pauseVideo();
        }
    }, [play]);

    useEffect(() => {
        if (Platform.OS === 'web' && playerRef.current && playerRef.current.setVolume) {
            playerRef.current.setVolume(volume);
        }
    }, [volume]);

    useEffect(() => {
        if (Platform.OS === 'web' && playerRef.current && playerRef.current.setPlaybackRate) {
            playerRef.current.setPlaybackRate(playbackRate);
        }
    }, [playbackRate]);

    useEffect(() => {
        if (Platform.OS === 'web' && seekTo !== undefined && playerRef.current && playerRef.current.seekTo) {
            playerRef.current.seekTo(seekTo, true);
        }
    }, [seekTo]);

    // --- Native Implementation ---
    const handleNativeReady = useCallback(async () => {
        if (playerRef.current && onDuration) {
            const duration = await playerRef.current.getDuration();
            onDuration(duration);
        }
    }, [onDuration]);

    useEffect(() => {
        if (Platform.OS !== 'web' && seekTo !== undefined && playerRef.current) {
            playerRef.current.seekTo(seekTo, true);
        }
    }, [seekTo]);

    const styles = useMemo(() => createStyles(theme, isAudioOnly), [theme, isAudioOnly]);

    if (Platform.OS === 'web') {
        return (
            <View style={[styles.container, isAudioOnly && styles.hiddenContainer]}>
                <div
                    id={`youtube-player-${videoId}`}
                    style={{ width: '100%', height: '100%' }}
                />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <YoutubePlayer
                ref={playerRef}
                height={isAudioOnly ? 1 : width * 0.5625}
                width={width}
                play={play}
                videoId={videoId}
                volume={volume}
                playbackRate={playbackRate}
                onChangeState={onStateChange}
                onReady={handleNativeReady}
                initialPlayerParams={{
                    controls: false,
                    cc_load_policy: 0,
                    iv_load_policy: 3,
                    modestbranding: 1,
                    rel: 0,
                }}
                onProgress={onProgress}
            />
        </View>
    );
};

const createStyles = (theme, isAudioOnly) => StyleSheet.create({
    container: {
        backgroundColor: '#000', // YouTube background should be black
        overflow: 'hidden',
        width: '100%',
        aspectRatio: 16 / 9,
    },
    hiddenContainer: {
        width: 1,
        height: 1,
        opacity: 0.01,
        position: 'absolute',
        top: -1000,
        left: -1000,
    },
});

export default Player;
