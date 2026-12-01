import React, { useState } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { PhoneOff, Sparkles } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

import { PALETTE, RADII, SPACING } from '../../theme';
import { useAppStore } from '../../store/useAppStore';
import { useQuestStore } from '../../store/useQuestStore';
import { api } from '../../services/api';
import Screen from '../../components/ui/Screen';
import { Heading, Body } from '../../components/ui/Typography';
import Header from '../../components/ui/Header';
import HavenlyOrb from '../../components/havenly/HavenlyOrb';
import VoiceRecorder from '../../components/voice/VoiceRecorder';
import AudioPlayer from '../../components/voice/AudioPlayer';
import Waveform from '../../components/ui/Waveform';
import Card from '../../components/ui/Card';
import SecondaryButton from '../../components/ui/SecondaryButton';
import { edgeTtsService } from '../../services/audio/edgeTtsService';
import { playbackService } from '../../services/audio/playbackService';
import { OrbState } from '../../types';

const IconPhoneOff = PhoneOff as any;
const IconSparkles = Sparkles as any;

export default function VoiceNoteScreen() {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const orbLevel = useQuestStore((state) => state.level);
  const colors = isDark ? PALETTE.dark : PALETTE.light;

  const [loading, setLoading] = useState(false);
  const [orbVisualState, setOrbVisualState] = useState<OrbState>('idle');
  const [transcription, setTranscription] = useState('');
  const [aiAudioUrl, setAiAudioUrl] = useState<string | null>(null);
  const [aiTextResponse, setAiTextResponse] = useState<string | null>(null);

  const handleRecordingComplete = async (uri: string, durationSec: number, transcript?: string) => {
    setLoading(true);
    setOrbVisualState('thinking');
    setTranscription(transcript || '');
    setAiTextResponse(null);
    setAiAudioUrl(null);

    try {
      const messages = await api.uploadAudio(uri, 'e0c8d154-1b1d-4eb4-bc6c-17865bc44a80', transcript);
      const userMsg = messages[0];
      const assistantMsg = messages[1];

      if (transcript) {
        setTranscription(transcript);
      } else if (userMsg && userMsg.content && userMsg.content !== 'Voice message sent to HavenlyAI') {
        setTranscription(userMsg.content);
      }
      setAiTextResponse(assistantMsg.content);

      try {
        setOrbVisualState('speaking');
        const speechUri = await edgeTtsService.generateAndDownloadSpeech(assistantMsg.content);
        if (speechUri) {
          setAiAudioUrl(speechUri);
          await playbackService.playHavenResponse(speechUri);
        } else {
          setAiAudioUrl(assistantMsg.audioUrl || null);
        }
      } catch (ttsErr) {
        console.warn('Edge TTS playback issue:', ttsErr);
      } finally {
        setTimeout(() => setOrbVisualState('idle'), 2500);
      }
    } catch (e) {
      console.warn('Voice reflection error:', e);
      setOrbVisualState('error');
      setTranscription("We couldn't analyze the audio right now. Please try again.");
      setTimeout(() => setOrbVisualState('idle'), 1500);
    } finally {
      setLoading(false);
    }
  };

  const handleStopSpeaking = () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (_) {}
    playbackService.stopPlayback();
    setOrbVisualState('idle');
  };

  const getStateInfo = () => {
    if (loading || orbVisualState === 'thinking') {
      return { label: 'Thinking', color: colors.accentClay };
    }
    if (orbVisualState === 'speaking') {
      return { label: 'Speaking', color: colors.primary };
    }
    if (orbVisualState === 'listening') {
      return { label: 'Listening', color: colors.success };
    }
    return { label: 'Ready', color: colors.textMuted };
  };

  const stateInfo = getStateInfo();

  return (
    <Screen scroll hasTabBar contentContainerStyle={styles.scrollContent}>
      <View style={styles.headerBleed}>
        <Header title="Voice" rightAction="safety" />
      </View>

      <View style={styles.introContainer}>
        <Heading variant="display" style={styles.title}>
          Speak with Haven
        </Heading>
        <Body variant="body" tone="secondary" style={styles.subtext}>
          Say what is on your mind freely. No rush, only calm presence.
        </Body>
      </View>

      {/* Uncropped Orb Hero */}
      <View style={styles.orbContainer}>
        <HavenlyOrb size={168} state={orbVisualState} level={orbLevel} />

        <View
          style={[
            styles.statePill,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.hairline,
            },
          ]}
          accessibilityRole="text"
          accessibilityLabel={`Haven status: ${stateInfo.label}`}
        >
          <View style={[styles.statusDot, { backgroundColor: stateInfo.color }]} />
          <Body variant="caption" style={{ color: colors.text }}>
            {stateInfo.label}
          </Body>
        </View>
      </View>

      {orbVisualState === 'speaking' ? (
        <View style={styles.waveformRow}>
          <Waveform isPlaying={true} color={colors.primary} barCount={22} height={32} />
        </View>
      ) : null}

      {/* Single Record Control */}
      <View style={styles.recorderContainer}>
        <VoiceRecorder
          onRecordingComplete={handleRecordingComplete}
          onCancel={() => setOrbVisualState('idle')}
        />
      </View>

      {orbVisualState === 'speaking' ? (
        <SecondaryButton
          title="Pause response"
          onPress={handleStopSpeaking}
          icon={<IconPhoneOff color={colors.support} size={18} strokeWidth={1.5} />}
          style={styles.hangUpBtn}
        />
      ) : null}

      {loading ? (
        <View style={styles.statusBox}>
          <ActivityIndicator size="small" color={colors.primary} style={{ marginBottom: SPACING.sm }} />
          <Body variant="caption" tone="secondary">
            Listening to your reflection...
          </Body>
        </View>
      ) : null}

      {transcription && transcription !== "We couldn't analyze the audio right now. Please try again." ? (
        <Card style={styles.transcriptCard} variant="subtle">
          <Body variant="caption" tone="secondary" style={styles.cardHeaderLabel}>
            You shared
          </Body>
          <Body variant="body" style={styles.transcriptBody}>
            "{transcription}"
          </Body>
        </Card>
      ) : null}

      {aiTextResponse ? (
        <Card style={styles.responseCard} variant="elevated">
          <View style={styles.responseHeaderRow}>
            <IconSparkles color={colors.primary} size={15} strokeWidth={1.5} style={{ marginRight: 6 }} />
            <Body variant="caption" tone="accent">
              Haven
            </Body>
          </View>
          <Body variant="body" style={styles.responseText}>
            {aiTextResponse}
          </Body>

          {aiAudioUrl ? (
            <View style={styles.playerWrapper}>
              <AudioPlayer
                audioUrl={aiAudioUrl}
                durationSec={Math.max(4, Math.round((aiTextResponse?.length || 60) * 0.08))}
              />
            </View>
          ) : null}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 0,
  },
  headerBleed: {
    marginHorizontal: -SPACING.screenPadding,
  },
  introContainer: {
    alignItems: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.lg,
  },
  title: {
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  subtext: {
    textAlign: 'center',
    maxWidth: 300,
  },
  orbContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    overflow: 'visible',
  },
  statePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADII.full,
    borderWidth: 1,
    marginTop: SPACING.md,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: SPACING.sm,
  },
  waveformRow: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: SPACING.md,
  },
  recorderContainer: {
    marginTop: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  hangUpBtn: {
    alignSelf: 'center',
    marginBottom: SPACING.lg,
  },
  statusBox: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: SPACING.lg,
  },
  transcriptCard: {
    marginBottom: SPACING.md,
  },
  cardHeaderLabel: {
    marginBottom: SPACING.xs,
  },
  transcriptBody: {
    fontStyle: 'italic',
  },
  responseCard: {
    marginBottom: SPACING.md,
  },
  responseHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  responseText: {
    marginBottom: SPACING.md,
  },
  playerWrapper: {
    marginTop: SPACING.xs,
  },
});
