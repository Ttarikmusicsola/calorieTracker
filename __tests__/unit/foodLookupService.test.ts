import { ApiError, fetchJsonWithRetry } from '@/api/httpClient';
import { lookupFoodByBarcode } from '@/services/foodLookupService';
import { FoodItem } from '@/types/models';

const sampleFood: FoodItem = {
  id: 1,
  crtna_koda: '3838800001234',
  external_id: null,
  naziv: 'Skyr natur',
  znamka: 'Mlekarna',
  kcal_100g: 63,
  beljakovine_100g: 11,
  oh_100g: 4,
  mascobe_100g: 0.2,
  vitamin_c_100g: null,
  zelezo_100g: null,
  kalcij_100g: 120,
  vir: 'open_food_facts',
  datum_shranjevanja: '2026-12-15T10:00:00Z',
};

describe('foodLookupService (30-dnevno predpomnjenje in napake)', () => {
  it('uporabi lokalni predpomnilnik brez klica API, če zapis ni starejši od 30 dni', async () => {
    const fetchMock = jest.fn();
    const res = await lookupFoodByBarcode('3838800001234', {
      getLocalByBarcode: async () => sampleFood,
      fetchFromOpenFoodFacts: fetchMock,
      now: () => new Date('2026-12-21T10:00:00Z'),
    });

    expect(res.status).toBe('found_local');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('kliče API in shrani v SQLite, če je lokalni zapis starejši od 30 dni', async () => {
    const saveMock = jest.fn(async (input) => ({ ...sampleFood, ...input, id: 2 }));
    const fetchMock = jest.fn(async () => ({
      food: { ...sampleFood, naziv: 'Osvežen Skyr' },
      missingFields: [],
    }));

    const res = await lookupFoodByBarcode('3838800001234', {
      getLocalByBarcode: async () => ({
        ...sampleFood,
        datum_shranjevanja: '2026-10-01T10:00:00Z',
      }),
      fetchFromOpenFoodFacts: fetchMock,
      saveToLocal: saveMock,
      now: () => new Date('2026-12-21T10:00:00Z'),
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(res.status).toBe('found_api');
  });

  it('vrne offline_error, ko ni interneta in izdelka ni v lokalni bazi', async () => {
    const res = await lookupFoodByBarcode('9999999999999', {
      getLocalByBarcode: async () => null,
      fetchFromOpenFoodFacts: async () => {
        throw new ApiError('network', 'Offline');
      },
    });

    expect(res.status).toBe('offline_error');
  });

  it('pri napaki strežnika 5xx enkrat poskusi znova (retry)', async () => {
    let calls = 0;
    const mockFetch = jest.fn(async () => {
      calls += 1;
      if (calls === 1) {
        return { ok: false, status: 503, json: async () => ({}) } as Response;
      }
      return { ok: true, status: 200, json: async () => ({ status: 1 }) } as Response;
    });

    const data = await fetchJsonWithRetry<{ status: number }>('https://example.test/api', {
      fetchImpl: mockFetch as unknown as typeof fetch,
      retryDelayMs: 1,
      maxServerRetries: 1,
    });

    expect(calls).toBe(2);
    expect(data.status).toBe(1);
  });
});
