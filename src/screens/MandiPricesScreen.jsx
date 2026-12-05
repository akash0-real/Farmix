import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Tts from 'react-native-tts';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { t } from '../languages/uiText';
import { getTtsCode } from '../languages/languageConfig';
import { useUser } from '../context/UserContext';
import { fetchMandiPrices } from '../services/mandiApi';
import { translateMandiItems } from '../services/translationService';
import {
  cacheMandiPrices,
  getCachedMandiPrices,
  formatTimeAgo,
} from '../services/offlineCache';
import { analyzePrices, formatPrice } from '../services/priceAnalysisService';
import MandiPriceCard from '../components/MandiPriceCard';
import { minimal } from '../theme/theme';

const WARNING_INK = minimal.warning || '#9A6300';
const WARNING_SOFT = minimal.warningSoft || '#FDF4E3';
const INFO_INK = minimal.info || '#1D5B79';
const INFO_SOFT = minimal.infoSoft || '#EBF3F7';

export default function MandiPricesScreen({ selectedLanguage, onBack }) {
  const { user } = useUser();
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isOffline, setIsOffline] = useState(false);
  const [lastSync, setLastSync] = useState(null);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [analyzingPrices, setAnalyzingPrices] = useState(false);
  const [analysisMode, setAnalysisMode] = useState('sell'); // 'sell' or 'buy'

  const loadPrices = useCallback(async () => {
    setLoading(true);
    setError('');
    setIsOffline(false);

    try {
      const data = await fetchMandiPrices({
        state: user.state,
        district: user.district,
        crops: user.crops || [],
        limit: 12,
      });
      const translatedData = await translateMandiItems(data, selectedLanguage);
      setPrices(translatedData);
      setLastSync(Date.now());
      cacheMandiPrices(translatedData);
    } catch (err) {
      const cached = await getCachedMandiPrices();
      if (cached?.data?.length > 0) {
        setPrices(cached.data);
        setIsOffline(true);
        setLastSync(Date.now() - cached.age);
        setError('');
      } else {
        setError(err?.message || t(selectedLanguage, 'mandiErrorLoading'));
        setPrices([]);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedLanguage, user.state, user.district, user.crops]);

  const handleAnalyze = async (mode = 'sell') => {
    if (prices.length === 0) return;
    setAnalysisMode(mode);
    setShowAnalysis(true);
    setAnalyzingPrices(true);
    try {
      const result = await analyzePrices(prices, user, selectedLanguage, mode);
      setAnalysis(result);
    } catch (err) {
      setAnalysis({ error: err.message });
    } finally {
      setAnalyzingPrices(false);
    }
  };

  useEffect(() => {
    loadPrices();
  }, [loadPrices]);

  useEffect(() => {
    return () => {
      Tts.stop();
    };
  }, []);

  const speakSummary = () => {
    const ttsCode = getTtsCode(selectedLanguage);
    Tts.setDefaultLanguage(ttsCode);
    Tts.stop();

    if (!prices.length) {
      Tts.speak(t(selectedLanguage, 'mandiNoData'));
      return;
    }

    const top = prices[0];
    const spoken = t(selectedLanguage, 'mandiTtsSummary', {
      crop: top.crop,
      market: top.market,
      modal: Math.round(top.modalPrice),
      count: prices.length,
      district: user.district || '',
      state: user.state || '',
    });
    Tts.speak(spoken);
  };

  const locationLabel = useMemo(() => {
    if (user.district && user.state) {
      return `${user.district}, ${user.state}`;
    }
    return user.state || t(selectedLanguage, 'yourArea');
  }, [selectedLanguage, user.district, user.state]);

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Unified Top Header */}
        <View style={styles.headerRow}>
          <Pressable
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            onPress={onBack}
          >
            <Text style={styles.backText}>{t(selectedLanguage, 'backArrow')}</Text>
          </Pressable>
          <View style={styles.headerActions}>
            <Pressable
              style={({ pressed }) => [styles.headerActionBtn, pressed && styles.pressed]}
              onPress={speakSummary}
            >
              <Text style={styles.headerActionText}>{t(selectedLanguage, 'mandiListen')}</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.headerActionBtn,
                styles.refreshHeaderBtn,
                pressed && styles.pressed,
              ]}
              onPress={loadPrices}
              disabled={loading}
            >
              <Text style={styles.refreshHeaderText}>
                {loading ? t(selectedLanguage, 'mandiLoading') : t(selectedLanguage, 'mandiRefresh')}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.titleSection}>
          <Text style={styles.title}>{t(selectedLanguage, 'mandiPricesTitle')}</Text>
          <Text style={styles.subtitle}>{t(selectedLanguage, 'liveMarketUpdates')}</Text>
        </View>

        {/* Offline Status Strip */}
        {isOffline && (
          <View style={styles.offlineBanner}>
            <View style={styles.offlineDot} />
            <View style={styles.offlineInfo}>
              <Text style={styles.offlineText}>{t(selectedLanguage, 'offlineMode')}</Text>
              <Text style={styles.offlineSync}>
                {t(selectedLanguage, 'lastSync')} · {formatTimeAgo(lastSync)}
              </Text>
            </View>
          </View>
        )}

        {/* Location Strip */}
        <View style={styles.locationStrip}>
          <Text style={styles.locationStripText} numberOfLines={1}>
            {t(selectedLanguage, 'mandiForLocation')}: {locationLabel}
          </Text>
        </View>

        {/* Market Intelligence CTA Tiles (Sell vs Buy) */}
        {prices.length > 0 && !loading && (
          <View style={styles.analysisBtnsRow}>
            <Pressable
              style={({ pressed }) => [styles.analyzeCard, pressed && styles.pressedCard]}
              onPress={() => handleAnalyze('sell')}
            >
              <View style={styles.sellBadge}>
                <Text style={styles.sellBadgeText}>SELL</Text>
              </View>
              <Text style={styles.analyzeCardTitle}>{t(selectedLanguage, 'sellAnalysis')}</Text>
              <Text style={styles.analyzeCardSubtitle}>
                {t(selectedLanguage, 'sellAnalysisHint')}
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.analyzeCard, pressed && styles.pressedCard]}
              onPress={() => handleAnalyze('buy')}
            >
              <View style={styles.buyBadge}>
                <Text style={styles.buyBadgeText}>BUY</Text>
              </View>
              <Text style={styles.analyzeCardTitle}>{t(selectedLanguage, 'buyAnalysis')}</Text>
              <Text style={styles.analyzeCardSubtitle}>
                {t(selectedLanguage, 'buyAnalysisHint')}
              </Text>
            </Pressable>
          </View>
        )}

        {/* Loading / Error / Empty / Price List */}
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={minimal.accent} />
            <Text style={styles.loadingText}>{t(selectedLanguage, 'mandiLoading')}</Text>
          </View>
        ) : error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>{t(selectedLanguage, 'errorTitle')}</Text>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable
              style={({ pressed }) => [styles.retryBtn, pressed && styles.pressed]}
              onPress={loadPrices}
            >
              <Text style={styles.retryText}>{t(selectedLanguage, 'mandiRetry')}</Text>
            </Pressable>
          </View>
        ) : prices.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>{t(selectedLanguage, 'mandiNoData')}</Text>
          </View>
        ) : (
          <View style={styles.priceList}>
            {prices.map((item, index) => (
              <MandiPriceCard
                key={`${item.crop}-${item.market}-${index}`}
                item={item}
                selectedLanguage={selectedLanguage}
                t={t}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Price Intelligence Modal */}
      <Modal
        visible={showAnalysis}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAnalysis(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleWrap}>
                <Text style={styles.modalTitle}>
                  {t(selectedLanguage, analysisMode === 'buy' ? 'buyAnalysis' : 'sellAnalysis')}
                </Text>
                <Text style={styles.modalSubHeader}>
                  {analysisMode === 'buy'
                    ? t(selectedLanguage, 'buyModeDesc')
                    : t(selectedLanguage, 'sellModeDesc')}
                </Text>
              </View>
              <Pressable
                style={({ pressed }) => [styles.modalClose, pressed && styles.pressed]}
                onPress={() => setShowAnalysis(false)}
              >
                <Text style={styles.modalCloseText}>×</Text>
              </Pressable>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              {analyzingPrices ? (
                <View style={styles.analysisLoading}>
                  <ActivityIndicator size="large" color={minimal.accent} />
                  <Text style={styles.analysisLoadingText}>
                    {t(selectedLanguage, 'analyzingPrices')}
                  </Text>
                </View>
              ) : analysis ? (
                <>
                  {/* Summary Card */}
                  <View style={styles.analysisCard}>
                    <Text style={styles.analysisCardTitle}>
                      {t(selectedLanguage, 'analysisSummary')}
                    </Text>
                    <Text style={styles.analysisCardText}>{analysis.summary}</Text>
                  </View>

                  {/* Best Market Card */}
                  {analysis.bestMarket && (
                    <View
                      style={[
                        styles.analysisCard,
                        analysisMode === 'buy'
                          ? styles.cheapestMarketCard
                          : styles.bestMarketCard,
                      ]}
                    >
                      <Text
                        style={[
                          styles.bestMarketLabel,
                          analysisMode === 'buy' && styles.cheapestMarketLabel,
                        ]}
                      >
                        {t(
                          selectedLanguage,
                          analysisMode === 'buy' ? 'cheapestMarket' : 'bestMarket',
                        )}
                      </Text>
                      <Text style={styles.bestMarketName}>{analysis.bestMarket.market}</Text>
                      <Text style={styles.bestMarketPrice}>
                        {formatPrice(analysis.bestMarket.price)}
                      </Text>
                      <Text style={styles.bestMarketCrop}>{analysis.bestMarket.crop}</Text>
                      {analysisMode === 'buy' && analysis.worstMarket && (
                        <Text style={styles.savingsText}>
                          {t(selectedLanguage, 'savingsVs')} {analysis.worstMarket.market}: ₹
                          {analysis.worstMarket.price - analysis.bestMarket.price}
                        </Text>
                      )}
                    </View>
                  )}

                  {/* Price Range Meter */}
                  {analysis.priceRange && (
                    <View style={styles.priceRangeRow}>
                      <View style={styles.priceRangeBox}>
                        <Text style={styles.priceRangeLabel}>
                          {t(selectedLanguage, 'minPrice')}
                        </Text>
                        <Text style={styles.priceRangeValue}>
                          {formatPrice(analysis.priceRange.min)}
                        </Text>
                      </View>
                      <View style={styles.priceRangeDivider} />
                      <View style={styles.priceRangeBox}>
                        <Text style={styles.priceRangeLabel}>
                          {t(selectedLanguage, 'avgPrice')}
                        </Text>
                        <Text style={[styles.priceRangeValue, styles.avgPriceValue]}>
                          {formatPrice(analysis.avgPrice)}
                        </Text>
                      </View>
                      <View style={styles.priceRangeDivider} />
                      <View style={styles.priceRangeBox}>
                        <Text style={styles.priceRangeLabel}>
                          {t(selectedLanguage, 'maxPrice')}
                        </Text>
                        <Text style={styles.priceRangeValue}>
                          {formatPrice(analysis.priceRange.max)}
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* Recommendation */}
                  {analysis.recommendation && (
                    <View style={[styles.analysisCard, styles.recommendationCard]}>
                      <Text style={styles.recommendationLabel}>
                        {t(selectedLanguage, 'recommendation')}
                      </Text>
                      <Text style={styles.recommendationText}>{analysis.recommendation}</Text>
                    </View>
                  )}

                  {/* Sell/Buy Action Signal */}
                  {(analysis.sellSignal || analysis.buySignal) && (
                    <View
                      style={[
                        styles.signalCard,
                        (analysis.sellSignal === 'SELL_NOW' ||
                          analysis.buySignal === 'BUY_NOW') &&
                          styles.signalGreen,
                        (analysis.sellSignal === 'HOLD' || analysis.buySignal === 'HOLD') &&
                          styles.signalYellow,
                        (analysis.sellSignal === 'WAIT' || analysis.buySignal === 'WAIT') &&
                          styles.signalRed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.signalText,
                          (analysis.sellSignal === 'SELL_NOW' ||
                            analysis.buySignal === 'BUY_NOW') &&
                            styles.signalTextGreen,
                          (analysis.sellSignal === 'HOLD' || analysis.buySignal === 'HOLD') &&
                            styles.signalTextYellow,
                          (analysis.sellSignal === 'WAIT' || analysis.buySignal === 'WAIT') &&
                            styles.signalTextRed,
                        ]}
                      >
                        {(analysis.sellSignal || analysis.buySignal || '').replace('_', ' ')}
                      </Text>
                    </View>
                  )}

                  {/* Ranked Markets Table */}
                  {analysis.rankedMarkets && analysis.rankedMarkets.length > 0 && (
                    <View style={styles.analysisCard}>
                      <Text style={styles.analysisCardTitle}>
                        {t(selectedLanguage, 'marketRanking')}
                      </Text>
                      <Text style={styles.rankingSubtitle}>
                        {t(
                          selectedLanguage,
                          analysisMode === 'buy' ? 'lowestToHighest' : 'highestToLowest',
                        )}
                      </Text>
                      {analysis.rankedMarkets.map((market, idx) => (
                        <View
                          key={idx}
                          style={[
                            styles.rankedMarketRow,
                            idx === 0 && styles.topRankedMarket,
                            idx === analysis.rankedMarkets.length - 1 && styles.lastRankedRow,
                          ]}
                        >
                          <View style={styles.rankBadge}>
                            <Text style={[styles.rankNumber, idx === 0 && styles.topRankNumber]}>
                              #{idx + 1}
                            </Text>
                          </View>
                          <View style={styles.rankedMarketInfo}>
                            <Text style={styles.rankedMarketName}>{market.market}</Text>
                            <Text style={styles.rankedMarketCrop}>{market.crop}</Text>
                          </View>
                          <Text style={[styles.rankedMarketPrice, idx === 0 && styles.topPrice]}>
                            {formatPrice(market.price)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Tips */}
                  {analysis.tips && analysis.tips.length > 0 && (
                    <View style={styles.analysisCard}>
                      <Text style={styles.analysisCardTitle}>
                        {t(selectedLanguage, 'priceTips')}
                      </Text>
                      {analysis.tips.map((tip, idx) => (
                        <Text key={idx} style={styles.tipItem}>
                          · {tip}
                        </Text>
                      ))}
                    </View>
                  )}
                </>
              ) : (
                <Text style={styles.analysisError}>{t(selectedLanguage, 'analysisError')}</Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    paddingBottom: 48,
  },
  pressed: {
    opacity: 0.72,
  },
  pressedCard: {
    opacity: 0.88,
  },

  // Unified Header
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  backBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    backgroundColor: minimal.surface,
    borderWidth: 1,
    borderColor: minimal.border,
  },
  backText: {
    fontSize: 13,
    fontWeight: '600',
    color: minimal.ink,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerActionBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    backgroundColor: minimal.surface,
    borderWidth: 1,
    borderColor: minimal.border,
  },
  headerActionText: {
    color: minimal.ink,
    fontSize: 13,
    fontWeight: '600',
  },
  refreshHeaderBtn: {
    backgroundColor: minimal.accent,
    borderColor: minimal.accent,
  },
  refreshHeaderText: {
    color: minimal.accentInk,
    fontSize: 13,
    fontWeight: '700',
  },
  titleSection: {
    marginBottom: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: minimal.ink,
    letterSpacing: -0.6,
    lineHeight: 32,
  },
  subtitle: {
    marginTop: 4,
    fontSize: 14,
    color: minimal.inkSecondary,
    lineHeight: 20,
  },

  // Status Strips
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WARNING_SOFT,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: WARNING_INK,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 12,
    gap: 10,
  },
  offlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderCurve: 'continuous',
    backgroundColor: WARNING_INK,
  },
  offlineInfo: {
    flex: 1,
  },
  offlineText: {
    color: WARNING_INK,
    fontSize: 13,
    fontWeight: '700',
  },
  offlineSync: {
    color: minimal.inkSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  locationStrip: {
    backgroundColor: minimal.surfaceMuted,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  locationStripText: {
    color: minimal.inkSecondary,
    fontSize: 13,
    fontWeight: '600',
  },

  // Analysis CTA Tiles
  analysisBtnsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18,
  },
  analyzeCard: {
    flex: 1,
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 16,
  },
  sellBadge: {
    alignSelf: 'flex-start',
    backgroundColor: minimal.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    marginBottom: 10,
  },
  sellBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: minimal.accent,
    letterSpacing: 0.6,
  },
  buyBadge: {
    alignSelf: 'flex-start',
    backgroundColor: INFO_SOFT,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    marginBottom: 10,
  },
  buyBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: INFO_INK,
    letterSpacing: 0.6,
  },
  analyzeCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: minimal.ink,
  },
  analyzeCardSubtitle: {
    fontSize: 12,
    color: minimal.inkSecondary,
    marginTop: 4,
    lineHeight: 16,
  },

  // Loading & State Wrappers
  loadingWrap: {
    marginTop: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    color: minimal.inkSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  errorCard: {
    backgroundColor: minimal.dangerSoft,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.danger,
    padding: 18,
    marginTop: 8,
  },
  errorTitle: {
    color: minimal.danger,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  errorText: {
    color: minimal.ink,
    fontSize: 13,
    lineHeight: 19,
  },
  retryBtn: {
    marginTop: 14,
    alignSelf: 'flex-start',
    backgroundColor: minimal.ink,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
  },
  retryText: {
    color: minimal.accentInk,
    fontSize: 13,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    color: minimal.inkSecondary,
    fontSize: 14,
  },
  priceList: {
    gap: 4,
  },

  // Modal Sheet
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
    maxHeight: '88%',
    borderTopWidth: 1,
    borderColor: minimal.border,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: minimal.border,
    paddingBottom: 14,
    gap: 12,
  },
  modalTitleWrap: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: minimal.ink,
    letterSpacing: -0.4,
  },
  modalSubHeader: {
    fontSize: 13,
    color: minimal.inkSecondary,
    marginTop: 3,
    lineHeight: 18,
  },
  modalClose: {
    width: 34,
    height: 34,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    backgroundColor: minimal.surfaceMuted,
    borderWidth: 1,
    borderColor: minimal.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    color: minimal.ink,
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 20,
  },
  modalScroll: {
    marginBottom: 12,
  },
  analysisLoading: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 12,
  },
  analysisLoadingText: {
    color: minimal.inkSecondary,
    fontSize: 14,
  },
  analysisCard: {
    backgroundColor: minimal.bg,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 16,
    marginBottom: 12,
  },
  analysisCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: minimal.ink,
    marginBottom: 6,
  },
  analysisCardText: {
    fontSize: 14,
    color: minimal.inkSecondary,
    lineHeight: 20,
  },
  bestMarketCard: {
    borderColor: minimal.accent,
    backgroundColor: minimal.accentSoft,
  },
  cheapestMarketCard: {
    borderColor: INFO_INK,
    backgroundColor: INFO_SOFT,
  },
  bestMarketLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: minimal.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  cheapestMarketLabel: {
    color: INFO_INK,
  },
  bestMarketName: {
    fontSize: 18,
    fontWeight: '800',
    color: minimal.ink,
    marginTop: 4,
  },
  bestMarketPrice: {
    fontSize: 22,
    fontWeight: '800',
    color: minimal.ink,
    marginTop: 2,
    letterSpacing: -0.4,
  },
  bestMarketCrop: {
    fontSize: 13,
    color: minimal.inkSecondary,
    marginTop: 2,
  },
  savingsText: {
    fontSize: 13,
    color: INFO_INK,
    fontWeight: '700',
    marginTop: 8,
  },

  // Price Range Meter
  priceRangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: minimal.bg,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    paddingVertical: 12,
    paddingHorizontal: 10,
    marginBottom: 12,
  },
  priceRangeBox: {
    flex: 1,
    alignItems: 'center',
  },
  priceRangeLabel: {
    fontSize: 11,
    color: minimal.inkTertiary,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  priceRangeValue: {
    fontSize: 14,
    fontWeight: '800',
    color: minimal.ink,
    marginTop: 3,
  },
  avgPriceValue: {
    color: minimal.accent,
  },
  priceRangeDivider: {
    width: 1,
    height: 26,
    backgroundColor: minimal.border,
  },

  // Recommendation Card
  recommendationCard: {
    borderColor: WARNING_INK,
    backgroundColor: WARNING_SOFT,
  },
  recommendationLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: WARNING_INK,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  recommendationText: {
    fontSize: 14,
    color: minimal.ink,
    lineHeight: 20,
  },

  // Signal Card
  signalCard: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
  },
  signalGreen: {
    backgroundColor: minimal.accentSoft,
    borderColor: minimal.accent,
  },
  signalYellow: {
    backgroundColor: WARNING_SOFT,
    borderColor: WARNING_INK,
  },
  signalRed: {
    backgroundColor: minimal.dangerSoft,
    borderColor: minimal.danger,
  },
  signalText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  signalTextGreen: {
    color: minimal.accent,
  },
  signalTextYellow: {
    color: WARNING_INK,
  },
  signalTextRed: {
    color: minimal.danger,
  },

  // Ranked Markets
  rankingSubtitle: {
    fontSize: 12,
    color: minimal.inkSecondary,
    marginBottom: 10,
  },
  rankedMarketRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: minimal.border,
  },
  lastRankedRow: {
    borderBottomWidth: 0,
  },
  topRankedMarket: {
    backgroundColor: minimal.accentSoft,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    borderBottomWidth: 0,
    marginBottom: 4,
  },
  rankBadge: {
    width: 32,
  },
  rankNumber: {
    fontSize: 13,
    fontWeight: '700',
    color: minimal.inkSecondary,
  },
  topRankNumber: {
    color: minimal.accent,
    fontWeight: '800',
  },
  rankedMarketInfo: {
    flex: 1,
  },
  rankedMarketName: {
    fontSize: 14,
    fontWeight: '700',
    color: minimal.ink,
  },
  rankedMarketCrop: {
    fontSize: 12,
    color: minimal.inkSecondary,
    marginTop: 1,
  },
  rankedMarketPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: minimal.ink,
  },
  topPrice: {
    color: minimal.accent,
  },
  tipItem: {
    fontSize: 13,
    color: minimal.inkSecondary,
    lineHeight: 20,
    marginBottom: 4,
  },
  analysisError: {
    color: minimal.danger,
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 24,
  },
});
