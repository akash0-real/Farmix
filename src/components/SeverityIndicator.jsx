import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { minimal } from '../theme/theme';

const SEVERITY_CONFIG = {
  low: {
    color: minimal.accent,
    bg: minimal.accentSoft,
    border: minimal.accent,
  },
  medium: {
    color: minimal.warning,
    bg: minimal.warningSoft,
    border: minimal.warning,
  },
  moderate: {
    color: minimal.warning,
    bg: minimal.warningSoft,
    border: minimal.warning,
  },
  high: {
    color: minimal.danger,
    bg: minimal.dangerSoft,
    border: minimal.danger,
  },
  critical: {
    color: minimal.danger,
    bg: minimal.dangerSoft,
    border: minimal.danger,
  },
};

export default function SeverityIndicator({ level = 'low' }) {
  const normalizedLevel = String(level || 'low').toLowerCase();
  const config = SEVERITY_CONFIG[normalizedLevel] || SEVERITY_CONFIG.low;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: config.bg, borderColor: config.border },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: config.color }]} />
      <Text style={[styles.text, { color: config.color }]}>
        {normalizedLevel.toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderCurve: 'continuous',
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
});
