import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ManualFoodForm } from '@/components/ManualFoodForm';

describe('ManualFoodForm komponenta', () => {
  it('prikaže napako pri praznem nazivu in uspešno odda veljavno živilo', async () => {
    const onSubmit = jest.fn();
    const { getByTestId, getByText } = await render(
      <ManualFoodForm initialBarcode="3838800001234" onSubmit={onSubmit} />
    );

    // Prazna oddaja mora sprožiti validacijsko napako
    await fireEvent.press(getByTestId('submit-manual-food'));
    expect(getByText('Vnesi naziv živila.')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();

    // Izpolni obrazec
    await fireEvent.changeText(getByTestId('input-food-name'), 'Proteinska ploščica');
    await fireEvent.changeText(getByTestId('input-food-kcal'), '350');
    await fireEvent.changeText(getByTestId('input-food-protein'), '32');
    await fireEvent.changeText(getByTestId('input-food-carbs'), '28');
    await fireEvent.changeText(getByTestId('input-food-fat'), '11');

    await fireEvent.press(getByTestId('submit-manual-food'));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        naziv: 'Proteinska ploščica',
        crtna_koda: '3838800001234',
        kcal_100g: 350,
        beljakovine_100g: 32,
        oh_100g: 28,
        mascobe_100g: 11,
        vir: 'rocno',
      })
    );
  });
});
