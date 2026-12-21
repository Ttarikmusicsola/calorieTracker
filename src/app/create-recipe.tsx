import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { searchLocalFoods } from '@/db/foodRepo';
import { createRecipe } from '@/db/recipeRepo';
import { getDefaultUser } from '@/db/userRepo';
import { calculateMacrosForGrams } from '@/services/nutritionCalc';
import { Theme } from '@/theme/theme';
import { FoodItem } from '@/types/models';

interface DraftIngredient {
  food: FoodItem;
  grams: number;
}

export default function CreateRecipeScreen() {
  const router = useRouter();
  const [naziv, setNaziv] = useState('');
  const [porcije, setPorcije] = useState('1');
  const [opis, setOpis] = useState('');
  const [availableFoods, setAvailableFoods] = useState<FoodItem[]>([]);
  const [selected, setSelected] = useState<DraftIngredient[]>([]);
  const [gramsDraft, setGramsDraft] = useState('100');

  useEffect(() => {
    searchLocalFoods('', 50).then(setAvailableFoods);
  }, []);

  const addIngredient = (food: FoodItem) => {
    const g = Number(gramsDraft.replace(',', '.'));
    const safeG = Number.isFinite(g) && g > 0 ? g : 100;
    setSelected((prev) => {
      const existing = prev.find((i) => i.food.id === food.id);
      if (existing) {
        return prev.map((i) => (i.food.id === food.id ? { ...i, grams: i.grams + safeG } : i));
      }
      return [...prev, { food, grams: safeG }];
    });
  };

  const removeIngredient = (foodId: number) => {
    setSelected((prev) => prev.filter((i) => i.food.id !== foodId));
  };

  const totalKcal = selected.reduce(
    (sum, item) => sum + calculateMacrosForGrams(item.food, item.grams).kcal,
    0
  );
  const portionCount = Math.max(0.5, Number(porcije.replace(',', '.')) || 1);

  const handleSave = async () => {
    if (!naziv.trim()) {
      Alert.alert('Manjka naziv', 'Vnesi ime recepta.');
      return;
    }
    if (selected.length === 0) {
      Alert.alert('Dodaj sestavine', 'Recept mora imeti vsaj eno sestavino.');
      return;
    }
    const user = await getDefaultUser();
    await createRecipe(
      user.id,
      naziv,
      portionCount,
      opis,
      selected.map((s) => ({ zivilo_id: s.food.id, kolicina_g: s.grams }))
    );
    router.back();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Podatki recepta</Text>
        <Text style={styles.label}>Naziv recepta *</Text>
        <TextInput
          style={styles.input}
          value={naziv}
          onChangeText={setNaziv}
          placeholder="npr. Proteinski smoothie"
          placeholderTextColor={Theme.colors.textMuted}
        />

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Število porcij</Text>
            <TextInput
              style={styles.input}
              value={porcije}
              onChangeText={setPorcije}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Privzeti grami ob kliku</Text>
            <TextInput
              style={styles.input}
              value={gramsDraft}
              onChangeText={setGramsDraft}
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        <Text style={styles.label}>Kratek opis (opcijsko)</Text>
        <TextInput
          style={styles.input}
          value={opis}
          onChangeText={setOpis}
          placeholder="npr. Po treningu"
          placeholderTextColor={Theme.colors.textMuted}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          Izbrane sestavine ({Math.round(totalKcal / portionCount)} kcal / porcijo)
        </Text>
        {selected.length === 0 ? (
          <Text style={styles.mutedText}>Tapni živilo spodaj, da ga dodaš v recept.</Text>
        ) : (
          selected.map((item) => (
            <View key={item.food.id} style={styles.selectedRow}>
              <Text style={styles.selectedName}>
                {item.food.naziv} ({item.grams} g)
              </Text>
              <Pressable onPress={() => removeIngredient(item.food.id)} hitSlop={8}>
                <Ionicons name="close-circle" size={20} color={Theme.colors.error} />
              </Pressable>
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Dodaj iz lokalnih živil</Text>
        {availableFoods.map((food) => (
          <Pressable key={food.id} style={styles.pickRow} onPress={() => addIngredient(food)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.pickTitle}>{food.naziv}</Text>
              <Text style={styles.mutedText}>{food.kcal_100g} kcal / 100g</Text>
            </View>
            <Ionicons name="add-circle-outline" size={22} color={Theme.colors.primaryDark} />
          </Pressable>
        ))}
      </View>

      <Pressable style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveBtnText}>Shrani recept</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  content: {
    padding: Theme.spacing.md,
    gap: Theme.spacing.md,
    paddingBottom: 40,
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
    marginTop: 8,
    marginBottom: 4,
  },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: Theme.colors.borderStrong,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 12,
    backgroundColor: Theme.colors.background,
    color: Theme.colors.textPrimary,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  mutedText: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
  },
  selectedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Theme.colors.border,
  },
  selectedName: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.textPrimary,
  },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Theme.colors.border,
  },
  pickTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.textPrimary,
  },
  saveBtn: {
    height: 50,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: Theme.colors.textOnPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
});
