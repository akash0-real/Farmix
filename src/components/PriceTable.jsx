import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { minimal } from '../theme/theme';

export default function PriceTable({ rows = [] }) {
  return (
    <View style={styles.table}>
      <View style={styles.headerRow}>
        <Text style={[styles.cell, styles.headerCell]}>Crop</Text>
        <Text style={[styles.cell, styles.headerCell, styles.rightAlign]}>
          Price
        </Text>
      </View>
      {rows.map((item, index) => (
        <View
          style={[styles.dataRow, index > 0 && styles.dataRowDivider]}
          key={item.crop}
        >
          <Text style={styles.cell}>{item.crop}</Text>
          <Text style={[styles.cell, styles.priceCell, styles.rightAlign]}>
            {item.price}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  table: {
    borderWidth: 1,
    borderColor: minimal.border,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: minimal.surface,
  },
  headerRow: {
    flexDirection: 'row',
    backgroundColor: minimal.surfaceMuted,
    borderBottomWidth: 1,
    borderBottomColor: minimal.border,
  },
  dataRow: {
    flexDirection: 'row',
    backgroundColor: minimal.surface,
  },
  dataRowDivider: {
    borderTopWidth: 1,
    borderTopColor: minimal.border,
  },
  cell: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: minimal.ink,
    fontSize: 14,
    fontWeight: '500',
  },
  headerCell: {
    fontWeight: '700',
    color: minimal.inkSecondary,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  priceCell: {
    color: minimal.accent,
    fontWeight: '700',
  },
  rightAlign: {
    textAlign: 'right',
  },
});
