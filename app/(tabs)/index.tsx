import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  MessageSquare,
  Mic,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Sparkles,
  Flame,
  Clock,
  ArrowRight,
  Smile,
  Cloud,
  Wind,
  Waves,
  Moon,
  MessageCircle,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Svg, { Defs, RadialGradient as SvgRadialGradient, Rect, Stop } from 'react-native-svg';

import { PALETTE, RADII, SPACING } from '../../theme';
import { useAppStore } from '../../store/useAppStore';
import { useQuestStore, getLocalDateString } from '../../store/useQuestStore';
import { getTodaysQuest } from '../../constants/quests';
import { chatService } from '../../services/chat/chatService';
import { getGreeting, formatFriendlyDate } from '../../utils/formatters';
import HavenlyOrb from '../../components/havenly/HavenlyOrb';
import Screen from '../../components/ui/Screen';
import { Heading, Body } from '../../components/ui/Typography';
import Card from '../../components/ui/Card';
import Chip from '../../components/ui/Chip';
import Badge from '../../components/ui/Badge';
import PrimaryButton from '../../components/ui/PrimaryButton';
import SecondaryButton from '../../components/ui/SecondaryButton';
import StatPill from '../../components/ui/StatPill';
import SectionHeader from '../../components/ui/SectionHeader';
import Header from '../../components/ui/Header';
import { EmotionType } from '../../types';

const IconMessageSquare = MessageSquare as any;
const IconMic = Mic as any;
const IconChevronRight = ChevronRight as any;
const IconChevronDown = ChevronDown as any;
const IconChevronUp = ChevronUp as any;
const IconCheckCircle2 = CheckCircle2 as any;
const IconSparkles = Sparkles as any;
const IconFlame = Flame as any;
const IconClock = Clock as any;
const IconArrowRight = ArrowRight as any;
const IconSmile = Smile as any;
const IconCloud = Cloud as any;
const IconWind = Wind as any;
const IconWaves = Waves as any;
const IconMoon = Moon as any;
const IconMessageCircle = MessageCircle as any;

const MOOD_CHIPS: { type: EmotionType; label: string; Icon: any }[] = [
  { type: 'okay', label: "I'm okay", Icon: IconSmile },
  { type: 'low', label: 'A little low', Icon: IconCloud },
  { type: 'stressed', label: 'Stressed', Icon: IconWind },
  { type: 'overwhelmed', label: 'Overwhelmed', Icon: IconWaves },
  { type: 'lonely', label: 'Lonely', Icon: IconMoon },
  { type: 'talk', label: 'Need to talk', Icon: IconMessageCircle },
];

const MASCOT_GREETINGS = [
  'I am Haven, your quiet space to land.',
  'I am right here whenever you need a pause.',
  'Take one slow breath. There is no rush.',
  'Let thoughts pass like gentle water.',
  'Ready to talk whenever you are.',
];

function formatDisplayName(rawName?: string | null): string | null {
  if (!rawName) return null;
  const trimmed = rawName.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower === 'testing' || lower === 'test' || lower === 'none' || lower === 'anonymous') {
    return null;
  }
  return trimmed;
}

