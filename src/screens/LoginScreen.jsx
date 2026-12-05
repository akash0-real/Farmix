import React, { useState, useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Tts from 'react-native-tts';
import {
  sendOtp as firebaseSendOtp,
  verifyOtp as firebaseVerifyOtp,
} from '../services/firebaseService';
import {
  LANGUAGE_OPTIONS,
  MORE_LANGUAGES,
  ALL_LANGUAGES,
  WELCOME_MESSAGES,
  OTP_SENT_MESSAGES,
  LOGIN_SUCCESS_MESSAGES,
  GREETING_MESSAGES,
  getTtsCode,
} from '../languages/languageConfig';
import { t } from '../languages/uiText';
import {
  detectLanguageFromTranscript,
  destroyVoiceSession,
  extractDigitsFromSpeech,
  startVoiceSession,
  stopVoiceSession,
} from '../services/voiceAssistantService';
import { minimal } from '../theme/theme';

export default function LoginScreen({
  selectedLanguage,
  onSelectLanguage,
  onBack,
  onLoginSuccess,
}) {
  const [step, setStep] = useState('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(30);
  const [showMoreLanguages, setShowMoreLanguages] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [phoneFocused, setPhoneFocused] = useState(false);
  const [otpFocused, setOtpFocused] = useState(false);
  const timerRef = useRef(null);

  const speakInSelectedLanguage = message => {
    const ttsCode = getTtsCode(selectedLanguage);
    Tts.setDefaultLanguage(ttsCode);
    Tts.stop();
    Tts.speak(message);
  };

  useEffect(() => {
    const ttsCode = getTtsCode(selectedLanguage);
    const message =
      WELCOME_MESSAGES[selectedLanguage] || WELCOME_MESSAGES.English;
    Tts.setDefaultLanguage(ttsCode);
    setTimeout(() => Tts.speak(message), 800);
    return () => Tts.stop();
  }, [selectedLanguage]);

  useEffect(() => {
    return () => {
      destroyVoiceSession();
    };
  }, []);

  useEffect(() => {
    if (step === 'otp') {
      setTimer(30);
      timerRef.current = setInterval(() => {
        setTimer(current => {
          if (current <= 1) {
            clearInterval(timerRef.current);
            return 0;
          }
          return current - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [step]);

  const sendOtp = async () => {
    if (phoneNumber.length < 10) {
      Alert.alert(
        t(selectedLanguage, 'invalidNumberTitle'),
        t(selectedLanguage, 'invalidNumberMessage'),
      );
      return;
    }
    setLoading(true);
    try {
      const formattedNumber = '+91' + phoneNumber;
      const confirm = await firebaseSendOtp(formattedNumber);
      setConfirmation(confirm);
      setStep('otp');
      const message =
        OTP_SENT_MESSAGES[selectedLanguage] || OTP_SENT_MESSAGES.English;
      speakInSelectedLanguage(message);
    } catch (error) {
      Alert.alert(
        t(selectedLanguage, 'errorTitle'),
        error.message || t(selectedLanguage, 'sendOtpError'),
      );
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    if (otp.length !== 6) {
      Alert.alert(
        t(selectedLanguage, 'invalidOtpTitle'),
        t(selectedLanguage, 'invalidOtpMessage'),
      );
      return;
    }
    if (!confirmation) {
      Alert.alert(
        t(selectedLanguage, 'errorTitle'),
        t(selectedLanguage, 'requestNewOtp'),
      );
      setStep('phone');
      return;
    }
    setLoading(true);
    try {
      await firebaseVerifyOtp(confirmation, otp);
      const message =
        LOGIN_SUCCESS_MESSAGES[selectedLanguage] ||
        LOGIN_SUCCESS_MESSAGES.English;
      speakInSelectedLanguage(message);
      setTimeout(() => onLoginSuccess(), 1500);
    } catch (error) {
      Alert.alert(
        t(selectedLanguage, 'verificationFailed'),
        error.message || t(selectedLanguage, 'invalidOtpRetry'),
      );
      setLoading(false);
    }
  };

  const resendOtp = () => {
    if (timer > 0) return;
    setOtp('');
    setConfirmation(null);
    sendOtp();
  };

  const speakWelcome = () => {
    const message =
      WELCOME_MESSAGES[selectedLanguage] || WELCOME_MESSAGES.English;
    speakInSelectedLanguage(message);
  };

  const handleLanguageSelect = label => {
    if (label === 'More...') {
      setShowMoreLanguages(true);
    } else {
      onSelectLanguage(label);
    }
  };

  const handleMoreLanguageSelect = label => {
    onSelectLanguage(label);
    setShowMoreLanguages(false);
  };

  const handleVoicePhoneInput = async () => {
    if (step !== 'phone') {
      return;
    }

    try {
      setIsListening(true);
      await startVoiceSession({
        locale: getTtsCode(selectedLanguage),
        autoStopMs: 7000,
        onResults: transcript => {
          const inferredLanguage = detectLanguageFromTranscript(transcript);
          if (inferredLanguage && inferredLanguage !== selectedLanguage) {
            onSelectLanguage(inferredLanguage);
          }

          const digits = extractDigitsFromSpeech(transcript);
          if (digits) {
            setPhoneNumber(digits);
            speakInSelectedLanguage(
              t(selectedLanguage, 'voiceNumberDetected', { number: digits }),
            );
          } else {
            Alert.alert(
              t(selectedLanguage, 'voiceInputFailedTitle'),
              t(selectedLanguage, 'voiceNumberNotDetected'),
            );
          }
        },
        onError: () => {
          setIsListening(false);
          Alert.alert(
            t(selectedLanguage, 'voiceInputFailedTitle'),
            t(selectedLanguage, 'voiceInputFailedMessage'),
          );
        },
        onEnd: () => {
          setIsListening(false);
        },
      });
    } catch (error) {
      setIsListening(false);
      const message = error?.message ? String(error.message) : '';
      if (
        message.includes('VOICE_PERMISSION_BLOCKED') ||
        message.includes('RECORD_AUDIO')
      ) {
        Alert.alert(
          t(selectedLanguage, 'voiceInputFailedTitle'),
          t(selectedLanguage, 'micPermissionBlocked'),
          [
            { text: t(selectedLanguage, 'cancel'), style: 'cancel' },
            {
              text: t(selectedLanguage, 'openSettings'),
              onPress: () => Linking.openSettings(),
            },
          ],
        );
        return;
      }
      Alert.alert(
        t(selectedLanguage, 'voiceInputFailedTitle'),
        message
          ? `${t(selectedLanguage, 'voiceInputFailedMessage')}\n\n${message}`
          : t(selectedLanguage, 'voiceInputFailedMessage'),
      );
    }
  };

  const sendDisabled = loading || isListening;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <Pressable
            onPress={onBack}
            style={({ pressed }) => [
              styles.backLink,
              pressed && styles.pressedSoft,
            ]}
          >
            <Text style={styles.backLinkText}>
              {t(selectedLanguage, 'backArrow')}
            </Text>
          </Pressable>
          <Text style={styles.wordmark}>Farmix</Text>
        </View>

        {step === 'phone' ? (
          <View style={styles.section}>
            <Text style={styles.heading}>
              {GREETING_MESSAGES[selectedLanguage] || GREETING_MESSAGES.English}
            </Text>
            <Text style={styles.subtitle}>
              {t(selectedLanguage, 'enterPhoneToStart')}
            </Text>

            <View
              style={[
                styles.phoneInputRow,
                phoneFocused && styles.inputRowFocused,
              ]}
            >
              <View style={styles.countryCode}>
                <Text style={styles.countryCodeText}>+91</Text>
              </View>
              <TextInput
                style={styles.phoneInput}
                placeholder={t(selectedLanguage, 'enterPhoneNumber')}
                keyboardType="phone-pad"
                maxLength={10}
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                placeholderTextColor={minimal.inkTertiary}
                onFocus={() => setPhoneFocused(true)}
                onBlur={() => setPhoneFocused(false)}
              />
            </View>

            <View
              style={[
                styles.voiceRow,
                isListening && styles.voiceRowListening,
              ]}
            >
              <Pressable
                style={styles.voiceTrigger}
                onPress={handleVoicePhoneInput}
                onLongPress={speakWelcome}
              >
                <Text
                  style={[
                    styles.voiceHintText,
                    isListening && styles.voiceHintTextListening,
                  ]}
                >
                  {isListening
                    ? t(selectedLanguage, 'voiceListeningNow')
                    : t(selectedLanguage, 'tapMicHint')}
                </Text>
              </Pressable>
              {isListening ? (
                <Pressable
                  style={styles.stopListeningBtn}
                  onPress={stopVoiceSession}
                >
                  <Text style={styles.stopListeningText}>
                    {t(selectedLanguage, 'voiceStopListening')}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.primaryButton,
                sendDisabled && styles.buttonDisabled,
                pressed && !sendDisabled && styles.pressed,
              ]}
              onPress={sendOtp}
              disabled={sendDisabled}
            >
              {loading ? (
                <ActivityIndicator color={minimal.ink} />
              ) : (
                <Text
                  style={[
                    styles.primaryButtonText,
                    sendDisabled && styles.primaryButtonTextDisabled,
                  ]}
                >
                  {t(selectedLanguage, 'sendOtp')}
                </Text>
              )}
            </Pressable>

            <View style={styles.divider} />

            <Text style={styles.sectionLabel}>
              {t(selectedLanguage, 'selectLanguage')}
            </Text>
            <View style={styles.languageGrid}>
              {LANGUAGE_OPTIONS.map(({ label, nativeLabel }) => {
                const isSelected = selectedLanguage === label;
                const isMoreSelected =
                  label === 'More...' &&
                  MORE_LANGUAGES.some(l => l.label === selectedLanguage);
                const active = isSelected || isMoreSelected;
                return (
                  <Pressable
                    key={label}
                    onPress={() => handleLanguageSelect(label)}
                    style={[
                      styles.languageButton,
                      active && styles.languageButtonActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.languageButtonText,
                        active && styles.languageButtonTextActive,
                      ]}
                    >
                      {label === 'More...' && isMoreSelected
                        ? ALL_LANGUAGES.find(l => l.label === selectedLanguage)
                            ?.nativeLabel || selectedLanguage
                        : nativeLabel || label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={styles.heading}>
              {t(selectedLanguage, 'enterOtp')}
            </Text>
            <Text style={styles.subtitle}>
              {t(selectedLanguage, 'sentToPhone', { phone: phoneNumber })}
            </Text>

            <TextInput
              style={[styles.otpInput, otpFocused && styles.inputRowFocused]}
              placeholder="• • • • • •"
              keyboardType="number-pad"
              maxLength={6}
              value={otp}
              onChangeText={setOtp}
              placeholderTextColor={minimal.inkTertiary}
              textAlign="center"
              onFocus={() => setOtpFocused(true)}
              onBlur={() => setOtpFocused(false)}
            />

            {isListening ? (
              <Pressable
                style={styles.otpStopBtn}
                onPress={stopVoiceSession}
              >
                <Text style={styles.stopListeningText}>
                  {t(selectedLanguage, 'voiceStopListening')}
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              style={({ pressed }) => [
                styles.primaryButton,
                loading && styles.buttonDisabled,
                pressed && !loading && styles.pressed,
              ]}
              onPress={verifyOtp}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={minimal.ink} />
              ) : (
                <Text
                  style={[
                    styles.primaryButtonText,
                    loading && styles.primaryButtonTextDisabled,
                  ]}
                >
                  {t(selectedLanguage, 'verifyOtp')}
                </Text>
              )}
            </Pressable>

            <View style={styles.resendRow}>
              <Text style={styles.timerText}>
                {timer > 0
                  ? t(selectedLanguage, 'resendIn', { seconds: timer })
                  : ''}
              </Text>
              <Pressable onPress={resendOtp} disabled={timer > 0}>
                <Text
                  style={[
                    styles.resendText,
                    timer > 0 && styles.resendDisabled,
                  ]}
                >
                  {t(selectedLanguage, 'resendOtp')}
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => setStep('phone')}
              style={styles.changeNumber}
            >
              <Text style={styles.changeNumberText}>
                {t(selectedLanguage, 'changeNumber')}
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <Modal
        visible={showMoreLanguages}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowMoreLanguages(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {t(selectedLanguage, 'selectLanguageTitle')}
            </Text>
            <Text style={styles.modalSubtitle}>
              {t(selectedLanguage, 'choosePreferredLanguage')}
            </Text>
            <ScrollView
              style={styles.modalScroll}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.modalLanguageGrid}>
                {MORE_LANGUAGES.map(({ label, nativeLabel }) => {
                  const isSelected = selectedLanguage === label;
                  return (
                    <Pressable
                      key={label}
                      onPress={() => handleMoreLanguageSelect(label)}
                      style={[
                        styles.modalLanguageButton,
                        isSelected && styles.modalLanguageButtonActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.modalLanguageNative,
                          isSelected && styles.modalLanguageNativeActive,
                        ]}
                      >
                        {nativeLabel}
                      </Text>
                      <Text style={styles.modalLanguageLabel}>{label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
            <Pressable
              style={styles.modalCloseButton}
              onPress={() => setShowMoreLanguages(false)}
            >
              <Text style={styles.modalCloseText}>
                {t(selectedLanguage, 'close')}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: minimal.bg,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
  },
  backLink: {
    paddingVertical: 6,
    paddingRight: 12,
  },
  backLinkText: {
    fontSize: 15,
    fontWeight: '600',
    color: minimal.ink,
  },
  wordmark: {
    color: minimal.inkTertiary,
    fontSize: 14,
    fontWeight: '700',
  },
  section: {
    flex: 1,
  },
  heading: {
    color: minimal.ink,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  subtitle: {
    color: minimal.inkSecondary,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 6,
    marginBottom: 24,
  },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 54,
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    marginBottom: 12,
    overflow: 'hidden',
  },
  inputRowFocused: {
    borderColor: minimal.borderActive,
  },
  countryCode: {
    paddingHorizontal: 16,
    height: '100%',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: minimal.border,
  },
  countryCodeText: {
    fontSize: 16,
    fontWeight: '700',
    color: minimal.ink,
  },
  phoneInput: {
    flex: 1,
    paddingHorizontal: 14,
    height: '100%',
    fontSize: 16,
    color: minimal.ink,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  voiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: minimal.surfaceMuted,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    marginBottom: 20,
  },
  voiceRowListening: {
    backgroundColor: minimal.dangerSoft,
    borderColor: minimal.danger,
  },
  voiceTrigger: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  voiceHintText: {
    color: minimal.inkSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  voiceHintTextListening: {
    color: minimal.danger,
  },
  stopListeningBtn: {
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  stopListeningText: {
    color: minimal.danger,
    fontSize: 12,
    fontWeight: '700',
  },
  otpStopBtn: {
    alignSelf: 'flex-start',
    backgroundColor: minimal.dangerSoft,
    borderWidth: 1,
    borderColor: minimal.danger,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  primaryButton: {
    backgroundColor: minimal.ink,
    height: 54,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    backgroundColor: minimal.disabledBg,
  },
  primaryButtonText: {
    color: minimal.accentInk,
    fontSize: 16,
    fontWeight: '700',
  },
  primaryButtonTextDisabled: {
    color: minimal.disabledInk,
  },
  divider: {
    height: 1,
    backgroundColor: minimal.border,
    marginVertical: 24,
  },
  sectionLabel: {
    color: minimal.inkTertiary,
    fontSize: 11,
    letterSpacing: 1,
    fontWeight: '700',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  languageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  languageButton: {
    width: '48.5%',
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    backgroundColor: minimal.surface,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  languageButtonActive: {
    borderColor: minimal.accent,
    backgroundColor: minimal.accentSoft,
  },
  languageButtonText: {
    color: minimal.ink,
    fontSize: 14,
    fontWeight: '600',
  },
  languageButtonTextActive: {
    color: minimal.accent,
    fontWeight: '700',
  },
  otpInput: {
    height: 58,
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 12,
    color: minimal.ink,
    marginBottom: 20,
    paddingHorizontal: 16,
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 20,
  },
  timerText: {
    color: minimal.inkSecondary,
    fontSize: 13,
  },
  resendText: {
    color: minimal.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  resendDisabled: {
    color: minimal.inkTertiary,
  },
  changeNumber: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  changeNumberText: {
    color: minimal.inkSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.9,
  },
  pressedSoft: {
    opacity: 0.65,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 24, 21, 0.45)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: minimal.surface,
    borderTopLeftRadius: minimal.radii.sheet,
    borderTopRightRadius: minimal.radii.sheet,
    borderCurve: 'continuous',
    padding: 24,
    maxHeight: '80%',
  },
  modalTitle: {
    color: minimal.ink,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  modalSubtitle: {
    color: minimal.inkSecondary,
    fontSize: 14,
    marginBottom: 18,
  },
  modalScroll: {
    maxHeight: 280,
  },
  modalLanguageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  modalLanguageButton: {
    width: '48.5%',
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    backgroundColor: minimal.surface,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  modalLanguageButtonActive: {
    borderColor: minimal.accent,
    backgroundColor: minimal.accentSoft,
  },
  modalLanguageNative: {
    color: minimal.ink,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  modalLanguageNativeActive: {
    color: minimal.accent,
  },
  modalLanguageLabel: {
    color: minimal.inkSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  modalCloseButton: {
    marginTop: 18,
    height: 48,
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: minimal.border,
  },
  modalCloseText: {
    color: minimal.ink,
    fontSize: 14,
    fontWeight: '700',
  },
});
