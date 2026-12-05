import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { minimal } from '../theme/theme';

export default function AlertBadge({ text = 'Alert', type = 'info' }) {
  const isCritical = type === 'critical' || type === 'high';
  const isModerate = type === 'moderate' || type === 'medium';

  const badgeStyle = isCritical
    ? styles.critical
    : isModerate
    ? styles.moderate
    : styles.info;

  const textStyle = isCritical
    ? styles.criticalText
    : isModerate
    ? styles.moderateText
    : styles.infoText;

  return (
    <View style={[styles.badge, badgeStyle]}>
      <View
        style={[
          styles.dot,
          isCritical
            ? styles.criticalDot
            : isModerate
            ? styles.moderateDot
            : styles.infoDot,
        ]}
      />
      <Text style={[styles.text, textStyle]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 8,
    borderCurve: 'continuous',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  info: {
    backgroundColor: minimal.accentSoft,
    borderColor: minimal.accent,
  },
  infoDot: {
    backgroundColor: minimal.accent,
  },
  infoText: {
    color: minimal.accent,
  },
  moderate: {
    backgroundColor: minimal.warningSoft,
    borderColor: minimal.warning,
  },
  moderateDot: {
    backgroundColor: minimal.warning,
  },
  moderateText: {
    color: minimal.warning,
  },
  critical: {
    backgroundColor: minimal.dangerSoft,
    borderColor: minimal.danger,
  },
  criticalDot: {
    backgroundColor: minimal.danger,
  },
  criticalText: {
    color: minimal.danger,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});