export default function HomeScreen() {
  const router = useRouter();
  const {
    theme,
    user,
    conversations,
    setConversations,
    activeBehavioralTask,
    incrementBehavioralTasksCompleted,
    behavioralTasksCompleted,
  } = useAppStore();

  const {
    level,
    streak,
    lastQuestDate,
    initQuestStore,
  } = useQuestStore();

  const isDark = theme === 'dark';
  const colors = isDark ? PALETTE.dark : PALETTE.light;

  const [selectedEmotion, setSelectedEmotion] = useState<EmotionType | null>(null);
  const [mascotMessage, setMascotMessage] = useState<string | null>(null);
  const [showWhyHelps, setShowWhyHelps] = useState(false);
  const msgOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    initQuestStore();
    async function loadData() {
      try {
        const list = await chatService.getConversations();
        setConversations(list);
      } catch (e) {
        console.warn('Failed to load conversations', e);
      }
    }
    loadData();
  }, []);

  const todaysQuest = getTodaysQuest();
  const todayStr = getLocalDateString();
  const isQuestDoneToday = lastQuestDate === todayStr;
  const currentLevel = level || 1;
  const displayName = formatDisplayName(user?.name);
  const greetingLine = displayName ? `${getGreeting()}, ${displayName}` : getGreeting();

  const handleMascotPress = useCallback(() => {
    const msg = MASCOT_GREETINGS[Math.floor(Math.random() * MASCOT_GREETINGS.length)];
    setMascotMessage(msg);
    msgOpacity.setValue(0);
    Animated.sequence([
      Animated.timing(msgOpacity, { toValue: 1, duration: 260, useNativeDriver: true }),
      Animated.delay(2400),
      Animated.timing(msgOpacity, { toValue: 0, duration: 360, useNativeDriver: true }),
    ]).start(() => setMascotMessage(null));
  }, [msgOpacity]);

  const handleSelectEmotion = async (emotion: EmotionType) => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (_) {}
    setSelectedEmotion((prev) => (prev === emotion ? null : emotion));
  };

  const handleCompleteTask = async () => {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (_) {}
    await incrementBehavioralTasksCompleted();
  };

  const handleTalkPress = () => {
    router.push('/voice/session');
  };

  const handleStartQuest = () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (_) {}
    router.push(`/quest/${todaysQuest.id}` as any);
  };

  const handleWritePress = async () => {
    try {
      const conv = await chatService.createConversation('New reflection', 'text');
      router.push(`/chat/${conv.id}`);
    } catch (e) {
      console.warn(e);
    }
  };

  const handleVoiceNotePress = () => {
    router.push('/(tabs)/voice');
  };

  const stepTitle = activeBehavioralTask?.task || 'Take a 10-minute walk outside without headphones.';
  const stepRationale =
    activeBehavioralTask?.rationale ||
    'Stepping away from screens and noticing your surroundings helps settle racing thoughts.';

  return (
    <Screen scroll hasTabBar contentContainerStyle={styles.scrollContent}>
      <View style={styles.headerbleed}>
        <Header
          title="Sanctuary"
          rightAction="safety"
          rightComponent={
            <StatPill
              label={`${streak}d · L${currentLevel}`}
              tone={streak > 0 ? 'clay' : 'neutral'}
              icon={<IconFlame color={streak > 0 ? colors.accentClay : colors.textMuted} size={14} strokeWidth={1.5} />}
              onPress={() => router.push('/(tabs)/profile')}
              accessibilityLabel={`${streak} day streak, level ${currentLevel}. Tap to view profile`}
            />
          }
        />
      </View>

      {/* Greeting */}
      <View style={styles.welcomeSection}>
        <Heading variant="display">{greetingLine}</Heading>
        <Body variant="body" tone="secondary" style={styles.subtext}>
          How is your heart feeling in this moment?
        </Body>
      </View>

      {/* Centered Haven Orb Hero */}
      <View style={styles.mascotSection}>
        <View style={styles.radialAuraWrapper} pointerEvents="none">
          <Svg width={256} height={256} viewBox="0 0 256 256">
            <Defs>
              <SvgRadialGradient id="homeAura" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor={colors.primary} stopOpacity={isDark ? '0.22' : '0.12'} />
                <Stop offset="65%" stopColor={colors.primary} stopOpacity={isDark ? '0.06' : '0.03'} />
                <Stop offset="100%" stopColor={colors.primary} stopOpacity="0" />
              </SvgRadialGradient>
            </Defs>
            <Rect width="256" height="256" fill="url(#homeAura)" />
          </Svg>
        </View>

        <HavenlyOrb size={156} state="idle" level={currentLevel} onPress={handleMascotPress} />

        {mascotMessage ? (
          <Animated.View
            style={[
              styles.mascotBubble,
              {
                opacity: msgOpacity,
                backgroundColor: colors.surface,
                borderColor: colors.hairline,
              },
            ]}
          >
            <Body variant="captionRegular" style={styles.mascotBubbleText}>
              {mascotMessage}
            </Body>
          </Animated.View>
        ) : (
          <Body variant="captionRegular" tone="secondary" style={styles.tapHint}>
            Tap Haven to check in
          </Body>
        )}
      </View>

      {/* Single Primary Action */}
      <PrimaryButton
        title="Talk with Haven"
        onPress={handleTalkPress}
        icon={<IconMic color={colors.onPrimary} size={20} strokeWidth={1.5} />}
        style={styles.mainCta}
      />

      {/* Compact Today's Quest Card */}
      <Card style={styles.questCard} variant="elevated">
        <View style={styles.questHeader}>
          <View style={styles.questBadges}>
            <Badge
              label="Today's Quest"
              variant={isQuestDoneToday ? 'success' : 'primary'}
              icon={
                <IconSparkles
                  color={isQuestDoneToday ? colors.success : colors.primary}
                  size={12}
                  strokeWidth={1.5}
                />
              }
            />
            <Badge label={`+${todaysQuest.xp} XP`} variant="gold" />
          </View>

          <View style={styles.questTime}>
            <IconClock color={colors.textMuted} size={13} strokeWidth={1.5} style={{ marginRight: 4 }} />
            <Body variant="captionRegular" tone="secondary">
              ~{todaysQuest.estimatedSeconds}s
            </Body>
          </View>
        </View>

        <Heading variant="headline" style={styles.questTitle}>
          {todaysQuest.title}
        </Heading>
        <Body variant="captionRegular" tone="secondary" numberOfLines={2} style={styles.questPrompt}>
          {todaysQuest.prompt}
        </Body>

        <View style={styles.questFooter}>
          <Body variant="caption" tone="secondary">
            {todaysQuest.slots} observations · {todaysQuest.sense}
          </Body>

          {isQuestDoneToday ? (
            <View style={[styles.completedTag, { backgroundColor: colors.successLight }]}>
              <IconCheckCircle2 color={colors.success} size={15} strokeWidth={1.5} style={{ marginRight: 5 }} />
              <Body variant="caption" style={{ color: colors.success }}>
                Done today
              </Body>
            </View>
          ) : (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleStartQuest}
              style={[styles.startQuestBtn, { backgroundColor: colors.primary }]}
              accessibilityRole="button"
              accessibilityLabel="Start today's quest"
            >
              <Body variant="caption" tone="onPrimary">
                Start
              </Body>
              <IconArrowRight color={colors.onPrimary} size={14} strokeWidth={1.5} style={{ marginLeft: 4 }} />
            </TouchableOpacity>
          )}
        </View>
      </Card>

      {/* Mood Check-In (Single Horizontal Row with Edge Padding) */}
      <View style={styles.sectionBlock}>
        <SectionHeader title="Check in with yourself" />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.moodScroller}
          contentContainerStyle={styles.moodRow}
        >
          {MOOD_CHIPS.map(({ type, label, Icon }) => {
            const isSelected = selectedEmotion === type;
            return (
              <Chip
                key={type}
                label={label}
                selected={isSelected}
                onPress={() => handleSelectEmotion(type)}
                icon={
                  <Icon
                    color={isSelected ? colors.primary : colors.textMuted}
                    size={16}
                    strokeWidth={1.5}
                  />
                }
              />
            );
          })}
        </ScrollView>
      </View>

      {/* Suggested Step (Collapsed Rationale by Default) */}
      <Card style={styles.stepCard} variant="subtle">
        <View style={styles.stepHeader}>
          <Body variant="caption" tone="accent">
            Suggested step · 10 min
          </Body>
          <Body variant="captionRegular" tone="secondary">
            {behavioralTasksCompleted} done
          </Body>
        </View>

        <Heading variant="headline" style={styles.stepTitle}>
          {stepTitle}
        </Heading>

        <View style={styles.stepActions}>
          {activeBehavioralTask?.isCompleted ? (
            <View style={[styles.completedTag, { backgroundColor: colors.successLight }]}>
              <IconCheckCircle2 color={colors.success} size={15} strokeWidth={1.5} style={{ marginRight: 5 }} />
              <Body variant="caption" style={{ color: colors.success }}>
                Completed
              </Body>
            </View>
          ) : (
            <SecondaryButton title="Try this" onPress={handleCompleteTask} />
          )}

          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setShowWhyHelps((v) => !v)}
            style={styles.whyToggle}
            accessibilityRole="button"
            accessibilityLabel="Why this helps"
          >
            <Body variant="caption" tone="secondary">
              Why this helps
            </Body>
            {showWhyHelps ? (
              <IconChevronUp color={colors.textMuted} size={16} strokeWidth={1.5} style={{ marginLeft: 4 }} />
            ) : (
              <IconChevronDown color={colors.textMuted} size={16} strokeWidth={1.5} style={{ marginLeft: 4 }} />
            )}
          </TouchableOpacity>
        </View>

        {showWhyHelps ? (
          <Body variant="captionRegular" tone="secondary" style={styles.rationaleText}>
            {stepRationale}
          </Body>
        ) : null}
      </Card>

      {/* Quick Reflections */}
      <View style={styles.sectionBlock}>
        <SectionHeader title="Quick reflections" />
        <View style={styles.quickActionsRow}>
          <Card
            variant="subtle"
            onPress={handleWritePress}
            style={styles.actionCard}
            accessibilityLabel="Write a reflection"
          >
            <IconMessageSquare color={colors.primary} size={22} strokeWidth={1.5} />
            <Body variant="bodyMedium" style={styles.actionLabel}>
              Write something
            </Body>
          </Card>

          <Card
            variant="subtle"
            onPress={handleVoiceNotePress}
            style={styles.actionCard}
            accessibilityLabel="Record a voice note"
          >
            <IconMic color={colors.primary} size={22} strokeWidth={1.5} />
            <Body variant="bodyMedium" style={styles.actionLabel}>
              Voice note
            </Body>
          </Card>
        </View>
      </View>

      {/* Recent Reflections */}
      {conversations.length > 0 ? (
        <View style={styles.sectionBlock}>
          <SectionHeader title="Recent reflections" />
          <View style={styles.recentList}>
            {conversations.slice(0, 2).map((item) => (
              <Card
                key={item.id}
                variant="subtle"
                onPress={() =>
                  router.push(item.type === 'text' ? `/chat/${item.id}` : '/(tabs)/history')
                }
                style={styles.recentCard}
              >
                <View style={styles.recentRow}>
                  <View style={styles.recentLeft}>
                    <Body variant="bodyMedium" numberOfLines={1}>
                      {item.title}
                    </Body>
                    <Body variant="captionRegular" tone="secondary">
                      {formatFriendlyDate(item.createdAt)} · {item.type}
                    </Body>
                  </View>
                  <IconChevronRight color={colors.textMuted} size={18} strokeWidth={1.5} />
                </View>
              </Card>
            ))}
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 0,
  },
  headerbleed: {
    marginHorizontal: -SPACING.screenPadding,
  },
  welcomeSection: {
    marginTop: SPACING.md,
    marginBottom: SPACING.lg,
  },
  subtext: {
    marginTop: SPACING.xs,
  },
  mascotSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
    position: 'relative',
  },
  radialAuraWrapper: {
    position: 'absolute',
    width: 256,
    height: 256,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mascotBubble: {
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.md,
    borderWidth: 1,
    maxWidth: '88%',
  },
  mascotBubbleText: {
    textAlign: 'center',
  },
  tapHint: {
    marginTop: SPACING.md,
  },
  mainCta: {
    marginBottom: SPACING.xl,
  },
  questCard: {
    marginBottom: SPACING.xl,
  },
  questHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  questBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  questTime: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  questTitle: {
    marginBottom: 4,
  },
  questPrompt: {
    marginBottom: SPACING.md,
  },
  questFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  startQuestBtn: {
    minHeight: SPACING.minTapTarget,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADII.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  completedTag: {
    minHeight: 36,
    paddingHorizontal: SPACING.md,
    borderRadius: RADII.full,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionBlock: {
    marginBottom: SPACING.xl,
  },
  moodScroller: {
    marginHorizontal: -SPACING.screenPadding,
  },
  moodRow: {
    paddingHorizontal: SPACING.screenPadding,
    gap: SPACING.sm,
  },
  stepCard: {
    marginBottom: SPACING.xl,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  stepTitle: {
    marginBottom: SPACING.md,
  },
  stepActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  whyToggle: {
    minHeight: SPACING.minTapTarget,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
  },
  rationaleText: {
    marginTop: SPACING.md,
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  actionCard: {
    flex: 1,
  },
  actionLabel: {
    marginTop: SPACING.sm,
  },
  recentList: {
    gap: SPACING.sm,
  },
  recentCard: {
    paddingVertical: SPACING.md,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recentLeft: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
});
