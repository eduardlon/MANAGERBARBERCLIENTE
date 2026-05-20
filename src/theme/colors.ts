export const Colors = {
  dark: {
    background: '#08090F',
    surface: '#11151F',
    surfaceElevated: '#181D2A',
    surfaceBorder: '#2A3040',
    primary: '#E0B765',
    primaryMuted: '#B98D3E',
    primaryLight: 'rgba(224, 183, 101, 0.16)',
    text: '#FFFFFF',
    textSecondary: '#A1A8B8',
    textAccent: '#E0B765',
    textMuted: '#687083',
    danger: '#E74C3C',
    success: '#2ECC71',
    warning: '#F39C12',
    navBar: '#0B0D14',
    navBarBorder: '#E0B765',
    navBarInactive: '#687083',
    inputBackground: '#10141E',
    inputBorder: '#2A3040',
    inputText: '#FFFFFF',
    inputPlaceholder: '#687083',
    overlay: 'rgba(0, 0, 0, 0.7)',
    cardGradientStart: '#11151F',
    cardGradientEnd: '#181D2A',
    star: 'rgba(224, 183, 101, 0.68)',
    starTrail: 'rgba(224, 183, 101, 0.12)',
    decorLine: 'rgba(224, 183, 101, 0.18)',
  },
  light: {
    background: '#F7F8FB',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceBorder: '#E2E6EE',
    primary: '#B98D3E',
    primaryMuted: '#B8912E',
    primaryLight: 'rgba(185, 141, 62, 0.12)',
    text: '#1A1A2E',
    textSecondary: '#6B7280',
    textAccent: '#B8912E',
    textMuted: '#9CA3AF',
    danger: '#E74C3C',
    success: '#2ECC71',
    warning: '#F39C12',
    navBar: '#FFFFFF',
    navBarBorder: '#E8E0D0',
    navBarInactive: '#9CA3AF',
    inputBackground: '#FFFFFF',
    inputBorder: '#E2E6EE',
    inputText: '#1A1A2E',
    inputPlaceholder: '#9CA3AF',
    overlay: 'rgba(0, 0, 0, 0.5)',
    cardGradientStart: '#FFFFFF',
    cardGradientEnd: '#F0F3F8',
    star: 'rgba(185, 141, 62, 0.32)',
    starTrail: 'rgba(185, 141, 62, 0.06)',
    decorLine: 'rgba(185, 141, 62, 0.1)',
  },
} as const;

export type ThemeColors = typeof Colors.dark;
export type ThemeMode = 'dark' | 'light';
export type AccentSegment = 'barberia' | 'spa';

export const SegmentAccents: Record<AccentSegment, {
  primary: string;
  primaryMuted: string;
  primaryLight: string;
  textAccent: string;
  navBarBorder: string;
  star: string;
  starTrail: string;
  decorLine: string;
}> = {
  barberia: {
    primary: '#D8B86A',
    primaryMuted: '#A77A2E',
    primaryLight: 'rgba(216, 184, 106, 0.16)',
    textAccent: '#D8B86A',
    navBarBorder: '#D8B86A',
    star: 'rgba(216, 184, 106, 0.74)',
    starTrail: 'rgba(216, 184, 106, 0.15)',
    decorLine: 'rgba(216, 184, 106, 0.2)',
  },
  spa: {
    primary: '#C084FC',
    primaryMuted: '#8B5CF6',
    primaryLight: 'rgba(192, 132, 252, 0.17)',
    textAccent: '#C084FC',
    navBarBorder: '#C084FC',
    star: 'rgba(192, 132, 252, 0.74)',
    starTrail: 'rgba(192, 132, 252, 0.15)',
    decorLine: 'rgba(192, 132, 252, 0.2)',
  },
};
