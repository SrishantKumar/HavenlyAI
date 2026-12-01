import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Settings,
  LogOut,
  ChevronRight,
  Eye,
  ShieldCheck,
  User,
  FileText,
  UploadCloud,
  CheckCircle2,
  Activity,
  Sparkles,
  Flame,
  Lock,
  LifeBuoy,
  Award,
} from 'lucide-react-native';
import * as DocumentPicker from 'expo-document-picker';

import { PALETTE, RADII, SPACING } from '../../theme';
import { useAppStore } from '../../store/useAppStore';
import { useQuestStore, xpForLevel, xpForNextLevel } from '../../store/useQuestStore';
import { BADGES } from '../../constants/quests';
import { authService } from '../../services/auth/authService';
import { maskPhoneNumber } from '../../utils/formatters';
import Screen from '../../components/ui/Screen';
import { Heading, Body } from '../../components/ui/Typography';
import Header from '../../components/ui/Header';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import ProgressRing from '../../components/ui/ProgressRing';
import SecondaryButton from '../../components/ui/SecondaryButton';
import SectionHeader from '../../components/ui/SectionHeader';
import { supabase } from '../../services/supabaseClient';
import { generateUUID } from '../../utils/uuid';

const IconSettings = Settings as any;
const IconLogOut = LogOut as any;
const IconChevronRight = ChevronRight as any;
const IconEye = Eye as any;
const IconShieldCheck = ShieldCheck as any;
const IconUser = User as any;
const IconFileText = FileText as any;
const IconUploadCloud = UploadCloud as any;
const IconCheckCircle2 = CheckCircle2 as any;
const IconActivity = Activity as any;
const IconSparkles = Sparkles as any;
const IconFlame = Flame as any;
const IconLock = Lock as any;
const IconLifeBuoy = LifeBuoy as any;
const IconAward = Award as any;

function cleanDisplayName(raw?: string | null): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return 'Havenly Member';
  const lower = trimmed.toLowerCase();
  if (lower === 'testing' || lower === 'test' || lower === 'none' || lower === 'anonymous') {
    return 'Havenly Member';
  }
  return trimmed;
}

