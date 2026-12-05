import React, { useEffect, useMemo, useState } from 'react';
import Tts from 'react-native-tts';
import {
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  getCommunityAlerts,
  subscribeToCommunityAlerts,
} from '../services/alertService';
import { t } from '../languages/uiText';
import { getTtsCode } from '../languages/languageConfig';
import { translateAlerts } from '../services/translationService';
import SeverityIndicator from '../components/SeverityIndicator';
import { minimal } from '../theme/theme';

function severityRank(value) {
  const normalized = String(value || '').toLowerCase();
  if (normalized === 'high') return 3;
  if (normalized === 'moderate') return 2;
  return 1;
}

function getTrend(recentScore, previousScore) {
  if (recentScore > previousScore * 1.2 && recentScore > 2) return 'rising';
  if (recentScore < previousScore * 0.8 && previousScore > 2) return 'falling';
  return 'stable';
}

function getActionChecklist(selectedLanguage, severity) {
  const normalized = String(severity || '').toLowerCase();

  if (normalized === 'high') {
    return [
      t(selectedLanguage, 'alertActionHigh1'),
      t(selectedLanguage, 'alertActionHigh2'),
      t(selectedLanguage, 'alertActionHigh3'),
    ];
  }

  if (normalized === 'moderate') {
    return [
      t(selectedLanguage, 'alertActionModerate1'),
      t(selectedLanguage, 'alertActionModerate2'),
      t(selectedLanguage, 'alertActionModerate3'),
    ];
  }

  return [
    t(selectedLanguage, 'alertActionLow1'),
    t(selectedLanguage, 'alertActionLow2'),
    t(selectedLanguage, 'alertActionLow3'),
  ];
}

