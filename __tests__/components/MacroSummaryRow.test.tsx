import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { MacroSummaryRow } from '@/components/MacroSummaryRow';
import { DailyGoals, DailyTotals } from '@/types/models';

const goals: DailyGoals = {
  id: 1,
  uporabnik_id: 1,
  datum: '2026-12-21',
  ciljne_kcal: 2400,
  ciljne_b: 160,
  ciljni_oh: 260,
  ciljne_m: 75,
  ciljni_vit_c: 90,
  ciljno_zelezo: 8,
  ciljni_kalcij: 1000,
};

const totals: DailyTotals = {
  kcal: 1420,
  beljakovine: 112,
  oh: 145,
  mascobe: 42,
  vitamin_c: 45,
  zelezo: 4.8,
  kalcij: 600,
  missingMicroCount: 1,
  byMeal: {
    zajtrk: { kcal: 520, beljakovine: 35, oh: 60, mascobe: 14 },
    kosilo: { kcal: 680, beljakovine: 55, oh: 70, mascobe: 18 },
    vecerja: { kcal: 0, beljakovine: 0, oh: 0, mascobe: 0 },
    malica: { kcal: 220, beljakovine: 22, oh: 15, mascobe: 10 },
  },
};

describe('MacroSummaryRow komponenta', () => {
  it('prikaže vse 4 krožne grafe in preostanek kalorij', async () => {
    const { getByText, getByTestId, queryByTestId } = await render(
      <MacroSummaryRow totals={totals} goals={goals} />
    );

    expect(getByText('Dnevni napredek')).toBeTruthy();
    expect(getByText('Še 980 kcal')).toBeTruthy();
    expect(getByTestId('ring-calories')).toBeTruthy();
    expect(getByTestId('ring-protein')).toBeTruthy();
    expect(getByTestId('ring-carbs')).toBeTruthy();
    expect(getByTestId('ring-fat')).toBeTruthy();
    expect(queryByTestId('micronutrients-panel')).toBeNull();

    // Razširitev mikrohranil (Dodatek D)
    await fireEvent.press(getByTestId('toggle-micronutrients'));
    expect(getByTestId('micronutrients-panel')).toBeTruthy();
    expect(getByText('Vitamin C')).toBeTruthy();
  });
});
