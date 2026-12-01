import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { PALETTE, RADII, SPACING, TYPE_SCALE } from '../../theme';
import { useAppStore } from '../../store/useAppStore';

export const TypingIndicator: React.FC = () => {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? PALETTE.dark : PALETTE.light;

  const dot1 = useRef(new Animated.Value(0.35)).current;
  const dot2 = useRef(new Animated.Value(0.35)).current;
  const dot3 = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const animateDot = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: 450,
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0.35,
            duration: 450,
            useNativeDriver: true,
          }),
        ])
      );

    const anim1 = animateDot(dot1, 0);
    const anim2 = animateDot(dot2, 200);
    const anim3 = animateDot(dot3, 400);

    anim1.start();
    anim2.start();
    anim3.start();

    return () => {
      anim1.stop();
      anim2.stop();
      anim3.stop();
    };
  }, []);

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.bubble,
          { backgroundColor: colors.surfaceSubtle, borderColor: colors.hairline },
        ]}
      >
        <Text
          allowFontScaling
          maxFontSizeMultiplier={1.25}
          style={[TYPE_SCALE.captionRegular, { color: colors.textMuted, marginRight: 8 }]}
        >
          Haven is thinking
        </Text>
        <View style={styles.dotsRow}>
          <Animated.View style={[styles.dot, { backgroundColor: colors.primary, opacity: dot1 }]} />
          <Animated.View style={[styles.dot, { backgroundColor: colors.primary, opacity: dot2 }]} />
          <Animated.View style={[styles.dot, { backgroundColor: colors.primary, opacity: dot3 }]} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
    marginVertical: SPACING.sm,
    maxWidth: '78%',
  },
  bubble: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADII.md,
    borderBottomLeftRadius: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginHorizontal: 2,
  },
});

export default TypingIndicator;
