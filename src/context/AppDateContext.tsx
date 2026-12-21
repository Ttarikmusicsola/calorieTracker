import React, { createContext, useContext, useState } from 'react';
import { formatDateISO } from '@/services/nutritionCalc';
import { MealType } from '@/types/models';

interface AppContextValue {
  selectedDate: string;
  setSelectedDate: (dateISO: string) => void;
  activeMeal: MealType;
  setActiveMeal: (meal: MealType) => void;
  dataVersion: number;
  notifyDataChanged: () => void;
}

const AppDateContext = createContext<AppContextValue | null>(null);

export function AppDateProvider({ children }: { children: React.ReactNode }) {
  const [selectedDate, setSelectedDate] = useState<string>(formatDateISO());
  const [activeMeal, setActiveMeal] = useState<MealType>('kosilo');
  const [dataVersion, setDataVersion] = useState<number>(0);

  const notifyDataChanged = () => setDataVersion((v) => v + 1);

  return (
    <AppDateContext.Provider
      value={{
        selectedDate,
        setSelectedDate,
        activeMeal,
        setActiveMeal,
        dataVersion,
        notifyDataChanged,
      }}
    >
      {children}
    </AppDateContext.Provider>
  );
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppDateContext);
  if (!ctx) {
    throw new Error('useAppContext mora biti uporabljen znotraj AppDateProvider.');
  }
  return ctx;
}
