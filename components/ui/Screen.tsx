import React from 'react';
import { ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { PALETTE, SPACING } from '../../theme';
import { useAppStore } from '../../store/useAppStore';

interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  hasTabBar?: boolean;
  style?: ViewStyle;
  contentContainerStyle?: ViewStyle;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
}

export const Screen: React.FC<ScreenProps> = ({
  children,
  scroll = false,
  hasTabBar = true,
  style,
  contentContainerStyle,
  edges = ['top'],
}) => {
  const isDark = useAppStore((s) => s.theme === 'dark');
  const colors = isDark ? PALETTE.dark : PALETTE.light;
  const insets = useSafeAreaInsets();
  const bottomInset = hasTabBar ? Math.max(insets.bottom, 16) + 84 : Math.max(insets.bottom, SPACING.xl);

  return (
    <SafeAreaView
      edges={edges}
      style={[styles.safeArea, { backgroundColor: colors.background }, style]}
    >
      {scroll ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: bottomInset },
            contentContainerStyle,
          ]}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.body, contentContainerStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  body: {
    flex: 1,
    paddingHorizontal: SPACING.screenPadding,
  },
  scrollContent: {
    paddingHorizontal: SPACING.screenPadding,
    paddingTop: SPACING.sm,
  },
});

export default Screen;
