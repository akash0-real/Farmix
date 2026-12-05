import React, { useEffect, useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { GOVT_SCHEMES, SCHEME_CATEGORIES } from '../services/govtSchemes';
import { t } from '../languages/uiText';
import { translateGovtSchemes } from '../services/translationService';
import { minimal } from '../theme/theme';

function SchemeCard({
  scheme,
  selectedLanguage,
  categoryLabel,
  onApply,
  onCall,
}) {
  const [expanded, setExpanded] = useState(false);
  const category = SCHEME_CATEGORIES[scheme.category] || {};

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        { borderLeftColor: category.color || minimal.accent },
        pressed && styles.pressedCard,
      ]}
      onPress={() => setExpanded(!expanded)}
    >
      <View style={styles.cardHeader}>
        <View style={styles.schemeInfo}>
          <Text style={styles.schemeName}>{scheme.name}</Text>
          <Text style={styles.schemeFullName}>{scheme.fullName}</Text>
        </View>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryText}>{categoryLabel}</Text>
        </View>
      </View>

      <View style={styles.benefitBox}>
        <Text style={styles.benefitLabel}>
          {t(selectedLanguage, 'schemeBenefit')}
        </Text>
        <Text style={styles.benefitText}>{scheme.benefit}</Text>
      </View>

      {expanded && (
        <View style={styles.expandedContent}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {t(selectedLanguage, 'schemeEligibility')}
            </Text>
            {scheme.eligibility.map((item, i) => (
              <View key={i} style={styles.bulletRow}>
                <View style={styles.bulletDot} />
                <Text style={styles.listItem}>{item}</Text>
              </View>
            ))}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {t(selectedLanguage, 'schemeDocuments')}
            </Text>
            <Text style={styles.docsText}>{scheme.documents.join(', ')}</Text>
          </View>

          <View style={styles.actionsRow}>
            <Pressable
              style={({ pressed }) => [styles.applyBtn, pressed && styles.pressed]}
              onPress={() => onApply(scheme.applyUrl)}
            >
              <Text style={styles.applyText}>
                {t(selectedLanguage, 'schemeApplyOnline')} →
              </Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.callBtn, pressed && styles.pressed]}
              onPress={() => onCall(scheme.helpline)}
            >
              <Text style={styles.callText}>{scheme.helpline}</Text>
            </Pressable>
          </View>
        </View>
      )}

      <View style={styles.expandRow}>
        <Text style={styles.expandHint}>
          {expanded
            ? t(selectedLanguage, 'schemeTapLess')
            : t(selectedLanguage, 'schemeTapMore')}
        </Text>
      </View>
    </Pressable>
  );
}

