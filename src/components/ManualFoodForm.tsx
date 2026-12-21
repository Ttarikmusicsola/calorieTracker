import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '@/theme/theme';
import { NewFoodInput } from '@/types/models';

export interface ManualFoodFormProps {
  initialBarcode?: string;
  onSubmit: (food: NewFoodInput) => Promise<void> | void;
  submitLabel?: string;
}

function parseOptionalNumber(text: string): number | null {
  const cleaned = text.trim().replace(',', '.');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) && num >= 0 ? num : Number.NaN;
}

export function ManualFoodForm({
  initialBarcode = '',
  onSubmit,
  submitLabel = 'Shrani živilo',
}: ManualFoodFormProps) {
  const [naziv, setNaziv] = useState('');
  const [znamka, setZnamka] = useState('');
  const [crtnaKoda, setCrtnaKoda] = useState(initialBarcode);
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');

  const [showMicros, setShowMicros] = useState(false);
  const [vitC, setVitC] = useState('');
  const [iron, setIron] = useState('');
  const [calcium, setCalcium] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSave = async () => {
    setError(null);
    const trimmedName = naziv.trim();
    if (!trimmedName) {
      setError('Vnesi naziv živila.');
      return;
    }

    const kcalNum = parseOptionalNumber(kcal);
    const proteinNum = parseOptionalNumber(protein) ?? 0;
    const carbsNum = parseOptionalNumber(carbs) ?? 0;
    const fatNum = parseOptionalNumber(fat) ?? 0;
    const vitCNum = parseOptionalNumber(vitC);
    const ironNum = parseOptionalNumber(iron);
    const calciumNum = parseOptionalNumber(calcium);

    if (kcalNum === null || Number.isNaN(kcalNum)) {
      setError('Vnesi veljavno število kalorij na 100 g (0 ali več).');
      return;
    }
    if (
      Number.isNaN(proteinNum) ||
      Number.isNaN(carbsNum) ||
      Number.isNaN(fatNum) ||
      Number.isNaN(vitCNum ?? 0) ||
      Number.isNaN(ironNum ?? 0) ||
      Number.isNaN(calciumNum ?? 0)
    ) {
      setError('Vse hranilne vrednosti morajo biti nenegativna števila.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        naziv: trimmedName,
        znamka: znamka.trim() || null,
        crtna_koda: crtnaKoda.trim() || null,
        external_id: null,
        kcal_100g: kcalNum,
        beljakovine_100g: proteinNum,
        oh_100g: carbsNum,
        mascobe_100g: fatNum,
        vitamin_c_100g: vitCNum,
        zelezo_100g: ironNum,
        kalcij_100g: calciumNum,
        vir: 'rocno',
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Napaka pri shranjevanju živila.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {error ? (
        <View style={styles.errorBox} testID="manual-food-error">
          <Ionicons name="alert-circle" size={16} color={Theme.colors.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Osnovni podatki</Text>

        <Text style={styles.label}>Naziv živila *</Text>
        <TextInput
          style={styles.input}
          value={naziv}
          onChangeText={setNaziv}
          placeholder="npr. Skyr natur"
          placeholderTextColor={Theme.colors.textMuted}
          testID="input-food-name"
        />

        <Text style={styles.label}>Znamka (opcijsko)</Text>
        <TextInput
          style={styles.input}
          value={znamka}
          onChangeText={setZnamka}
          placeholder="npr. Ljubljanske mlekarne"
          placeholderTextColor={Theme.colors.textMuted}
          testID="input-food-brand"
        />

        <Text style={styles.label}>Črtna koda (opcijsko)</Text>
        <TextInput
          style={styles.input}
          value={crtnaKoda}
          onChangeText={setCrtnaKoda}
          keyboardType="number-pad"
          placeholder="npr. 3838800000000"
          placeholderTextColor={Theme.colors.textMuted}
          testID="input-food-barcode"
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Hranilne vrednosti na 100 g</Text>

        <View style={styles.grid}>
          <View style={styles.gridCell}>
            <Text style={styles.label}>Kalorije (kcal) *</Text>
            <TextInput
              style={styles.input}
              value={kcal}
              onChangeText={setKcal}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={Theme.colors.textMuted}
              testID="input-food-kcal"
            />
          </View>
          <View style={styles.gridCell}>
            <Text style={styles.label}>Beljakovine (g)</Text>
            <TextInput
              style={styles.input}
              value={protein}
              onChangeText={setProtein}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={Theme.colors.textMuted}
              testID="input-food-protein"
            />
          </View>
          <View style={styles.gridCell}>
            <Text style={styles.label}>Ogljikovi hidrati (g)</Text>
            <TextInput
              style={styles.input}
              value={carbs}
              onChangeText={setCarbs}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={Theme.colors.textMuted}
              testID="input-food-carbs"
            />
          </View>
          <View style={styles.gridCell}>
            <Text style={styles.label}>Maščobe (g)</Text>
            <TextInput
              style={styles.input}
              value={fat}
              onChangeText={setFat}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={Theme.colors.textMuted}
              testID="input-food-fat"
            />
          </View>
        </View>

        <Pressable style={styles.microToggle} onPress={() => setShowMicros((prev) => !prev)}>
          <Text style={styles.microToggleText}>Mikrohranila na 100 g (opcijsko)</Text>
          <Ionicons
            name={showMicros ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={Theme.colors.textSecondary}
          />
        </Pressable>

        {showMicros && (
          <View style={styles.grid}>
            <View style={styles.gridCell}>
              <Text style={styles.label}>Vitamin C (mg)</Text>
              <TextInput
                style={styles.input}
                value={vitC}
                onChangeText={setVitC}
                keyboardType="decimal-pad"
                placeholder="prazno"
                placeholderTextColor={Theme.colors.textMuted}
              />
            </View>
            <View style={styles.gridCell}>
              <Text style={styles.label}>Železo (mg)</Text>
              <TextInput
                style={styles.input}
                value={iron}
                onChangeText={setIron}
                keyboardType="decimal-pad"
                placeholder="prazno"
                placeholderTextColor={Theme.colors.textMuted}
              />
            </View>
            <View style={styles.gridCell}>
              <Text style={styles.label}>Kalcij (mg)</Text>
              <TextInput
                style={styles.input}
                value={calcium}
                onChangeText={setCalcium}
                keyboardType="decimal-pad"
                placeholder="prazno"
                placeholderTextColor={Theme.colors.textMuted}
              />
            </View>
          </View>
        )}
      </View>

      <Pressable
        style={[styles.saveBtn, submitting && styles.saveBtnDisabled]}
        onPress={handleSave}
        disabled={submitting}
        testID="submit-manual-food"
      >
        <Text style={styles.saveBtnText}>{submitting ? 'Shranjujem...' : submitLabel}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Theme.spacing.md,
    paddingBottom: Theme.spacing.xl * 2,
    gap: Theme.spacing.md,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: Theme.radius.md,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: Theme.colors.error,
    fontWeight: '500',
  },
  card: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: Theme.spacing.md,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
    marginTop: 10,
    marginBottom: 4,
  },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: Theme.colors.borderStrong,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 12,
    backgroundColor: Theme.colors.background,
    color: Theme.colors.textPrimary,
    fontSize: 15,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  gridCell: {
    width: '48%',
  },
  microToggle: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  microToggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.primaryDark,
  },
  saveBtn: {
    height: 52,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: Theme.colors.textOnPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
});
