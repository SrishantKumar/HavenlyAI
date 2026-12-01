import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Mic, MicOff, X } from 'lucide-react-native';
import { PALETTE, RADII, SHADOWS, SPACING } from '../../theme';
import { useAppStore } from '../../store/useAppStore';

const IconMic = Mic as any;
const IconMicOff = MicOff as any;
const IconX = X as any;

interface LiveVoiceControlsProps {
  isMuted: boolean;
  onToggleMute: () => void;
  onEndSession: () => void;
  disabled?: boolean;
}

export const LiveVoiceControls: React.FC<LiveVoiceControlsProps> = ({
  isMuted,
  onToggleMute,
  onEndSession,
  disabled = false,
}) => {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? PALETTE.dark : PALETTE.light;

  return (
    <View style={styles.container}>
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={onToggleMute}
        disabled={disabled}
        style={[
          styles.controlBtn,
          SHADOWS.soft,
          {
            backgroundColor: isMuted ? colors.supportTint : colors.surface,
            borderColor: isMuted ? colors.support : colors.hairline,
            opacity: disabled ? 0.5 : 1,
          },
        ]}
        accessibilityLabel={isMuted ? 'Unmute microphone' : 'Mute microphone'}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isMuted }}
      >
        {isMuted ? (
          <IconMicOff color={colors.support} size={22} strokeWidth={1.5} />
        ) : (
          <IconMic color={colors.primary} size={22} strokeWidth={1.5} />
        )}
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onEndSession}
        style={[styles.endBtn, SHADOWS.soft, { backgroundColor: colors.support }]}
        accessibilityLabel="End voice conversation"
        accessibilityRole="button"
      >
        <IconX color={colors.onPrimary} size={24} strokeWidth={1.5} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.lg,
    width: '100%',
    gap: SPACING.xl,
  },
  controlBtn: {
    width: 56,
    height: 56,
    borderRadius: RADII.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endBtn: {
    width: 64,
    height: 64,
    borderRadius: RADII.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default LiveVoiceControls;
