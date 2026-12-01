import React from 'react';
import { Text, TextProps } from 'react-native';
import { PALETTE, TYPE_SCALE } from '../../theme';
import { useAppStore } from '../../store/useAppStore';

type HeadingVariant = 'display' | 'title' | 'headline';
type BodyVariant = 'body' | 'bodyMedium' | 'caption' | 'captionRegular';
type TextTone = 'primary' | 'secondary' | 'muted' | 'accent' | 'support' | 'onPrimary';

function resolveTone(tone: TextTone, isDark: boolean): string {
  const c = isDark ? PALETTE.dark : PALETTE.light;
  switch (tone) {
    case 'secondary':
    case 'muted':
      return c.textMuted;
    case 'accent':
      return c.primary;
    case 'support':
      return c.support;
    case 'onPrimary':
      return c.onPrimary;
    case 'primary':
    default:
      return c.text;
  }
}

interface HeadingProps extends TextProps {
  variant?: HeadingVariant;
  tone?: TextTone;
}

export const Heading: React.FC<HeadingProps> = ({
  variant = 'title',
  tone = 'primary',
  style,
  children,
  ...rest
}) => {
  const isDark = useAppStore((s) => s.theme === 'dark');
  const color = resolveTone(tone, isDark);

  return (
    <Text
      allowFontScaling
      maxFontSizeMultiplier={1.35}
      accessibilityRole="header"
      style={[TYPE_SCALE[variant], { color }, style]}
      {...rest}
    >
      {children}
    </Text>
  );
};

interface BodyProps extends TextProps {
  variant?: BodyVariant;
  tone?: TextTone;
}

export const Body: React.FC<BodyProps> = ({
  variant = 'body',
  tone = 'primary',
  style,
  children,
  ...rest
}) => {
  const isDark = useAppStore((s) => s.theme === 'dark');
  const color = resolveTone(tone, isDark);

  return (
    <Text
      allowFontScaling
      maxFontSizeMultiplier={1.35}
      style={[TYPE_SCALE[variant], { color }, style]}
      {...rest}
    >
      {children}
    </Text>
  );
};
