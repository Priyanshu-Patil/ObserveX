import { useTheme } from '../contexts/ThemeContext';

export function useChartTheme() {
    const { currentTheme } = useTheme();
    const isLight = currentTheme === 'light';

    return {
        mode: isLight ? 'light' : 'dark',
        labelColor: isLight ? '#475569' : '#94a3b8',
        valueColor: isLight ? '#0f172a' : '#f8fafc',
        gridColor: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)',
        tooltipTheme: isLight ? 'light' : 'dark',
        strokeColor: isLight ? '#ffffff' : '#0f172a',
        latencyColors: isLight ? ['#0284c7', '#d97706'] : ['#38bdf8', '#f59e0b'],
    };
}