function groupAlerts(alerts) {
  const groups = new Map();
  const now = Date.now();

  for (const alert of alerts) {
    const key = `${alert.type || 'general'}|${alert.diseaseName || alert.title}|${alert.locationName}`;
    const existing = groups.get(key);
    const reportCount = Number(alert.reportCount || 1);
    const confirmedCount = Number(alert.confirmedCount || 0);
    const ageMs = now - new Date(alert.createdAt).getTime();

    const score = reportCount * severityRank(alert.severity);
    const recentWindow = ageMs <= 1000 * 60 * 60 * 6 ? score : 0;
    const previousWindow =
      ageMs > 1000 * 60 * 60 * 6 && ageMs <= 1000 * 60 * 60 * 24 ? score : 0;

    if (!existing) {
      groups.set(key, {
        id: alert.id,
        title: alert.title,
        message: alert.message,
        severity: alert.severity,
        radiusKm: alert.radiusKm,
        locationName: alert.locationName,
        createdAt: alert.createdAt,
        type: alert.type,
        reportCount,
        confirmedCount,
        recentScore: recentWindow,
        previousScore: previousWindow,
      });
      continue;
    }

    existing.reportCount += reportCount;
    existing.confirmedCount += confirmedCount;
    existing.recentScore += recentWindow;
    existing.previousScore += previousWindow;

    if (new Date(alert.createdAt).getTime() > new Date(existing.createdAt).getTime()) {
      existing.createdAt = alert.createdAt;
      existing.message = alert.message;
    }

    if (severityRank(alert.severity) > severityRank(existing.severity)) {
      existing.severity = alert.severity;
      existing.radiusKm = alert.radiusKm;
    }
  }

  return [...groups.values()]
    .map(item => ({
      ...item,
      trend: getTrend(item.recentScore, item.previousScore),
    }))
    .sort((a, b) => {
      if (severityRank(b.severity) !== severityRank(a.severity)) {
        return severityRank(b.severity) - severityRank(a.severity);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
}

function getSeverityAccent(severity) {
  if (severity === 'high') {
    return {
      color: minimal.danger,
      soft: minimal.dangerSoft,
    };
  }
  if (severity === 'moderate') {
    return {
      color: minimal.warning,
      soft: minimal.warningSoft,
    };
  }
  return {
    color: minimal.accent,
    soft: minimal.accentSoft,
  };
}

export default function CommunityAlertScreen({ selectedLanguage, onBack }) {
  const [alerts, setAlerts] = useState(() => getCommunityAlerts());
  const [translatedAlerts, setTranslatedAlerts] = useState([]);
  const [checkedIds, setCheckedIds] = useState(() => new Set());

  useEffect(() => {
    const unsubscribe = subscribeToCommunityAlerts(nextAlerts => {
      setAlerts(nextAlerts);
    });

    return () => {
      unsubscribe();
      Tts.stop();
    };
  }, []);

  const groupedAlerts = useMemo(() => groupAlerts(alerts), [alerts]);

  useEffect(() => {
    const translateContent = async () => {
      if (groupedAlerts.length > 0) {
        const translated = await translateAlerts(groupedAlerts, selectedLanguage);
        setTranslatedAlerts(translated);
      } else {
        setTranslatedAlerts([]);
      }
    };
    translateContent();
  }, [groupedAlerts, selectedLanguage]);

  const speakAlert = alert => {
    const ttsCode = getTtsCode(selectedLanguage);
    Tts.setDefaultLanguage(ttsCode);
    Tts.stop();

    const checklist = getActionChecklist(selectedLanguage, alert.severity);
    const trendKey = `alertTrend${String(alert.trend || 'stable')
      .charAt(0)
      .toUpperCase()}${String(alert.trend || 'stable').slice(1)}`;
    const trendLabel = t(selectedLanguage, trendKey);

    const speech = [
      `${alert.title}.`,
      `${alert.message}`,
      `${t(selectedLanguage, 'severity')}: ${alert.severity}.`,
      `${t(selectedLanguage, 'alertTrend')}: ${trendLabel}.`,
      `${t(selectedLanguage, 'alertFarmersReported', { count: alert.reportCount })}.`,
      `${t(selectedLanguage, 'alertDoNow')}: ${checklist.join('. ')}.`,
    ].join(' ');

    Tts.speak(speech);
  };

  const shareAlert = async alert => {
    const text = [
      `${alert.title}`,
      `${alert.message}`,
      `${t(selectedLanguage, 'severity')}: ${String(alert.severity).toUpperCase()}`,
      `${t(selectedLanguage, 'radius')}: ${alert.radiusKm} km`,
      `${t(selectedLanguage, 'area')}: ${alert.locationName}`,
    ].join('\n');
    await Share.share({ message: text });
  };

  const callExpert = async () => {
    try {
      await Linking.openURL('tel:18001801551');
    } catch (error) {
      // ignore call failures gracefully
    }
  };

  const markChecked = id => {
    setCheckedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const displayAlerts = translatedAlerts.length > 0 ? translatedAlerts : groupedAlerts;

  const summaryDistrict = useMemo(() => {
    const locations = [...new Set(displayAlerts.map(item => item.locationName).filter(Boolean))];
    if (locations.length === 0) return t(selectedLanguage, 'yourArea');
    if (locations.length === 1) return locations[0];
    return `${locations[0]} +${locations.length - 1}`;
  }, [displayAlerts, selectedLanguage]);

  const maxRadiusKm = useMemo(() => {
    if (displayAlerts.length === 0) return 0;
    return Math.max(...displayAlerts.map(item => Number(item.radiusKm || 0)));
  }, [displayAlerts]);

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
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
              onPress={callExpert}
            >
              <Text style={styles.headerActionText}>{t(selectedLanguage, 'alertCallExpert')}</Text>
            </Pressable>
          </View>

          <Text style={styles.title}>{t(selectedLanguage, 'communityAlerts')}</Text>
          <Text style={styles.subtitle}>{t(selectedLanguage, 'severityBasedAlerts')}</Text>
        </View>

        <View style={styles.summaryStrip}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>{t(selectedLanguage, 'area')}</Text>
            <Text style={styles.summaryValue} numberOfLines={1}>
              {summaryDistrict}
            </Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>{t(selectedLanguage, 'radius')}</Text>
            <Text style={styles.summaryValue}>{maxRadiusKm} km</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>{t(selectedLanguage, 'severity')}</Text>
            <Text style={styles.summaryValue}>{displayAlerts.length}</Text>
          </View>
        </View>

        {displayAlerts.map(alert => {
          const severity = String(alert.severity || '').toLowerCase();
          const isChecked = checkedIds.has(alert.id);
          const trendTextKey =
            alert.trend === 'rising'
              ? 'alertTrendRising'
              : alert.trend === 'falling'
              ? 'alertTrendFalling'
              : 'alertTrendStable';

          const checklist = getActionChecklist(selectedLanguage, severity);
          const severityTheme = getSeverityAccent(severity);

          return (
            <View
              key={alert.id}
              style={[
                styles.card,
                { borderLeftColor: severityTheme.color },
              ]}
            >
              <View style={styles.cardTop}>
                <View style={styles.titleRow}>
                  <Text style={styles.cardTitle}>{alert.title}</Text>
                  <View style={[styles.radiusTag, { backgroundColor: severityTheme.soft }]}>
                    <Text style={[styles.radiusText, { color: severityTheme.color }]}>
                      {alert.radiusKm} km
                    </Text>
                  </View>
                </View>

                <View style={styles.badgeRow}>
                  <SeverityIndicator level={severity || 'low'} />
                  <View style={styles.metaBadge}>
                    <View
                      style={[styles.trendDot, { backgroundColor: severityTheme.color }]}
                    />
                    <Text style={styles.trendText}>{t(selectedLanguage, trendTextKey)}</Text>
                  </View>
                  <View style={styles.metaBadge}>
                    <Text style={styles.reportsText}>
                      {t(selectedLanguage, 'alertFarmersReported', {
                        count: alert.reportCount,
                      })}
                    </Text>
                  </View>
                </View>
              </View>

              <Text style={styles.cardMessage}>{alert.message}</Text>

              <View style={styles.metaRow}>
                <Text style={styles.metaLocation}>{alert.locationName}</Text>
                <Text style={styles.metaTime}>
                  {new Date(alert.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>

              <View style={styles.checklistCard}>
                <Text style={styles.checklistTitle}>{t(selectedLanguage, 'alertDoNow')}</Text>
                {checklist.map((step, idx) => (
                  <View key={`${alert.id}-step-${idx}`} style={styles.checklistItemRow}>
                    <View
                      style={[styles.stepBullet, { backgroundColor: severityTheme.color }]}
                    />
                    <Text style={styles.checklistItemText}>{step}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.actionsGrid}>
                <Pressable
                  style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}
                  onPress={() => speakAlert(alert)}
                >
                  <Text style={styles.actionText}>{t(selectedLanguage, 'alertHear')}</Text>
                </Pressable>

                <Pressable
                  style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}
                  onPress={() => shareAlert(alert)}
                >
                  <Text style={styles.actionText}>{t(selectedLanguage, 'alertShare')}</Text>
                </Pressable>

                <Pressable
                  style={({ pressed }) => [
                    styles.actionBtn,
                    isChecked && styles.checkedBtn,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => markChecked(alert.id)}
                >
                  <Text style={[styles.actionText, isChecked && styles.checkedText]}>
                    {isChecked ? '✓ ' : ''}
                    {t(selectedLanguage, 'alertMarkChecked')}
                  </Text>
                </Pressable>

                <Pressable
                  style={({ pressed }) => [
                    styles.actionBtn,
                    styles.callBtn,
                    pressed && styles.pressed,
                  ]}
                  onPress={callExpert}
                >
                  <Text style={styles.callBtnText}>{t(selectedLanguage, 'alertCallExpert')}</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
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
    marginBottom: 18,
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
    color: minimal.warning,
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
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: minimal.surfaceMuted,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  summaryItem: {
    flex: 1,
  },
  summaryDivider: {
    width: 1,
    height: 26,
    backgroundColor: minimal.border,
    marginHorizontal: 12,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: minimal.inkTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '700',
    color: minimal.ink,
  },
  card: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    borderLeftWidth: 4,
    padding: 16,
    marginBottom: 14,
  },
  cardTop: {
    marginBottom: 10,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    color: minimal.ink,
    letterSpacing: -0.2,
  },
  radiusTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
  },
  radiusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: minimal.surfaceMuted,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
  },
  trendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  trendText: {
    color: minimal.inkSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  reportsText: {
    color: minimal.inkSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  cardMessage: {
    fontSize: 14,
    color: minimal.inkSecondary,
    lineHeight: 20,
    marginBottom: 10,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: minimal.border,
    marginBottom: 12,
  },
  metaLocation: {
    color: minimal.inkTertiary,
    fontSize: 12,
    fontWeight: '600',
  },
  metaTime: {
    color: minimal.inkTertiary,
    fontSize: 12,
  },
  checklistCard: {
    backgroundColor: minimal.surfaceMuted,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    padding: 12,
    marginBottom: 12,
  },
  checklistTitle: {
    color: minimal.ink,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  checklistItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 6,
  },
  stepBullet: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 7,
  },
  checklistItemText: {
    flex: 1,
    color: minimal.inkSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionBtn: {
    flexGrow: 1,
    flexBasis: '46%',
    backgroundColor: minimal.surfaceMuted,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    paddingVertical: 11,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    color: minimal.ink,
    fontSize: 13,
    fontWeight: '600',
  },
  checkedBtn: {
    backgroundColor: minimal.accentSoft,
    borderColor: minimal.accent,
  },
  checkedText: {
    color: minimal.accent,
    fontWeight: '700',
  },
  callBtn: {
    backgroundColor: minimal.warningSoft,
    borderColor: minimal.border,
  },
  callBtnText: {
    color: minimal.warning,
    fontSize: 13,
    fontWeight: '700',
  },
});
