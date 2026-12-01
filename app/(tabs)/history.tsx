import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import {
  Search,
  Archive,
  MessageSquare,
  Mic,
  Flame,
  Sparkles,
  Check,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';

import { PALETTE, RADII, SHADOWS, SPACING, TYPE_SCALE } from '../../theme';
import { useAppStore } from '../../store/useAppStore';
import { useQuestStore } from '../../store/useQuestStore';
import { chatService } from '../../services/chat/chatService';
import { formatFriendlyDate } from '../../utils/formatters';
import Screen from '../../components/ui/Screen';
import { Heading, Body } from '../../components/ui/Typography';
import Header from '../../components/ui/Header';
import ConfirmationModal from '../../components/ui/ConfirmationModal';
import EmptyState from '../../components/ui/EmptyState';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';

const IconSearch = Search as any;
const IconArchive = Archive as any;
const IconMessageSquare = MessageSquare as any;
const IconMic = Mic as any;
const IconFlame = Flame as any;
const IconSparkles = Sparkles as any;
const IconCheck = Check as any;

type HistoryTab = 'all' | 'quests' | 'text' | 'voice';

export default function HistoryScreen() {
  const router = useRouter();
  const { theme, conversations, setConversations, archiveConversation } = useAppStore();
  const { streak, longestStreak, completedQuestIds, history: questHistory } = useQuestStore();
  const isDark = theme === 'dark';
  const colors = isDark ? PALETTE.dark : PALETTE.light;

  const [activeTab, setActiveTab] = useState<HistoryTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [archiveModalVisible, setArchiveModalVisible] = useState(false);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);

  const loadHistory = async () => {
    try {
      const list = await chatService.getConversations();
      setConversations(list);
    } catch (e) {
      console.warn(e);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const triggerArchive = (id: string) => {
    setSelectedConvId(id);
    setArchiveModalVisible(true);
  };

  const handleConfirmArchive = async () => {
    if (!selectedConvId) return;
    try {
      await archiveConversation(selectedConvId);
      await loadHistory();
    } catch (e) {
      console.warn(e);
    } finally {
      setArchiveModalVisible(false);
      setSelectedConvId(null);
    }
  };

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();
  const weekDays = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(today.getDate() - (6 - i));
    const isToday = i === 6;
    const daysAgo = 6 - i;
    const isActive = streak > 0 && daysAgo < streak;
    return {
      dayInitial: dayNames[d.getDay()][0],
      dayNum: d.getDate(),
      isToday,
      isActive,
    };
  });

  const moodArcData = [
    { day: 'M', score: 65 },
    { day: 'T', score: 72 },
    { day: 'W', score: 58 },
    { day: 'T', score: 80 },
    { day: 'F', score: 85 },
    { day: 'S', score: 90 },
    { day: 'S', score: 88 },
  ];

  const filteredConversations = conversations.filter((c) => {
    const matchesSearch =
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.lastMessageText && c.lastMessageText.toLowerCase().includes(searchQuery.toLowerCase()));

    if (activeTab === 'all') return matchesSearch;
    if (activeTab === 'text') return c.type === 'text' && matchesSearch;
    if (activeTab === 'voice') return c.type === 'voice' && matchesSearch;
    return matchesSearch;
  });

  return (
    <Screen scroll hasTabBar contentContainerStyle={styles.scrollContent}>
      <View style={styles.headerBleed}>
        <Header title="History" rightAction="safety" />
      </View>

      {/* Lightened Summary Row */}
      <View style={styles.metricsRow}>
        <Card style={styles.metricCard} variant="subtle">
          <View style={styles.metricHeader}>
            <IconSparkles color={colors.primary} size={15} strokeWidth={1.5} />
            <Body variant="caption" tone="secondary" style={{ marginLeft: 6 }}>
              Quests done
            </Body>
          </View>
          <Heading variant="display" style={styles.metricValue}>
            {completedQuestIds.length}
          </Heading>
          <Body variant="captionRegular" tone="secondary">
            {questHistory.length > 0 ? `${questHistory.length} sessions` : 'Begin today'}
          </Body>
        </Card>

        <Card style={styles.metricCard} variant="subtle">
          <View style={styles.metricHeader}>
            <IconFlame color={colors.accentClay} size={15} strokeWidth={1.5} />
            <Body variant="caption" tone="secondary" style={{ marginLeft: 6 }}>
              Current streak
            </Body>
          </View>
          <Heading variant="display" style={[styles.metricValue, { color: colors.accentClay }]}>
            {streak}d
          </Heading>
          <Body variant="captionRegular" tone="secondary">
            Best {longestStreak}d
          </Body>
        </Card>
      </View>

      {/* Weekly Presence */}
      <Card style={styles.sectionCard} variant="elevated">
        <View style={styles.cardHeaderRow}>
          <Heading variant="headline">Weekly presence</Heading>
          <Body variant="captionRegular" tone="secondary">
            Last 7 days
          </Body>
        </View>

        <View style={styles.calendarRow}>
          {weekDays.map((item, idx) => (
            <View
              key={idx}
              style={styles.dayCol}
              accessibilityLabel={`${item.isToday ? 'Today' : item.dayInitial}, ${
                item.isActive ? 'checked in' : 'not checked in'
              }`}
            >
              <Body
                variant="caption"
                style={{
                  color: item.isToday ? colors.primary : colors.textMuted,
                  marginBottom: 6,
                }}
              >
                {item.isToday ? 'Today' : item.dayInitial}
              </Body>
              <View
                style={[
                  styles.dayCircle,
                  item.isActive
                    ? { backgroundColor: colors.primary, borderColor: colors.primary, borderWidth: 1.5 }
                    : item.isToday
                    ? { backgroundColor: colors.tintSage, borderColor: colors.primary, borderWidth: 2 }
                    : { backgroundColor: 'transparent', borderColor: colors.hairline, borderWidth: 1.5 },
                ]}
              >
                {item.isActive ? (
                  <IconCheck color={colors.onPrimary} size={15} strokeWidth={2} />
                ) : (
                  <Body
                    variant="caption"
                    style={{
                      color: item.isToday ? colors.primary : colors.textMuted,
                    }}
                  >
                    {item.dayNum}
                  </Body>
                )}
              </View>
            </View>
          ))}
        </View>

        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
            <Body variant="captionRegular" tone="secondary">
              Active
            </Body>
          </View>
          <View style={styles.legendItem}>
            <View
              style={[
                styles.legendDot,
                { backgroundColor: colors.tintSage, borderColor: colors.primary, borderWidth: 1.5 },
              ]}
            />
            <Body variant="captionRegular" tone="secondary">
              Today
            </Body>
          </View>
          <View style={styles.legendItem}>
            <View
              style={[
                styles.legendDot,
                { backgroundColor: 'transparent', borderColor: colors.hairline, borderWidth: 1.5 },
              ]}
            />
            <Body variant="captionRegular" tone="secondary">
              Missed
            </Body>
          </View>
        </View>
      </Card>

      {/* Calmness Arc Chart with Axis Labels & Values */}
      <Card style={styles.sectionCard} variant="elevated">
        <View style={styles.cardHeaderRow}>
          <Heading variant="headline">Calmness arc</Heading>
          <Badge label="Past 7 days" variant="primary" />
        </View>

        <View style={styles.chartWrapper}>
          <View style={styles.yAxis}>
            <Body variant="captionRegular" tone="secondary" style={styles.axisLabel}>
              High
            </Body>
            <Body variant="captionRegular" tone="secondary" style={styles.axisLabel}>
              Med
            </Body>
            <Body variant="captionRegular" tone="secondary" style={styles.axisLabel}>
              Low
            </Body>
          </View>

          <View style={styles.chartArea}>
            <View style={[styles.guideLine, { top: 18, borderColor: colors.hairline }]} />
            <View style={[styles.guideLine, { top: '50%', borderColor: colors.hairline }]} />
            <View style={[styles.guideLine, { bottom: 24, borderColor: colors.hairline }]} />

            <View style={styles.barsRow}>
              {moodArcData.map((point, index) => {
                const isLatest = index === moodArcData.length - 1;
                return (
                  <View key={index} style={styles.barCol}>
                    <Body variant="captionRegular" tone="secondary" style={styles.barValue}>
                      {point.score}
                    </Body>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            height: `${point.score}%`,
                            backgroundColor: isLatest
                              ? colors.primary
                              : isDark
                              ? 'rgba(86, 163, 156, 0.38)'
                              : colors.tintSage,
                          },
                        ]}
                      />
                    </View>
                    <Body
                      variant="caption"
                      style={{
                        color: isLatest ? colors.primary : colors.textMuted,
                        marginTop: 6,
                      }}
                    >
                      {point.day}
                    </Body>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </Card>

      {/* Segmented Control */}
      <View
        style={[
          styles.segmentedControl,
          { backgroundColor: colors.surfaceSubtle, borderColor: colors.hairline },
        ]}
      >
        {(['all', 'quests', 'text', 'voice'] as HistoryTab[]).map((tab) => {
          const isSelected = activeTab === tab;
          const label =
            tab === 'all' ? 'All' : tab === 'quests' ? 'Quests' : tab === 'text' ? 'Chats' : 'Voice';
          return (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isSelected }}
              style={[
                styles.segmentBtn,
                isSelected ? [styles.segmentBtnActive, SHADOWS.soft, { backgroundColor: colors.surface }] : null,
              ]}
            >
              <Body
                variant="caption"
                style={{
                  color: isSelected ? colors.primary : colors.textMuted,
                }}
              >
                {label}
              </Body>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Quest History */}
      {activeTab === 'quests' ? (
        <View style={styles.listSection}>
          {questHistory.length === 0 ? (
            <EmptyState
              title="No completed quests yet"
              message="Complete your first grounding quest to see your journey here."
            />
          ) : (
            questHistory.map((item) => (
              <Card key={item.id} style={styles.historyCard} variant="subtle">
                <View style={styles.questHistoryRow}>
                  <View style={styles.questHistLeft}>
                    <Heading variant="headline">{item.questTitle}</Heading>
                    <Body variant="captionRegular" tone="secondary" style={{ marginTop: 2 }}>
                      {formatFriendlyDate(item.completedAt)} · {item.answers.length} observations
                    </Body>
                    {item.answers.slice(0, 2).map((ans, i) => (
                      <Body
                        key={i}
                        variant="captionRegular"
                        tone="secondary"
                        numberOfLines={1}
                        style={{ marginTop: 4 }}
                      >
                        • {ans}
                      </Body>
                    ))}
                  </View>
                  <Badge label={`+${item.xpEarned} XP`} variant="gold" />
                </View>
              </Card>
            ))
          )}
        </View>
      ) : (
        <View style={styles.listSection}>
          <View
            style={[
              styles.searchBar,
              { backgroundColor: colors.surface, borderColor: colors.hairline },
            ]}
          >
            <IconSearch color={colors.textMuted} size={18} strokeWidth={1.5} style={{ marginRight: 8 }} />
            <TextInput
              style={[TYPE_SCALE.body, styles.searchInput, { color: colors.text }]}
              placeholder="Search reflections..."
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          {filteredConversations.length === 0 ? (
            <EmptyState
              title="No reflections yet"
              message="Your spoken reflections and conversations will appear here."
            />
          ) : (
            filteredConversations.map((item) => (
              <Card
                key={item.id}
                variant="subtle"
                style={styles.conversationCard}
              >
                <View style={styles.convRow}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() =>
                      router.push(item.type === 'text' ? `/chat/${item.id}` : '/(tabs)/voice')
                    }
                    style={styles.convLeft}
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${item.type} reflection ${item.title}`}
                  >
                    <View style={[styles.convTypeIcon, { backgroundColor: colors.tintSage }]}>
                      {item.type === 'voice' ? (
                        <IconMic color={colors.primary} size={18} strokeWidth={1.5} />
                      ) : (
                        <IconMessageSquare color={colors.primary} size={18} strokeWidth={1.5} />
                      )}
                    </View>
                    <View style={styles.convDetails}>
                      <Body variant="bodyMedium" numberOfLines={1}>
                        {item.title}
                      </Body>
                      <Body variant="captionRegular" tone="secondary">
                        {formatFriendlyDate(item.createdAt)} · {item.type}
                      </Body>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => triggerArchive(item.id)}
                    style={styles.archiveBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Archive reflection"
                  >
                    <IconArchive color={colors.textMuted} size={18} strokeWidth={1.5} />
                  </TouchableOpacity>
                </View>
              </Card>
            ))
          )}
        </View>
      )}

      <ConfirmationModal
        visible={archiveModalVisible}
        title="Archive reflection?"
        message="This reflection will be hidden from your active list while keeping your personal context."
        confirmLabel="Archive"
        onConfirm={handleConfirmArchive}
        onCancel={() => {
          setArchiveModalVisible(false);
          setSelectedConvId(null);
        }}
      />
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
  metricsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  metricCard: {
    flex: 1,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  metricValue: {
    marginBottom: 2,
  },
  sectionCard: {
    marginBottom: SPACING.lg,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  calendarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  dayCol: {
    alignItems: 'center',
    flex: 1,
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.lg,
    paddingTop: SPACING.xs,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  chartWrapper: {
    flexDirection: 'row',
    height: 150,
    alignItems: 'stretch',
  },
  yAxis: {
    width: 34,
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingBottom: 22,
  },
  axisLabel: {
    fontSize: 11,
  },
  chartArea: {
    flex: 1,
    position: 'relative',
  },
  guideLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  barsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingLeft: SPACING.xs,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  barValue: {
    fontSize: 11,
    marginBottom: 4,
  },
  barTrack: {
    width: 18,
    flex: 1,
    justifyContent: 'flex-end',
    borderRadius: RADII.sm,
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 6,
  },
  segmentedControl: {
    flexDirection: 'row',
    borderRadius: RADII.full,
    borderWidth: 1,
    padding: 4,
    marginBottom: SPACING.lg,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: RADII.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {},
  listSection: {
    gap: SPACING.sm,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    minHeight: SPACING.minTapTarget,
    marginBottom: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 8,
  },
  historyCard: {
    marginBottom: SPACING.sm,
  },
  questHistoryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  questHistLeft: {
    flex: 1,
  },
  conversationCard: {
    paddingVertical: SPACING.md,
  },
  convRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  convLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: SPACING.sm,
  },
  convTypeIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  convDetails: {
    flex: 1,
  },
  archiveBtn: {
    width: SPACING.minTapTarget,
    height: SPACING.minTapTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
