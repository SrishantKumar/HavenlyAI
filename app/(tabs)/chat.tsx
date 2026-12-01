import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Plus, MessageSquare, Archive } from 'lucide-react-native';

import { PALETTE, RADII, SHADOWS, SPACING } from '../../theme';
import { useAppStore } from '../../store/useAppStore';
import { chatService } from '../../services/chat/chatService';
import { formatFriendlyDate } from '../../utils/formatters';
import { Body } from '../../components/ui/Typography';
import Header from '../../components/ui/Header';
import Card from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import ConfirmationModal from '../../components/ui/ConfirmationModal';

const IconPlus = Plus as any;
const IconMessageSquare = MessageSquare as any;
const IconArchive = Archive as any;

export default function ChatListScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme, conversations, setConversations, archiveConversation } = useAppStore();
  const isDark = theme === 'dark';
  const colors = isDark ? PALETTE.dark : PALETTE.light;

  const [loading, setLoading] = useState(false);
  const [archiveModalVisible, setArchiveModalVisible] = useState(false);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);

  const loadConversations = async () => {
    setLoading(true);
    try {
      const list = await chatService.getConversations();
      setConversations(list);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  const handleCreateNew = async () => {
    try {
      const conv = await chatService.createConversation('New reflection', 'text');
      await loadConversations();
      router.push(`/chat/${conv.id}`);
    } catch (e) {
      console.warn(e);
    }
  };

  const textConversations = conversations.filter((c) => c.type === 'text');

  const triggerArchive = (id: string) => {
    setSelectedConvId(id);
    setArchiveModalVisible(true);
  };

  const handleConfirmArchive = async () => {
    if (!selectedConvId) return;
    try {
      await archiveConversation(selectedConvId);
      await loadConversations();
    } catch (e) {
      console.warn(e);
    } finally {
      setArchiveModalVisible(false);
      setSelectedConvId(null);
    }
  };

  const bottomPadding = Math.max(insets.bottom, 16) + 96;

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <Header title="Chat" rightAction="safety" />

      <ConfirmationModal
        visible={archiveModalVisible}
        title="Archive this reflection?"
        message="Archiving hides this reflection from your active screen while preserving your personal context."
        confirmLabel="Archive"
        cancelLabel="Cancel"
        isDestructive={false}
        onConfirm={handleConfirmArchive}
        onCancel={() => setArchiveModalVisible(false)}
      />

      {textConversations.length === 0 ? (
        <EmptyState
          title="No reflections yet."
          message="Writing down your thoughts can help make them feel clearer. Start whenever you're ready."
          buttonTitle="Start a reflection"
          onPress={handleCreateNew}
        />
      ) : (
        <View style={styles.container}>
          <FlatList
            data={textConversations}
            keyExtractor={(item) => item.id}
            refreshing={loading}
            onRefresh={loadConversations}
            contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding }]}
            renderItem={({ item }) => (
              <Card variant="subtle" style={styles.card}>
                <View style={styles.cardRow}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => router.push(`/chat/${item.id}`)}
                    style={styles.cardMainBtn}
                    accessibilityRole="button"
                    accessibilityLabel={`Open reflection ${item.title}`}
                  >
                    <View style={[styles.iconBox, { backgroundColor: colors.tintSage }]}>
                      <IconMessageSquare color={colors.primary} size={18} strokeWidth={1.5} />
                    </View>

                    <View style={styles.cardContent}>
                      <View style={styles.cardHeader}>
                        <Body variant="bodyMedium" numberOfLines={1} style={styles.cardTitle}>
                          {item.title}
                        </Body>
                        <Body variant="captionRegular" tone="secondary">
                          {formatFriendlyDate(item.createdAt).split(' at ')[0]}
                        </Body>
                      </View>
                      <Body variant="captionRegular" tone="secondary" numberOfLines={1}>
                        {item.lastMessageText || 'No messages yet'}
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
            )}
          />

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleCreateNew}
            style={[
              styles.fab,
              SHADOWS.soft,
              { backgroundColor: colors.primary, bottom: Math.max(insets.bottom, 16) + 16 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="New reflection"
          >
            <IconPlus color={colors.onPrimary} size={24} strokeWidth={1.5} />
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    position: 'relative',
  },
  listContent: {
    paddingHorizontal: SPACING.screenPadding,
    paddingTop: SPACING.sm,
    gap: SPACING.sm,
  },
  card: {
    paddingVertical: SPACING.md,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardMainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  cardContent: {
    flex: 1,
    marginRight: SPACING.xs,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
    gap: SPACING.sm,
  },
  cardTitle: {
    flex: 1,
  },
  archiveBtn: {
    width: SPACING.minTapTarget,
    height: SPACING.minTapTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    position: 'absolute',
    right: SPACING.screenPadding,
    width: 56,
    height: 56,
    borderRadius: RADII.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
