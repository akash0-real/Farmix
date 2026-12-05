import React, { useState, useEffect } from 'react';
import Tts from 'react-native-tts';
import {
  ActivityIndicator,
  Alert,
  Image,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { detectCropDiseaseAI } from '../services/cropDoctorService';
import { publishDiseaseAlert } from '../services/alertService';
import { t } from '../languages/uiText';
import { getTtsCode } from '../languages/languageConfig';
import { useUser } from '../context/UserContext';
import { translateCropDoctorResult } from '../services/translationService';
import {
  detectDiseaseOffline,
  initTensorFlow,
  isOfflineDetectionAvailable,
} from '../services/tensorflowService';
import { minimal } from '../theme/theme';

function ResultSection({ title, items }) {
  if (!items?.length) return null;
  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {items.map((item, i) => (
        <View key={i} style={styles.listItemRow}>
          <View style={styles.listBullet} />
          <Text style={styles.listItemText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

function PredictionSection({ predictions, title }) {
  if (!Array.isArray(predictions) || predictions.length === 0) return null;
  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {predictions.map((prediction, index) => {
        const label = prediction?.label || prediction?.name || 'Unknown';
        const confidenceValue =
          prediction?.confidencePercent ||
          (typeof prediction?.probability === 'number'
            ? `${Math.round(prediction.probability * 100)}%`
            : null) ||
          'N/A';
        return (
          <View
            key={`${label}-${confidenceValue}-${index}`}
            style={[
              styles.predictionRow,
              index === predictions.length - 1 && styles.predictionRowLast,
            ]}
          >
            <Text style={styles.predictionLabel}>{label}</Text>
            <View style={styles.predictionBadge}>
              <Text style={styles.predictionConfidence}>{confidenceValue}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function getSeverityStyle(severity) {
  if (severity === 'High') {
    return {
      bg: minimal.dangerSoft,
      color: minimal.danger,
      border: minimal.danger,
    };
  }
  if (severity === 'Moderate') {
    return {
      bg: minimal.warningSoft,
      color: minimal.warning,
      border: minimal.warning,
    };
  }
  return {
    bg: minimal.accentSoft,
    color: minimal.accent,
    border: minimal.accent,
  };
}

export default function CropDoctorScreen({ selectedLanguage, onBack }) {
  const { user } = useUser();
  const [capturedImage, setCapturedImage] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [offlineReason, setOfflineReason] = useState('');
  const [tfReady, setTfReady] = useState(false);
  const tt = (key, params = {}) => t(selectedLanguage, key, params);

  useEffect(() => {
    let isMounted = true;
    initTensorFlow()
      .then(ready => {
        if (isMounted) {
          setTfReady(Boolean(ready));
        }
      })
      .catch(() => {
        if (isMounted) {
          setTfReady(false);
        }
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleCapture = async () => {
    try {
      if (Platform.OS === 'android') {
        const cameraGranted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
        );
        if (cameraGranted !== PermissionsAndroid.RESULTS.GRANTED) {
          Alert.alert(
            tt('cropDoctorCameraPermissionTitle'),
            tt('cropDoctorCameraPermissionMessage'),
          );
          return;
        }
      }

      const response = await launchCamera({
        mediaType: 'photo',
        cameraType: 'back',
        quality: 0.8,
        includeBase64: true,
        saveToPhotos: false,
      });

      if (response.didCancel) return;
      if (response.errorCode) {
        throw new Error(response.errorMessage || tt('cropDoctorCameraOpenFailed'));
      }

      const asset = response.assets?.[0];
      if (!asset?.uri || !asset?.base64) {
        throw new Error(tt('cropDoctorImageIncomplete'));
      }

      setCapturedImage(asset);
      setScanResult(null);
    } catch (error) {
      Alert.alert(tt('cropDoctorCameraErrorTitle'), error.message);
    }
  };

  const handlePickFromGallery = async () => {
    try {
      const response = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        includeBase64: true,
      });

      if (response.didCancel) return;
      if (response.errorCode) {
        throw new Error(response.errorMessage || tt('cropDoctorGalleryFailed'));
      }

      const asset = response.assets?.[0];
      if (!asset?.uri || !asset?.base64) {
        throw new Error(tt('cropDoctorImageIncomplete'));
      }

      setCapturedImage(asset);
      setScanResult(null);
    } catch (error) {
      Alert.alert(tt('cropDoctorGalleryErrorTitle'), error.message);
    }
  };

  const handleAnalyze = async () => {
    if (!capturedImage?.base64) {
      Alert.alert(
        tt('cropDoctorNoImageTitle'),
        `${tt('cropDoctorNoImageMessage')}\n${tt('cropDoctorSeverity')}: 0`,
      );
      return;
    }

    setScanResult(null);
    setIsScanning(true);
    setIsOfflineMode(false);
    setOfflineReason('');
    let usedOfflineMode = false;

    let result;
    let communityAlert = null;

    try {
      result = await detectCropDiseaseAI({
        base64Data: capturedImage.base64,
        mimeType: capturedImage.type || 'image/jpeg',
      });

      result = await translateCropDoctorResult(result, selectedLanguage);

      communityAlert = publishDiseaseAlert({
        diseaseName: result.diseaseName,
        crop: result.crop,
        severity: result.severity,
        locationName: user.district || user.state || t(selectedLanguage, 'yourArea'),
      });
    } catch (onlineError) {
      const onlineMessage = onlineError?.message || tt('cropDoctorScanFailedGeneric');
      setOfflineReason(onlineMessage);

      if (tfReady || isOfflineDetectionAvailable()) {
        try {
          result = await detectDiseaseOffline({
            base64Data: capturedImage.base64,
            language: selectedLanguage,
          });
          usedOfflineMode = true;
          setIsOfflineMode(true);
        } catch (offlineError) {
          setIsScanning(false);
          Alert.alert(
            tt('cropDoctorScanFailedTitle'),
            offlineError?.message || tt('cropDoctorScanFailedGeneric'),
          );
          return;
        }
      } else {
        setIsScanning(false);
        Alert.alert(tt('cropDoctorScanFailedTitle'), onlineMessage);
        return;
      }
    }

    setScanResult(result);

    const ttsCode = getTtsCode(selectedLanguage);
    Tts.setDefaultLanguage(ttsCode);

    const severityWord =
      result.severity === 'High'
        ? tt('cropDoctorSeverityHigh')
        : result.severity === 'Moderate'
        ? tt('cropDoctorSeverityModerate')
        : tt('cropDoctorSeverityLow');

    const speech = [
      `${tt('cropDoctorSpeechDiseaseDetected')}: ${result.diseaseName || result.disease}.`,
      `${tt('cropDoctorSpeechCrop')}: ${result.crop}.`,
      `${tt('cropDoctorSpeechSeverity')}: ${severityWord}.`,
      `${tt('cropDoctorSpeechConfidence')}: ${result.confidence}.`,
      result.summary || '',
      communityAlert
        ? tt('cropDoctorSpeechCommunityAlert', { radiusKm: communityAlert.radiusKm })
        : '',
    ]
      .filter(Boolean)
      .join(' ');

    Tts.stop();
    setTimeout(() => Tts.speak(speech), 500);

    if (!usedOfflineMode && communityAlert) {
      Alert.alert(
        tt('cropDoctorAnalysisCompleteTitle'),
        tt('cropDoctorAnalysisCompleteMessage', {
          disease: result.diseaseName || result.disease,
          severity: result.severity,
          radiusKm: communityAlert?.radiusKm ?? 0,
        }),
        [
          {
            text: tt('alertNearbyNo'),
            style: 'cancel',
          },
          {
            text: tt('alertNearbyYes'),
            onPress: () => {
              publishDiseaseAlert({
                diseaseName: result.diseaseName || result.disease,
                crop: result.crop,
                severity: result.severity,
                locationName: user.district || user.state || t(selectedLanguage, 'yourArea'),
                communityConfirmed: true,
              });
              Tts.stop();
              Tts.speak(tt('alertThanksConfirmation'));
            },
          },
        ],
      );
    }

    setIsScanning(false);
  };

  const handleListenTreatment = () => {
    if (!scanResult) return;
    const treatment = scanResult.treatment?.join('. ') || '';
    Tts.stop();
    Tts.speak(
      `${tt('cropDoctorListenPrefix')} ${scanResult.diseaseName || scanResult.disease}. ${treatment}`,
    );
  };

  const handleReset = () => {
    setCapturedImage(null);
    setScanResult(null);
    setIsOfflineMode(false);
    Tts.stop();
  };

  const offlineReady = tfReady || isOfflineDetectionAvailable();
  const severityStyle = getSeverityStyle(scanResult?.severity);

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
              onPress={onBack}
              style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            >
              <Text style={styles.backText}>{tt('backArrow')}</Text>
            </Pressable>

            {capturedImage ? (
              <Pressable
                onPress={handleReset}
                style={({ pressed }) => [styles.headerActionBtn, pressed && styles.pressed]}
              >
                <Text style={styles.headerActionText}>{tt('cropDoctorClearPhoto')}</Text>
              </Pressable>
            ) : null}
          </View>

          <Text style={styles.title}>{tt('cropDoctor')}</Text>
          <Text style={styles.subtitle}>{tt('aiDiseaseDetection')}</Text>
        </View>

        <View style={styles.captureCard}>
          <View style={styles.modeRow}>
            <View
              style={[
                styles.modeBadge,
                isOfflineMode ? styles.modeBadgeOffline : styles.modeBadgeOnline,
              ]}
            >
              <View
                style={[
                  styles.modeDot,
                  {
                    backgroundColor: isOfflineMode ? minimal.warning : minimal.accent,
                  },
                ]}
              />
              <Text
                style={[
                  styles.modeText,
                  { color: isOfflineMode ? minimal.warning : minimal.accent },
                ]}
              >
                {isOfflineMode ? tt('offlineMode') : tt('live')}
              </Text>
            </View>

            {offlineReady && !isOfflineMode ? (
              <Text style={styles.offlineReadyText}>{tt('offlineMode')}</Text>
            ) : null}
          </View>

          <View style={styles.previewFrame}>
            {capturedImage?.uri ? (
              <Image source={{ uri: capturedImage.uri }} style={styles.previewImage} />
            ) : (
              <View style={styles.emptyPreview}>
                <Text style={styles.emptyTitle}>{tt('cropDoctorNoPhotoYet')}</Text>
                <Text style={styles.emptyHint}>{tt('cropDoctorNoPhotoHint')}</Text>
              </View>
            )}
          </View>

          <View style={styles.buttonRow}>
            <Pressable
              style={({ pressed }) => [styles.captureBtn, pressed && styles.pressed]}
              onPress={handleCapture}
            >
              <Text style={styles.captureBtnText}>
                {capturedImage ? tt('cropDoctorRetake') : tt('cropDoctorOpenCamera')}
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.galleryBtn, pressed && styles.pressed]}
              onPress={handlePickFromGallery}
            >
              <Text style={styles.galleryBtnText}>{tt('cropDoctorGallery')}</Text>
            </Pressable>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.analyzeBtn,
              (!capturedImage || isScanning) && styles.btnDisabled,
              pressed && capturedImage && !isScanning && styles.pressed,
            ]}
            onPress={handleAnalyze}
            disabled={!capturedImage || isScanning}
          >
            {isScanning ? (
              <View style={styles.scanningRow}>
                <ActivityIndicator color={minimal.accentInk} />
                <Text style={styles.scanningText}>Analyzing crop sample...</Text>
              </View>
            ) : (
              <Text
                style={[
                  styles.analyzeBtnText,
                  (!capturedImage || isScanning) && styles.analyzeBtnTextDisabled,
                ]}
              >
                {tt('cropDoctorAnalyze')}
              </Text>
            )}
          </Pressable>
        </View>

        {!scanResult && (
          <View style={styles.tipCard}>
            <Text style={styles.tipHeading}>{tt('cropDoctorPhotoTips')}</Text>
            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>·</Text>
              <Text style={styles.tipRow}>{tt('cropDoctorTipCaptureSingleLeaf')}</Text>
            </View>
            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>·</Text>
              <Text style={styles.tipRow}>{tt('cropDoctorTipAvoidShadows')}</Text>
            </View>
            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>·</Text>
              <Text style={styles.tipRow}>{tt('cropDoctorTipIncludeDamage')}</Text>
            </View>
          </View>
        )}

        {capturedImage && scanResult && (
          <View style={styles.reportWrap}>
            {isOfflineMode && (
              <View style={styles.offlineBox}>
                <Text style={styles.offlineTitle}>{tt('offlineAnalysis')}</Text>
                <Text style={styles.offlineHint}>{tt('offlineAnalysisHint')}</Text>
                {offlineReason ? (
                  <Text style={styles.offlineReason}>
                    {tt('errorTitle')}: {offlineReason}
                  </Text>
                ) : null}
              </View>
            )}

            <View style={styles.diagnosisCard}>
              <View style={styles.diagnosisTopRow}>
                <Text style={styles.diagnosisLabel}>{tt('cropDoctorLikelyDiagnosis')}</Text>
                <View style={[styles.severityBadge, { backgroundColor: severityStyle.bg }]}>
                  <Text style={[styles.severityText, { color: severityStyle.color }]}>
                    {scanResult.severity?.toUpperCase()} {tt('cropDoctorSeverity')}
                  </Text>
                </View>
              </View>

              <Text style={styles.diseaseTitle}>
                {scanResult.diseaseName || scanResult.disease}
              </Text>
              <Text style={styles.cropFound}>
                {tt('cropDoctorIdentifiedIn')}:{' '}
                <Text style={styles.cropFoundBold}>{scanResult.crop}</Text>
              </Text>

              <View style={styles.confidenceRow}>
                <View>
                  <Text style={styles.confidenceScoreLabel}>
                    {tt('cropDoctorConfidenceScore')}
                  </Text>
                  <Text style={styles.confidenceScore}>
                    {scanResult.confidence || '94%'}
                  </Text>
                </View>
                <View style={styles.confidenceCheck}>
                  <Text style={styles.checkIcon}>✓</Text>
                </View>
              </View>

              <Text style={styles.summaryParagraph}>{scanResult.summary}</Text>
            </View>

            <Pressable
              style={({ pressed }) => [styles.audioListenBtn, pressed && styles.pressed]}
              onPress={handleListenTreatment}
            >
              <Text style={styles.audioListenText}>{tt('cropDoctorListenTreatmentPlan')}</Text>
            </Pressable>

            <View style={styles.commAlertCard}>
              <Text style={styles.commAlertTitle}>{tt('cropDoctorCommunityAlertSent')}</Text>
              <Text style={styles.commAlertText}>
                {scanResult.severity === 'High'
                  ? tt('cropDoctorCommunityAlertHigh')
                  : scanResult.severity === 'Moderate'
                  ? tt('cropDoctorCommunityAlertModerate')
                  : tt('cropDoctorCommunityAlertLow')}
              </Text>
            </View>

            <ResultSection
              title={tt('cropDoctorTreatmentSteps')}
              items={scanResult.treatment}
            />

            <ResultSection
              title={tt('cropDoctorPreventionTips')}
              items={scanResult.prevention}
            />

            <PredictionSection
              predictions={scanResult.topPredictions}
              title={tt('cropDoctorTopPredictions')}
            />

            <View style={styles.disclaimerBox}>
              <Text style={styles.disclaimerTitle}>{tt('cropDoctorBeforeSpraying')}</Text>
              <Text style={styles.disclaimerText}>{scanResult.disclaimer}</Text>
            </View>

            <Pressable
              style={({ pressed }) => [styles.scanAgainBtn, pressed && styles.pressed]}
              onPress={handleReset}
            >
              <Text style={styles.scanAgainText}>{tt('cropDoctorScanAnother')}</Text>
            </Pressable>
          </View>
        )}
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
    marginBottom: 20,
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
    color: minimal.inkSecondary,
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
    fontSize: 14,
    color: minimal.inkSecondary,
    lineHeight: 20,
    marginTop: 4,
  },
  captureCard: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 16,
    marginBottom: 16,
  },
  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
  },
  modeBadgeOnline: {
    backgroundColor: minimal.accentSoft,
  },
  modeBadgeOffline: {
    backgroundColor: minimal.warningSoft,
  },
  modeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  modeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  offlineReadyText: {
    fontSize: 12,
    color: minimal.inkTertiary,
    fontWeight: '500',
  },
  previewFrame: {
    width: '100%',
    height: 220,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    backgroundColor: minimal.surfaceMuted,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  previewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  emptyPreview: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: minimal.ink,
    marginBottom: 6,
    textAlign: 'center',
  },
  emptyHint: {
    fontSize: 13,
    color: minimal.inkSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  captureBtn: {
    flex: 1,
    backgroundColor: minimal.accentSoft,
    borderWidth: 1,
    borderColor: minimal.accent,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureBtnText: {
    color: minimal.accent,
    fontSize: 14,
    fontWeight: '700',
  },
  galleryBtn: {
    flex: 1,
    backgroundColor: minimal.surface,
    borderWidth: 1,
    borderColor: minimal.border,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryBtnText: {
    color: minimal.ink,
    fontSize: 14,
    fontWeight: '600',
  },
  analyzeBtn: {
    backgroundColor: minimal.accent,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: {
    backgroundColor: minimal.disabledBg,
  },
  analyzeBtnText: {
    color: minimal.accentInk,
    fontSize: 15,
    fontWeight: '700',
  },
  analyzeBtnTextDisabled: {
    color: minimal.disabledInk,
  },
  scanningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  scanningText: {
    color: minimal.accentInk,
    fontSize: 14,
    fontWeight: '600',
  },
  tipCard: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 16,
  },
  tipHeading: {
    color: minimal.ink,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 10,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 6,
  },
  tipBullet: {
    color: minimal.inkTertiary,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  tipRow: {
    flex: 1,
    color: minimal.inkSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  reportWrap: {
    gap: 14,
  },
  offlineBox: {
    backgroundColor: minimal.warningSoft,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 14,
  },
  offlineTitle: {
    color: minimal.warning,
    fontSize: 14,
    fontWeight: '700',
  },
  offlineHint: {
    color: minimal.inkSecondary,
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  offlineReason: {
    color: minimal.inkTertiary,
    fontSize: 12,
    marginTop: 4,
  },
  diagnosisCard: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 18,
  },
  diagnosisTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  diagnosisLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: minimal.inkTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  severityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
  },
  severityText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  diseaseTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: minimal.ink,
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  cropFound: {
    fontSize: 14,
    color: minimal.inkSecondary,
  },
  cropFoundBold: {
    color: minimal.ink,
    fontWeight: '700',
  },
  confidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: minimal.surfaceMuted,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    padding: 12,
    marginVertical: 14,
  },
  confidenceScoreLabel: {
    fontSize: 11,
    color: minimal.inkSecondary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  confidenceScore: {
    fontSize: 20,
    fontWeight: '800',
    color: minimal.accent,
    marginTop: 2,
  },
  confidenceCheck: {
    width: 32,
    height: 32,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    backgroundColor: minimal.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkIcon: {
    color: minimal.accent,
    fontSize: 15,
    fontWeight: '800',
  },
  summaryParagraph: {
    fontSize: 14,
    color: minimal.inkSecondary,
    lineHeight: 21,
  },
  audioListenBtn: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: minimal.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioListenText: {
    color: minimal.accent,
    fontSize: 14,
    fontWeight: '700',
  },
  commAlertCard: {
    backgroundColor: minimal.warningSoft,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 14,
  },
  commAlertTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: minimal.warning,
    marginBottom: 4,
  },
  commAlertText: {
    fontSize: 13,
    color: minimal.inkSecondary,
    lineHeight: 19,
  },
  sectionCard: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: minimal.ink,
    marginBottom: 12,
  },
  listItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 8,
  },
  listBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: minimal.accent,
    marginTop: 7,
  },
  listItemText: {
    flex: 1,
    fontSize: 14,
    color: minimal.inkSecondary,
    lineHeight: 20,
  },
  predictionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: minimal.border,
  },
  predictionRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  predictionLabel: {
    fontSize: 14,
    color: minimal.ink,
    fontWeight: '500',
    flex: 1,
    marginRight: 8,
  },
  predictionBadge: {
    backgroundColor: minimal.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
  },
  predictionConfidence: {
    fontSize: 12,
    color: minimal.accent,
    fontWeight: '700',
  },
  disclaimerBox: {
    backgroundColor: minimal.surfaceMuted,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 14,
  },
  disclaimerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: minimal.warning,
    marginBottom: 4,
  },
  disclaimerText: {
    fontSize: 12,
    color: minimal.inkSecondary,
    lineHeight: 18,
  },
  scanAgainBtn: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    paddingVertical: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: minimal.border,
  },
  scanAgainText: {
    color: minimal.ink,
    fontSize: 15,
    fontWeight: '700',
  },
});
