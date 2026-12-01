import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { FONT_FAMILIES, PALETTE } from '../../theme';
import { useAppStore } from '../../store/useAppStore';

interface ProgressRingProps {
  progress: number; // 0 to 1
  size?: number;
  strokeWidth?: number;
  label?: string;
  color?: string;
  trackColor?: string;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  progress,
  size = 40,
  strokeWidth = 3.5,
  label,
  color,
  trackColor,
}) => {
  const isDark = useAppStore((s) => s.theme === 'dark');
  const colors = isDark ? PALETTE.dark : PALETTE.light;

  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedProgress = Math.max(0, Math.min(1, progress || 0));
  const strokeDashoffset = circumference - clampedProgress * circumference;

  const activeColor = color || colors.primary;
  const baseTrackColor = trackColor || colors.hairline;

  return (
    <View style={[styles.container, { width: size, height: size }]} accessibilityRole="progressbar">
      <Svg width={size} height={size}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={baseTrackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={activeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
          transform={`rotate(-90 ${center} ${center})`}
        />
      </Svg>
      {label ? (
        <View style={styles.labelContainer}>
          <Text
            allowFontScaling={false}
            style={[styles.labelText, { color: colors.text }]}
          >
            {label}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelText: {
    fontFamily: FONT_FAMILIES.sansSemiBold,
    fontSize: 12,
  },
});

export default ProgressRing;
