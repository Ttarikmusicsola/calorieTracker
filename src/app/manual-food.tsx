import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AddToDiaryModal } from '@/components/AddToDiaryModal';
import { ManualFoodForm } from '@/components/ManualFoodForm';
import { useAppContext } from '@/context/AppDateContext';
import { addDiaryEntry } from '@/db/diaryRepo';
import { createManualFood } from '@/db/foodRepo';
import { getDefaultUser } from '@/db/userRepo';
import { Theme } from '@/theme/theme';
import { FoodItem, MealType, NewFoodInput } from '@/types/models';

export default function ManualFoodScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ barcode?: string }>();
  const { selectedDate, activeMeal, setActiveMeal, notifyDataChanged } = useAppContext();

  const [savedFood, setSavedFood] = useState<FoodItem | null>(null);

  const handleSaveFood = async (input: NewFoodInput) => {
    const created = await createManualFood(input);
    notifyDataChanged();
    setSavedFood(created);
  };

  const handleAddToDiary = async (meal: MealType, grams: number) => {
    if (!savedFood) return;
    const user = await getDefaultUser();
    await addDiaryEntry(user.id, savedFood, selectedDate, meal, grams);
    setActiveMeal(meal);
    notifyDataChanged();
    setSavedFood(null);
    router.replace('/(tabs)');
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Theme.colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={{ flex: 1 }}>
        <ManualFoodForm
          initialBarcode={typeof params.barcode === 'string' ? params.barcode : ''}
          onSubmit={handleSaveFood}
          submitLabel="Shrani živilo in dodaj v dnevnik"
        />

        <AddToDiaryModal
          visible={Boolean(savedFood)}
          food={savedFood}
          initialMeal={activeMeal}
          onClose={() => {
            setSavedFood(null);
            router.back();
          }}
          onConfirm={handleAddToDiary}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
