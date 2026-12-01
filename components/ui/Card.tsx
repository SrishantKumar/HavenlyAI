import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import Reanimated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { LAYOUT } from '../../constants/theme';
import { PALETTE, RADII, SHADOWS } from '../../theme';
import { useAppStore } from '../../store/useAppStore';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  variant?: 'elevated' | 'outlined' | 'subtle' | 'tinted';
  padding?: keyof typeof LAYOUT.spacing;
  onPress?: () => void;
  accessibilityLabel?: string;
}

export const Card: React.FC<CardProps> = ({
  children,
  style,
  variant = 'elevated',
  padding = 'md',
  onPress,
  accessibilityLabel,
}) => {
  const isDark = useAppStore((s) => s.theme === 'dark');
  const colors = isDark ? PALETTE.dark : PALETTE.light;
  const scale = useSharedValue(1);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    if (!onPress) return;
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
  }, [onPress]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const getVariantStyles = (): ViewStyle => {
    switch (variant) {
      case 'outlined':
        return {
          backgroundColor: 'transparent',
          borderWidth: 1,
          borderColor: colors.hairline,
        };
      case 'subtle':
        return {
          backgroundColor: colors.surfaceSubtle,
          borderWidth: 0,
        };
      case 'tinted':
        return {
          backgroundColor: colors.tintSage,
          borderWidth: 0,
        };
      case 'elevated':
      default:
        return {
          backgroundColor: colors.surface,
          borderWidth: isDark ? 1 : 0,
          borderColor: isDark ? colors.hairline : 'transparent',
          ...SHADOWS.soft,
        };
    }
  };

  const cardStyle = [
    styles.card,
    {
      borderRadius: RADII.md,
      padding: LAYOUT.spacing[padding],
    },
    getVariantStyles(),
    style,
  ];

  if (onPress) {
    return (
      <Reanimated.View style={animatedStyle}>
        <Pressable
          onPress={onPress}
          onPressIn={() => {
            if (!reduceMotion) scale.value = withTiming(0.98, { duration: 120 });
          }}
          onPressOut={() => {
            if (!reduceMotion) scale.value = withTiming(1, { duration: 160 });
          }}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          style={cardStyle}
        >
          {children}
        </Pressable>
      </Reanimated.View>
    );
  }

  return <View style={cardStyle}>{children}</View>;
};

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
});

export default Card;
