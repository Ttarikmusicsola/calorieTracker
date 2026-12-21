import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '@/theme/theme';
import { DiaryEntryWithFood, MEAL_LABELS, MealType } from '@/types/models';

export interface MealSectionCardProps {
  meal: MealType;
  entries: DiaryEntryWithFood[];
  totalKcal: number;
  onAddPress: (meal: MealType) => void;
  onEditEntry: (entry: DiaryEntryWithFood) => void;
  onDeleteEntry: (entry: DiaryEntryWithFood) => void;
}

const MEAL_ICONS: Record<MealType, keyof typeof Ionicons.glyphMap> = {
  zajtrk: 'sunny-outline',
  kosilo: 'restaurant-outline',
  vecerja: 'moon-outline',
  malica: 'nutrition-outline',
};

export function MealSectionCard({
  meal,
  entries,
  totalKcal,
  onAddPress,
  onEditEntry,
  onDeleteEntry,
}: MealSectionCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleGroup}>
          <View style={styles.iconCircle}>
            <Ionicons name={MEAL_ICONS[meal]} size={18} color={Theme.colors.primaryDark} />
          </View>
          <View>
            <Text style={styles.title}>{MEAL_LABELS[meal]}</Text>
            <Text style={styles.kcalSubtitle}>{Math.round(totalKcal)} kcal</Text>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}
          onPress={() => onAddPress(meal)}
          accessibilityLabel={`Dodaj v ${MEAL_LABELS[meal]}`}
          testID={`add-meal-${meal}`}
        >
          <Ionicons name="add" size={20} color={Theme.colors.primaryDark} />
        </Pressable>
      </View>

      {entries.length === 0 ? (
        <Text style={styles.emptyText}>Še ni vnosov – tapni + ali poskeniraj črtno kodo</Text>
      ) : (
        <View style={styles.list}>
          {entries.map((entry) => (
            <View key={entry.id} style={styles.entryRow}>
              <Pressable
                style={styles.entryMain}
                onPress={() => onEditEntry(entry)}
                accessibilityRole="button"
              >
                <Text style={styles.entryName} numberOfLines={1}>
                  {entry.zivilo_naziv}
                </Text>
                <Text style={styles.entryMeta} numberOfLines={1}>
                  {entry.kolicina_g} g · B {entry.izracunane_b}g · OH {entry.izracunani_oh}g · M{' '}
                  {entry.izracunane_m}g
                </Text>
              </Pressable>
              <View style={styles.entryRight}>
                <Text style={styles.entryKcal}>{Math.round(entry.izracunane_kcal)} kcal</Text>
                <Pressable
                  onPress={() => onDeleteEntry(entry)}
                  hitSlop={10}
                  accessibilityLabel={`Izbriši ${entry.zivilo_naziv}`}
                  style={styles.deleteBtn}
                >
                  <Ionicons name="trash-outline" size={16} color={Theme.colors.textMuted} />
                </Pressable>
              </View>
            </View>
          ))}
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
    marginBottom: Theme.spacing.sm + 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  kcalSubtitle: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  addButton: {
    width: 38,
    height: 38,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonPressed: {
    backgroundColor: Theme.colors.primaryLight,
  },
  emptyText: {
    marginTop: Theme.spacing.sm,
    fontSize: 12,
    color: Theme.colors.textMuted,
  },
  list: {
    marginTop: Theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    paddingTop: Theme.spacing.xs,
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Theme.colors.border,
  },
  entryMain: {
    flex: 1,
    paddingRight: 8,
  },
  entryName: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.textPrimary,
  },
  entryMeta: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  entryRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  entryKcal: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  deleteBtn: {
    padding: 4,
  },
});
