# calorieTracker

Mobilna Android aplikacija za hitro spremljanje kalorij, makrohranil in mikrohranil z lokalno bazo **SQLite**, skeniranjem črtnih kod (**Open Food Facts API**) in iskanjem osnovnih živil (**USDA FoodData Central API**).

## Tehnični sklad

- **Expo / React Native** + **TypeScript** + **Expo Router**
- **Lokalna baza (O2):** `expo-sqlite` (4 povezane tabele: `uporabniki`, `zivila`, `dnevnik_prehrane`, `dnevni_cilji` + tabeli za recepte `recepti`, `recept_sestavine` ter indeksi)
- **Zunanja API-ja (O3):** Open Food Facts + USDA FoodData Central s 30-dnevnim lokalnim predpomnjenjem in obravnavo napak
- **Kakovost in CI:** Jest (unit + komponentni testi), ESLint, Prettier, GitHub Actions (`.github/workflows/ci.yml`)
- **Arhitektura:** glej [ARCHITECTURE.md](./ARCHITECTURE.md)

## Hitri zagon (razvoj)

```bash
npm install
cp .env.example .env
npx expo start
```

## Testi in preverjanje kode

```bash
npm run typecheck      # TypeScript preverjanje
npm run lint           # ESLint
npm run format:check   # Prettier
npm test               # Jest unit + komponentni testi
```

## Samostojen Android build na telefonu (O4)

Konfiguracija `eas.json` je že pripravljena za profil `preview` (`.apk` datoteka za neposredno namestitev na Android telefon):

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

Alternativno za lokalni build v Android Studiu:

```bash
npx expo prebuild --platform android
npx expo run:android --variant release
```
