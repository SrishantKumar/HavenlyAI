import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { PALETTE, RADII, SPACING, TYPE_SCALE } from '../../theme';
import { useAppStore } from '../../store/useAppStore';

interface StatPillProps {
  label: string;
  icon?: React.ReactNode;
  tone?: 'neutral' | 'sage' | 'clay' | 'support';
  onPress?: () => void;
  style?: ViewStyle;
  accessibilityLabel?: string;
}

export const StatPill: React.FC<StatPillProps> = ({
  label,
  icon,
  tone = 'neutral',
  onPress,
  style,
  accessibilityLabel,
}) => {
  const isDark = useAppStore((s) => s.theme === 'dark');
  const colors = isDark ? PALETTE.dark : PALETTE.light;

  const toneStyles = (() => {
    switch (tone) {
      case 'sage':
        return { bg: colors.tintSage, text: colors.primary, border: 'transparent' };
      case 'clay':
        return { bg: colors.accentClayTint, text: colors.accentClay, border: 'transparent' };
      case 'support':
        return { bg: colors.supportTint, text: colors.support, border: 'transparent' };
      case 'neutral':
      default:
        return { bg: colors.surfaceSubtle, text: colors.textMuted, border: colors.hairline };
    }
  })();

  const content = (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: toneStyles.bg,
          borderColor: toneStyles.border,
          borderWidth: tone === 'neutral' ? 1 : 0,
        },
        style,
      ]}
    >
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <Text
        allowFontScaling
        maxFontSizeMultiplier={1.25}
        style={[TYPE_SCALE.caption, { color: toneStyles.text }]}
      >
        {label}
      </Text>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || label}
        style={styles.touchTarget}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return (
    <View accessibilityRole="text" accessibilityLabel={accessibilityLabel || label}>
      {content}
    </View>
  );
};

const styles = StyleSheet.create({
  touchTarget: {
    minHeight: SPACING.minTapTarget,
    justifyContent: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADII.full,
  },
  icon: {
    marginRight: 5,
  },
});

export default StatPill;
