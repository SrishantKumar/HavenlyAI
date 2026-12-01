import React from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { VoiceSessionState } from '../../types';
import { PALETTE, SPACING } from '../../theme';
import { useAppStore } from '../../store/useAppStore';
import { Heading, Body } from '../ui/Typography';

interface LiveConnectionStateProps {
  state: VoiceSessionState;
  subtext?: string;
}

export const LiveConnectionState: React.FC<LiveConnectionStateProps> = ({ state, subtext }) => {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? PALETTE.dark : PALETTE.light;

  const getStateText = (): string => {
    switch (state) {
      case 'idle':
        return 'Ready';
      case 'requesting':
        return 'Preparing your space...';
      case 'connecting':
        return 'Connecting...';
      case 'connected':
      case 'listening':
      case 'interrupted':
        return 'Listening';
      case 'thinking':
        return 'Thinking';
      case 'speaking':
        return 'Haven is speaking';
      case 'reconnecting':
        return 'Reconnecting...';
      case 'ended':
        return 'Session ended';
      case 'error':
        return 'Connection interrupted';
      default:
        return 'Ready';
    }
  };

  const getSubtext = (): string => {
    if (subtext) return subtext;
    if (state === 'connected' || state === 'listening' || state === 'interrupted') {
      return 'Take your time. Speak whenever you are ready.';
    }
    if (state === 'thinking') {
      return 'Reflecting on what you shared...';
    }
    if (state === 'reconnecting') {
      return 'Finding our way back...';
    }
    return '';
  };

  const showLoading = state === 'requesting' || state === 'connecting' || state === 'reconnecting';
  const helper = getSubtext();

  return (
    <View style={styles.container}>
      {showLoading ? (
        <ActivityIndicator size="small" color={colors.primary} style={styles.spinner} />
      ) : null}
      <Heading variant="title" style={styles.mainText}>
        {getStateText()}
      </Heading>
      {helper ? (
        <Body variant="body" tone="secondary" style={styles.subText} numberOfLines={2}>
          {helper}
        </Body>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.md,
    paddingHorizontal: SPACING.md,
    minHeight: 68,
  },
  spinner: {
    marginBottom: SPACING.xs,
  },
  mainText: {
    textAlign: 'center',
  },
  subText: {
    marginTop: SPACING.xs,
    textAlign: 'center',
    maxWidth: 280,
  },
});

export default LiveConnectionState;
