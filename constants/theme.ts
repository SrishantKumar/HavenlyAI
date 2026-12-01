import { PALETTE, TYPE_SCALE, SPACING, RADII, SHADOWS } from '../theme';

export const COLORS = PALETTE;

export const TYPOGRAPHY = {
  hero: TYPE_SCALE.display,
  h1: TYPE_SCALE.title,
  h2: TYPE_SCALE.title,
  h3: TYPE_SCALE.headline,
  body: TYPE_SCALE.body,
  bodySmall: {
    ...TYPE_SCALE.captionRegular,
    fontSize: 14,
    lineHeight: 20,
  },
  caption: TYPE_SCALE.caption,
  captionSmall: {
    ...TYPE_SCALE.captionRegular,
    fontSize: 12,
    lineHeight: 16,
  },
};

export const LAYOUT = {
  borderRadius: {
    xs: 8,
    small: RADII.sm,
    medium: RADII.md,
    large: RADII.lg,
    xLarge: 32,
    full: RADII.full,
  },
  spacing: {
    xs: SPACING.xs,
    sm: SPACING.sm,
    md: SPACING.lg,
    lg: SPACING.xl,
    xl: SPACING.xxl,
    xxl: 48,
    screenPadding: SPACING.screenPadding,
  },
  minTapTarget: SPACING.minTapTarget,
};

export const GLOWS = {
  subtle: SHADOWS.soft,
  accent: SHADOWS.soft,
  gold: SHADOWS.soft,
};
