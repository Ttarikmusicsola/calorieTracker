import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AddToDiaryModal } from '@/components/AddToDiaryModal';
import { useAppContext } from '@/context/AppDateContext';
import { addDiaryEntry } from '@/db/diaryRepo';
import { searchLocalFoods } from '@/db/foodRepo';
import { addRecipeToDiary, deleteRecipe, listRecipes } from '@/db/recipeRepo';
import { getDefaultUser } from '@/db/userRepo';
import { cacheUsdaFoodSelection, searchUsdaBasicFoods } from '@/services/foodLookupService';
import { calculateMacrosForGrams } from '@/services/nutritionCalc';
import { Theme } from '@/theme/theme';
import { FoodItem, MEAL_LABELS, MealType, NewFoodInput, Recipe } from '@/types/models';

type Segment = 'local' | 'usda' | 'recipes';

export default function FoodsScreen() {
  const router = useRouter();
  const { selectedDate, activeMeal, setActiveMeal, notifyDataChanged } = useAppContext();

  const [segment, setSegment] = useState<Segment>('local');
  const [query, setQuery] = useState('');

  const [localFoods, setLocalFoods] = useState<FoodItem[]>([]);
  const [usdaResults, setUsdaResults] = useState<NewFoodInput[]>([]);
  const [usdaLoading, setUsdaLoading] = useState(false);
  const [usdaError, setUsdaError] = useState<string | null>(null);

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);

  const loadLocal = useCallback(async (q: string) => {
    const items = await searchLocalFoods(q);
    setLocalFoods(items);
  }, []);

  const loadRecipes = useCallback(async () => {
    const user = await getDefaultUser();
    const list = await listRecipes(user.id);
    setRecipes(list);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadLocal(query);
      loadRecipes();
    }, [loadLocal, loadRecipes, query])
  );

  useEffect(() => {
    if (segment !== 'local') return;
    let active = true;
    searchLocalFoods(query).then((items) => {
      if (active) setLocalFoods(items);
    });
    return () => {
      active = false;
    };
  }, [query, segment]);

  const handleUsdaSearch = async () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setUsdaLoading(true);
    setUsdaError(null);
    try {
      const results = await searchUsdaBasicFoods(trimmed);
      setUsdaResults(results);
      if (results.length === 0) {
        setUsdaError(
          'USDA nima zadetkov za to iskanje. Poskusi angleški izraz (npr. chicken, banana).'
        );
      }
    } catch (err: unknown) {
      setUsdaError(
        err instanceof Error
          ? err.message
          : 'Iskanje prek USDA ni uspelo. Preveri internetno povezavo ali uporabi ročni vnos.'
      );
    } finally {
      setUsdaLoading(false);
    }
  };

  const handleSelectUsdaItem = async (item: NewFoodInput) => {
    const cached = await cacheUsdaFoodSelection(item);
    setSelectedFood(cached);
    loadLocal(query);
  };

  const handleConfirmAddFood = async (meal: MealType, grams: number) => {
    if (!selectedFood) return;
    const user = await getDefaultUser();
    await addDiaryEntry(user.id, selectedFood, selectedDate, meal, grams);
    setActiveMeal(meal);
    notifyDataChanged();
    router.navigate('/(tabs)');
  };

  const handleAddRecipe = async (recipe: Recipe) => {
    const user = await getDefaultUser();
    await addRecipeToDiary(user.id, recipe, 1, selectedDate, activeMeal);
    notifyDataChanged();
    Alert.alert(
      'Recept dodan',
      `1 porcija recepta "${recipe.naziv}" je dodana v ${MEAL_LABELS[activeMeal]}.`
    );
    router.navigate('/(tabs)');
  };

  const handleDeleteRecipe = (recipe: Recipe) => {
    Alert.alert('Izbriši recept', `Ali želiš izbrisati recept "${recipe.naziv}"?`, [
      { text: 'Prekliči', style: 'cancel' },
      {
        text: 'Izbriši',
        style: 'destructive',
        onPress: async () => {
          await deleteRecipe(recipe.id);
          loadRecipes();
        },
      },
    ]);
  };

  const getRecipePerPortionKcal = (
    recipe: Recipe
  ): { kcal: number; b: number; oh: number; m: number } => {
    let kcal = 0;
    let b = 0;
    let oh = 0;
    let m = 0;
    for (const ing of recipe.sestavine) {
      if (!ing.zivilo) continue;
      const calc = calculateMacrosForGrams(ing.zivilo, ing.kolicina_g);
      kcal += calc.kcal;
      b += calc.beljakovine;
      oh += calc.oh;
      m += calc.mascobe;
    }
    const p = Math.max(0.5, recipe.stevilo_porcij);
    return {
      kcal: Math.round(kcal / p),
      b: Math.round((b / p) * 10) / 10,
      oh: Math.round((oh / p) * 10) / 10,
      m: Math.round((m / p) * 10) / 10,
    };
  };

  return (
    <View style={styles.container}>
      <View style={styles.topControls}>
        <View style={styles.segments}>
          {(
            [
              { id: 'local', label: 'Moja živila' },
              { id: 'usda', label: 'USDA baza' },
              { id: 'recipes', label: 'Recepti' },
            ] as const
          ).map((tab) => {
            const active = segment === tab.id;
            return (
              <Pressable
                key={tab.id}
                style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                onPress={() => setSegment(tab.id)}
              >
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {segment !== 'recipes' && (
          <View style={styles.searchRow}>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={18} color={Theme.colors.textMuted} />
              <TextInput
                style={styles.searchInput}
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={segment === 'usda' ? handleUsdaSearch : undefined}
                returnKeyType="search"
                placeholder={
                  segment === 'local'
                    ? 'Išči lokalno (ime, znamka, koda)...'
                    : 'Išči USDA osnovna živila (npr. chicken breast)...'
                }
                placeholderTextColor={Theme.colors.textMuted}
              />
              {query.length > 0 && (
                <Pressable onPress={() => setQuery('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color={Theme.colors.textMuted} />
                </Pressable>
              )}
            </View>

            {segment === 'usda' && (
              <Pressable style={styles.searchActionBtn} onPress={handleUsdaSearch}>
                <Text style={styles.searchActionText}>Išči</Text>
              </Pressable>
            )}
          </View>
        )}

        <View style={styles.actionStrip}>
          <Pressable
            style={styles.secondaryBtn}
            onPress={() => router.push(segment === 'recipes' ? '/create-recipe' : '/manual-food')}
          >
            <Ionicons name="add" size={18} color={Theme.colors.primaryDark} />
            <Text style={styles.secondaryBtnText}>
              {segment === 'recipes' ? 'Nov recept' : 'Novo ročno živilo'}
            </Text>
          </Pressable>

          <Pressable style={styles.scanChip} onPress={() => router.push('/scanner')}>
            <Ionicons name="barcode-outline" size={18} color={Theme.colors.textOnPrimary} />
            <Text style={styles.scanChipText}>Skeniraj</Text>
          </Pressable>
        </View>
      </View>

      {segment === 'local' && (
        <FlatList
          data={localFoods}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>Ni najdenih lokalnih živil</Text>
              <Text style={styles.emptySub}>
                Poskeniraj črtno kodo, preišči USDA ali dodaj živilo ročno.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable style={styles.foodCard} onPress={() => setSelectedFood(item)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.foodTitle}>{item.naziv}</Text>
                <Text style={styles.foodMeta}>
                  {item.znamka ? `${item.znamka} · ` : ''}
                  {item.kcal_100g} kcal · B {item.beljakovine_100g}g · OH {item.oh_100g}g · M{' '}
                  {item.mascobe_100g}g
                </Text>
              </View>
              <View style={styles.sourceBadge}>
                <Text style={styles.sourceBadgeText}>
                  {item.vir === 'open_food_facts' ? 'OFF' : item.vir === 'usda' ? 'USDA' : 'Ročno'}
                </Text>
              </View>
            </Pressable>
          )}
        />
      )}

      {segment === 'usda' && (
        <View style={{ flex: 1 }}>
          {usdaLoading ? (
            <View style={styles.emptyBox}>
              <ActivityIndicator size="large" color={Theme.colors.primary} />
              <Text style={styles.emptySub}>Iščem v USDA FoodData Central...</Text>
            </View>
          ) : usdaError ? (
            <View style={styles.emptyBox}>
              <Text style={styles.errorText}>{usdaError}</Text>
              <Pressable style={styles.secondaryBtn} onPress={() => router.push('/manual-food')}>
                <Text style={styles.secondaryBtnText}>Odpri ročni vnos</Text>
              </Pressable>
            </View>
          ) : (
            <FlatList
              data={usdaResults}
              keyExtractor={(item, idx) => item.external_id ?? String(idx)}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyTitle}>USDA osnovna živila</Text>
                  <Text style={styles.emptySub}>
                    Vpiši osnovno živilo (npr. &quot;chicken breast&quot;, &quot;apple&quot;,
                    &quot;oats&quot;) in klikni Išči. Ob izbiri se živilo shrani v lokalno bazo.
                  </Text>
                </View>
              }
              renderItem={({ item }) => (
                <Pressable style={styles.foodCard} onPress={() => handleSelectUsdaItem(item)}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.foodTitle}>{item.naziv}</Text>
                    <Text style={styles.foodMeta}>
                      {item.kcal_100g} kcal · B {item.beljakovine_100g}g · OH {item.oh_100g}g · M{' '}
                      {item.mascobe_100g}g
                    </Text>
                    <Text style={styles.microMeta}>
                      Vit C: {item.vitamin_c_100g ?? '–'} mg · Fe: {item.zelezo_100g ?? '–'} mg ·
                      Ca: {item.kalcij_100g ?? '–'} mg
                    </Text>
                  </View>
                  <Ionicons name="add-circle" size={26} color={Theme.colors.primary} />
                </Pressable>
              )}
            />
          )}
        </View>
      )}

      {segment === 'recipes' && (
        <FlatList
          data={recipes}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>Še nimaš receptov</Text>
              <Text style={styles.emptySub}>
                Sestavi pogoste obroke (npr. proteinski smoothie ali piščanec z rižem) in jih dodaj
                z enim dotikom.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const perPortion = getRecipePerPortionKcal(item);
            return (
              <View style={styles.recipeCard}>
                <View style={styles.recipeHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.foodTitle}>{item.naziv}</Text>
                    <Text style={styles.foodMeta}>
                      {item.stevilo_porcij} porcij · Na porcijo: {perPortion.kcal} kcal (B{' '}
                      {perPortion.b}g · OH {perPortion.oh}g · M {perPortion.m}g)
                    </Text>
                  </View>
                  <Pressable onPress={() => handleDeleteRecipe(item)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={18} color={Theme.colors.textMuted} />
                  </Pressable>
                </View>

                <Text style={styles.microMeta}>
                  Sestavine:{' '}
                  {item.sestavine
                    .map((s) => `${s.zivilo?.naziv ?? '?'} (${s.kolicina_g}g)`)
                    .join(', ')}
                </Text>

                <Pressable style={styles.recipeAddBtn} onPress={() => handleAddRecipe(item)}>
                  <Text style={styles.recipeAddBtnText}>
                    + Dodaj 1 porcijo v {MEAL_LABELS[activeMeal]}
                  </Text>
                </Pressable>
              </View>
            );
          }}
        />
      )}

      <AddToDiaryModal
        visible={Boolean(selectedFood)}
        food={selectedFood}
        initialMeal={activeMeal}
        onClose={() => setSelectedFood(null)}
        onConfirm={handleConfirmAddFood}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  topControls: {
    backgroundColor: Theme.colors.surface,
    paddingHorizontal: Theme.spacing.md,
    paddingBottom: Theme.spacing.md,
    paddingTop: Theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
    gap: 10,
  },
  segments: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.background,
    borderRadius: Theme.radius.md,
    padding: 3,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: Theme.radius.sm + 2,
  },
  segmentBtnActive: {
    backgroundColor: Theme.colors.surface,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  segmentTextActive: {
    color: Theme.colors.primaryDark,
    fontWeight: '700',
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.background,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.borderStrong,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: Theme.colors.textPrimary,
    fontSize: 14,
  },
  searchActionBtn: {
    backgroundColor: Theme.colors.primary,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  searchActionText: {
    color: Theme.colors.textOnPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
  actionStrip: {
    flexDirection: 'row',
    gap: 8,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.primaryDark,
  },
  scanChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    height: 40,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.primary,
  },
  scanChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.textOnPrimary,
  },
  listContent: {
    padding: Theme.spacing.md,
    gap: 10,
    paddingBottom: 32,
  },
  foodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 14,
  },
  foodTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  foodMeta: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },
  microMeta: {
    fontSize: 11,
    color: Theme.colors.textMuted,
    marginTop: 4,
  },
  sourceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surfaceSoft,
  },
  sourceBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.primaryDark,
  },
  recipeCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 14,
    gap: 8,
  },
  recipeHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  recipeAddBtn: {
    marginTop: 4,
    backgroundColor: Theme.colors.surfaceSoft,
    borderRadius: Theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.primary,
  },
  recipeAddBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.primaryDark,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Theme.spacing.xl,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  emptySub: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 13,
    color: Theme.colors.error,
    textAlign: 'center',
    marginBottom: 8,
  },
});
