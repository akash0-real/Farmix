import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useUser } from '../context/UserContext';
import { t } from '../languages/uiText';
import {
  getCommunityLessons,
  markLessonHelpful,
  postCommunityLesson,
  verifyLessonOutcome,
} from '../services/communityLessonsService';
import {
  addHelpfulPoints,
  addLessonPoints,
  addVerifiedOutcomePoints,
} from '../services/rewardsService';
import { minimal } from '../theme/theme';

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch (error) {
    return '';
  }
}

export default function CommunityLessonsScreen({ selectedLanguage, onBack }) {
  const { user } = useUser();
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [problem, setProblem] = useState('');
  const [tried, setTried] = useState('');
  const [worked, setWorked] = useState('');
  const [crop, setCrop] = useState(user.crops?.[0] || '');
  const [locationName, setLocationName] = useState(
    [user.district, user.state].filter(Boolean).join(', ') || '',
  );

  const loadLessons = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getCommunityLessons();
      setLessons(data || []);
    } catch (error) {
      Alert.alert(t(selectedLanguage, 'errorTitle'), t(selectedLanguage, 'lessonLoadFailed'));
    } finally {
      setLoading(false);
    }
  }, [selectedLanguage]);

  useEffect(() => {
    loadLessons();
  }, [loadLessons]);

  const cropLabel = useMemo(() => {
    if (!crop) return '';
    const label = t(selectedLanguage, crop);
    return label === crop ? crop : label;
  }, [crop, selectedLanguage]);

  const handlePost = async () => {
    if (!problem.trim() || !tried.trim() || !worked.trim()) {
      Alert.alert(t(selectedLanguage, 'errorTitle'), t(selectedLanguage, 'lessonValidation'));
      return;
    }

    setSubmitting(true);
    try {
      await postCommunityLesson({
        authorId: user.uid || 'unknown',
        farmerName: user.name || t(selectedLanguage, 'farmerDefaultName'),
        crop: crop || 'other',
        locationName: locationName || t(selectedLanguage, 'yourArea'),
        problem: problem.trim(),
        tried: tried.trim(),
        worked: worked.trim(),
      });
      await addLessonPoints();

      setProblem('');
      setTried('');
      setWorked('');
      Alert.alert(
        t(selectedLanguage, 'communityLessons'),
        t(selectedLanguage, 'lessonPostedSuccess'),
      );
      await loadLessons();
    } catch (error) {
      Alert.alert(
        t(selectedLanguage, 'errorTitle'),
        error.message || t(selectedLanguage, 'saveFailed'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleHelpful = async lessonId => {
    try {
      const updated = await markLessonHelpful(lessonId);
      setLessons(updated);
      await addHelpfulPoints();
    } catch (error) {
      Alert.alert(t(selectedLanguage, 'errorTitle'), t(selectedLanguage, 'saveFailed'));
    }
  };

  const handleVerifyOutcome = async lessonId => {
    try {
      const result = await verifyLessonOutcome(lessonId, user.uid || 'unknown');
      setLessons(result.lessons);
      if (result.didVerify) {
        await addVerifiedOutcomePoints();
        Alert.alert(
          t(selectedLanguage, 'communityLessons'),
          t(selectedLanguage, 'lessonVerifiedSuccess'),
        );
      }
    } catch (error) {
      Alert.alert(t(selectedLanguage, 'errorTitle'), t(selectedLanguage, 'saveFailed'));
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <Pressable
              style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
              onPress={onBack}
            >
              <Text style={styles.backText}>{t(selectedLanguage, 'backArrow')}</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.headerActionBtn, pressed && styles.pressed]}
              onPress={loadLessons}
            >
              <Text style={styles.headerActionText}>{t(selectedLanguage, 'mandiRefresh')}</Text>
            </Pressable>
          </View>

          <Text style={styles.title}>{t(selectedLanguage, 'communityLessons')}</Text>
          <Text style={styles.subtitle}>{t(selectedLanguage, 'communityLessonsSubtitle')}</Text>
        </View>

        <View style={styles.formCard}>
          <View style={styles.formHeader}>
            <Text style={styles.formTitle}>{t(selectedLanguage, 'shareYourLesson')}</Text>
            <View style={styles.pointsBadge}>
              <Text style={styles.pointsText}>+10 PTS</Text>
            </View>
          </View>

          <TextInput
            style={styles.input}
            placeholder={t(selectedLanguage, 'lessonCropPlaceholder')}
            placeholderTextColor={minimal.inkTertiary}
            value={cropLabel}
            onChangeText={value => setCrop(String(value || '').trim().toLowerCase())}
          />

          <TextInput
            style={styles.input}
            placeholder={t(selectedLanguage, 'lessonLocationPlaceholder')}
            placeholderTextColor={minimal.inkTertiary}
            value={locationName}
            onChangeText={setLocationName}
          />

          <TextInput
            style={[styles.input, styles.multilineInput]}
            placeholder={t(selectedLanguage, 'lessonProblemPlaceholder')}
            placeholderTextColor={minimal.inkTertiary}
            value={problem}
            onChangeText={setProblem}
            multiline
          />

          <TextInput
            style={[styles.input, styles.multilineInput]}
            placeholder={t(selectedLanguage, 'lessonTriedPlaceholder')}
            placeholderTextColor={minimal.inkTertiary}
            value={tried}
            onChangeText={setTried}
            multiline
          />

          <TextInput
            style={[styles.input, styles.multilineInput]}
            placeholder={t(selectedLanguage, 'lessonWorkedPlaceholder')}
            placeholderTextColor={minimal.inkTertiary}
            value={worked}
            onChangeText={setWorked}
            multiline
          />

          <Pressable
            style={({ pressed }) => [
              styles.postBtn,
              submitting && styles.postBtnDisabled,
              pressed && !submitting && styles.pressed,
            ]}
            onPress={handlePost}
            disabled={submitting}
          >
            <Text
              style={[
                styles.postBtnText,
                submitting && styles.postBtnTextDisabled,
              ]}
            >
              {submitting
                ? t(selectedLanguage, 'postingLesson')
                : t(selectedLanguage, 'postLesson')}
            </Text>
          </Pressable>
        </View>

        <Text style={styles.listHeading}>{t(selectedLanguage, 'recentLessons')}</Text>

        {loading ? (
          <Text style={styles.helperText}>{t(selectedLanguage, 'mandiLoading')}</Text>
        ) : lessons.length === 0 ? (
          <Text style={styles.helperText}>{t(selectedLanguage, 'lessonNoData')}</Text>
        ) : (
          lessons.map(lesson => {
            const isAuthor = user.uid && lesson.authorId === user.uid;
            const authorInitial = (lesson.farmerName || 'F').trim().charAt(0).toUpperCase();

            return (
              <View key={lesson.id} style={styles.lessonCard}>
                <View style={styles.lessonTopRow}>
                  <View style={styles.authorRow}>
                    <View style={styles.authorMonogram}>
                      <Text style={styles.authorMonogramText}>{authorInitial}</Text>
                    </View>
                    <View style={styles.authorMetaWrap}>
                      <Text style={styles.lessonFarmer}>{lesson.farmerName}</Text>
                      <Text style={styles.lessonMeta}>
                        {lesson.locationName} · {formatDate(lesson.createdAt)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cropTag}>
                    <Text style={styles.cropTagText}>{t(selectedLanguage, lesson.crop)}</Text>
                  </View>
                </View>

                <View style={styles.lessonBodyBox}>
                  <View style={styles.storyBlock}>
                    <Text style={styles.blockLabel}>{t(selectedLanguage, 'lessonProblem')}</Text>
                    <Text style={styles.blockText}>{lesson.problem}</Text>
                  </View>

                  <View style={styles.storyBlock}>
                    <Text style={styles.blockLabel}>{t(selectedLanguage, 'lessonTried')}</Text>
                    <Text style={styles.blockText}>{lesson.tried}</Text>
                  </View>

                  <View style={[styles.storyBlock, styles.workedBlock]}>
                    <Text style={styles.workedLabel}>
                      ✓ {t(selectedLanguage, 'lessonWorked')}
                    </Text>
                    <Text style={styles.workedText}>{lesson.worked}</Text>
                  </View>
                </View>

                <View style={styles.lessonFooterRow}>
                  <Pressable
                    style={({ pressed }) => [styles.helpfulBtn, pressed && styles.pressed]}
                    onPress={() => handleHelpful(lesson.id)}
                  >
                    <Text style={styles.helpfulBtnText}>
                      {t(selectedLanguage, 'lessonHelpful')} ({lesson.helpfulCount || 0})
                    </Text>
                  </Pressable>

                  {lesson.verifiedByAuthor ? (
                    <View style={styles.verifiedOutcomeBadge}>
                      <Text style={styles.verifiedOutcomeText}>
                        ✓ {t(selectedLanguage, 'lessonOutcomeVerified')}
                      </Text>
                    </View>
                  ) : isAuthor ? (
                    <Pressable
                      style={({ pressed }) => [styles.verifyBtn, pressed && styles.pressed]}
                      onPress={() => handleVerifyOutcome(lesson.id)}
                    >
                      <Text style={styles.verifyBtnText}>
                        {t(selectedLanguage, 'verifyOutcome')}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: minimal.bg,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 44,
  },
  pressed: {
    opacity: 0.78,
  },
  header: {
    marginBottom: 20,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  backBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    backgroundColor: minimal.surface,
    borderWidth: 1,
    borderColor: minimal.border,
  },
  backText: {
    color: minimal.ink,
    fontSize: 13,
    fontWeight: '600',
  },
  headerActionBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    backgroundColor: minimal.surface,
    borderWidth: 1,
    borderColor: minimal.border,
  },
  headerActionText: {
    color: minimal.inkSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: minimal.ink,
    letterSpacing: -0.6,
  },
  subtitle: {
    marginTop: 4,
    fontSize: 14,
    color: minimal.inkSecondary,
    lineHeight: 20,
  },
  formCard: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 16,
    marginBottom: 24,
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: minimal.ink,
  },
  pointsBadge: {
    backgroundColor: minimal.warningSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
  },
  pointsText: {
    fontSize: 11,
    fontWeight: '700',
    color: minimal.warning,
    letterSpacing: 0.4,
  },
  input: {
    backgroundColor: minimal.bg,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    color: minimal.ink,
    fontSize: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 10,
  },
  multilineInput: {
    minHeight: 58,
    textAlignVertical: 'top',
  },
  postBtn: {
    backgroundColor: minimal.accent,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 4,
  },
  postBtnDisabled: {
    backgroundColor: minimal.disabledBg,
  },
  postBtnText: {
    color: minimal.accentInk,
    fontSize: 15,
    fontWeight: '700',
  },
  postBtnTextDisabled: {
    color: minimal.disabledInk,
  },
  listHeading: {
    fontSize: 18,
    fontWeight: '700',
    color: minimal.ink,
    marginBottom: 12,
    letterSpacing: -0.3,
  },
  helperText: {
    color: minimal.inkSecondary,
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 20,
  },
  lessonCard: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 16,
    marginBottom: 14,
  },
  lessonTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    gap: 10,
  },
  authorRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  authorMonogram: {
    width: 38,
    height: 38,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    backgroundColor: minimal.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorMonogramText: {
    fontSize: 15,
    fontWeight: '700',
    color: minimal.accent,
  },
  authorMetaWrap: {
    flex: 1,
  },
  lessonFarmer: {
    fontSize: 15,
    fontWeight: '700',
    color: minimal.ink,
  },
  lessonMeta: {
    fontSize: 12,
    color: minimal.inkSecondary,
    marginTop: 2,
  },
  cropTag: {
    backgroundColor: minimal.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
  },
  cropTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: minimal.ink,
    textTransform: 'uppercase',
  },
  lessonBodyBox: {
    gap: 8,
    marginBottom: 14,
  },
  storyBlock: {
    backgroundColor: minimal.bg,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    padding: 12,
  },
  workedBlock: {
    backgroundColor: minimal.accentSoft,
    borderWidth: 1,
    borderColor: minimal.border,
  },
  blockLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: minimal.inkTertiary,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  blockText: {
    fontSize: 14,
    color: minimal.inkSecondary,
    lineHeight: 20,
  },
  workedLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: minimal.accent,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  workedText: {
    fontSize: 14,
    color: minimal.ink,
    fontWeight: '500',
    lineHeight: 20,
  },
  lessonFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: minimal.border,
    gap: 10,
  },
  helpfulBtn: {
    backgroundColor: minimal.surfaceMuted,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
  },
  helpfulBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: minimal.ink,
  },
  verifiedOutcomeBadge: {
    backgroundColor: minimal.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
  },
  verifiedOutcomeText: {
    fontSize: 11,
    fontWeight: '700',
    color: minimal.accent,
  },
  verifyBtn: {
    backgroundColor: minimal.warningSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
  },
  verifyBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: minimal.warning,
  },
});
