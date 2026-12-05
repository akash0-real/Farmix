import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useUser } from '../context/UserContext';
import { t } from '../languages/uiText';
import {
  estimateEarnings,
  getNearbyBuyers,
} from '../services/buyerService';
import { minimal } from '../theme/theme';

const WARNING_INK = minimal.warning || '#9A6300';
const WARNING_SOFT = minimal.warningSoft || '#FDF4E3';

export default function BuyerConnectScreen({ selectedLanguage, onBack }) {
  const { user } = useUser();
  const [quantity, setQuantity] = useState('10');
  const [selectedBuyerId, setSelectedBuyerId] = useState(null);

  const buyers = useMemo(() => getNearbyBuyers(user), [user]);

  const selectedBuyer =
    buyers.find(b => b.id === selectedBuyerId) || buyers[0] || null;

  const earnings = useMemo(() => {
    if (!selectedBuyer) return { gross: 0, transport: 0, net: 0 };
    return estimateEarnings({
      quantityQuintal: quantity,
      pricePerQuintal: selectedBuyer.pricePerQuintal,
      distanceKm: selectedBuyer.distanceKm,
      transportCostPerKm: selectedBuyer.transportCostPerKm,
    });
  }, [quantity, selectedBuyer]);

  const bestBuyer = useMemo(
    () =>
      [...buyers].sort((a, b) => {
        const aNet = estimateEarnings({
          quantityQuintal: quantity,
          pricePerQuintal: a.pricePerQuintal,
          distanceKm: a.distanceKm,
          transportCostPerKm: a.transportCostPerKm,
        }).net;
        const bNet = estimateEarnings({
          quantityQuintal: quantity,
          pricePerQuintal: b.pricePerQuintal,
          distanceKm: b.distanceKm,
          transportCostPerKm: b.transportCostPerKm,
        }).net;
        return bNet - aNet;
      })[0] || null,
    [buyers, quantity],
  );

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
        </View>

        <View style={styles.titleSection}>
          <Text style={styles.title}>{t(selectedLanguage, 'sellerConnection')}</Text>
          <Text style={styles.subtitle}>
            {t(selectedLanguage, 'sellerConnectionSubtitle')}
          </Text>
        </View>

        {/* Transparent Profit Calculator */}
        <View style={styles.calcCard}>
          <View style={styles.calcHeader}>
            <Text style={styles.cardTitle}>
              {t(selectedLanguage, 'transparentEarnings')}
            </Text>
            <View style={styles.cropBadge}>
              <Text style={styles.cropBadgeText}>
                {user.crops?.[0] || 'Produce'}
              </Text>
            </View>
          </View>

          <View style={styles.inputWrap}>
            <Text style={styles.inputPrefix}>QUANTITY (QUINTAL)</Text>
            <TextInput
              style={styles.input}
              keyboardType="decimal-pad"
              value={quantity}
              onChangeText={setQuantity}
              placeholder={t(selectedLanguage, 'quantityPlaceholder')}
              placeholderTextColor={minimal.inkTertiary}
            />
          </View>

          {selectedBuyer ? (
            <View style={styles.calcMetricsBox}>
              <View style={styles.calcLineRow}>
                <Text style={styles.calcLineLabel}>
                  {t(selectedLanguage, 'selectedBuyer')}
                </Text>
                <Text style={styles.calcLineValue}>{selectedBuyer.name}</Text>
              </View>

              <View style={styles.calcLineRow}>
                <Text style={styles.calcLineLabel}>
                  {t(selectedLanguage, 'grossEarning')}
                </Text>
                <Text style={styles.calcLineValue}>
                  ₹{earnings.gross.toLocaleString()}
                </Text>
              </View>

              <View style={styles.calcLineRow}>
                <Text style={styles.calcLineLabel}>
                  {t(selectedLanguage, 'transportCost')}
                </Text>
                <Text style={[styles.calcLineValue, styles.transportCostValue]}>
                  - ₹{earnings.transport.toLocaleString()}
                </Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.netProfitRow}>
                <View>
                  <Text style={styles.netProfitLabel}>
                    {t(selectedLanguage, 'netEarning')}
                  </Text>
                  <Text style={styles.netEarningValue}>
                    ₹{earnings.net.toLocaleString()}
                  </Text>
                </View>
                {bestBuyer && bestBuyer.id === selectedBuyer.id && (
                  <View style={styles.verifiedDealBadge}>
                    <Text style={styles.verifiedDealText}>✓ BEST NET</Text>
                  </View>
                )}
              </View>
            </View>
          ) : null}

          {bestBuyer && selectedBuyer && bestBuyer.id !== selectedBuyer.id ? (
            <View style={styles.recommendationBox}>
              <Text style={styles.tipText}>
                {t(selectedLanguage, 'bestBuyerHint', { buyer: bestBuyer.name })}
              </Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.sectionTitle}>
          {t(selectedLanguage, 'nearbyBuyers')}
        </Text>

        {/* Buyer Cards */}
        {buyers.map((buyer) => {
          const active = (selectedBuyer?.id || buyers[0]?.id) === buyer.id;
          const localEarnings = estimateEarnings({
            quantityQuintal: quantity,
            pricePerQuintal: buyer.pricePerQuintal,
            distanceKm: buyer.distanceKm,
            transportCostPerKm: buyer.transportCostPerKm,
          });

          return (
            <Pressable
              key={buyer.id}
              style={({ pressed }) => [
                styles.buyerCard,
                active && styles.buyerCardActive,
                pressed && styles.pressedCard,
              ]}
              onPress={() => setSelectedBuyerId(buyer.id)}
            >
              <View style={styles.buyerTopRow}>
                <View style={styles.buyerNameWrap}>
                  <View style={styles.buyerNameLine}>
                    <Text style={styles.buyerName}>{buyer.name}</Text>
                    {active && (
                      <View style={styles.activeCheckBadge}>
                        <Text style={styles.activeCheckText}>✓</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.trustBadgeRow}>
                    <Text style={styles.ratingBadge}>
                      {t(selectedLanguage, 'rating')} {buyer.rating}
                    </Text>
                    <Text style={styles.dealCount}>
                      · {buyer.successfulPurchases}{' '}
                      {t(selectedLanguage, 'successfulDeals')}
                    </Text>
                  </View>
                </View>

                <View style={[styles.priceBox, active && styles.priceBoxActive]}>
                  <Text style={styles.priceNumber}>₹{buyer.pricePerQuintal}</Text>
                  <Text style={styles.priceUnit}>
                    /{t(selectedLanguage, 'perQuintal')}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.buyerDetailsGrid,
                  active && styles.buyerDetailsGridActive,
                ]}
              >
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>
                    {t(selectedLanguage, 'distance')}
                  </Text>
                  <Text style={styles.detailValue}>{buyer.distanceKm} km</Text>
                </View>

                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>
                    {t(selectedLanguage, 'paymentMode')}
                  </Text>
                  <Text style={styles.detailValue}>{buyer.paymentMode}</Text>
                </View>

                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>
                    {t(selectedLanguage, 'pickupWindow')}
                  </Text>
                  <Text style={styles.detailValue}>{buyer.pickupWindow}</Text>
                </View>
              </View>

              <View
                style={[
                  styles.cardFooterNet,
                  active && styles.cardFooterNetActive,
                ]}
              >
                <Text style={styles.estNetLabel}>
                  {t(selectedLanguage, 'estimatedNet')}
                </Text>
                <Text style={styles.estNetValue}>
                  ₹{localEarnings.net.toLocaleString()}
                </Text>
              </View>
            </Pressable>
          );
        })}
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
    paddingBottom: 48,
  },
  pressed: {
    opacity: 0.72,
  },
  pressedCard: {
    opacity: 0.9,
  },

  // Unified Header
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  backBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 12,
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
  titleSection: {
    marginBottom: 18,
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
    color: minimal.inkSecondary,
    fontSize: 14,
    lineHeight: 20,
  },

  // Profit Calculator Card
  calcCard: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 18,
    marginBottom: 24,
  },
  calcHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    gap: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: minimal.ink,
    flex: 1,
  },
  cropBadge: {
    backgroundColor: minimal.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
  },
  cropBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: minimal.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  inputWrap: {
    marginBottom: 14,
  },
  inputPrefix: {
    fontSize: 11,
    fontWeight: '700',
    color: minimal.inkSecondary,
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  input: {
    backgroundColor: minimal.bg,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    color: minimal.ink,
    fontSize: 18,
    fontWeight: '700',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  calcMetricsBox: {
    backgroundColor: minimal.bg,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 14,
  },
  calcLineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  calcLineLabel: {
    fontSize: 13,
    color: minimal.inkSecondary,
  },
  calcLineValue: {
    fontSize: 14,
    fontWeight: '700',
    color: minimal.ink,
  },
  transportCostValue: {
    color: minimal.danger,
  },
  divider: {
    height: 1,
    backgroundColor: minimal.border,
    marginVertical: 10,
  },
  netProfitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2,
  },
  netProfitLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: minimal.accent,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  netEarningValue: {
    fontSize: 24,
    fontWeight: '800',
    color: minimal.accent,
    letterSpacing: -0.5,
    marginTop: 2,
  },
  verifiedDealBadge: {
    backgroundColor: minimal.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.accent,
  },
  verifiedDealText: {
    fontSize: 11,
    fontWeight: '800',
    color: minimal.accent,
    letterSpacing: 0.5,
  },
  recommendationBox: {
    marginTop: 12,
    backgroundColor: WARNING_SOFT,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: WARNING_INK,
    padding: 12,
  },
  tipText: {
    fontSize: 12,
    color: WARNING_INK,
    lineHeight: 17,
    fontWeight: '600',
  },

  // Buyers Section
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: minimal.ink,
    marginBottom: 12,
    letterSpacing: -0.3,
  },
  buyerCard: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 16,
    marginBottom: 12,
  },
  buyerCardActive: {
    borderColor: minimal.accent,
    borderWidth: 1.5,
    backgroundColor: minimal.accentSoft,
  },
  buyerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 10,
  },
  buyerNameWrap: {
    flex: 1,
  },
  buyerNameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buyerName: {
    fontSize: 16,
    fontWeight: '700',
    color: minimal.ink,
    flexShrink: 1,
  },
  activeCheckBadge: {
    width: 22,
    height: 22,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    backgroundColor: minimal.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeCheckText: {
    color: minimal.accentInk,
    fontSize: 12,
    fontWeight: '800',
  },
  trustBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  ratingBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: WARNING_INK,
  },
  dealCount: {
    fontSize: 12,
    color: minimal.inkSecondary,
  },
  priceBox: {
    backgroundColor: minimal.bg,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'flex-end',
  },
  priceBoxActive: {
    backgroundColor: minimal.surface,
    borderColor: minimal.accent,
  },
  priceNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: minimal.ink,
  },
  priceUnit: {
    fontSize: 11,
    color: minimal.inkSecondary,
    fontWeight: '600',
  },
  buyerDetailsGrid: {
    flexDirection: 'row',
    backgroundColor: minimal.bg,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 10,
    marginBottom: 12,
    gap: 8,
  },
  buyerDetailsGridActive: {
    backgroundColor: minimal.surface,
  },
  detailItem: {
    flex: 1,
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 11,
    color: minimal.inkTertiary,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '700',
    color: minimal.ink,
    marginTop: 3,
    textAlign: 'center',
  },
  cardFooterNet: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: minimal.border,
  },
  cardFooterNetActive: {
    borderTopColor: minimal.accent,
  },
  estNetLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: minimal.inkSecondary,
  },
  estNetValue: {
    fontSize: 16,
    fontWeight: '800',
    color: minimal.accent,
  },
});
