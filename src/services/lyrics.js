import axios from 'axios';

const LRCLIB_URL = 'https://lrclib.net/api';

export const lyricsService = {
    getLyrics: async (title, artist, duration) => {
        try {
            const cleanTitle = lyricsService.cleanQuery(title);
            const cleanArtist = lyricsService.cleanQuery(artist);

            // Skip exact match if cleaned values are empty — would always 404
            if (!cleanTitle && !cleanArtist) {
                return null;
            }

            const response = await axios.get(`${LRCLIB_URL}/get`, {
                params: {
                    track_name: cleanTitle,
                    artist_name: cleanArtist,
                    duration: duration,
                },
                // Treat 404 as a valid response to prevent browser console errors
                validateStatus: (status) => status < 500,
            });

            if (response.status === 404) {
                // Try searching if exact match fails
                return await lyricsService.searchLyrics(title, artist);
            }

            return response.data;
        } catch (error) {
            // Only log actual network errors
            if (!error.response) {
                console.error('Network error fetching lyrics:', error.message);
            }
            // Fallback to search on any error
            try {
                return await lyricsService.searchLyrics(title, artist);
            } catch {
                return null;
            }
        }
    },

    searchLyrics: async (title, artist) => {
        try {
            const cleanTitle = lyricsService.cleanQuery(title);
            const cleanArtist = lyricsService.cleanQuery(artist);

            if (!cleanTitle && !cleanArtist) {
                return null;
            }

            const response = await axios.get(`${LRCLIB_URL}/search`, {
                params: {
                    track_name: cleanTitle,
                    artist_name: cleanArtist,
                },
                validateStatus: (status) => status < 500,
            });

            if (response.status === 404 || !response.data) {
                return null;
            }

            if (response.data && response.data.length > 0) {
                return response.data[0];
            }
            return null;
        } catch (error) {
            if (!error.response) {
                console.error('Network error searching lyrics:', error.message);
            }
            return null;
        }
    },

    cleanQuery: (text) => {
        if (!text) return '';
        return text
            .replace(/&amp;/g, '&')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/\s*\|\s*.*/g, '') // Remove everything after |
            .replace(/\s*-\s*.*/g, '') // Remove everything after - (often channel name or noise)
            .replace(/\s*\(.*?(video|audio|lyrics|official|remix|feat|ft|music|full|hd).*?\)/gi, '') // Remove descriptive parens
            .replace(/\s*\[.*?(video|audio|lyrics|official|remix|feat|ft|music|full|hd).*?\]/gi, '') // Remove descriptive brackets
            .replace(/\s*-\s*Topic$/i, '')
            .replace(/\s*MV$/i, '')
            .replace(/\s*Official\s*Video/gi, '')
            .replace(/\s*Music\s*Video/gi, '')
            .replace(/\s*Full\s*Video/gi, '')
            .replace(/\s*Video/gi, '')
            .trim();
    },

    parseLRC: (lrcContent) => {
        if (!lrcContent) return [];
        const lines = lrcContent.split('\n');
        const result = [];
        const timeRegExp = /\[(\d{2}):(\d{2})\.(\d{2,3})\]/;

        lines.forEach((line) => {
            const match = timeRegExp.exec(line);
            if (match) {
                const minutes = parseInt(match[1]);
                const seconds = parseInt(match[2]);
                const milliseconds = parseInt(match[3]);
                const time = minutes * 60 + seconds + milliseconds / (match[3].length === 3 ? 1000 : 100);
                const text = line.replace(timeRegExp, '').trim();
                if (text) {
                    result.push({ time, text });
                }
            }
        });

        return result;
    },
};
