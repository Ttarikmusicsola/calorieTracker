# Arhitektura aplikacije calorieTracker

Aplikacija **calorieTracker** je zgrajena z **Expo (React Native)**, **TypeScript**, **Expo Router** in lokalno bazo **SQLite (`expo-sqlite`)**. Zasnovana je po načelu _offline-first_ s jasno ločitvijo med zasloni, poslovno logiko in podatkovnim slojem.

## 1. Struktura slojev

- **Zasloni (`src/app/`) in UI komponente (`src/components/`):**
  - `src/app/(tabs)/index.tsx` – **Pregled dneva**: izbira datuma (zgodovina), kompaktna vrstica s 4 krožnimi grafi (kalorije, beljakovine, OH, maščobe), razširljiv prikaz mikrohranil (vitamin C, železo, kalcij) in kartice obrokov (zajtrk, kosilo, večerja, malica).
  - `src/app/(tabs)/foods.tsx` – **Živila in Recepti**: hitro iskanje po lokalni SQLite bazi, iskanje osnovnih živil prek USDA API-ja ter upravljanje lastnih receptov.
  - `src/app/(tabs)/stats.tsx` – **Statistika**: 7-dnevni in 30-dnevni graf kalorij ter povprečja makrohranil in mikrohranil.
  - `src/app/(tabs)/goals.tsx` – **Cilji in Profil**: podatki uporabnika (ime, starost, teža, višina), dnevni cilji hranil in sinhronizacija med napravami.
  - `src/app/scanner.tsx` – **Skener črtnih kod**: celozaslonski bralnik (`expo-camera`) z bliskavico, haptiko in hitrim preklopom na ročni vnos.
  - `src/app/manual-food.tsx` – **Ročni vnos živila**: obrazec z validacijo za shranjevanje živil na 100 g v lokalno bazo.
- **Poslovna logika (`src/services/`):**
  - `nutritionCalc.ts` – čiste funkcije za preračun kalorij, makrohranil in mikrohranil glede na grame ter dnevni seštevki.
  - `foodLookupService.ts` – orkestracija 30-dnevnega lokalnega predpomnjenja (SQLite -> Open Food Facts / USDA -> shranjevanje) in obravnava napak.
  - `syncService.ts` – _offline-first_ sinhronizacija nesinhroniziranih zapisov med napravami in varno hranjenje nastavitev v `expo-secure-store`.
- **Podatkovni sloj (`src/db/` in `src/api/`):**
  - `src/db/database.ts` – inicializacija SQLite baze s `PRAGMA foreign_keys = ON`, 4 glavne tabele (`uporabniki`, `zivila`, `dnevnik_prehrane`, `dnevni_cilji`), dodatni tabeli za recepte (`recepti`, `recept_sestavine`) in indeksi (`crtna_koda`, `naziv`, `(uporabnik_id, datum)`).
  - `src/db/*Repo.ts` – tipizirani repozitoriji za delo s posameznimi tabelami.
  - `src/api/httpClient.ts` – zahteve z 8-sekundnim timeoutom in 1× ponovnim poskusom pri strežniških napakah `5xx`.
  - `src/api/openFoodFacts.ts` – normalizacija podatkov iz Open Food Facts API (varno ločevanje `kcal` in `kJ`, obravnava manjkajočih polj).
  - `src/api/usda.ts` – iskanje osnovnih živil in mikrohranil prek USDA FoodData Central API.

## 2. Potek skeniranja črtne kode

```text
Kamera prebere kodo (expo-camera)
  │
  ▼
Pregled lokalne SQLite baze (indeks na crtna_koda)
  ├─► Najdeno in starost <= 30 dni ──────────────────────────┐
  │                                                          │
  └─► Ni najdeno ali starejše od 30 dni                      │
        │                                                    │
        ▼                                                    │
      Klic Open Food Facts API (timeout 8 s, 1x retry 5xx)   │
        ├─► Uspeh -> normalizacija & shranjevanje v SQLite ──┤
        ├─► Brez interneta + obstaja star lokalni zapis ─────┤
        └─► Ni v API / napaka -> obvestilo + ročni vnos      │
                                                             ▼
                                  Modal za izbor obroka in vnos gramov
                                                             │
                                                             ▼
                                  Vpis v dnevnik_prehrane (SQLite)
                                                             │
                                                             ▼
                                  Posodobitev dnevnega seštevka in 4 krožnih grafov
```

## 3. Podatkovna baza (O2)

1. `uporabniki` (`id`, `ime`, `starost`, `teza_kg`, `visina_cm`, `updated_at`)
2. `zivila` (`id`, `crtna_koda`, `external_id`, `naziv`, `znamka`, `kcal_100g`, `beljakovine_100g`, `oh_100g`, `mascobe_100g`, `vitamin_c_100g`, `zelezo_100g`, `kalcij_100g`, `vir`, `datum_shranjevanja`)
3. `dnevnik_prehrane` (`id`, `uporabnik_id`, `zivilo_id`, `datum`, `obrok`, `kolicina_g`, `izracunane_kcal`, `izracunane_b`, `izracunani_oh`, `izracunane_m`, `sync_status`, `updated_at`)
4. `dnevni_cilji` (`id`, `uporabnik_id`, `datum`, `ciljne_kcal`, `ciljne_b`, `ciljni_oh`, `ciljne_m`, `ciljni_vit_c`, `ciljno_zelezo`, `ciljni_kalcij`)

Dodatni tabeli za recepte: `recepti`, `recept_sestavine`.

## 4. Testiranje, CI in Build (O4)

- **Testi:** Jest unit testi (`nutritionCalc`, `openFoodFacts`, `usda`, `foodLookupService`) in komponentni testi (`MacroSummaryRow`, `ManualFoodForm`).
- **CI:** GitHub Actions (`.github/workflows/ci.yml`) ob vsakem pushu in PR požene TypeScript preverjanje, ESLint, Prettier in Jest.
- **Android Build:** `eas.json` je pripravljen za samostojen APK build (`eas build -p android --profile preview`) ali lokalni build (`npx expo prebuild` + Android Studio).
