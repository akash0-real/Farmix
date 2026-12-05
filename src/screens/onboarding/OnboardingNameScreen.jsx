import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import Tts from 'react-native-tts';
import { useUser } from '../../context/UserContext';
import { t } from '../../languages/uiText';
import { getTtsCode } from '../../languages/languageConfig';
import {
  destroyVoiceSession,
  startVoiceSession,
} from '../../services/voiceAssistantService';
import { minimal } from '../../theme/theme';

export default function OnboardingNameScreen({ selectedLanguage, onNext }) {
  const { updateOnboardingData, onboardingData } = useUser();
  const [name, setName] = useState(onboardingData.name || '');
  const [error, setError] = useState('');
  const [isListening, setIsListening] = useState(false);

  const speakInSelectedLanguage = message => {
    const ttsCode = getTtsCode(selectedLanguage);
    Tts.setDefaultLanguage(ttsCode);
    Tts.stop();
    Tts.speak(message);
  };

  const getWelcomeMessage = () =>
    `${t(selectedLanguage, 'onboardingNameTitle')} ${t(
      selectedLanguage,
      'onboardingNameSubtitle',
    )}`;

  useEffect(() => {
    const message = getWelcomeMessage();
    const timer = setTimeout(() => {
      speakInSelectedLanguage(message);
    }, 500);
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

  const handleContinue = () => {
    if (name.trim().length < 2) {
      setError(t(selectedLanguage, 'enterValidName'));
      return;
    }
    updateOnboardingData({ name: name.trim() });
    onNext();
  };

  const speakWelcome = () => {
    speakInSelectedLanguage(getWelcomeMessage());
  };

  const handleVoiceNameInput = async () => {
    try {
      await startVoiceSession({
        locale: getTtsCode(selectedLanguage),
        autoStopMs: 6000,
        onStart: () => setIsListening(true),
        onEnd: () => setIsListening(false),
        onResults: transcript => {
          const value = String(transcript || '').trim();
          if (value) {
            setName(value);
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

  const isDisabled = !name.trim();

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
          {/* 3-Segment Progress Bar (1/3) */}
          <View style={styles.progressBar}>
            <View style={[styles.progressSegment, styles.progressSegmentActive]} />
            <View style={styles.progressSegment} />
            <View style={styles.progressSegment} />
          </View>

          {/* Meta Row */}
          <View style={styles.metaRow}>
            <Text style={styles.stepText}>
              {t(selectedLanguage, 'nameStep')}
            </Text>
            <Pressable
              style={[
                styles.voiceButton,
                isListening && styles.voiceButtonListening,
              ]}
              onPress={speakWelcome}
              onLongPress={handleVoiceNameInput}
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
            {t(selectedLanguage, 'onboardingNameTitle')}
          </Text>
          <Text style={styles.subtitle}>
            {t(selectedLanguage, 'onboardingNameSubtitle')}
          </Text>

          {/* Input Block */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>
              {t(selectedLanguage, 'yourName')}
            </Text>
            <TextInput
              style={[styles.input, error ? styles.inputError : null]}
              placeholder={t(selectedLanguage, 'enterFullName')}
              placeholderTextColor={minimal.inkTertiary}
              value={name}
              onChangeText={text => {
                setName(text);
                setError('');
              }}
              autoCapitalize="words"
            />
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
          </View>

          {/* Pinned Footer */}
          <View style={styles.footer}>
            <Text style={styles.infoText}>
              {t(selectedLanguage, 'onboardingInfo')}
            </Text>
            <Pressable
              style={({ pressed }) => [
                styles.continueButton,
                isDisabled && styles.continueButtonDisabled,
                pressed && !isDisabled && styles.buttonPressed,
              ]}
              onPress={handleContinue}
              disabled={isDisabled}
            >
              <Text
                style={[
                  styles.continueButtonText,
                  isDisabled && styles.continueButtonTextDisabled,
                ]}
              >
                {t(selectedLanguage, 'continue')}
              </Text>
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
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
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
    marginBottom: 28,
  },
  inputContainer: {
    marginBottom: 16,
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
    height: 54,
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
  inputError: {
    borderColor: minimal.danger,
  },
  errorText: {
    color: minimal.danger,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 8,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 24,
  },
  infoText: {
    fontSize: 12,
    lineHeight: 17,
    color: minimal.inkTertiary,
    marginBottom: 14,
  },
  continueButton: {
    height: 54,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    backgroundColor: minimal.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButtonDisabled: {
    backgroundColor: minimal.disabledBg,
  },
  continueButtonText: {
    color: minimal.accentInk,
    fontSize: 16,
    fontWeight: '700',
  },
  continueButtonTextDisabled: {
    color: minimal.disabledInk,
  },
  buttonPressed: {
    opacity: 0.88,
  },
});
