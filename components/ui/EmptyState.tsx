import React from 'react';
import { View, StyleSheet } from 'react-native';
import { MessageSquareText } from 'lucide-react-native';
import { PALETTE, SPACING } from '../../theme';
import { useAppStore } from '../../store/useAppStore';
import { Heading, Body } from './Typography';
import { SecondaryButton } from './SecondaryButton';

const IconMessageSquareText = MessageSquareText as any;

interface EmptyStateProps {
  title?: string;
  message?: string;
  buttonTitle?: string;
  onPress?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title = 'Nothing here yet.',
  message = "When you're ready, Haven is here to listen.",
  buttonTitle,
  onPress,
}) => {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? PALETTE.dark : PALETTE.light;

  return (
    <View style={styles.container}>
      <View style={[styles.iconWrapper, { backgroundColor: colors.tintSage }]}>
        <IconMessageSquareText color={colors.primary} size={26} strokeWidth={1.5} />
      </View>

      <Heading variant="title" style={styles.title}>
        {title}
      </Heading>
      <Body variant="body" tone="secondary" style={styles.message}>
        {message}
      </Body>

      {buttonTitle && onPress ? (
        <SecondaryButton title={buttonTitle} onPress={onPress} style={styles.btn} />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  iconWrapper: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  title: {
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  message: {
    textAlign: 'center',
    maxWidth: 260,
    marginBottom: SPACING.xl,
  },
  btn: {
    alignSelf: 'center',
  },
});

export default EmptyState;
