import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Moon, Sun, LifeBuoy } from 'lucide-react-native';
import { PALETTE, RADII, SPACING, TYPE_SCALE } from '../../theme';
import { useAppStore } from '../../store/useAppStore';

const IconArrowLeft = ArrowLeft as any;
const IconMoon = Moon as any;
const IconSun = Sun as any;
const IconLifeBuoy = LifeBuoy as any;

interface HeaderProps {
  title: string;
  showBackButton?: boolean;
  rightAction?: 'theme' | 'safety' | 'none';
  rightComponent?: React.ReactNode;
  onRightPress?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  showBackButton = false,
  rightAction = 'theme',
  rightComponent,
  onRightPress,
}) => {
  const router = useRouter();
  const { theme, setTheme, setShowSafetySupport } = useAppStore();
  const colors = theme === 'dark' ? PALETTE.dark : PALETTE.light;

  const handleThemeToggle = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const handleSafetyPress = () => {
    setShowSafetySupport(true);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.leftContainer}>
        {showBackButton && (
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
            accessibilityLabel="Go back"
            accessibilityRole="button"
          >
            <IconArrowLeft color={colors.text} size={22} strokeWidth={1.5} />
          </TouchableOpacity>
        )}
        <Text
          allowFontScaling
          maxFontSizeMultiplier={1.3}
          style={[TYPE_SCALE.title, { color: colors.text }]}
          numberOfLines={1}
        >
          {title}
        </Text>
      </View>

      <View style={styles.rightContainer}>
        {rightComponent}
        {rightAction === 'theme' && (
          <TouchableOpacity
            onPress={handleThemeToggle}
            style={styles.iconButton}
            accessibilityLabel="Toggle theme"
            accessibilityRole="button"
          >
            {theme === 'dark' ? (
              <IconSun color={colors.primary} size={22} strokeWidth={1.5} />
            ) : (
              <IconMoon color={colors.primary} size={22} strokeWidth={1.5} />
            )}
          </TouchableOpacity>
        )}
        {rightAction === 'safety' && (
          <TouchableOpacity
            onPress={onRightPress || handleSafetyPress}
            style={[styles.supportPill, { backgroundColor: colors.supportTint }]}
            accessibilityLabel="Support and crisis resources"
            accessibilityRole="button"
          >
            <IconLifeBuoy color={colors.support} size={16} strokeWidth={1.5} />
            <Text
              allowFontScaling
              maxFontSizeMultiplier={1.25}
              style={[TYPE_SCALE.caption, { color: colors.support, marginLeft: 5 }]}
            >
              Support
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.screenPadding,
    paddingVertical: SPACING.sm,
  },
  leftContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: SPACING.sm,
  },
  backButton: {
    width: SPACING.minTapTarget,
    height: SPACING.minTapTarget,
    alignItems: 'flex-start',
    justifyContent: 'center',
    marginRight: 2,
  },
  rightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  iconButton: {
    minWidth: SPACING.minTapTarget,
    minHeight: SPACING.minTapTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADII.full,
  },
  supportPill: {
    minHeight: 36,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADII.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default Header;
