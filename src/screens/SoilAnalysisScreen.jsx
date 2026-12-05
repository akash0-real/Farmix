import React, { useState } from 'react';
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
import { analyzeSoil } from '../services/soilAnalysisService';
import { t } from '../languages/uiText';
import { getTtsCode } from '../languages/languageConfig';
import { minimal } from '../theme/theme';

function getSemanticMoistureInk(moisture) {
  const m = String(moisture || '').toLowerCase();
  if (m.includes('dry')) return minimal.warning;
  if (m.includes('moist')) return minimal.accent;
  if (m.includes('wet')) return minimal.info;
  if (m.includes('waterlog')) return minimal.danger;
  return minimal.ink;
}

function getSemanticPhInk(phEstimate) {
  const ph = String(phEstimate || '').toLowerCase();
  if (ph.includes('acidic')) return minimal.danger;
  if (ph.includes('neutral')) return minimal.accent;
  if (ph.includes('alkaline')) return minimal.info;
  return minimal.ink;
}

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

function PropertyTile({ label, value, color }) {
  return (
    <View style={styles.propertyTile}>
      <Text style={styles.propertyLabel}>{label}</Text>
      <Text style={[styles.propertyValue, color ? { color } : null]}>
        {value || '—'}
      </Text>
    </View>
  );
}

