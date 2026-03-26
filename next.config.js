const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
    webpack: (config) => {
        config.resolve.alias = {
            ...(config.resolve.alias || {}),
            'react-native$': 'react-native-web',
            'react-native-youtube-iframe': path.resolve(__dirname, 'src/stubs/youtube-iframe-stub.js'),
        };
        config.resolve.extensions = [
            '.web.js',
            '.web.jsx',
            '.web.ts',
            '.web.tsx',
            ...config.resolve.extensions,
        ];
        return config;
    },
    transpilePackages: ['lucide-react-native', 'react-native', 'react-native-web', 'expo-linear-gradient'],
    outputFileTracingRoot: path.join(__dirname, '../../'),
    async rewrites() {
        return [
            {
                source: '/:path((?!_next/static|_next/image|favicon.ico).*)',
                destination: '/',
            },
        ];
    },
};

module.exports = nextConfig;
