import { parseUsdaFoodItem } from '@/api/usda';

describe('parseUsdaFoodItem', () => {
  it('pravilno preslika kalorije, makre in mikrohranila iz USDA odgovora', () => {
    const parsed = parseUsdaFoodItem({
      fdcId: 171477,
      description: 'Chicken, broilers or fryers, breast, raw',
      foodNutrients: [
        { nutrientId: 1008, value: 120 },
        { nutrientId: 1003, value: 22.5 },
        { nutrientId: 1005, value: 0 },
        { nutrientId: 1004, value: 2.62 },
        { nutrientId: 1162, value: 0 },
        { nutrientId: 1089, value: 0.72 },
        { nutrientId: 1087, value: 5 },
      ],
    });

    expect(parsed.external_id).toBe('usda:171477');
    expect(parsed.vir).toBe('usda');
    expect(parsed.kcal_100g).toBe(120);
    expect(parsed.beljakovine_100g).toBe(22.5);
    expect(parsed.mascobe_100g).toBe(2.6);
    expect(parsed.zelezo_100g).toBe(0.7);
    expect(parsed.kalcij_100g).toBe(5);
  });

  it('varno obravnava USDA zapis brez mikrohranil', () => {
    const parsed = parseUsdaFoodItem({
      fdcId: 999,
      description: 'Apple',
      foodNutrients: [{ nutrientId: 1008, value: 52 }],
    });

    expect(parsed.kcal_100g).toBe(52);
    expect(parsed.vitamin_c_100g).toBeNull();
    expect(parsed.zelezo_100g).toBeNull();
    expect(parsed.kalcij_100g).toBeNull();
  });
});
