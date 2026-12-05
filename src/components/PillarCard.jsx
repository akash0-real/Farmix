import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { minimal } from '../theme/theme';

export default function PillarCard({ title, description, onPress }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      onPress={onPress}
    >
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    padding: 16,
    borderWidth: 1,
    borderColor: minimal.border,
    marginBottom: 12,
  },
  pressed: {
    opacity: 0.85,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: minimal.ink,
    letterSpacing: -0.2,
  },
  description: {
    marginTop: 6,
    fontSize: 14,
    color: minimal.inkSecondary,
    lineHeight: 20,
  },
});
