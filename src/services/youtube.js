import axios from 'axios';

const YOUTUBE_API_KEY = process.env.NEXT_PUBLIC_YOUTUBE_API_KEY || 'YOUR_YOUTUBE_API_KEY';
const BASE_URL = 'https://www.googleapis.com/youtube/v3';

export const youtubeService = {
    search: async (query) => {
        try {
            const searchResponse = await axios.get(`${BASE_URL}/search`, {
                params: {
                    part: 'snippet',
                    q: query,
                    maxResults: 20,
                    type: 'video',
                    videoCategoryId: '10', // Music category
                    key: YOUTUBE_API_KEY,
                },
            });

            const videoIds = searchResponse.data.items.map(item => item.id.videoId).join(',');
            if (!videoIds) return [];

            const detailsResponse = await axios.get(`${BASE_URL}/videos`, {
                params: {
                    part: 'snippet,contentDetails',
                    id: videoIds,
                    key: YOUTUBE_API_KEY,
                },
            });

            const formatDuration = (isoStr) => {
                const match = isoStr.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
                if (!match) return '0:00';
                const h = parseInt(match[1]) || 0;
                const m = parseInt(match[2]) || 0;
                const s = parseInt(match[3]) || 0;
                let res = '';
                if (h > 0) res += `${h}:`;
                res += `${h > 0 ? m.toString().padStart(2, '0') : m}:`;
                res += s.toString().padStart(2, '0');
                return res;
            };
            return detailsResponse.data.items.map((item) => ({
                id: item.id,
                title: item.snippet.title,
                thumbnail: item.snippet.thumbnails.high.url,
                channelTitle: item.snippet.channelTitle,
                duration: formatDuration(item.contentDetails.duration),
            }));
        } catch (error) {
            console.error('Error searching YouTube:', error);
            return [];
        }
    },

    getVideoDetails: async (videoId) => {
        try {
            const response = await axios.get(`${BASE_URL}/videos`, {
                params: {
                    part: 'snippet,contentDetails',
                    id: videoId,
                    key: YOUTUBE_API_KEY,
                },
            });
            return response.data.items[0];
        } catch (error) {
            console.error('Error fetching video details:', error);
            return null;
        }
    },
};
