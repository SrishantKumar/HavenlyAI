import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle, TextStyle, View } from 'react-native';
import { PALETTE, RADII, SPACING, TYPE_SCALE } from '../../theme';
import { useAppStore } from '../../store/useAppStore';

interface ChipProps {
  label: string;
  icon?: React.ReactNode;
  selected?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
  textStyle?: TextStyle;
  size?: 'small' | 'medium';
  variant?: 'default' | 'accent' | 'success';
}

export const Chip: React.FC<ChipProps> = ({
  label,
  icon,
  selected = false,
  onPress,
  style,
  textStyle,
  size = 'medium',
  variant = 'default',
}) => {
  const isDark = useAppStore((s) => s.theme === 'dark');
  const colors = isDark ? PALETTE.dark : PALETTE.light;

  const isSmall = size === 'small';

  const getBackgroundColor = () => {
    if (selected) {
      if (variant === 'accent') return colors.accentClayTint;
      if (variant === 'success') return colors.successLight;
      return colors.tintSage;
    }
    return colors.surface;
  };

  const getBorderColor = () => {
    if (selected) {
      if (variant === 'accent') return colors.accentClay;
      if (variant === 'success') return colors.success;
      return colors.primary;
    }
    return colors.hairline;
  };

  const getTextColor = () => {
    if (selected) {
      if (variant === 'accent') return colors.accentClay;
      if (variant === 'success') return colors.success;
      return colors.primary;
    }
    return colors.text;
  };

  const content = (
    <View style={styles.innerRow}>
      {icon ? <View style={styles.iconWrapper}>{icon}</View> : null}
      <Text
        allowFontScaling
        maxFontSizeMultiplier={1.25}
        style={[
          isSmall ? TYPE_SCALE.caption : TYPE_SCALE.bodyMedium,
          {
            fontSize: isSmall ? 13 : 14,
            lineHeight: isSmall ? 18 : 20,
            color: getTextColor(),
          },
          textStyle,
        ]}
      >
        {label}
      </Text>
    </View>
  );

  const chipStyle = [
    styles.chip,
    {
      minHeight: isSmall ? 36 : SPACING.minTapTarget,
      paddingVertical: isSmall ? 6 : 10,
      paddingHorizontal: isSmall ? 12 : 16,
      borderRadius: RADII.full,
      backgroundColor: getBackgroundColor(),
      borderColor: getBorderColor(),
    },
    style,
  ];

  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={onPress}
        style={chipStyle}
        accessibilityRole="button"
        accessibilityState={{ selected }}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return <View style={chipStyle}>{content}</View>;
};

const styles = StyleSheet.create({
  chip: {
    borderWidth: 1,
    alignSelf: 'flex-start',
    justifyContent: 'center',
  },
  innerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrapper: {
    marginRight: 6,
  },
});

export default Chip;
