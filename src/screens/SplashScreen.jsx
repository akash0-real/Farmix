import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { minimal } from '../theme/theme';

const onboardingArt = require('../assests/images/onboarding-art.png');

export default function SplashScreen() {
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacityAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, [opacityAnim]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.content, { opacity: opacityAnim }]}>
        <Image
          source={onboardingArt}
          style={styles.artwork}
          resizeMode="cover"
        />
        <View style={styles.accentBar} />
        <Text style={styles.title}>Farmix</Text>
        <Text style={styles.subtitle}>FOR THE INDIAN FARMER</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: minimal.bg,
    paddingHorizontal: 24,
  },
  content: {
    alignItems: 'center',
  },
  artwork: {
    width: 120,
    height: 120,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    backgroundColor: minimal.surface,
    marginBottom: 24,
  },
  accentBar: {
    width: 24,
    height: 3,
    borderRadius: 2,
    backgroundColor: minimal.accent,
    marginBottom: 14,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: minimal.ink,
    letterSpacing: -0.9,
  },
  subtitle: {
    marginTop: 8,
    fontSize: 11,
    fontWeight: '700',
    color: minimal.inkTertiary,
    letterSpacing: 1.6,
  },
});
