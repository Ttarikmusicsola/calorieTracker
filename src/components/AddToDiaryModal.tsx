import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { calculateMacrosForGrams } from '@/services/nutritionCalc';
import { Theme } from '@/theme/theme';
import { FoodItem, MEAL_LABELS, MEAL_ORDER, MealType } from '@/types/models';

export interface AddToDiaryModalProps {
  visible: boolean;
  food: FoodItem | null;
  initialMeal?: MealType;
  initialGrams?: number;
  submitLabel?: string;
  warningMessage?: string | null;
  onClose: () => void;
  onConfirm: (meal: MealType, grams: number) => Promise<void> | void;
}

const QUICK_GRAMS = [50, 100, 150, 200];

const SOURCE_LABELS: Record<FoodItem['vir'], string> = {
  rocno: 'Ročno',
  open_food_facts: 'Open Food Facts',
  usda: 'USDA',
};

function AddToDiaryModalContent({
  food,
  initialMeal = 'kosilo',
  initialGrams = 100,
  submitLabel,
  warningMessage,
  onClose,
  onConfirm,
}: Omit<AddToDiaryModalProps, 'visible' | 'food'> & { food: FoodItem }) {
  const [meal, setMeal] = useState<MealType>(initialMeal);
  const [gramsText, setGramsText] = useState(String(initialGrams));
  const [saving, setSaving] = useState(false);

  const parsedGrams = Number(gramsText.replace(',', '.'));
  const validGrams = Number.isFinite(parsedGrams) && parsedGrams > 0 ? parsedGrams : 0;
  const calc = calculateMacrosForGrams(food, validGrams);

  const handleConfirm = async () => {
    if (validGrams <= 0 || saving) return;
    setSaving(true);
    try {
      await onConfirm(meal, validGrams);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.backdrop}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.sheet}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.foodName} numberOfLines={2}>
              {food.naziv}
            </Text>
            <Text style={styles.foodSub}>
              {food.znamka ? `${food.znamka} · ` : ''}
              {SOURCE_LABELS[food.vir]}
            </Text>
          </View>
          <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={Theme.colors.textSecondary} />
          </Pressable>
        </View>

        <Text style={styles.per100}>
          Na 100 g: {food.kcal_100g} kcal · B {food.beljakovine_100g}g · OH {food.oh_100g}g · M{' '}
          {food.mascobe_100g}g
        </Text>

        {warningMessage ? (
          <View style={styles.warningBox}>
            <Ionicons name="alert-circle-outline" size={16} color={Theme.colors.warning} />
            <Text style={styles.warningText}>{warningMessage}</Text>
          </View>
        ) : null}

        <Text style={styles.sectionLabel}>Obrok</Text>
        <View style={styles.mealChips}>
          {MEAL_ORDER.map((m) => {
            const selected = meal === m;
            return (
              <Pressable
                key={m}
                onPress={() => setMeal(m)}
                style={[styles.chip, selected && styles.chipSelected]}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                  {MEAL_LABELS[m]}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.sectionLabel}>Količina (g)</Text>
        <View style={styles.gramsInputRow}>
          <TextInput
            style={styles.input}
            value={gramsText}
            onChangeText={setGramsText}
            keyboardType="decimal-pad"
            placeholder="100"
            placeholderTextColor={Theme.colors.textMuted}
            testID="grams-input"
          />
          <Text style={styles.unitSuffix}>g</Text>
        </View>

        <View style={styles.quickRow}>
          {QUICK_GRAMS.map((g) => (
            <Pressable key={g} style={styles.quickBtn} onPress={() => setGramsText(String(g))}>
              <Text style={styles.quickBtnText}>{g} g</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.previewCard}>
          <View style={styles.previewItem}>
            <Text style={[styles.previewVal, { color: Theme.colors.calories }]}>{calc.kcal}</Text>
            <Text style={styles.previewLabel}>kcal</Text>
          </View>
          <View style={styles.previewItem}>
            <Text style={[styles.previewVal, { color: Theme.colors.protein }]}>
              {calc.beljakovine}g
            </Text>
            <Text style={styles.previewLabel}>Beljakovine</Text>
          </View>
          <View style={styles.previewItem}>
            <Text style={[styles.previewVal, { color: Theme.colors.carbs }]}>{calc.oh}g</Text>
            <Text style={styles.previewLabel}>OH</Text>
          </View>
          <View style={styles.previewItem}>
            <Text style={[styles.previewVal, { color: Theme.colors.fat }]}>{calc.mascobe}g</Text>
            <Text style={styles.previewLabel}>Maščobe</Text>
          </View>
        </View>

        <Pressable
          style={[styles.confirmBtn, (validGrams <= 0 || saving) && styles.confirmBtnDisabled]}
          onPress={handleConfirm}
          disabled={validGrams <= 0 || saving}
          testID="confirm-add-diary"
        >
          <Text style={styles.confirmBtnText}>
            {saving ? 'Shranjujem...' : (submitLabel ?? `Dodaj v ${MEAL_LABELS[meal]}`)}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

export function AddToDiaryModal(props: AddToDiaryModalProps) {
  const { visible, food, initialMeal = 'kosilo', initialGrams = 100, onClose } = props;
  if (!food) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <AddToDiaryModalContent
        key={`${food.id}-${initialMeal}-${initialGrams}-${String(visible)}`}
        {...props}
        food={food}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Theme.colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Theme.colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: Theme.spacing.lg,
    paddingBottom: Theme.spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  foodName: {
    fontSize: 18,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  foodSub: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  per100: {
    marginTop: 8,
    fontSize: 12,
    color: Theme.colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  warningBox: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFBEB',
    borderRadius: Theme.radius.sm,
    padding: 10,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    color: '#92400E',
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginTop: Theme.spacing.md,
    marginBottom: Theme.spacing.sm,
  },
  mealChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Theme.radius.full,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    backgroundColor: Theme.colors.background,
  },
  chipSelected: {
    backgroundColor: Theme.colors.surfaceSoft,
    borderColor: Theme.colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  chipTextSelected: {
    color: Theme.colors.primaryDark,
  },
  gramsInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.borderStrong,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 14,
    backgroundColor: Theme.colors.background,
  },
  input: {
    flex: 1,
    height: 48,
    fontSize: 18,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  unitSuffix: {
    fontSize: 15,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  quickBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Theme.radius.sm,
    backgroundColor: Theme.colors.surfaceSoft,
    alignItems: 'center',
  },
  quickBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.primaryDark,
  },
  previewCard: {
    marginTop: Theme.spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Theme.colors.background,
    borderRadius: Theme.radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  previewItem: {
    alignItems: 'center',
    flex: 1,
  },
  previewVal: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  previewLabel: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  confirmBtn: {
    marginTop: Theme.spacing.md,
    height: 50,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnDisabled: {
    opacity: 0.5,
  },
  confirmBtnText: {
    color: Theme.colors.textOnPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
});
