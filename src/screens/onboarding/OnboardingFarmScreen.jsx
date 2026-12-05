import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import Tts from 'react-native-tts';
import { useUser } from '../../context/UserContext';
import { t } from '../../languages/uiText';
import { getTtsCode } from '../../languages/languageConfig';
import {
  destroyVoiceSession,
  extractDigitsFromSpeech,
  startVoiceSession,
} from '../../services/voiceAssistantService';
import { minimal } from '../../theme/theme';

export default function OnboardingFarmScreen({
  selectedLanguage,
  onComplete,
  onBack,
}) {
  const { finishOnboarding, onboardingData } = useUser();
  const [farmSize, setFarmSize] = useState(onboardingData.farmSize || '');
  const [farmType, setFarmType] = useState(onboardingData.farmType || '');
  const [selectedCrops, setSelectedCrops] = useState(
    onboardingData.crops || [],
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isListening, setIsListening] = useState(false);

  const speakInSelectedLanguage = message => {
    const ttsCode = getTtsCode(selectedLanguage);
    Tts.setDefaultLanguage(ttsCode);
    Tts.stop();
    Tts.speak(message);
  };

  const getFarmMessage = () =>
    `${t(selectedLanguage, 'farmDetailsTitle')}. ${t(
      selectedLanguage,
      'farmDetailsSubtitle',
    )}`;

  // Translated farm types
  const FARM_TYPES = useMemo(
    () => [
      {
        id: 'irrigated',
        label: t(selectedLanguage, 'irrigated'),
        desc: t(selectedLanguage, 'irrigatedDesc'),
      },
      {
        id: 'rainfed',
        label: t(selectedLanguage, 'rainfed'),
        desc: t(selectedLanguage, 'rainfedDesc'),
      },
      {
        id: 'mixed',
        label: t(selectedLanguage, 'mixed'),
        desc: t(selectedLanguage, 'mixedDesc'),
      },
    ],
    [selectedLanguage],
  );

  // Translated crops
  const COMMON_CROPS = useMemo(
    () => [
      { id: 'wheat', label: t(selectedLanguage, 'wheat') },
      { id: 'rice', label: t(selectedLanguage, 'rice') },
      { id: 'cotton', label: t(selectedLanguage, 'cotton') },
      { id: 'sugarcane', label: t(selectedLanguage, 'sugarcane') },
      { id: 'maize', label: t(selectedLanguage, 'maize') },
      { id: 'soybean', label: t(selectedLanguage, 'soybean') },
      { id: 'groundnut', label: t(selectedLanguage, 'groundnut') },
      { id: 'pulses', label: t(selectedLanguage, 'pulses') },
      { id: 'vegetables', label: t(selectedLanguage, 'vegetables') },
      { id: 'fruits', label: t(selectedLanguage, 'fruits') },
      { id: 'millets', label: t(selectedLanguage, 'millets') },
      { id: 'other', label: t(selectedLanguage, 'other') },
    ],
    [selectedLanguage],
  );

  useEffect(() => {
    const message = getFarmMessage();
    const timer = setTimeout(() => {
      speakInSelectedLanguage(message);
    }, 300);
    return () => {
      clearTimeout(timer);
      Tts.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLanguage]);

  useEffect(() => {
    return () => {
      destroyVoiceSession();
    };
  }, []);

  const toggleCrop = cropId => {
    setSelectedCrops(prev => {
      if (prev.includes(cropId)) {
        return prev.filter(id => id !== cropId);
      }
      return [...prev, cropId];
    });
    setError('');
  };

  const handleComplete = async () => {
    if (!farmSize.trim()) {
      setError(t(selectedLanguage, 'enterFarmSize'));
      return;
    }
    if (!farmType) {
      setError(t(selectedLanguage, 'selectFarmType'));
      return;
    }
    if (selectedCrops.length === 0) {
      setError(t(selectedLanguage, 'selectOneCrop'));
      return;
    }

    setLoading(true);
    try {
      await finishOnboarding({
        farmSize: farmSize.trim(),
        farmType,
        crops: selectedCrops,
        language: selectedLanguage,
      });

      Tts.speak(t(selectedLanguage, 'setupComplete'));
      setTimeout(() => onComplete(), 1000);
    } catch (err) {
      setError(err.message || t(selectedLanguage, 'saveFailed'));
      setLoading(false);
    }
  };

  const speakHelp = () => {
    speakInSelectedLanguage(getFarmMessage());
  };

  const handleVoiceFarmSizeInput = async () => {
    try {
      await startVoiceSession({
        locale: getTtsCode(selectedLanguage),
        autoStopMs: 6000,
        onStart: () => setIsListening(true),
        onEnd: () => setIsListening(false),
        onResults: transcript => {
          const digits = extractDigitsFromSpeech(transcript);
          if (digits) {
            setFarmSize(digits);
            setError('');
          }
        },
        onError: () => {
          setIsListening(false);
        },
      });
    } catch (err) {
      setIsListening(false);
    }
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* 3-Segment Progress Bar (3/3) */}
          <View style={styles.progressBar}>
            <View style={[styles.progressSegment, styles.progressSegmentActive]} />
            <View style={[styles.progressSegment, styles.progressSegmentActive]} />
            <View style={[styles.progressSegment, styles.progressSegmentActive]} />
          </View>

          {/* Navigation Row */}
          <View style={styles.navRow}>
            <Pressable
              style={({ pressed }) => [
                styles.backPressable,
                pressed && styles.buttonPressed,
              ]}
              onPress={onBack}
              disabled={loading}
            >
              <Text style={styles.backText}>
                {t(selectedLanguage, 'backArrow')}
              </Text>
            </Pressable>

            <Text style={styles.stepText}>
              {t(selectedLanguage, 'farmStep')}
            </Text>

            <Pressable
              style={[
                styles.voiceButton,
                isListening && styles.voiceButtonListening,
              ]}
              onPress={speakHelp}
              onLongPress={handleVoiceFarmSizeInput}
            >
              <Text
                style={[
                  styles.voiceButtonText,
                  isListening && styles.voiceButtonTextListening,
                ]}
              >
                {isListening
                  ? t(selectedLanguage, 'voiceListeningNow')
                  : t(selectedLanguage, 'tapToHear')}
              </Text>
            </Pressable>
          </View>

          {/* Editorial Heading */}
          <Text style={styles.title}>
            {t(selectedLanguage, 'farmDetailsTitle')}
          </Text>
          <Text style={styles.subtitle}>
            {t(selectedLanguage, 'farmDetailsSubtitle')}
          </Text>

          {/* Section 1: Farm Size */}
          <View style={styles.section}>
            <Text style={styles.inputLabel}>
              {t(selectedLanguage, 'farmSizeLabel')}
            </Text>
            <TextInput
              style={styles.input}
              placeholder={t(selectedLanguage, 'farmSizePlaceholder')}
              placeholderTextColor={minimal.inkTertiary}
              value={farmSize}
              onChangeText={text => {
                setFarmSize(text);
                setError('');
              }}
              keyboardType="decimal-pad"
            />
          </View>

          {/* Section 2: Farm Type */}
          <View style={styles.section}>
            <Text style={styles.inputLabel}>
              {t(selectedLanguage, 'farmTypeLabel')}
            </Text>
            <View style={styles.farmTypeList}>
              {FARM_TYPES.map(type => {
                const isActive = farmType === type.id;
                return (
                  <Pressable
                    key={type.id}
                    style={[
                      styles.farmTypeRow,
                      isActive && styles.farmTypeRowActive,
                    ]}
                    onPress={() => {
                      setFarmType(type.id);
                      setError('');
                    }}
                  >
                    <View style={styles.farmTypeCopy}>
                      <Text
                        style={[
                          styles.farmTypeLabel,
                          isActive && styles.farmTypeLabelActive,
                        ]}
                      >
                        {type.label}
                      </Text>
                      <Text
                        style={[
                          styles.farmTypeDesc,
                          isActive && styles.farmTypeDescActive,
                        ]}
                      >
                        {type.desc}
                      </Text>
                    </View>
                    {isActive ? (
                      <Text style={styles.farmTypeCheck}>✓</Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Section 3: Primary Crops */}
          <View style={styles.section}>
            <Text style={styles.inputLabel}>
              {t(selectedLanguage, 'cropsLabel')}
            </Text>
            <View style={styles.cropsGrid}>
              {COMMON_CROPS.map(crop => {
                const isSelected = selectedCrops.includes(crop.id);
                return (
                  <Pressable
                    key={crop.id}
                    style={[
                      styles.cropTile,
                      isSelected && styles.cropTileActive,
                    ]}
                    onPress={() => toggleCrop(crop.id)}
                  >
                    <Text
                      style={[
                        styles.cropLabel,
                        isSelected && styles.cropLabelActive,
                      ]}
                    >
                      {crop.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* Bottom Complete Button */}
          <View style={styles.footer}>
            <Pressable
              style={({ pressed }) => [
                styles.completeButton,
                loading && styles.completeButtonLoading,
                pressed && !loading && styles.buttonPressed,
              ]}
              onPress={handleComplete}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={minimal.accentInk} size="small" />
              ) : (
                <Text style={styles.completeButtonText}>
                  {t(selectedLanguage, 'completeSetup')}
                </Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: minimal.bg,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 28,
  },
  progressBar: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 16,
  },
  progressSegment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: minimal.border,
  },
  progressSegmentActive: {
    backgroundColor: minimal.accent,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  backPressable: {
    paddingVertical: 4,
    paddingRight: 8,
  },
  backText: {
    fontSize: 15,
    fontWeight: '600',
    color: minimal.ink,
  },
  stepText: {
    fontSize: 12,
    fontWeight: '600',
    color: minimal.inkTertiary,
  },
  voiceButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    backgroundColor: minimal.surface,
  },
  voiceButtonListening: {
    borderColor: minimal.danger,
    backgroundColor: minimal.dangerSoft,
  },
  voiceButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: minimal.inkSecondary,
  },
  voiceButtonTextListening: {
    color: minimal.danger,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
    color: minimal.ink,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: minimal.inkSecondary,
    marginBottom: 24,
  },
  section: {
    marginBottom: 22,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: minimal.inkSecondary,
    marginBottom: 8,
  },
  input: {
    height: 52,
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    paddingHorizontal: 16,
    fontSize: 16,
    fontWeight: '600',
    color: minimal.ink,
  },
  farmTypeList: {
    gap: 10,
  },
  farmTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 14,
  },
  farmTypeRowActive: {
    backgroundColor: minimal.accentSoft,
    borderColor: minimal.accent,
    borderWidth: 1.5,
  },
  farmTypeCopy: {
    flex: 1,
    paddingRight: 12,
  },
  farmTypeLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: minimal.ink,
    marginBottom: 2,
  },
  farmTypeLabelActive: {
    color: minimal.accent,
  },
  farmTypeDesc: {
    fontSize: 13,
    color: minimal.inkSecondary,
  },
  farmTypeDescActive: {
    color: minimal.ink,
  },
  farmTypeCheck: {
    fontSize: 16,
    fontWeight: '700',
    color: minimal.accent,
  },
  cropsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cropTile: {
    width: '31.5%',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    backgroundColor: minimal.surface,
    borderWidth: 1,
    borderColor: minimal.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cropTileActive: {
    backgroundColor: minimal.ink,
    borderColor: minimal.ink,
  },
  cropLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: minimal.ink,
    textAlign: 'center',
  },
  cropLabelActive: {
    color: minimal.accentInk,
    fontWeight: '700',
  },
  errorText: {
    color: minimal.danger,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 12,
  },
  completeButton: {
    height: 54,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    backgroundColor: minimal.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeButtonLoading: {
    opacity: 0.8,
  },
  completeButtonText: {
    color: minimal.accentInk,
    fontSize: 16,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.88,
  },
});
