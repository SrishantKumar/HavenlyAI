export const PALETTE = {
  light: {
    background: '#F6F3EE',
    surface: '#FFFFFF',
    surfaceSubtle: '#FBF9F5',
    secondary: '#EFECE6',
    tintSage: '#DCEAE6',

    text: '#1F2A2B',
    textMuted: '#5B6769',
    textSubtle: '#738082',

    hairline: '#E4DFD6',
    border: '#E4DFD6',
    borderSubtle: '#EDE9E1',

    primary: '#2F6F6A',
    primaryPressed: '#265C58',
    primaryLight: '#DCEAE6',
    onPrimary: '#FFFFFF',

    accent: '#C9825B',
    accentClay: '#C9825B',
    accentClayTint: '#F6EAE2',
    cyanAccent: '#2F6F6A',

    support: '#B5523B',
    supportTint: '#F7EAE6',

    success: '#2E7D62',
    successLight: '#DCEFE7',
    warning: '#C9825B',
    warningLight: '#F6EAE2',
    streak: '#C9825B',
    error: '#B5523B',
    errorLight: '#F7EAE6',
    xpGold: '#C9825B',

    shadow: 'rgba(31, 42, 43, 0.06)',
    orbGlow: 'rgba(47, 111, 106, 0.14)',
  },
  dark: {
    background: '#121717',
    surface: '#1A2222',
    surfaceSubtle: '#161D1D',
    secondary: '#222C2C',
    tintSage: '#1D3230',

    text: '#F2F0EC',
    textMuted: '#A7B3B2',
    textSubtle: '#82908F',

    hairline: '#283333',
    border: '#283333',
    borderSubtle: '#1F2828',

    primary: '#56A39C',
    primaryPressed: '#478D87',
    primaryLight: '#1D3230',
    onPrimary: '#0E1414',

    accent: '#D99672',
    accentClay: '#D99672',
    accentClayTint: '#2E221C',
    cyanAccent: '#56A39C',

    support: '#D47761',
    supportTint: '#2E1E1B',

    success: '#52B788',
    successLight: 'rgba(82, 183, 136, 0.16)',
    warning: '#D99672',
    warningLight: 'rgba(217, 150, 114, 0.16)',
    streak: '#D99672',
    error: '#D47761',
    errorLight: '#2E1E1B',
    xpGold: '#D99672',

    shadow: 'rgba(0, 0, 0, 0.35)',
    orbGlow: 'rgba(86, 163, 156, 0.18)',
  },
} as const;

export type ThemeMode = keyof typeof PALETTE;
export type ThemeColors = (typeof PALETTE)[ThemeMode];
