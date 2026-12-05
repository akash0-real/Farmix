import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { minimal } from '../theme/theme';

export default function MandiPriceCard({ item, selectedLanguage, t }) {
  const modalPrice = Math.round(item.modalPrice || 0);
  const minPrice = Math.round(item.minPrice || 0);
  const maxPrice = Math.round(item.maxPrice || 0);
  const rangePct =
    maxPrice > minPrice
      ? Math.min(
          100,
          Math.max(
            8,
            Math.round(((modalPrice - minPrice) / (maxPrice - minPrice)) * 100),
          ),
        )
      : 50;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.cropInfo}>
          <Text style={styles.crop}>{item.crop}</Text>
          <Text style={styles.location}>
            {item.market} · {item.district}
          </Text>
        </View>
        <View style={styles.modalPriceBox}>
          <Text style={styles.modalLabel}>
            {t(selectedLanguage, 'mandiModalPrice')}
          </Text>
          <Text style={styles.modalPrice}>₹{modalPrice.toLocaleString()}</Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.bottomRow}>
        <View style={styles.rangeItem}>
          <Text style={styles.rangeLabel}>
            {t(selectedLanguage, 'mandiMinPrice')}
          </Text>
          <Text style={styles.rangeValue}>₹{minPrice.toLocaleString()}</Text>
        </View>

        <View style={styles.rangeIndicator}>
          <View style={styles.rangeTrack}>
            <View style={[styles.rangeFill, { width: `${rangePct}%` }]} />
          </View>
        </View>

        <View style={styles.rangeItem}>
          <Text style={styles.rangeLabel}>
            {t(selectedLanguage, 'mandiMaxPrice')}
          </Text>
          <Text style={styles.rangeValue}>₹{maxPrice.toLocaleString()}</Text>
        </View>

        <View style={styles.unitBadge}>
          <Text style={styles.unitText}>{item.unit || 'Quintal'}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 16,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  cropInfo: {
    flex: 1,
    paddingRight: 10,
  },
  crop: {
    color: minimal.ink,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  location: {
    color: minimal.inkSecondary,
    fontSize: 13,
    fontWeight: '500',
    marginTop: 3,
  },
  modalPriceBox: {
    backgroundColor: minimal.accentSoft,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.accent,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignItems: 'flex-end',
  },
  modalLabel: {
    color: minimal.accent,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  modalPrice: {
    color: minimal.ink,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
    marginTop: 1,
  },
  divider: {
    height: 1,
    backgroundColor: minimal.border,
    marginVertical: 14,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rangeItem: {
    alignItems: 'flex-start',
  },
  rangeLabel: {
    color: minimal.inkTertiary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  rangeValue: {
    color: minimal.ink,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  rangeIndicator: {
    flex: 1,
    paddingHorizontal: 8,
  },
  rangeTrack: {
    height: 3,
    backgroundColor: minimal.surfaceMuted,
    borderRadius: 2,
    overflow: 'hidden',
  },
  rangeFill: {
    height: '100%',
    backgroundColor: minimal.accent,
    borderRadius: 2,
  },
  unitBadge: {
    backgroundColor: minimal.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
  },
  unitText: {
    color: minimal.inkSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