export default function SoilAnalysisScreen({ selectedLanguage, onBack }) {
  const [capturedImage, setCapturedImage] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const tt = (key, params = {}) => t(selectedLanguage, key, params);

  const requestCameraPermission = async () => {
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    }
    return true;
  };

  const handleCapture = async () => {
    try {
      const hasPermission = await requestCameraPermission();
      if (!hasPermission) {
        Alert.alert(
          tt('soilCameraPermissionTitle'),
          tt('soilCameraPermissionMessage'),
        );
        return;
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
        throw new Error(response.errorMessage || tt('soilCameraOpenFailed'));
      }

      const asset = response.assets?.[0];
      if (!asset?.uri || !asset?.base64) {
        throw new Error(tt('soilImageIncomplete'));
      }

      setCapturedImage(asset);
      setAnalysisResult(null);
    } catch (error) {
      Alert.alert(
        tt('soilCameraErrorTitle'),
        error?.message || tt('soilCameraOpenFailed'),
      );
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
        throw new Error(response.errorMessage || tt('soilGalleryOpenFailed'));
      }

      const asset = response.assets?.[0];
      if (!asset?.uri || !asset?.base64) {
        throw new Error(tt('soilImageIncomplete'));
      }

      setCapturedImage(asset);
      setAnalysisResult(null);
    } catch (error) {
      Alert.alert(
        tt('soilGalleryErrorTitle'),
        error?.message || tt('soilGalleryOpenFailed'),
      );
    }
  };

  const handleAnalyze = async () => {
    if (!capturedImage?.base64) {
      Alert.alert(tt('soilNoImageTitle'), tt('soilNoImageMessage'));
      return;
    }

    setAnalysisResult(null);
    setIsAnalyzing(true);

    try {
      const result = await analyzeSoil({
        base64Data: capturedImage.base64,
        mimeType: capturedImage.type || 'image/jpeg',
        language: selectedLanguage,
      });

      setAnalysisResult(result);

      const ttsCode = getTtsCode(selectedLanguage);
      Tts.setDefaultLanguage(ttsCode);
      Tts.stop();

      const speech = [
        `${tt('soilTypeDetected')}: ${result.soilType}.`,
        result.summary,
        result.bestCrops?.length
          ? `${tt('soilBestCrops')}: ${result.bestCrops.slice(0, 3).join(', ')}.`
          : '',
      ].join(' ');

      setTimeout(() => Tts.speak(speech), 500);
    } catch (error) {
      Alert.alert(tt('soilAnalysisFailedTitle'), error?.message || tt('saveFailed'));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleListenResult = () => {
    if (!analysisResult) return;

    const ttsCode = getTtsCode(selectedLanguage);
    Tts.setDefaultLanguage(ttsCode);
    Tts.stop();

    const speech = [
      `${tt('soilType')}: ${analysisResult.soilType}.`,
      `${tt('soilTexture')}: ${analysisResult.texture}.`,
      `${tt('soilMoisture')}: ${analysisResult.moisture}.`,
      `${tt('soilPh')}: ${analysisResult.phEstimate}.`,
      analysisResult.summary,
      analysisResult.bestCrops?.length
        ? `${tt('soilBestCrops')}: ${analysisResult.bestCrops.join(', ')}.`
        : '',
      analysisResult.improvements?.length
        ? `${tt('soilImprovements')}: ${analysisResult.improvements.join('. ')}.`
        : '',
    ].join(' ');

    Tts.speak(speech);
  };

  const handleReset = () => {
    setCapturedImage(null);
    setAnalysisResult(null);
    Tts.stop();
  };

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
                <Text style={styles.headerActionText}>{tt('soilClearPhoto')}</Text>
              </Pressable>
            ) : null}
          </View>

          <Text style={styles.title}>{tt('soilAnalysis')}</Text>
          <Text style={styles.subtitle}>{tt('soilAnalysisSubtitle')}</Text>
        </View>

        <View style={styles.captureCard}>
          <View style={styles.previewFrame}>
            {capturedImage?.uri ? (
              <Image source={{ uri: capturedImage.uri }} style={styles.previewImage} />
            ) : (
              <View style={styles.emptyPreview}>
                <Text style={styles.emptyTitle}>{tt('soilNoPhotoYet')}</Text>
                <Text style={styles.emptyHint}>{tt('soilNoPhotoHint')}</Text>
              </View>
            )}
          </View>

          <View style={styles.buttonRow}>
            <Pressable
              style={({ pressed }) => [styles.captureBtn, pressed && styles.pressed]}
              onPress={handleCapture}
            >
              <Text style={styles.captureBtnText}>
                {capturedImage ? tt('soilRetake') : tt('soilOpenCamera')}
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.galleryBtn, pressed && styles.pressed]}
              onPress={handlePickFromGallery}
            >
              <Text style={styles.galleryBtnText}>{tt('soilGallery')}</Text>
            </Pressable>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.analyzeBtn,
              (!capturedImage || isAnalyzing) && styles.btnDisabled,
              pressed && capturedImage && !isAnalyzing && styles.pressed,
            ]}
            onPress={handleAnalyze}
            disabled={!capturedImage || isAnalyzing}
          >
            {isAnalyzing ? (
              <View style={styles.analyzingRow}>
                <ActivityIndicator color={minimal.accentInk} />
                <Text style={styles.analyzingText}>Analyzing soil sample...</Text>
              </View>
            ) : (
              <Text
                style={[
                  styles.analyzeBtnText,
                  (!capturedImage || isAnalyzing) && styles.analyzeBtnTextDisabled,
                ]}
              >
                {tt('soilAnalyze')}
              </Text>
            )}
          </Pressable>
        </View>

        {!analysisResult && (
          <View style={styles.tipCard}>
            <Text style={styles.tipHeading}>{tt('soilPhotoTips')}</Text>
            {[tt('soilTip1'), tt('soilTip2'), tt('soilTip3'), tt('soilTip4')].map(
              (tip, idx) => (
                <View key={idx} style={styles.tipItem}>
                  <Text style={styles.tipBullet}>·</Text>
                  <Text style={styles.tipRow}>{tip}</Text>
                </View>
              ),
            )}
          </View>
        )}

        {capturedImage && analysisResult && (
          <View style={styles.reportWrap}>
            <View style={styles.soilTypeBanner}>
              <View style={styles.soilTypeInfo}>
                <Text style={styles.soilTypeLabel}>{tt('soilTypeDetected')}</Text>
                <Text style={styles.soilTypeName}>{analysisResult.soilType}</Text>
              </View>
              <View style={styles.confidenceBadge}>
                <Text style={styles.confidenceText}>
                  {analysisResult.confidence} {tt('soilConfidence')}
                </Text>
              </View>
            </View>

            <View style={styles.propertiesGrid}>
              <PropertyTile label={tt('soilColor')} value={analysisResult.soilColor} />
              <PropertyTile
                label={tt('soilTexture')}
                value={analysisResult.texture}
                color={minimal.earth}
              />
              <PropertyTile
                label={tt('soilMoisture')}
                value={analysisResult.moisture}
                color={getSemanticMoistureInk(analysisResult.moisture)}
              />
              <PropertyTile
                label={tt('soilPh')}
                value={analysisResult.phEstimate}
                color={getSemanticPhInk(analysisResult.phEstimate)}
              />
              <PropertyTile
                label={tt('soilOrganicMatter')}
                value={analysisResult.organicMatter}
                color={minimal.accent}
              />
            </View>

            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>{tt('soilSummary')}</Text>
              <Text style={styles.summaryText}>{analysisResult.summary}</Text>
            </View>

            <Pressable
              style={({ pressed }) => [styles.listenBtn, pressed && styles.pressed]}
              onPress={handleListenResult}
            >
              <Text style={styles.listenBtnText}>{tt('soilListenAnalysis')}</Text>
            </Pressable>

            {analysisResult.bestCrops?.length > 0 && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>{tt('soilBestCrops')}</Text>
                <View style={styles.cropGrid}>
                  {analysisResult.bestCrops.map((cropName, idx) => (
                    <View key={`${cropName}-${idx}`} style={styles.bestCropTile}>
                      <Text style={styles.bestCropText}>✓ {cropName}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {analysisResult.avoidCrops?.length > 0 && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>{tt('soilAvoidCrops')}</Text>
                <View style={styles.cropGrid}>
                  {analysisResult.avoidCrops.map((cropName, idx) => (
                    <View key={`${cropName}-${idx}`} style={styles.avoidCropTile}>
                      <Text style={styles.avoidCropText}>{cropName}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <ResultSection
              title={tt('soilImprovements')}
              items={analysisResult.improvements}
            />

            <ResultSection
              title={tt('soilSeasonalTips')}
              items={analysisResult.seasonalTips}
            />

            {analysisResult.disclaimer ? (
              <View style={styles.disclaimerBox}>
                <Text style={styles.disclaimerTitle}>{tt('soilDisclaimer')}</Text>
                <Text style={styles.disclaimerText}>{analysisResult.disclaimer}</Text>
              </View>
            ) : null}

            <Pressable
              style={({ pressed }) => [styles.scanAgainBtn, pressed && styles.pressed]}
              onPress={handleReset}
            >
              <Text style={styles.scanAgainText}>{tt('soilScanAnother')}</Text>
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
    backgroundColor: minimal.earthSoft,
    borderWidth: 1,
    borderColor: minimal.earth,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureBtnText: {
    color: minimal.earth,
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
  analyzingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  analyzingText: {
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
  soilTypeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 18,
    gap: 12,
  },
  soilTypeInfo: {
    flex: 1,
  },
  soilTypeLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: minimal.earth,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 4,
  },
  soilTypeName: {
    fontSize: 22,
    fontWeight: '800',
    color: minimal.ink,
    letterSpacing: -0.4,
  },
  confidenceBadge: {
    backgroundColor: minimal.earthSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
  },
  confidenceText: {
    fontSize: 11,
    fontWeight: '700',
    color: minimal.earth,
  },
  propertiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  propertyTile: {
    flexGrow: 1,
    flexBasis: '46%',
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 14,
  },
  propertyLabel: {
    fontSize: 11,
    color: minimal.inkTertiary,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  propertyValue: {
    fontSize: 15,
    fontWeight: '700',
    color: minimal.ink,
  },
  summaryCard: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 16,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: minimal.ink,
    marginBottom: 8,
  },
  summaryText: {
    fontSize: 14,
    color: minimal.inkSecondary,
    lineHeight: 21,
  },
  listenBtn: {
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
  listenBtnText: {
    color: minimal.accent,
    fontSize: 14,
    fontWeight: '700',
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
  cropGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  bestCropTile: {
    backgroundColor: minimal.accentSoft,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  bestCropText: {
    color: minimal.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  avoidCropTile: {
    backgroundColor: minimal.dangerSoft,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  avoidCropText: {
    color: minimal.danger,
    fontSize: 13,
    fontWeight: '600',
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