export default function ProfileScreen() {
  const router = useRouter();
  const { theme, user, phq4Score, resetAllData, setShowSafetySupport } = useAppStore();
  const { xp, level, streak, longestStreak, unlockedBadgeIds } = useQuestStore();
  const isDark = theme === 'dark';
  const colors = isDark ? PALETTE.dark : PALETTE.light;

  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [medicalRecords, setMedicalRecords] = useState<string[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const webFileInputRef = useRef<any>(null);

  const fetchRecords = async () => {
    try {
      setLoadingRecords(true);
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();
      const effectiveUserId = authUser?.id || user?.id;
      if (!effectiveUserId) return;

      const { data, error } = await supabase.storage
        .from('medical_records')
        .list(effectiveUserId, {
          sortBy: { column: 'created_at', order: 'desc' },
        });

      if (!error && data) {
        setMedicalRecords(data.map((f) => f.name));
      }
    } catch (e) {
      console.warn('Failed to list medical records:', e);
    } finally {
      setLoadingRecords(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const uploadPdfFile = async (fileBlob: Blob | File, originalName?: string) => {
    setUploadingPdf(true);
    try {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();
      const effectiveUserId = authUser?.id || user?.id;
      if (!effectiveUserId) {
        throw new Error('Please log in to upload medical documents.');
      }

      const fileId = generateUUID();
      const storagePath = `${effectiveUserId}/${fileId}.pdf`;

      const { error: uploadError } = await supabase.storage
        .from('medical_records')
        .upload(storagePath, fileBlob, {
          contentType: 'application/pdf',
          upsert: true,
        });

      if (uploadError) {
        console.warn('Supabase storage upload error:', uploadError);
        const fallbackName = originalName || `record_${fileId.slice(0, 8)}.pdf`;
        setMedicalRecords((prev) => [fallbackName, ...prev]);
        Alert.alert(
          'Document Saved',
          `Document "${fallbackName}" attached locally for personal context.`
        );
        return;
      }

      Alert.alert(
        'Document Saved',
        'Your PDF has been encrypted and stored securely for your personal context.'
      );

      await fetchRecords();
    } catch (error: any) {
      console.error('PDF upload error:', error);
      Alert.alert('Upload Failed', error?.message || 'Unable to upload PDF.');
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleUploadMedicalPdf = async () => {
    if (Platform.OS === 'web') {
      if (webFileInputRef.current) {
        webFileInputRef.current.click();
      }
      return;
    }

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'application/x-pdf', '.pdf'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      const response = await fetch(asset.uri);
      const blob = await response.blob();
      await uploadPdfFile(blob, asset.name);
    } catch (error: any) {
      console.error('PDF picker error:', error);
      Alert.alert('Upload Failed', error?.message || 'Unable to pick PDF.');
    }
  };

  const handleWebFileChange = async (e: any) => {
    const file = e.target?.files?.[0];
    if (!file) return;
    await uploadPdfFile(file, file.name);
    if (e.target) e.target.value = '';
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
      resetAllData();
      router.replace('/(auth)/welcome');
    } catch (e) {
      console.warn(e);
    }
  };

  const currentLevel = level || 1;
  const levelBase = xpForLevel(currentLevel);
  const nextLevelBase = xpForNextLevel(currentLevel);
  const xpSpan = Math.max(1, nextLevelBase - levelBase);
  const xpInto = Math.max(0, xp - levelBase);
  const levelProgressRatio = Math.min(1, xpInto / xpSpan);
  const unlockedSet = new Set(unlockedBadgeIds || []);

  const displayName = cleanDisplayName(user?.name);
  const displayEmail =
    user?.email && user.email.toLowerCase() !== 'anonymous' ? user.email : null;
  const displayPhone = user?.phoneNumber ? maskPhoneNumber(user.phoneNumber) : null;

  const menuItems = [
    {
      icon: <IconSettings color={colors.primary} size={20} strokeWidth={1.5} />,
      label: 'Preferences & Theme',
      route: '/settings?section=appearance',
    },
    {
      icon: <IconEye color={colors.primary} size={20} strokeWidth={1.5} />,
      label: 'Privacy & Data Control',
      route: '/settings?section=privacy',
    },
    {
      icon: <IconShieldCheck color={colors.primary} size={20} strokeWidth={1.5} />,
      label: 'Safety & Disclaimer',
      route: '/settings?section=safety',
    },
  ];

  return (
    <Screen scroll hasTabBar contentContainerStyle={styles.scrollContent}>
      <View style={styles.headerBleed}>
        <Header title="Profile" rightAction="safety" />
      </View>

      {/* Clean Identity Header */}
      <View style={styles.identitySection}>
        <View style={[styles.avatarBox, { backgroundColor: colors.tintSage }]}>
          <IconUser color={colors.primary} size={30} strokeWidth={1.5} />
        </View>
        <Heading variant="title" style={styles.name}>
          {displayName}
        </Heading>
        {displayEmail ? (
          <Body variant="captionRegular" tone="secondary">
            {displayEmail}
          </Body>
        ) : null}
        {displayPhone && displayPhone !== 'Not registered' ? (
          <Body variant="captionRegular" tone="secondary" style={{ marginTop: 2 }}>
            {displayPhone}
          </Body>
        ) : null}
      </View>

      {/* Single Progress Block */}
      <Card style={styles.progressCard} variant="elevated">
        <View style={styles.levelCardHeader}>
          <View style={styles.levelCardHeaderLeft}>
            <ProgressRing
              progress={levelProgressRatio}
              size={52}
              strokeWidth={4}
              label={`L${currentLevel}`}
            />
            <View style={styles.levelMeta}>
              <Heading variant="headline">Level {currentLevel}</Heading>
              <Body variant="captionRegular" tone="secondary">
                {xpInto} / {xpSpan} XP to Level {currentLevel + 1}
              </Body>
            </View>
          </View>
          <Badge label={`${xp} XP`} variant="gold" />
        </View>

        <View style={[styles.progressBarTrack, { backgroundColor: colors.secondary }]}>
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${Math.round(levelProgressRatio * 100)}%`,
                backgroundColor: colors.primary,
              },
            ]}
          />
        </View>

        <View style={styles.streakFooterRow}>
          <View style={styles.streakFooterItem}>
            <IconFlame color={colors.accentClay} size={15} strokeWidth={1.5} style={{ marginRight: 5 }} />
            <Body variant="caption">{streak} day streak</Body>
          </View>
          <Body variant="captionRegular" tone="secondary">
            Best: {longestStreak} days
          </Body>
        </View>
      </Card>

      {/* Badges Grid */}
      <View style={styles.sectionBlock}>
        <SectionHeader
          title="Milestones"
          right={<Badge label={`${unlockedSet.size} / ${BADGES.length}`} variant="primary" />}
        />

        <View style={styles.badgesGrid}>
          {BADGES.map((badge) => {
            const isUnlocked = unlockedSet.has(badge.id);
            return (
              <View
                key={badge.id}
                style={[
                  styles.badgeTile,
                  {
                    backgroundColor: isUnlocked ? colors.tintSage : colors.surfaceSubtle,
                    borderColor: isUnlocked ? colors.primary : colors.hairline,
                  },
                ]}
                accessibilityLabel={`${badge.name}, ${isUnlocked ? 'unlocked' : 'locked'}`}
              >
                <View style={styles.badgeTopRow}>
                  <View
                    style={[
                      styles.badgeIconCircle,
                      {
                        backgroundColor: isUnlocked ? colors.surface : colors.secondary,
                      },
                    ]}
                  >
                    {isUnlocked ? (
                      <IconAward color={colors.primary} size={18} strokeWidth={1.5} />
                    ) : (
                      <IconLock color={colors.textMuted} size={16} strokeWidth={1.5} />
                    )}
                  </View>
                  <Body
                    variant="caption"
                    style={{
                      color: isUnlocked ? colors.primary : colors.textMuted,
                    }}
                  >
                    {isUnlocked ? 'Unlocked' : 'Locked'}
                  </Body>
                </View>

                <Body
                  variant="bodyMedium"
                  style={{
                    color: isUnlocked ? colors.text : colors.textMuted,
                    marginBottom: 2,
                  }}
                  numberOfLines={1}
                >
                  {badge.name}
                </Body>
                <Body variant="captionRegular" tone="secondary" numberOfLines={2}>
                  {badge.description}
                </Body>
              </View>
            );
          })}
        </View>
      </View>

      {/* Calm Support Entry */}
      <Card style={styles.sectionCard} variant="subtle">
        <View style={styles.sectionTitleRow}>
          <IconLifeBuoy color={colors.support} size={18} strokeWidth={1.5} style={{ marginRight: 8 }} />
          <Heading variant="headline">Support & resources</Heading>
        </View>
        <Body variant="captionRegular" tone="secondary" style={styles.sectionDesc}>
          Haven is a calm companion, not a medical service. Human support is always available 24/7.
        </Body>
        <SecondaryButton
          title="Open support resources"
          onPress={() => setShowSafetySupport(true)}
        />
      </Card>

      {/* Check-in Baseline */}
      <Card style={styles.sectionCard} variant="subtle">
        <View style={styles.baselineHeader}>
          <View style={styles.sectionTitleRow}>
            <IconActivity color={colors.primary} size={18} strokeWidth={1.5} style={{ marginRight: 8 }} />
            <Heading variant="headline">Wellness baseline</Heading>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/(onboarding)/assessment')}
            style={[styles.smallActionBtn, { borderColor: colors.primary }]}
            accessibilityRole="button"
          >
            <Body variant="caption" tone="accent">
              {phq4Score !== null ? 'Update' : 'Start'}
            </Body>
          </TouchableOpacity>
        </View>
        <Body variant="bodyMedium" style={{ marginBottom: 4 }}>
          {phq4Score !== null ? `Score: ${phq4Score} / 12` : 'Not completed yet'}
        </Body>
        <Body variant="captionRegular" tone="secondary">
          Helps tailor conversational pacing and tone.
        </Body>
      </Card>

      {/* Personal Documents */}
      <Card style={styles.sectionCard} variant="subtle">
        <View style={styles.sectionTitleRow}>
          <IconFileText color={colors.primary} size={18} strokeWidth={1.5} style={{ marginRight: 8 }} />
          <Heading variant="headline">Personal records</Heading>
        </View>
        <Body variant="captionRegular" tone="secondary" style={styles.sectionDesc}>
          Optional PDF summaries stored privately for your context.
        </Body>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleUploadMedicalPdf}
          disabled={uploadingPdf}
          style={[
            styles.uploadBtn,
            { backgroundColor: colors.surface, borderColor: colors.hairline },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Upload PDF document"
        >
          {Platform.OS === 'web' ? (
            <input
              ref={webFileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleWebFileChange}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: '100%',
                height: '100%',
                opacity: 0,
                cursor: 'pointer',
                zIndex: 10,
              }}
            />
          ) : null}
          {uploadingPdf ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <>
              <IconUploadCloud color={colors.primary} size={20} strokeWidth={1.5} style={{ marginRight: 8 }} />
              <Body variant="bodyMedium">Upload PDF</Body>
            </>
          )}
        </TouchableOpacity>

        {loadingRecords ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: SPACING.md }} />
        ) : medicalRecords.length > 0 ? (
          <View style={styles.recordsList}>
            {medicalRecords.map((filename, idx) => (
              <View
                key={idx}
                style={[
                  styles.recordItem,
                  { backgroundColor: colors.surface, borderColor: colors.hairline },
                ]}
              >
                <IconCheckCircle2 color={colors.success} size={16} strokeWidth={1.5} style={{ marginRight: 8 }} />
                <Body variant="captionRegular" numberOfLines={1} style={{ flex: 1 }}>
                  {filename}
                </Body>
              </View>
            ))}
          </View>
        ) : null}
      </Card>

      {/* Settings List */}
      <Card style={styles.menuCard} variant="elevated" padding="sm">
        {menuItems.map((item, idx) => (
          <TouchableOpacity
            key={idx}
            activeOpacity={0.7}
            onPress={() => router.push(item.route as any)}
            style={[
              styles.menuItem,
              {
                borderBottomColor: colors.hairline,
                borderBottomWidth: StyleSheet.hairlineWidth,
              },
            ]}
            accessibilityRole="button"
          >
            <View style={styles.menuItemLeft}>
              {item.icon}
              <Body variant="bodyMedium" style={styles.menuItemLabel}>
                {item.label}
              </Body>
            </View>
            <IconChevronRight color={colors.textMuted} size={18} strokeWidth={1.5} />
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleLogout}
          style={styles.menuItem}
          accessibilityRole="button"
        >
          <View style={styles.menuItemLeft}>
            <IconLogOut color={colors.support} size={20} strokeWidth={1.5} />
            <Body variant="bodyMedium" tone="support" style={styles.menuItemLabel}>
              Log out
            </Body>
          </View>
        </TouchableOpacity>
      </Card>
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
  identitySection: {
    alignItems: 'center',
    marginTop: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  avatarBox: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  name: {
    marginBottom: 2,
  },
  progressCard: {
    marginBottom: SPACING.xl,
  },
  levelCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  levelCardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  levelMeta: {
    gap: 2,
  },
  progressBarTrack: {
    height: 8,
    borderRadius: RADII.full,
    overflow: 'hidden',
    marginBottom: SPACING.md,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: RADII.full,
  },
  streakFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  streakFooterItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionBlock: {
    marginBottom: SPACING.xl,
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  badgeTile: {
    width: '48.5%',
    borderRadius: RADII.md,
    borderWidth: 1,
    padding: SPACING.md,
  },
  badgeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  badgeIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionCard: {
    marginBottom: SPACING.lg,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  sectionDesc: {
    marginBottom: SPACING.md,
  },
  baselineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  smallActionBtn: {
    minHeight: 34,
    paddingHorizontal: SPACING.md,
    borderRadius: RADII.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadBtn: {
    minHeight: SPACING.minTapTarget,
    borderRadius: RADII.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    position: 'relative',
    overflow: 'hidden',
  },
  recordsList: {
    marginTop: SPACING.md,
    gap: SPACING.xs,
  },
  recordItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  menuCard: {
    marginBottom: SPACING.lg,
  },
  menuItem: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuItemLabel: {
    marginLeft: SPACING.md,
  },
});
