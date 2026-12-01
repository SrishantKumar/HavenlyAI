import React, { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { PALETTE, RADII, SHADOWS, SPACING, TYPE_SCALE } from '../../theme';
import { useAppStore } from '../../store/useAppStore';

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  icon?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  accessibilityLabel?: string;
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  title,
  onPress,
  icon,
  disabled = false,
  loading = false,
  style,
  accessibilityLabel,
}) => {
  const isDark = useAppStore((s) => s.theme === 'dark');
  const colors = isDark ? PALETTE.dark : PALETTE.light;
  const scale = useSharedValue(1);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const isDisabled = disabled || loading;

  return (
    <Reanimated.View style={[animatedStyle, style]}>
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        onPressIn={() => {
          if (!reduceMotion && !isDisabled) {
            scale.value = withTiming(0.98, { duration: 120 });
          }
        }}
        onPressOut={() => {
          if (!reduceMotion) {
            scale.value = withTiming(1, { duration: 160 });
          }
        }}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || title}
        accessibilityState={{ disabled: isDisabled }}
        style={({ pressed }) => [
          styles.button,
          SHADOWS.soft,
          {
            backgroundColor: pressed && !isDisabled ? colors.primaryPressed : colors.primary,
            opacity: isDisabled ? 0.55 : 1,
          },
          Platform.OS === 'web' ? ({ cursor: isDisabled ? 'not-allowed' : 'pointer' } as any) : null,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={colors.onPrimary} size="small" />
        ) : (
          <View style={styles.inner}>
            {icon ? <View style={styles.icon}>{icon}</View> : null}
            <Text
              allowFontScaling
              maxFontSizeMultiplier={1.3}
              style={[TYPE_SCALE.headline, { color: colors.onPrimary }]}
            >
              {title}
            </Text>
          </View>
        )}
      </Pressable>
    </Reanimated.View>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    paddingHorizontal: SPACING.xl,
    paddingVertical: 14,
    borderRadius: RADII.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: SPACING.sm,
  },
});

export default PrimaryButton;
