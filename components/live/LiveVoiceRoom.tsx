import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { PALETTE, RADII, SPACING } from '../../theme';
import { useAppStore } from '../../store/useAppStore';
import { Body } from '../ui/Typography';
import HavenlyOrb from '../havenly/HavenlyOrb';
import LiveConnectionState from './LiveConnectionState';
import LiveVoiceControls from './LiveVoiceControls';

const IconChevronDown = ChevronDown as any;
const IconChevronUp = ChevronUp as any;

interface LiveVoiceRoomProps {
  onEndSession: () => void;
  transcript: { text: string; role: 'user' | 'model' }[];
}

export const LiveVoiceRoom: React.FC<LiveVoiceRoomProps> = ({
  onEndSession,
  transcript,
}) => {
  const { voiceSessionState, isMuted, setIsMuted, theme } = useAppStore();
  const isDark = theme === 'dark';
  const colors = isDark ? PALETTE.dark : PALETTE.light;

  const [showTranscript, setShowTranscript] = useState(false);

  const handleToggleMute = () => {
    setIsMuted(!isMuted);
  };

  const latestTranscript = transcript.length > 0 ? transcript[transcript.length - 1].text : undefined;

  return (
    <View style={styles.container}>
      {/* Central Sanctuary Display */}
      <View style={styles.sanctuaryArea}>
        <HavenlyOrb size={156} />
        <LiveConnectionState state={voiceSessionState} subtext={latestTranscript} />
      </View>

      {/* Collapsible Transcript Section */}
      <View
        style={[
          styles.transcriptContainer,
          { backgroundColor: colors.surfaceSubtle, borderColor: colors.hairline },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => setShowTranscript(!showTranscript)}
          style={styles.transcriptHeader}
          accessibilityRole="button"
          accessibilityLabel="Toggle live transcript"
        >
          <Body variant="caption" tone="secondary">
            Live transcript
          </Body>
          {showTranscript ? (
            <IconChevronUp color={colors.textMuted} size={18} strokeWidth={1.5} />
          ) : (
            <IconChevronDown color={colors.textMuted} size={18} strokeWidth={1.5} />
          )}
        </TouchableOpacity>

        {showTranscript ? (
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {transcript.length === 0 ? (
              <Body variant="captionRegular" tone="secondary" style={styles.emptyTranscriptText}>
                Speak whenever you are ready.
              </Body>
            ) : (
              transcript.map((item, idx) => (
                <View key={idx} style={styles.transcriptLine}>
                  <Body
                    variant="caption"
                    style={[
                      styles.roleText,
                      { color: item.role === 'user' ? colors.primary : colors.accentClay },
                    ]}
                  >
                    {item.role === 'user' ? 'You' : 'Haven'}
                  </Body>
                  <Body variant="captionRegular" style={styles.lineText}>
                    {item.text}
                  </Body>
                </View>
              ))
            )}
          </ScrollView>
        ) : null}
      </View>

      {/* Control Actions Panel */}
      <LiveVoiceControls
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onEndSession={onEndSession}
        disabled={voiceSessionState === 'idle' || voiceSessionState === 'requesting'}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  sanctuaryArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingTop: SPACING.md,
  },
  transcriptContainer: {
    width: '100%',
    borderRadius: RADII.md,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: SPACING.sm,
  },
  transcriptHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: SPACING.minTapTarget,
    paddingHorizontal: SPACING.lg,
  },
  scrollArea: {
    maxHeight: 132,
    width: '100%',
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  emptyTranscriptText: {
    textAlign: 'center',
    paddingVertical: SPACING.sm,
  },
  transcriptLine: {
    flexDirection: 'row',
    marginBottom: SPACING.sm,
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  roleText: {
    minWidth: 48,
  },
  lineText: {
    flex: 1,
  },
});

export default LiveVoiceRoom;
