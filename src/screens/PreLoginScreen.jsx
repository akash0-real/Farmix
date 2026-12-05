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

const onboardingArt = require('../assests/images/onboarding-art.png');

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
          <Text style={styles.languageLabel}>
            {selectedLanguage || 'English'}
          </Text>
        </View>

        <View style={styles.headerBlock}>
          <Text style={styles.wordmark}>Farmix</Text>
          <Text style={styles.heroTitle}>
            {t(selectedLanguage, 'heroTitle')}
          </Text>
          <Text style={styles.heroSub}>
            {t(selectedLanguage, 'heroSub')}
          </Text>
        </View>

        <View style={styles.illustrationWrap}>
          <Image
            source={onboardingArt}
            style={styles.illustration}
            resizeMode="contain"
          />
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
    paddingBottom: 24,
  },
  topBar: {
    alignItems: 'flex-end',
  },
  languageLabel: {
    color: minimal.inkSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  headerBlock: {
    alignItems: 'center',
    marginTop: 28,
  },
  wordmark: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.8,
    color: minimal.ink,
    textAlign: 'center',
  },
  heroTitle: {
    color: minimal.ink,
    fontSize: 22,
    fontWeight: '500',
    lineHeight: 30,
    letterSpacing: -0.3,
    textAlign: 'center',
    marginTop: 12,
  },
  heroSub: {
    color: minimal.inkSecondary,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
  },
  illustrationWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustration: {
    width: '82%',
    maxWidth: 310,
    aspectRatio: 1,
  },
  actions: {
    gap: 4,
  },
  primaryButton: {
    backgroundColor: minimal.ink,
    height: 56,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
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
    color: minimal.inkSecondary,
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
