export const theme = {
    dark: {
        background: '#0a0a0f', // Oil-slick dark base
        surface: '#12121a',
        surfaceElevated: '#1a1a24',
        primary: '#BB86FC',    // Soft Neon Purple
        primaryGlow: 'rgba(187, 134, 252, 0.4)',
        secondary: '#03DAC6',  // Teal
        secondaryGlow: 'rgba(3, 218, 198, 0.3)',
        tertiary: '#FF9800',   // Orange for high energy
        text: '#E2E8F0',       // Low-opacity white
        textSecondary: '#94A3B8',
        textMuted: '#475569',
        accent: '#1e1e2d',
        accentHover: '#2a2a3f',
        error: '#CF6679',
        success: '#03DAC6',
        warning: '#f59e0b',
        gradient: {
            primary: ['#BB86FC', '#03DAC6'],
            surface: ['rgba(18, 18, 26, 0.7)', 'rgba(10, 10, 15, 0.9)'],
            glow: ['rgba(187, 134, 252, 0.2)', 'rgba(3, 218, 198, 0.1)'],
        },
    },
    light: {
        background: '#f1f5f9',
        surface: '#ffffff',
        surfaceElevated: '#e2e8f0',
        primary: '#6200EE',
        primaryGlow: 'rgba(98, 0, 238, 0.2)',
        secondary: '#018786',
        secondaryGlow: 'rgba(1, 135, 134, 0.15)',
        tertiary: '#d97706',
        text: '#0f172a',
        textSecondary: '#475569',
        textMuted: '#94a3b8',
        accent: '#cbd5e1',
        accentHover: '#94a3b8',
        error: '#B00020',
        success: '#018786',
        warning: '#d97706',
        gradient: {
            primary: ['#6200EE', '#018786'],
            surface: ['rgba(255, 255, 255, 0.9)', 'rgba(241, 245, 249, 0.95)'],
            glow: ['rgba(98, 0, 238, 0.1)', 'rgba(1, 135, 134, 0.05)'],
        },
    },
    spacing: {
        xs: 4,
        sm: 8,
        md: 16,
        lg: 24,
        xl: 32,
        xxl: 48,
    },
    borderRadius: {
        sm: 8,
        md: 12,
        lg: 20,
        xl: 28,
        full: 9999,
    },
};
