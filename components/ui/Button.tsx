import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextStyle,
  ViewStyle,
} from 'react-native';
import { PALETTE, RADII, SHADOWS, SPACING, TYPE_SCALE } from '../../theme';
import { useAppStore } from '../../store/useAppStore';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'text' | 'danger';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'large',
  disabled = false,
  loading = false,
  style,
  textStyle,
}) => {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? PALETTE.dark : PALETTE.light;
  const isDisabled = disabled || loading;

  const getButtonStyles = (pressed: boolean): ViewStyle => {
    const baseStyle: ViewStyle = {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: RADII.full,
      minHeight: SPACING.minTapTarget,
      opacity: isDisabled ? 0.55 : 1,
      borderWidth: variant === 'secondary' ? 1 : 0,
      borderColor: variant === 'secondary' ? colors.hairline : 'transparent',
      ...Platform.select({
        web: {
          cursor: isDisabled ? 'not-allowed' : 'pointer',
          userSelect: 'none',
        } as any,
      }),
    };

    if (variant === 'primary') {
      baseStyle.backgroundColor = pressed && !isDisabled ? colors.primaryPressed : colors.primary;
      Object.assign(baseStyle, SHADOWS.soft);
    } else if (variant === 'secondary') {
      baseStyle.backgroundColor = pressed && !isDisabled ? colors.secondary : colors.surfaceSubtle;
    } else if (variant === 'text') {
      baseStyle.backgroundColor = 'transparent';
    } else if (variant === 'danger') {
      baseStyle.backgroundColor = colors.support;
    }

    if (size === 'small') {
      baseStyle.paddingVertical = 8;
      baseStyle.paddingHorizontal = 16;
    } else if (size === 'medium') {
      baseStyle.paddingVertical = 12;
      baseStyle.paddingHorizontal = 24;
    } else {
      baseStyle.paddingVertical = 14;
      baseStyle.paddingHorizontal = 28;
    }

    return baseStyle;
  };

  const getTextStyle = (): TextStyle => {
    const baseText: TextStyle = {
      ...(size === 'small' ? TYPE_SCALE.caption : TYPE_SCALE.headline),
    };

    if (variant === 'primary' || variant === 'danger') {
      baseText.color = colors.onPrimary;
    } else if (variant === 'secondary') {
      baseText.color = colors.text;
    } else {
      baseText.color = colors.primary;
    }

    return baseText;
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [styles.btn, getButtonStyles(pressed), style]}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' || variant === 'danger' ? colors.onPrimary : colors.primary}
        />
      ) : (
        <Text allowFontScaling maxFontSizeMultiplier={1.3} style={[getTextStyle(), textStyle]}>
          {title}
        </Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  btn: {
    alignSelf: 'stretch',
  },
});

export default Button;
