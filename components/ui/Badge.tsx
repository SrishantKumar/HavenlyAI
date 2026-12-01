import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { PALETTE, RADII, TYPE_SCALE } from '../../theme';
import { useAppStore } from '../../store/useAppStore';

interface BadgeProps {
  label: string;
  icon?: React.ReactNode;
  variant?: 'primary' | 'gold' | 'success' | 'subtle' | 'locked';
  style?: ViewStyle;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  icon,
  variant = 'primary',
  style,
}) => {
  const isDark = useAppStore((s) => s.theme === 'dark');
  const colors = isDark ? PALETTE.dark : PALETTE.light;

  const getColors = () => {
    switch (variant) {
      case 'gold':
        return {
          bg: colors.accentClayTint,
          text: colors.accentClay,
          border: 'transparent',
        };
      case 'success':
        return {
          bg: colors.successLight,
          text: colors.success,
          border: 'transparent',
        };
      case 'locked':
        return {
          bg: colors.surfaceSubtle,
          text: colors.textMuted,
          border: colors.hairline,
        };
      case 'subtle':
        return {
          bg: colors.secondary,
          text: colors.textMuted,
          border: 'transparent',
        };
      case 'primary':
      default:
        return {
          bg: colors.tintSage,
          text: colors.primary,
          border: 'transparent',
        };
    }
  };

  const c = getColors();

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: c.bg,
          borderColor: c.border,
          borderWidth: c.border === 'transparent' ? 0 : 1,
        },
        style,
      ]}
    >
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <Text
        allowFontScaling
        maxFontSizeMultiplier={1.25}
        style={[TYPE_SCALE.caption, { fontSize: 12, color: c.text }]}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: RADII.full,
    alignSelf: 'flex-start',
  },
  icon: {
    marginRight: 4,
  },
});

export default Badge;
