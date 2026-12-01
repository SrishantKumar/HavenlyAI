import React, { useState, useEffect, useRef } from 'react';
import { AccessibilityInfo, View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Mic, Pause, Play, Trash2, Send } from 'lucide-react-native';
import { PALETTE, RADII, SHADOWS, SPACING, TYPE_SCALE } from '../../theme';
import { useAppStore } from '../../store/useAppStore';
import { audioService } from '../../services/audio/audioService';
import { formatDuration } from '../../utils/formatters';
import { Heading, Body } from '../ui/Typography';

const IconMic = Mic as any;
const IconPause = Pause as any;
const IconPlay = Play as any;
const IconTrash2 = Trash2 as any;
const IconSend = Send as any;

interface VoiceRecorderProps {
  onRecordingComplete: (uri: string, durationSec: number, transcript?: string) => void;
  onCancel: () => void;
}

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({
  onRecordingComplete,
  onCancel,
}) => {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? PALETTE.dark : PALETTE.light;

  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [duration, setDuration] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  const timerRef = useRef<any>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
  }, []);

  useEffect(() => {
    let anim: Animated.CompositeAnimation | null = null;
    if (isRecording && !isPaused && !reduceMotion) {
      anim = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.12,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1.0,
            duration: 1200,
            useNativeDriver: true,
          }),
        ])
      );
      anim.start();
    } else {
      Animated.timing(pulseAnim, {
        toValue: 1.0,
        duration: 180,
        useNativeDriver: true,
      }).start();
    }

    return () => {
      if (anim) anim.stop();
    };
  }, [isRecording, isPaused, reduceMotion]);

  const handleStart = async () => {
    try {
      await audioService.startRecording();
      setIsRecording(true);
      setIsPaused(false);
      setDuration(0);

      timerRef.current = setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);
    } catch (e) {
      console.warn(e);
    }
  };

  const handlePause = async () => {
    try {
      if (isPaused) {
        await audioService.resumeRecording();
        setIsPaused(false);
        timerRef.current = setInterval(() => {
          setDuration((prev) => prev + 1);
        }, 1000);
      } else {
        await audioService.pauseRecording();
        setIsPaused(true);
        if (timerRef.current) clearInterval(timerRef.current);
      }
    } catch (e) {
      console.warn(e);
    }
  };

  const handleStopAndSend = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    try {
      const { uri, durationMs, transcript } = await audioService.stopRecording();
      setIsRecording(false);
      setIsPaused(false);

      if (uri) {
        onRecordingComplete(uri, Math.max(1, Math.floor(durationMs / 1000)), transcript);
      }
    } catch (e) {
      console.warn(e);
    }
  };

  const handleDiscard = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    try {
      await audioService.stopRecording();
      setIsRecording(false);
      setIsPaused(false);
      setDuration(0);
      onCancel();
    } catch (e) {
      console.warn(e);
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return (
    <View
      style={[
        styles.container,
        SHADOWS.soft,
        {
          backgroundColor: colors.surface,
          borderColor: isDark ? colors.hairline : 'transparent',
          borderWidth: isDark ? 1 : 0,
        },
      ]}
    >
      <Body variant="caption" tone="secondary" style={styles.title}>
        {!isRecording ? 'Tap to record a reflection' : isPaused ? 'Recording paused' : 'Recording'}
      </Body>

      <Text
        allowFontScaling
        maxFontSizeMultiplier={1.25}
        style={[TYPE_SCALE.display, styles.duration, { color: colors.text }]}
      >
        {formatDuration(duration)}
      </Text>

      <View style={styles.controlsRow}>
        {isRecording ? (
          <>
            <TouchableOpacity
              onPress={handleDiscard}
              style={[styles.smallBtn, { backgroundColor: colors.supportTint }]}
              accessibilityRole="button"
              accessibilityLabel="Discard recording"
            >
              <IconTrash2 color={colors.support} size={20} strokeWidth={1.5} />
            </TouchableOpacity>

            <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
              <TouchableOpacity
                onPress={handlePause}
                style={[styles.mainBtn, SHADOWS.soft, { backgroundColor: colors.primary }]}
                accessibilityRole="button"
                accessibilityLabel={isPaused ? 'Resume recording' : 'Pause recording'}
              >
                {isPaused ? (
                  <IconPlay color={colors.onPrimary} size={24} strokeWidth={1.5} />
                ) : (
                  <IconPause color={colors.onPrimary} size={24} strokeWidth={1.5} />
                )}
              </TouchableOpacity>
            </Animated.View>

            <TouchableOpacity
              onPress={handleStopAndSend}
              style={[styles.smallBtn, { backgroundColor: colors.tintSage }]}
              accessibilityRole="button"
              accessibilityLabel="Send voice note"
            >
              <IconSend color={colors.primary} size={20} strokeWidth={1.5} />
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity
            onPress={handleStart}
            style={[styles.mainBtn, SHADOWS.soft, { backgroundColor: colors.primary }]}
            accessibilityRole="button"
            accessibilityLabel="Start voice recording"
          >
            <IconMic color={colors.onPrimary} size={26} strokeWidth={1.5} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: SPACING.xl,
    borderRadius: RADII.lg,
    alignItems: 'center',
    width: '100%',
  },
  title: {
    marginBottom: SPACING.xs,
  },
  duration: {
    fontSize: 34,
    lineHeight: 40,
    marginBottom: SPACING.xl,
    fontVariant: ['tabular-nums'],
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  mainBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: SPACING.xl,
  },
  smallBtn: {
    width: SPACING.minTapTarget,
    height: SPACING.minTapTarget,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default VoiceRecorder;
