import React, { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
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
import { PALETTE, RADII, SPACING, TYPE_SCALE } from '../../theme';
import { useAppStore } from '../../store/useAppStore';

interface SecondaryButtonProps {
  title: string;
  onPress: () => void;
  icon?: React.ReactNode;
  disabled?: boolean;
  style?: ViewStyle;
  accessibilityLabel?: string;
}

export const SecondaryButton: React.FC<SecondaryButtonProps> = ({
  title,
  onPress,
  icon,
  disabled = false,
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

  return (
    <Reanimated.View style={[animatedStyle, style]}>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        onPressIn={() => {
          if (!reduceMotion && !disabled) {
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
        accessibilityState={{ disabled }}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: pressed ? colors.secondary : colors.surfaceSubtle,
            borderColor: colors.hairline,
            opacity: disabled ? 0.55 : 1,
          },
          Platform.OS === 'web' ? ({ cursor: disabled ? 'not-allowed' : 'pointer' } as any) : null,
        ]}
      >
        <View style={styles.inner}>
          {icon ? <View style={styles.icon}>{icon}</View> : null}
          <Text
            allowFontScaling
            maxFontSizeMultiplier={1.3}
            style={[TYPE_SCALE.bodyMedium, { color: colors.text }]}
          >
            {title}
          </Text>
        </View>
      </Pressable>
    </Reanimated.View>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: SPACING.minTapTarget,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 10,
    borderRadius: RADII.full,
    borderWidth: 1,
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

export default SecondaryButton;
