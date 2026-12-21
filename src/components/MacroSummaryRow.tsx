import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MacroRing } from '@/components/MacroRing';
import { calculateProgressRatio } from '@/services/nutritionCalc';
import { Theme } from '@/theme/theme';
import { DailyGoals, DailyTotals } from '@/types/models';

export interface MacroSummaryRowProps {
  totals: DailyTotals;
  goals: DailyGoals;
}

interface MicroBarProps {
  label: string;
  current: number;
  target: number;
  unit: string;
}

function MicroProgressBar({ label, current, target, unit }: MicroBarProps) {
  const ratio = Math.min(calculateProgressRatio(current, target), 1);
  const pct = Math.round(calculateProgressRatio(current, target) * 100);
  return (
    <View style={styles.microRow}>
      <View style={styles.microHeader}>
        <Text style={styles.microLabel}>{label}</Text>
        <Text style={styles.microValue}>
          {current} / {target} {unit} ({pct} %)
        </Text>
      </View>
      <View style={styles.microTrack}>
        <View style={[styles.microFill, { width: `${Math.round(ratio * 100)}%` }]} />
      </View>
    </View>
  );
}

export function MacroSummaryRow({ totals, goals }: MacroSummaryRowProps) {
  const [showMicros, setShowMicros] = useState(false);
  const { width } = useWindowDimensions();

  // Prilagajanje velikosti 4 krožnih grafov za različne širine zaslonov
  const ringSize = width < 360 ? 60 : width > 420 ? 78 : 70;
  const remainingKcal = Math.round(goals.ciljne_kcal - totals.kcal);

  const vitCTarget = goals.ciljni_vit_c ?? 90;
  const ironTarget = goals.ciljno_zelezo ?? 8;
  const calciumTarget = goals.ciljni_kalcij ?? 1000;

  return (
    <View style={styles.card} testID="macro-summary-card">
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Dnevni napredek</Text>
        <View style={[styles.badge, remainingKcal < 0 ? styles.badgeOver : styles.badgeRemaining]}>
          <Text
            style={[
              styles.badgeText,
              remainingKcal < 0 ? styles.badgeTextOver : styles.badgeTextRemaining,
            ]}
          >
            {remainingKcal >= 0
              ? `Še ${remainingKcal} kcal`
              : `+${Math.abs(remainingKcal)} kcal nad ciljem`}
          </Text>
        </View>
      </View>

      <View style={styles.ringsRow}>
        <MacroRing
          label="Kalorije"
          current={totals.kcal}
          target={goals.ciljne_kcal}
          unit="kcal"
          color={Theme.colors.calories}
          overColor={Theme.colors.caloriesOver}
          size={ringSize}
          testID="ring-calories"
        />
        <MacroRing
          label="Beljakovine"
          current={totals.beljakovine}
          target={goals.ciljne_b}
          unit="g"
          color={Theme.colors.protein}
          size={ringSize}
          testID="ring-protein"
        />
        <MacroRing
          label="OH"
          current={totals.oh}
          target={goals.ciljni_oh}
          unit="g"
          color={Theme.colors.carbs}
          size={ringSize}
          testID="ring-carbs"
        />
        <MacroRing
          label="Maščobe"
          current={totals.mascobe}
          target={goals.ciljne_m}
          unit="g"
          color={Theme.colors.fat}
          size={ringSize}
          testID="ring-fat"
        />
      </View>

      <Pressable
        style={styles.microToggle}
        onPress={() => setShowMicros((prev) => !prev)}
        accessibilityRole="button"
        testID="toggle-micronutrients"
      >
        <Text style={styles.microToggleText}>
          Mikrohranila · Vit C{' '}
          {Math.round(calculateProgressRatio(totals.vitamin_c, vitCTarget) * 100)} %{' · '}Fe{' '}
          {Math.round(calculateProgressRatio(totals.zelezo, ironTarget) * 100)} %{' · '}Ca{' '}
          {Math.round(calculateProgressRatio(totals.kalcij, calciumTarget) * 100)} %
        </Text>
        <Ionicons
          name={showMicros ? 'chevron-up' : 'chevron-down'}
          size={16}
          color={Theme.colors.textSecondary}
        />
      </Pressable>

      {showMicros && (
        <View style={styles.microBox} testID="micronutrients-panel">
          <MicroProgressBar
            label="Vitamin C"
            current={totals.vitamin_c}
            target={vitCTarget}
            unit="mg"
          />
          <MicroProgressBar label="Železo" current={totals.zelezo} target={ironTarget} unit="mg" />
          <MicroProgressBar
            label="Kalcij"
            current={totals.kalcij}
            target={calciumTarget}
            unit="mg"
          />
          {totals.missingMicroCount > 0 && (
            <Text style={styles.microNote}>
              Opomba: {totals.missingMicroCount}{' '}
              {totals.missingMicroCount === 1 ? 'vnos nima' : 'vnosov nima'} podatkov o
              mikrohranilih.
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: Theme.spacing.md,
    marginBottom: Theme.spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.md,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Theme.radius.full,
  },
  badgeRemaining: {
    backgroundColor: Theme.colors.surfaceSoft,
  },
  badgeOver: {
    backgroundColor: '#FEE2E2',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  badgeTextRemaining: {
    color: Theme.colors.primaryDark,
  },
  badgeTextOver: {
    color: Theme.colors.error,
  },
  ringsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 4,
  },
  microToggle: {
    marginTop: Theme.spacing.md,
    paddingTop: Theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  microToggleText: {
    fontSize: 12,
    fontWeight: '500',
    color: Theme.colors.textSecondary,
    flex: 1,
  },
  microBox: {
    marginTop: Theme.spacing.sm,
    gap: Theme.spacing.sm,
  },
  microRow: {
    gap: 4,
  },
  microHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  microLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.textPrimary,
  },
  microValue: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  microTrack: {
    height: 6,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.ringTrack,
    overflow: 'hidden',
  },
  microFill: {
    height: '100%',
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.primary,
  },
  microNote: {
    fontSize: 11,
    color: Theme.colors.textMuted,
    marginTop: 2,
  },
});