export default function GovtSchemesScreen({ selectedLanguage, onBack }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [translatedSchemes, setTranslatedSchemes] = useState(GOVT_SCHEMES);

  useEffect(() => {
    let isMounted = true;

    const translateContent = async () => {
      const localized = await translateGovtSchemes(GOVT_SCHEMES, selectedLanguage);
      if (isMounted) {
        setTranslatedSchemes(localized);
      }
    };

    translateContent();
    return () => {
      isMounted = false;
    };
  }, [selectedLanguage]);

  const filteredSchemes = useMemo(() => {
    let schemes = translatedSchemes;

    if (selectedCategory) {
      schemes = schemes.filter(s => s.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      schemes = schemes.filter(
        s =>
          s.name.toLowerCase().includes(q) ||
          s.fullName.toLowerCase().includes(q) ||
          s.benefit.toLowerCase().includes(q),
      );
    }

    return schemes;
  }, [searchQuery, selectedCategory, translatedSchemes]);

  const handleApply = async url => {
    try {
      await Linking.openURL(url);
    } catch (error) {
      // Handle error silently
    }
  };

  const handleCall = async number => {
    try {
      await Linking.openURL(`tel:${number}`);
    } catch (error) {
      // Handle error silently
    }
  };

  const categories = Object.entries(SCHEME_CATEGORIES);
  const categoryLabelKeyMap = {
    income: 'schemeCategoryIncome',
    insurance: 'schemeCategoryInsurance',
    credit: 'schemeCategoryCredit',
    advisory: 'schemeCategoryAdvisory',
    pension: 'schemeCategoryPension',
    irrigation: 'schemeCategoryIrrigation',
    market: 'schemeCategoryMarket',
    infrastructure: 'schemeCategoryInfrastructure',
  };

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
            onPress={onBack}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          >
            <Text style={styles.backText}>{t(selectedLanguage, 'backArrow')}</Text>
          </Pressable>
        </View>

        <View style={styles.titleSection}>
          <Text style={styles.title}>{t(selectedLanguage, 'govtSchemes')}</Text>
          <Text style={styles.subtitle}>
            {t(selectedLanguage, 'govtSchemesSubtitle')}
          </Text>
        </View>

        {/* Search Input */}
        <TextInput
          style={styles.searchInput}
          placeholder={t(selectedLanguage, 'schemeSearch')}
          placeholderTextColor={minimal.inkTertiary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />

        {/* Horizontal Rectangular Category Filter Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoriesScroll}
          contentContainerStyle={styles.categoriesContent}
        >
          <Pressable
            style={[
              styles.categoryTab,
              !selectedCategory && styles.categoryTabActive,
            ]}
            onPress={() => setSelectedCategory(null)}
          >
            <Text
              style={[
                styles.categoryTabText,
                !selectedCategory && styles.categoryTabTextActive,
              ]}
            >
              {t(selectedLanguage, 'schemeAll')}
            </Text>
          </Pressable>

          {categories.map(([key]) => {
            const labelKey = categoryLabelKeyMap[key] || 'schemeAll';
            const label = t(selectedLanguage, labelKey);
            const isActive = selectedCategory === key;

            return (
              <Pressable
                key={key}
                style={[
                  styles.categoryTab,
                  isActive && styles.categoryTabActive,
                ]}
                onPress={() => setSelectedCategory(isActive ? null : key)}
              >
                <Text
                  style={[
                    styles.categoryTabText,
                    isActive && styles.categoryTabTextActive,
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Schemes Count */}
        <View style={styles.countRow}>
          <Text style={styles.countText}>
            {t(selectedLanguage, 'schemeShowing', {
              count: filteredSchemes.length,
            })}
          </Text>
        </View>

        {/* Schemes List */}
        {filteredSchemes.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              {t(selectedLanguage, 'schemeNoResults')}
            </Text>
          </View>
        ) : (
          filteredSchemes.map(scheme => {
            const labelKey = categoryLabelKeyMap[scheme.category] || 'schemeAll';
            const categoryLabel = t(selectedLanguage, labelKey);

            return (
              <SchemeCard
                key={scheme.id}
                scheme={scheme}
                selectedLanguage={selectedLanguage}
                categoryLabel={categoryLabel}
                onApply={handleApply}
                onCall={handleCall}
              />
            );
          })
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
    paddingBottom: 48,
  },
  pressed: {
    opacity: 0.72,
  },
  pressedCard: {
    opacity: 0.94,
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
    fontSize: 14,
    color: minimal.inkSecondary,
    marginTop: 4,
    lineHeight: 20,
  },

  // Search
  searchInput: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    color: minimal.ink,
    fontSize: 15,
    paddingHorizontal: 16,
    paddingVertical: 13,
    marginBottom: 14,
  },

  // Category Filter Tabs
  categoriesScroll: {
    marginBottom: 14,
  },
  categoriesContent: {
    gap: 8,
    paddingVertical: 2,
  },
  categoryTab: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: minimal.border,
  },
  categoryTabActive: {
    backgroundColor: minimal.ink,
    borderColor: minimal.ink,
  },
  categoryTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: minimal.inkSecondary,
  },
  categoryTabTextActive: {
    color: minimal.accentInk,
    fontWeight: '700',
  },
  countRow: {
    marginBottom: 12,
  },
  countText: {
    fontSize: 12,
    fontWeight: '700',
    color: minimal.inkTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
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

  // Scheme Card
  card: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    borderLeftWidth: 4,
    padding: 16,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  schemeInfo: {
    flex: 1,
  },
  schemeName: {
    fontSize: 17,
    fontWeight: '700',
    color: minimal.ink,
  },
  schemeFullName: {
    fontSize: 12,
    color: minimal.inkSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  categoryBadge: {
    backgroundColor: minimal.surfaceMuted,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '600',
    color: minimal.inkSecondary,
  },
  benefitBox: {
    backgroundColor: minimal.bg,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 12,
    marginBottom: 8,
  },
  benefitLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: minimal.accent,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  benefitText: {
    fontSize: 14,
    color: minimal.ink,
    lineHeight: 20,
    fontWeight: '500',
  },

  // Expanded
  expandedContent: {
    marginTop: 10,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: minimal.border,
  },
  section: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: minimal.ink,
    marginBottom: 6,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 5,
  },
  bulletDot: {
    width: 5,
    height: 5,
    borderRadius: 2,
    borderCurve: 'continuous',
    backgroundColor: minimal.accent,
    marginTop: 7,
  },
  listItem: {
    flex: 1,
    fontSize: 13,
    color: minimal.inkSecondary,
    lineHeight: 19,
  },
  docsText: {
    fontSize: 13,
    color: minimal.inkSecondary,
    lineHeight: 19,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  applyBtn: {
    flex: 1,
    backgroundColor: minimal.accent,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    paddingVertical: 12,
    alignItems: 'center',
  },
  applyText: {
    color: minimal.accentInk,
    fontSize: 13,
    fontWeight: '700',
  },
  callBtn: {
    flex: 1,
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: minimal.border,
  },
  callText: {
    color: minimal.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  expandRow: {
    alignItems: 'center',
    marginTop: 4,
  },
  expandHint: {
    fontSize: 12,
    color: minimal.inkTertiary,
    fontWeight: '600',
  },
});
