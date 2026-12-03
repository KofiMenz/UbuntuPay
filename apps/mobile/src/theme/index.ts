import { Platform, TextStyle, ViewStyle } from 'react-native';

export const colors = {
  purple: '#4B0C91',
  purpleDeep: '#2A0756',
  purpleNight: '#1A0436',
  purpleSoft: '#7C3AC4',
  gold: '#F6B900',
  goldBright: '#FFD21F',
  goldDeep: '#C98C00',
  silver: '#C0C0C0',
  blue: '#1769E8',
  blueDeep: '#0A2C63',
  yellow: '#FFD21F',
  white: '#FFFFFF',

  ink: '#170D27',
  inkSoft: '#453A57',
  muted: '#7C718F',
  mutedLight: '#A79FBA',
  line: '#ECE6F3',
  canvas: '#F8F5FC',
  surface: '#FFFFFF',
  surfaceAlt: '#F3EDFA',
  purpleTint: '#F0E7FB',
  goldTint: '#FFF6DA',
  success: '#178A5B',
  successTint: '#E6F6EF',
  danger: '#C8374A',
  dangerTint: '#FDECEF',
  warning: '#A66A00',
  warningTint: '#FFF3D6',
  info: '#1769E8',
  infoTint: '#E9F1FE',
  overlay: 'rgba(23, 13, 39, 0.55)',
  glass: 'rgba(255, 255, 255, 0.14)',
  glassLine: 'rgba(255, 255, 255, 0.22)',
} as const;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
  display: 'DMSerifDisplay_400Regular',
  displaySemi: 'Inter_600SemiBold',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
  giant: 56,
} as const;

export const radii = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  xxl: 30,
  pill: 999,
} as const;

export type GradientColors = readonly [string, string, ...string[]];

export const gradients = {
  splash: ['#1A0436', '#2A0756', '#4B0C91', '#6C16B8'] as GradientColors,
  purple: ['#2A0756', '#4B0C91'] as GradientColors,
  purpleLift: ['#4B0C91', '#6C16B8'] as GradientColors,
  gold: ['#C98C00', '#F6B900', '#FFD21F'] as GradientColors,
  goldSoft: ['#FFF8E3', '#FFF1BF'] as GradientColors,
  silver: ['#F5F5F8', '#E3E3EA', '#C0C0C0'] as GradientColors,
  blue: ['#0A2C63', '#1769E8', '#4E93F5'] as GradientColors,
  blueSoft: ['#EEF5FF', '#DDEAFF'] as GradientColors,
  yellow: ['#F6B900', '#FFD21F', '#FFE97A'] as GradientColors,
  yellowSoft: ['#FFFBEA', '#FFF1B8'] as GradientColors,
  misc: ['#2B163D', '#5C3A6E', '#7B5C97'] as GradientColors,
  miscSoft: ['#F6F0FB', '#EDE3F6'] as GradientColors,
  canvas: ['#F8F5FC', '#F8F5FC'] as GradientColors,
  glass: ['rgba(255,255,255,0.20)', 'rgba(255,255,255,0.06)'] as GradientColors,
  goldGlass: ['rgba(246,185,0,0.28)', 'rgba(246,185,0,0.04)'] as GradientColors,
} as const;

export const collectionGradients: Record<string, GradientColors> = {
  gold: ['#4A2C00', '#9A6900', '#F6B900'] as GradientColors,
  silver: ['#26262F', '#5B5B68', '#C0C0C0'] as GradientColors,
  blue: ['#061B3D', '#0B3E8F', '#1769E8'] as GradientColors,
  yellow: ['#3B2A00', '#B88700', '#FFD21F'] as GradientColors,
  miscellaneous: ['#1E0E2E', '#4A2A5E', '#7B5C97'] as GradientColors,
  inspiration: ['#0A2C63', '#2A0756', '#6C16B8'] as GradientColors,
};

export const typography = {
  display: {
    fontFamily: fonts.display,
    fontSize: 36,
    lineHeight: 42,
    letterSpacing: -0.8,
    color: colors.ink,
  } as TextStyle,
  h1: {
    fontFamily: fonts.extrabold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.6,
    color: colors.ink,
  } as TextStyle,
  h2: {
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    color: colors.ink,
  } as TextStyle,
  h3: {
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.2,
    color: colors.ink,
  } as TextStyle,
  body: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 23,
    color: colors.inkSoft,
  } as TextStyle,
  bodyStrong: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  } as TextStyle,
  caption: {
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 17,
    color: colors.muted,
  } as TextStyle,
  label: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: colors.muted,
  } as TextStyle,
  amount: {
    fontFamily: fonts.extrabold,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -1,
    color: colors.ink,
  } as TextStyle,
  mono: {
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
    fontSize: 12,
    color: colors.inkSoft,
    letterSpacing: 0.3,
  } as TextStyle,
};

export const shadows = {
  card: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#2A0756',
      shadowOpacity: 0.08,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
    },
    android: { elevation: 3 },
    default: {},
  }) as ViewStyle,
  lifted: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#2A0756',
      shadowOpacity: 0.16,
      shadowRadius: 24,
      shadowOffset: { width: 0, height: 12 },
    },
    android: { elevation: 8 },
    default: {},
  }) as ViewStyle,
  gold: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#C98C00',
      shadowOpacity: 0.32,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
    },
    android: { elevation: 6 },
    default: {},
  }) as ViewStyle,
};

export const layout = {
  screenPadding: 22,
  maxWidth: 520,
  tabBarHeight: 74,
};
