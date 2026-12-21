import { parseOpenFoodFactsProduct } from '@/api/openFoodFacts';

describe('parseOpenFoodFactsProduct (Open Food Facts normalizacija)', () => {
  it('pravilno parsa popoln izdelek in pretvori mikrohranila iz g v mg', () => {
    const result = parseOpenFoodFactsProduct('3838800001234', {
      status: 1,
      product: {
        product_name: 'Skyr natur',
        brands: 'Mlekarna, Druga',
        nutriments: {
          'energy-kcal_100g': 63,
          proteins_100g: 11,
          carbohydrates_100g: 4,
          fat_100g: 0.2,
          calcium_100g: 0.12,
          calcium_unit: 'g',
        },
      },
    });

    expect(result).not.toBeNull();
    expect(result?.food.naziv).toBe('Skyr natur');
    expect(result?.food.znamka).toBe('Mlekarna');
    expect(result?.food.kcal_100g).toBe(63);
    expect(result?.food.beljakovine_100g).toBe(11);
    expect(result?.food.kalcij_100g).toBe(120);
    expect(result?.missingFields).toEqual([]);
  });

  it('robni primer 1: ne zameša kJ in kcal – pretvori energy-kj_100g v kcal', () => {
    const result = parseOpenFoodFactsProduct('3838800002222', {
      status: 1,
      product: {
        product_name: 'Jogurt samo v kJ',
        nutriments: {
          'energy-kj_100g': 418.4,
          proteins_100g: 5,
          carbohydrates_100g: 10,
          fat_100g: 3,
        },
      },
    });

    expect(result?.food.kcal_100g).toBe(100);
    expect(result?.missingFields).toEqual([]);
  });

  it('robni primer 2: manjkajoča mikrohranila in delni makri ne sesujejo aplikacije', () => {
    const result = parseOpenFoodFactsProduct('3838800003333', {
      status: 1,
      product: {
        product_name: 'Nepopoln izdelek',
        nutriments: {
          'energy-kcal_100g': 250,
          proteins_100g: 8,
        },
      },
    });

    expect(result?.food.kcal_100g).toBe(250);
    expect(result?.food.oh_100g).toBe(0);
    expect(result?.food.mascobe_100g).toBe(0);
    expect(result?.food.vitamin_c_100g).toBeNull();
    expect(result?.missingFields).toEqual(['OH', 'maščobe']);
  });

  it('robni primer 3: popolnoma prazen nutriments objekt vrne 0 in zabeleži manjkajoča polja', () => {
    const result = parseOpenFoodFactsProduct('3838800004444', {
      status: 1,
      product: {
        nutriments: {},
      },
    });

    expect(result?.food.naziv).toBe('Izdelek 3838800004444');
    expect(result?.food.kcal_100g).toBe(0);
    expect(result?.missingFields).toEqual(['naziv', 'kalorije', 'beljakovine', 'OH', 'maščobe']);
  });

  it('robni primer 4: črtne kode ni v API-ju (status 0) vrne null', () => {
    const result = parseOpenFoodFactsProduct('0000000000000', { status: 0 });
    expect(result).toBeNull();
  });
});
