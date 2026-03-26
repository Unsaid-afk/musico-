import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { theme as ThemeTokens } from './index';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
    const systemColorScheme = useColorScheme();
    const [isDark, setIsDark] = useState(systemColorScheme === 'dark');

    useEffect(() => {
        setIsDark(systemColorScheme === 'dark');
    }, [systemColorScheme]);

    const toggleTheme = () => setIsDark(!isDark);

    const theme = isDark ? ThemeTokens.dark : ThemeTokens.light;
    const common = {
        spacing: ThemeTokens.spacing,
        borderRadius: ThemeTokens.borderRadius,
    };

    return (
        <ThemeContext.Provider value={{ isDark, theme, common, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => useContext(ThemeContext);
