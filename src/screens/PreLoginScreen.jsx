import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { t } from '../languages/uiText';
import { minimal } from '../theme/theme';

const farmImage = require('../assests/images/field.jpg');

export default function PreLoginScreen({
  selectedLanguage,
  onGetStarted,
  onHaveAccount,
}) {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 350,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark} />
            <Text style={styles.wordmark}>Farmix</Text>
          </View>
          <Text style={styles.languageLabel}>
            {selectedLanguage || 'English'}
          </Text>
        </View>

        <View style={styles.heroCenter}>
          <Image
            source={farmImage}
            style={styles.heroImage}
            resizeMode="cover"
          />
          <View style={styles.copyBlock}>
            <Text style={styles.heroTitle}>
              {t(selectedLanguage, 'heroTitle')}
            </Text>
            <Text style={styles.heroSub}>
              {t(selectedLanguage, 'heroSub')}
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.pressed,
            ]}
            onPress={onGetStarted}
          >
            <Text style={styles.primaryButtonText}>
              {t(selectedLanguage, 'getStarted')}
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.pressedSecondary,
            ]}
            onPress={onHaveAccount}
          >
            <Text style={styles.secondaryButtonText}>
              {t(selectedLanguage, 'haveAccount')}
            </Text>
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: minimal.bg,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 28,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandMark: {
    width: 8,
    height: 8,
    borderRadius: 2,
    backgroundColor: minimal.accent,
  },
  wordmark: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: minimal.ink,
  },
  languageLabel: {
    color: minimal.inkSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  heroCenter: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 20,
  },
  heroImage: {
    width: '100%',
    height: 280,
    borderRadius: minimal.radii.lg,
    borderWidth: 1,
    borderColor: minimal.border,
    backgroundColor: minimal.surfaceMuted,
  },
  copyBlock: {
    marginTop: 28,
  },
  heroTitle: {
    color: minimal.ink,
    fontSize: 34,
    fontWeight: '800',
    lineHeight: 40,
    letterSpacing: -0.9,
  },
  heroSub: {
    color: minimal.inkSecondary,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
  },
  actions: {
    gap: 4,
  },
  primaryButton: {
    backgroundColor: minimal.ink,
    height: 54,
    borderRadius: minimal.radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: minimal.accentInk,
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: minimal.ink,
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.9,
  },
  pressedSecondary: {
    opacity: 0.65,
  },
});
