import {
  calculateDailyTotals,
  calculateMacrosForGrams,
  calculateProgressRatio,
  isCacheFresh,
} from '@/services/nutritionCalc';
import { DiaryEntryWithFood } from '@/types/models';

describe('nutritionCalc', () => {
  describe('calculateMacrosForGrams', () => {
    const oats = {
      kcal_100g: 379,
      beljakovine_100g: 13.2,
      oh_100g: 67.7,
      mascobe_100g: 6.5,
      vitamin_c_100g: 0,
      zelezo_100g: 4.3,
      kalcij_100g: 52,
    };

    it('natančno preračuna hranila za 100 g', () => {
      const res = calculateMacrosForGrams(oats, 100);
      expect(res.kcal).toBe(379);
      expect(res.beljakovine).toBe(13.2);
      expect(res.oh).toBe(67.7);
      expect(res.mascobe).toBe(6.5);
      expect(res.zelezo).toBe(4.3);
    });

    it('pravilno preračuna hranila za poljubno količino (npr. 80 g in 37 g)', () => {
      const res80 = calculateMacrosForGrams(oats, 80);
      expect(res80.kcal).toBe(303);
      expect(res80.beljakovine).toBe(10.6);
      expect(res80.oh).toBe(54.2);
      expect(res80.mascobe).toBe(5.2);

      const res37 = calculateMacrosForGrams(oats, 37);
      expect(res37.kcal).toBe(140);
      expect(res37.beljakovine).toBe(4.9);
    });

    it('varno obravnava 0 g, negativne grame in manjkajoča mikrohranila', () => {
      const resZero = calculateMacrosForGrams(
        { kcal_100g: 200, beljakovine_100g: 10, oh_100g: 20, mascobe_100g: 5 },
        -50
      );
      expect(resZero.kcal).toBe(0);
      expect(resZero.beljakovine).toBe(0);
      expect(resZero.vitamin_c).toBeNull();
      expect(resZero.zelezo).toBeNull();
    });
  });

  describe('calculateDailyTotals', () => {
    it('sešteje kalorije, makre, obroke in mikrohranila ter šteje manjkajoče mikre', () => {
      const entries: DiaryEntryWithFood[] = [
        {
          id: 1,
          uporabnik_id: 1,
          zivilo_id: 1,
          datum: '2026-12-21',
          obrok: 'zajtrk',
          kolicina_g: 100,
          izracunane_kcal: 380,
          izracunane_b: 13.2,
          izracunani_oh: 67.7,
          izracunane_m: 6.5,
          sync_status: 'pending',
          updated_at: '2026-12-21T08:00:00Z',
          zivilo_naziv: 'Ovseni kosmiči',
          zivilo_znamka: null,
          vitamin_c_100g: 0,
          zelezo_100g: 4.3,
          kalcij_100g: 52,
        },
        {
          id: 2,
          uporabnik_id: 1,
          zivilo_id: 2,
          datum: '2026-12-21',
          obrok: 'kosilo',
          kolicina_g: 200,
          izracunane_kcal: 240,
          izracunane_b: 45,
          izracunani_oh: 0,
          izracunane_m: 5.2,
          sync_status: 'pending',
          updated_at: '2026-12-21T13:00:00Z',
          zivilo_naziv: 'Piščančje prsi',
          zivilo_znamka: null,
          vitamin_c_100g: null,
          zelezo_100g: null,
          kalcij_100g: null,
        },
      ];

      const totals = calculateDailyTotals(entries);
      expect(totals.kcal).toBe(620);
      expect(totals.beljakovine).toBe(58.2);
      expect(totals.oh).toBe(67.7);
      expect(totals.mascobe).toBe(11.7);
      expect(totals.byMeal.zajtrk.kcal).toBe(380);
      expect(totals.byMeal.kosilo.kcal).toBe(240);
      expect(totals.byMeal.vecerja.kcal).toBe(0);
      expect(totals.zelezo).toBe(4.3);
      expect(totals.missingMicroCount).toBe(1);
    });
  });

  describe('calculateProgressRatio & isCacheFresh', () => {
    it('prepreči deljenje z 0 pri ciljnih vrednostih', () => {
      expect(calculateProgressRatio(500, 0)).toBe(0);
      expect(calculateProgressRatio(1200, 2400)).toBe(0.5);
    });

    it('pravilno preveri 30-dnevno starost predpomnilnika', () => {
      const now = new Date('2026-12-21T12:00:00Z');
      expect(isCacheFresh('2026-12-10T12:00:00Z', now, 30)).toBe(true);
      expect(isCacheFresh('2026-11-15T12:00:00Z', now, 30)).toBe(false);
      expect(isCacheFresh('neveljaven-datum', now, 30)).toBe(false);
    });
  });
});
