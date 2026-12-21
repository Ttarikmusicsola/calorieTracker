import React, { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AddToDiaryModal } from '@/components/AddToDiaryModal';
import { MacroSummaryRow } from '@/components/MacroSummaryRow';
import { MealSectionCard } from '@/components/MealSectionCard';
import { useAppContext } from '@/context/AppDateContext';
import { deleteDiaryEntry, getDiaryEntriesForDate, updateDiaryEntry } from '@/db/diaryRepo';
import { getFoodById } from '@/db/foodRepo';
import { getGoalsForDate } from '@/db/goalsRepo';
import { getDefaultUser } from '@/db/userRepo';
import {
  calculateDailyTotals,
  formatDateISO,
  formatDateSlovenian,
  shiftDateISO,
} from '@/services/nutritionCalc';
import { Theme } from '@/theme/theme';
import { DailyGoals, DiaryEntryWithFood, FoodItem, MEAL_ORDER, MealType } from '@/types/models';

export default function DayOverviewScreen() {
  const router = useRouter();
  const { selectedDate, setSelectedDate, setActiveMeal, dataVersion, notifyDataChanged } =
    useAppContext();

  const [entries, setEntries] = useState<DiaryEntryWithFood[]>([]);
  const [goals, setGoals] = useState<DailyGoals | null>(null);
  const [userName, setUserName] = useState<string>('Luka');
  const [refreshing, setRefreshing] = useState(false);

  const [editingEntry, setEditingEntry] = useState<DiaryEntryWithFood | null>(null);
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);

  const todayISO = formatDateISO();

  const loadDay = useCallback(async () => {
    void dataVersion;
    try {
      const user = await getDefaultUser();
      setUserName(user.ime);
      const [dayEntries, dayGoals] = await Promise.all([
        getDiaryEntriesForDate(user.id, selectedDate),
        getGoalsForDate(user.id, selectedDate),
      ]);
      setEntries(dayEntries);
      setGoals(dayGoals);
    } catch (err) {
      console.error('Napaka pri nalaganju dneva:', err);
    }
  }, [selectedDate, dataVersion]);

  useFocusEffect(
    useCallback(() => {
      loadDay();
    }, [loadDay])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDay();
    setRefreshing(false);
  };

  const totals = useMemo(() => calculateDailyTotals(entries), [entries]);

  const entriesByMeal = useMemo(() => {
    const map: Record<MealType, DiaryEntryWithFood[]> = {
      zajtrk: [],
      kosilo: [],
      vecerja: [],
      malica: [],
    };
    for (const entry of entries) {
      map[entry.obrok].push(entry);
    }
    return map;
  }, [entries]);

  const handleAddMealPress = (meal: MealType) => {
    setActiveMeal(meal);
    router.push('/(tabs)/foods');
  };

  const handleEditEntry = async (entry: DiaryEntryWithFood) => {
    const food = await getFoodById(entry.zivilo_id);
    if (!food) return;
    setEditingFood(food);
    setEditingEntry(entry);
  };

  const handleConfirmEdit = async (meal: MealType, grams: number) => {
    if (!editingEntry || !editingFood) return;
    await updateDiaryEntry(editingEntry.id, editingFood, meal, grams);
    notifyDataChanged();
    await loadDay();
  };

  const handleDeleteEntry = (entry: DiaryEntryWithFood) => {
    Alert.alert('Izbriši vnos', `Ali želiš odstraniti "${entry.zivilo_naziv}" iz dnevnika?`, [
      { text: 'Prekliči', style: 'cancel' },
      {
        text: 'Izbriši',
        style: 'destructive',
        onPress: async () => {
          await deleteDiaryEntry(entry.id);
          notifyDataChanged();
          await loadDay();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.greeting}>Živjo, {userName}</Text>
          <Text style={styles.brandSub}>calorieTracker</Text>
        </View>
        {selectedDate !== todayISO ? (
          <Pressable
            style={styles.todayBtn}
            onPress={() => setSelectedDate(todayISO)}
            testID="jump-today-btn"
          >
            <Text style={styles.todayBtnText}>Nazaj na danes</Text>
          </Pressable>
        ) : (
          <Pressable
            style={styles.quickManualBtn}
            onPress={() => router.push('/manual-food')}
            testID="quick-manual-btn"
          >
            <Ionicons name="add-circle-outline" size={18} color={Theme.colors.primaryDark} />
            <Text style={styles.quickManualText}>Ročno</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.dateBar}>
        <Pressable
          style={styles.dateArrow}
          onPress={() => setSelectedDate(shiftDateISO(selectedDate, -1))}
          accessibilityLabel="Prejšnji dan"
          testID="prev-day-btn"
        >
          <Ionicons name="chevron-back" size={20} color={Theme.colors.textPrimary} />
        </Pressable>

        <View style={styles.dateLabelWrap}>
          <Ionicons name="calendar-outline" size={16} color={Theme.colors.primaryDark} />
          <Text style={styles.dateLabel} testID="current-date-label">
            {formatDateSlovenian(selectedDate, todayISO)}
          </Text>
        </View>

        <Pressable
          style={styles.dateArrow}
          onPress={() => setSelectedDate(shiftDateISO(selectedDate, 1))}
          accessibilityLabel="Naslednji dan"
          testID="next-day-btn"
        >
          <Ionicons name="chevron-forward" size={20} color={Theme.colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Theme.colors.primary}
          />
        }
      >
        {goals && <MacroSummaryRow totals={totals} goals={goals} />}

        {MEAL_ORDER.map((meal) => (
          <MealSectionCard
            key={meal}
            meal={meal}
            entries={entriesByMeal[meal]}
            totalKcal={totals.byMeal[meal].kcal}
            onAddPress={handleAddMealPress}
            onEditEntry={handleEditEntry}
            onDeleteEntry={handleDeleteEntry}
          />
        ))}
      </ScrollView>

      <AddToDiaryModal
        visible={Boolean(editingEntry && editingFood)}
        food={editingFood}
        initialMeal={editingEntry?.obrok ?? 'kosilo'}
        initialGrams={editingEntry?.kolicina_g ?? 100}
        submitLabel="Shrani spremembe"
        onClose={() => {
          setEditingEntry(null);
          setEditingFood(null);
        }}
        onConfirm={handleConfirmEdit}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Theme.spacing.md,
    paddingTop: Theme.spacing.sm,
    paddingBottom: Theme.spacing.xs,
  },
  greeting: {
    fontSize: 20,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  brandSub: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.primaryDark,
  },
  todayBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Theme.colors.primary,
  },
  todayBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.primaryDark,
  },
  quickManualBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  quickManualText: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.primaryDark,
  },
  dateBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: Theme.spacing.md,
    marginVertical: Theme.spacing.sm,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    paddingHorizontal: 6,
    height: 44,
  },
  dateArrow: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Theme.radius.sm,
  },
  dateLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  scrollContent: {
    paddingHorizontal: Theme.spacing.md,
    paddingBottom: 32,
  },
});
