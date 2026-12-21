# Podroben načrt aplikacije: calorieTracker

Ta dokument je celovit oblikovni, funkcionalni in tehnični načrt za mobilno Android aplikacijo **calorieTracker**, pripravljen na podlagi projektnega načrta in tvojih odločitev glede dizajna, postavitve ter obsega.

> [!IMPORTANT]
> **Pogoji za pozitivno oceno (obvezno jedro):**
>
> - **O2 (Lokalna baza):** SQLite (`expo-sqlite`) s 4 povezanimi tabelami (`uporabniki`, `zivila`, `dnevnik_prehrane`, `dnevni_cilji`) in indeksi.
> - **O3 (Zunanja API-ja):** Open Food Facts + USDA FoodData Central s 30-dnevnim lokalnim predpomnjenjem in obravnavo napak.
> - **O4 (Build na napravi):** Samostojen Android build (EAS Build ali lokalni Android Studio) nameščen na telefonu (Expo Go samo med razvojem).

---

## 1. Povzetek projekta in obseg

- **Namen:** Hitro in enostavno beleženje kalorij ter hranil na telefonu brez zamudnega ročnega preračunavanja.
- **Ciljni uporabnik:** Luka (18 let, fitnes) — cilj je, da lahko izdelek poskenira in doda v dnevnik v **manj kot 10 sekundah** z eno roko.
- **Tehnološki sklad:** Expo (React Native), **TypeScript**, **Expo Router** (file-based routing), **`expo-sqlite`**, **`expo-camera`**, Jest + React Native Testing Library, ESLint, Prettier, GitHub Actions CI.

### Matrika obsega

| Kategorija          | Funkcionalnosti                                                                                                                                                                                                                                                                                                            | Prioriteta |
| :------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------: |
| **Jedro (obvezno)** | Ročni vnos hrane, skeniranje črtnih kod, prenos in 30-dnevno predpomnjenje iz 2 API-jev, spremljanje kalorij in makrohranil (B, OH, M), dnevni cilji, prikaz dnevnega napredka, preračun na grame, hitro lokalno iskanje, SQLite (4 tabele), testi (Jest), ESLint/Prettier/CI, `ARCHITECTURE.md`, samostojen Android build |   **P**    |
| **Dodatki (fazno)** | Mikrohranila (vitamin C, železo, kalcij), zgodovina prehrane po dnevih, statistika prehrane (grafi), vključeni recepti, prilagajanje različnim velikostim zaslonov, sinhronizacija podatkov med napravami                                                                                                                  |   **D**    |
| **Izven obsega**    | Družbeno omrežje in deljenje dnevnikov, povezovanje z drugimi fitnes aplikacijami, naročnine, AI slikanje hrane, prilagajanje izgleda, **temni način**, pametna priporočila za prehrano                                                                                                                                    |   **N**    |

---

## 2. Vizualna podoba in oblikovni sistem

Aplikacija uporablja **enotno svetlo temo ("Sveža fitnes zelena")**. Temni način in prilagajanje barv uporabniku sta po specifikaciji izven obsega, zato bo paleta fiksna, čista in optimizirana za dobro berljivost tudi na močni svetlobi (v fitnesu ali trgovini).

### Barvna paleta

| Vloga                            | Barva              | HEX koda  | Uporaba                                                        |
| :------------------------------- | :----------------- | :-------- | :------------------------------------------------------------- |
| **Ozadje zaslona**               | Svetlo sivo-zelena | `#F6F9F7` | Osnovno ozadje vseh zaslonov                                   |
| **Površina / Kartice**           | Čista bela         | `#FFFFFF` | Kartice obrokov, vrstica grafov, obrazci                       |
| **Obrobe kartic**                | Nežna sivo-zelena  | `#E2EBE6` | 1px obroba za jasen kontrast brez težkih senc                  |
| **Primarna (Brand)**             | Smaragdno zelena   | `#10B981` | Glavni gumbi, aktivni zavihki, sredinski gumb Skener           |
| **Primarna (Pritisnjena)**       | Temno smaragdna    | `#059669` | Aktivno stanje gumbov                                          |
| **Primarna (Mehka)**             | Menta              | `#ECFDF5` | Ozadje značk, aktivnih filtrov in poudarkov                    |
| **Graf: Kalorije**               | Smaragdno zelena   | `#10B981` | 1. krožni graf (ob prekoračitvi > 105 % preklopi na `#EF4444`) |
| **Graf: Beljakovine (B)**        | Športno modra      | `#3B82F6` | 2. krožni graf in oznake beljakovin                            |
| **Graf: Ogljikovi hidrati (OH)** | Jantarna           | `#F59E0B` | 3. krožni graf in oznake OH                                    |
| **Graf: Maščobe (M)**            | Vijolična          | `#8B5CF6` | 4. krožni graf in oznake maščob                                |
| **Besedilo (Primarno)**          | Temno grafitna     | `#111827` | Naslovi, številke, imena živil                                 |
| **Besedilo (Sekundarno)**        | Srednje siva       | `#6B7280` | Grami, podnapisi, znamke izdelkov                              |
| **Status: Napaka / Brisanje**    | Rdeča              | `#EF4444` | Napake API-ja, prekoračitev, brisanje vnosa                    |
| **Status: Opozorilo / Offline**  | Oranžna            | `#F59E0B` | Opozorilo o pomanjkanju interneta ali nepopolnih podatkih      |

### Tipografija, razmiki in ergonomija

- **Pisava:** Sistemska Android pisava (`Roboto` / privzeta React Native sans-serif) s `fontVariant: ['tabular-nums']` pri vseh številkah (kalorije, grami), da številke pri preračunavanju ne "skačejo".
- **Mreža razmikov:** 8 pt sistem (`xs: 4`, `sm: 8`, `md: 16`, `lg: 24`).
- **Zaobljenost robov:** Kartice `16px`, vnosna polja `12px`, gumbi `12px`, značke in sredinski gumb `999px`.
- **Velikost dotikov:** Vsi gumbi (zlasti `+` pri obrokih in hitri gumbi za grame) imajo vsaj `48x48dp` klikabilno površino.

---

## 3. Navigacija in postavitev zaslonov (kaj gre kam)

### Navigacijska shema

Spodnja vrstica združuje pregledno navigacijo in takojšen dostop do kamere:

- **V jedru (P):** 3 zavihki (`Dan`, `Živila`, `Cilji`) + velik izstopajoči sredinski zeleni gumb (**Skener / +**), ki z enim dotikom odpre skener črtne kode (in omogoča takojšen preklop na ročni vnos).
- **Z vključenimi dodatki (D):** Za popolno simetrijo okoli sredinskega gumba je v spodnji vrstici idealna postavitev **2 levo + sredinski gumb + 2 desno**:
  `[ Dan ]` `[ Živila ]` `( 📷 Skener )` `[ Statistika ]` `[ Cilji ]`
  _(Če želiš strogo ostati pri 3 zavihkih tudi z dodatki, se Statistika enostavno odpre prek gumba v glavi zaslona `Dan`.)_

### 3.1 Zaslon: Pregled dneva (`Dan`)

Glavni zaslon aplikacije. Na vrhu je kompaktna kartica s **4 krožnimi grafi v eni vrstici** (kalorije + 3 makri), takoj pod njo pa seznam vseh 4 obrokov brez nepotrebnega drsenja.

```text
+------------------------------------------+
|  <    Danes, 21. dec    >         [📅]   |  <- Zgodovina po dnevih (D)
+------------------------------------------+
|  DNEVNI NAPREDEK                         |
|   ( 1420 )  ( 112g )  ( 145g )  ( 42g )  |  <- 4 kompaktni krožni grafi
|   /2400kcal /160g B   /260g OH  /75g M   |     (zelen, moder, rumen, vijol.)
|  --------------------------------------  |
|  v Mikrohranila: Vit C 45% · Fe 60% ...  |  <- Razširljiv odsek (Dodatek D)
+------------------------------------------+
|  ZAJTRK                      520 kcal [+] |
|  • Ovseni kosmiči (80 g)       304 kcal  |
|  • Whey beljakovine (30 g)     116 kcal  |
|  • Banana (110 g)              100 kcal  |
+------------------------------------------+
|  KOSILO                      680 kcal [+] |
|  • Piščančje prsi (200 g)      330 kcal  |
|  • Basmati riž (100 g)         350 kcal  |
+------------------------------------------+
|  VEČERJA                       0 kcal [+] |
|    Še ni vnosov – tapni + ali skeniraj   |
+------------------------------------------+
|  MALICA                      220 kcal [+] |
|  • Grški jogurt 2% (150 g)     110 kcal  |
|  • Mandlji (18 g)              110 kcal  |
+------------------------------------------+
|  [Dan]  [Živila]  (( 📷 ))  [Stat] [Cilji]|
+------------------------------------------+
```

**Interakcije na zaslonu `Dan`:**

- Klik na `[+]` ob posameznem obroku (npr. Kosilo) odpre iskanje/skener s že **predizbranim obrokom** (`kosilo`).
- Klik na obstoječo postavko odpre modal za urejanje gramov ali brisanje vnosa.
- Puščici `<` in `>` ter ikona koledarja preklapljajo med preteklimi dnevi (Dodatek: Zgodovina).
- Klik na vrstico **Mikrohranila** (Dodatek) gladko razširi 3 tanke vodoravne vrstice za Vitamin C (mg), Železo (mg) in Kalcij (mg).

### 3.2 Zaslon: Skener črtnih kod (`scanner` – sredinski gumb)

```text
+------------------------------------------+
| [X]                              [⚡Luč] |
|                                          |
|          +--------------------+          |
|          |                    |          |  <- Zelen okvir skenerja
|          |   ||| || ||| ||    |          |     (EAN-13, EAN-8, UPC-A/E)
|          |                    |          |
|          +--------------------+          |
|      Usmeri kamero v črtno kodo          |
|                                          |
|  [ ⌨️ Vnesi kodo ]   [ ✏️ Ročni vnos ]    |  <- Hiter izhod, če koda ne bere
+------------------------------------------+
```

**Ob zaznavi črtne kode:**

1. Skener se začasno zaklene (prepreči dvojno branje) in sproži nežen haptični odziv.
2. Pokaže se kompakten indikator nalaganja (_"Iščem izdelek..."_).
3. Če je izdelek najden (v SQLite ali prek Open Food Facts API), se takoj odpre **Modal za dodajanje obroka**.
4. Če izdelka ni ali ni interneta, se prikaže jasno obvestilo z gumbom **"Dodaj ročno"**, ki odpre obrazec za ročni vnos s že predizpolnjeno črtno kodo.

### 3.3 Modal: Dodaj v dnevnik (preračun gramov v živo)

Skupna komponenta za skener, iskanje in recepte:

```text
+------------------------------------------+
|  Skyr natur (Znamka)          [API/Lokal]|
|  Na 100 g: 63 kcal · B 11g · OH 4g · M 0g|
|------------------------------------------|
|  Obrok:  [Zajtrk] [Kosilo*] [Večerja]... |
|                                          |
|  Količina (g):  [  150  ] g              |
|  Hitri gumbi:   [50g] [100g] [150g] [200g]|
|------------------------------------------|
|  PRERAČUN ZA 150 g:                      |
|   95 kcal | B: 16.5g | OH: 6.0g | M: 0.3g|
|------------------------------------------|
|         [   + Dodaj v Kosilo   ]         |
+------------------------------------------+
```

### 3.4 Zaslon: Živila, Iskanje in Recepti (`Živila`)

- **Zgornja iskalna vrstica:** Takojšnje iskanje po lokalni SQLite bazi (indeks na `naziv` in `crtna_koda`).
- **Preklopnik (3 zavihki na vrhu zaslona):**
  1. **Lokalna živila:** Predpomnjeni izdelki iz API-ja in ročno dodana živila (z oznako vira `API` ali `Ročno`).
  2. **USDA iskanje:** Iskanje osnovnih živil brez embalaže (meso, sadje, zelenjava) neposredno prek USDA FoodData Central API; ob izbiri se živilo shrani lokalno za naslednjič.
  3. **Recepti (Dodatek D):** Seznam uporabnikovih receptov (npr. _Beljakovinski smoothie_, _Piščanec z rižem_). Klik na recept omogoči dodajanje celotne porcije ali deleža (npr. `0.5` ali `1` porcija) v dnevnik.
- **Gumb `+ Novo živilo` (ali `+ Nov recept`):** Odpre čist obrazec za ročni vnos živila (naziv, znamka, črtna koda opcijsko, vrednosti na 100 g: kcal, B, OH, M + zložljiv razdelek za Vitamin C, Železo, Kalcij).

### 3.5 Zaslon: Statistika (`Statistika` – Dodatek D)

- **Preklopnik obdobja:** `7 dni` | `30 dni`.
- **Stolpčni graf kalorij:** Dnevni stolpci s črtkano vodoravno linijo dnevnega cilja (zelen stolpec = znotraj cilja, rdeč = nad ciljem).
- **Kartice povzetkov:** Povprečne dnevne kalorije, povprečne beljakovine/OH/maščobe, odstotna razporeditev makrohranil.
- **Pregled mikrohranil:** Povprečni % doseganja priporočenega dnevnega vnosa za Vitamin C, Železo in Kalcij.

### 3.6 Zaslon: Cilji in Profil (`Cilji`)

- **Moj profil:** Ime (npr. Luka), starost, teža (kg), višina (cm).
- **Dnevni cilji:** Ročni vnos ciljnih kalorij (kcal), beljakovin (g), OH (g) in maščob (g). Ob shranjevanju se zapiše nov zapis v tabelo `dnevni_cilji` za današnji datum (tako zgodovina preteklih dni ohrani cilje, ki so veljali takrat!).
- **Cilji mikrohranil (opcijsko – Dodatek D):** Zložljiv razdelek za Vitamin C (mg), Železo (mg), Kalcij (mg) s prednastavljenimi standardnimi referenčnimi vrednostmi (npr. 90 mg / 8 mg / 1000 mg), ki jih uporabnik lahko spremeni.
- **Sinhronizacija med napravami (Dodatek D):** Status povezave (zadnja sinhronizacija, število nesinhroniziranih zapisov), prijava v račun in gumb `Sinhroniziraj zdaj`.

---

## 4. Podatkovna baza – SQLite (O2)

Baza deluje v celoti lokalno prek `expo-sqlite` z vklopljenimi tujimi ključi (`PRAGMA foreign_keys = ON;`). Za shemo in prihodnje nadgradnje (dodatki) uporabimo verzijo sheme prek `PRAGMA user_version`.

### ER diagram podatkovne baze

```mermaid
erDiagram
    uporabniki ||--o{ dnevnik_prehrane : "belezi"
    uporabniki ||--o{ dnevni_cilji : "ima"
    zivila ||--o{ dnevnik_prehrane : "vsebuje"
    uporabniki ||--o{ recepti : "ustvari (D)"
    recepti ||--o{ recept_sestavine : "sestavljen iz (D)"
    zivila ||--o{ recept_sestavine : "je sestavina (D)"

    uporabniki {
        int id PK
        string ime
        int starost
        real teza_kg
        real visina_cm
        string updated_at
    }

    zivila {
        int id PK
        string crtnakoda UK
        string naziv
        string znamka
        real kcal_100g
        real beljakovine_100g
        real oh_100g
        real mascobe_100g
        real vitamin_c_100g
        real zelezo_100g
        real kalcij_100g
        string vir
        string datum_shranjevanja
    }

    dnevnik_prehrane {
        int id PK
        int uporabnik_id FK
        int zivilo_id FK
        string datum
        string obrok
        real kolicina_g
        real izracunane_kcal
        real izracunane_b
        real izracunani_oh
        real izracunane_m
        string updated_at
    }

    dnevni_cilji {
        int id PK
        int uporabnik_id FK
        string datum
        real ciljne_kcal
        real ciljne_b
        real ciljni_oh
        real ciljne_m
        real ciljni_vit_c
        real ciljno_zelezo
        real ciljni_kalcij
    }
```

### SQL shema (Jedro O2 + pripravljenost za dodatke)

```sql
PRAGMA foreign_keys = ON;

-- 1. Uporabniki
CREATE TABLE IF NOT EXISTS uporabniki (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ime TEXT NOT NULL,
  starost INTEGER,
  teza_kg REAL,
  visina_cm REAL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. Živila (lokalni predpomnilnik za API + ročni vnosi)
CREATE TABLE IF NOT EXISTS zivila (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  crtna_koda TEXT UNIQUE,
  external_id TEXT,                -- npr. USDA fdcId za preprečevanje duplikatov
  naziv TEXT NOT NULL,
  znamka TEXT,
  kcal_100g REAL NOT NULL,
  beljakovine_100g REAL NOT NULL DEFAULT 0,
  oh_100g REAL NOT NULL DEFAULT 0,
  mascobe_100g REAL NOT NULL DEFAULT 0,
  vitamin_c_100g REAL,             -- mg na 100g (nullable!)
  zelezo_100g REAL,                -- mg na 100g (nullable!)
  kalcij_100g REAL,                -- mg na 100g (nullable!)
  vir TEXT NOT NULL CHECK (vir IN ('rocno', 'open_food_facts', 'usda')),
  datum_shranjevanja TEXT NOT NULL -- ISO-8601 za 30-dnevni TTL predpomnilnika
);

-- 3. Dnevnik prehrane
CREATE TABLE IF NOT EXISTS dnevnik_prehrane (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uporabnik_id INTEGER NOT NULL,
  zivilo_id INTEGER NOT NULL,
  datum TEXT NOT NULL,             -- oblika 'YYYY-MM-DD'
  obrok TEXT NOT NULL CHECK (obrok IN ('zajtrk', 'kosilo', 'vecerja', 'malica')),
  kolicina_g REAL NOT NULL CHECK (kolicina_g > 0),
  izracunane_kcal REAL NOT NULL,
  izracunane_b REAL NOT NULL,
  izracunani_oh REAL NOT NULL,
  izracunane_m REAL NOT NULL,
  sync_status TEXT NOT NULL DEFAULT 'pending', -- za Dodatek: sinhronizacija
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (uporabnik_id) REFERENCES uporabniki(id) ON DELETE CASCADE,
  FOREIGN KEY (zivilo_id) REFERENCES zivila(id) ON DELETE RESTRICT
);

-- 4. Dnevni cilji
CREATE TABLE IF NOT EXISTS dnevni_cilji (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uporabnik_id INTEGER NOT NULL,
  datum TEXT NOT NULL,             -- velja od tega datuma dalje ('YYYY-MM-DD')
  ciljne_kcal REAL NOT NULL,
  ciljne_b REAL NOT NULL,
  ciljni_oh REAL NOT NULL,
  ciljne_m REAL NOT NULL,
  ciljni_vit_c REAL,
  ciljno_zelezo REAL,
  ciljni_kalcij REAL,
  UNIQUE (uporabnik_id, datum),
  FOREIGN KEY (uporabnik_id) REFERENCES uporabniki(id) ON DELETE CASCADE
);

-- Obvezni indeksi za hitro iskanje (iz PDF-ja)
CREATE INDEX IF NOT EXISTS idx_zivila_crtna_koda ON zivila(crtna_koda);
CREATE INDEX IF NOT EXISTS idx_zivila_naziv ON zivila(naziv COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_dnevnik_datum ON dnevnik_prehrane(uporabnik_id, datum);
```

### Dodatne tabele za Dodatek D (Recepti)

```sql
CREATE TABLE IF NOT EXISTS recepti (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uporabnik_id INTEGER NOT NULL,
  naziv TEXT NOT NULL,
  stevilo_porcij REAL NOT NULL DEFAULT 1,
  opis TEXT,
  FOREIGN KEY (uporabnik_id) REFERENCES uporabniki(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS recept_sestavine (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recept_id INTEGER NOT NULL,
  zivilo_id INTEGER NOT NULL,
  kolicina_g REAL NOT NULL CHECK (kolicina_g > 0),
  FOREIGN KEY (recept_id) REFERENCES recepti(id) ON DELETE CASCADE,
  FOREIGN KEY (zivilo_id) REFERENCES zivila(id) ON DELETE RESTRICT
);
```

> [!TIP]
> **Zakaj shranjevati tudi `izracunane_*` vrednosti v `dnevnik_prehrane`?**
> Če se čez 30 dni podatki o živilu iz API-ja osvežijo ali jih uporabnik popravi, zgodovina že pojedenih obrokov v preteklih dneh ostane natančna, hkrati pa so dnevni `SUM()` poizvedbi izjemno hitri.

---

## 5. Zunanja API-ja, predpomnjenje in obravnava napak (O3)

### 5.1 Open Food Facts API (črtne kode)

- **Endpoint:** `GET https://world.openfoodfacts.org/api/v2/product/{barcode}.json?fields=code,product_name,brands,nutriments`
- **Glava (obvezna po pravilih OFF):** `User-Agent: calorieTracker-Android/1.0 (student-project)`
- **Normalizacija podatkov (kritične točke):**
  - **Kcal vs. kJ:** Najprej preverimo `nutriments['energy-kcal_100g']`. Če manjka, a obstaja `nutriments['energy-kj_100g']`, preračunamo `kJ / 4.184` in zaokrožimo na 1 decimalko. Nikoli ne beremo golega polja `energy_100g` brez preverjanja enote (`energy_unit`), da preprečimo zamenjavo kJ in kcal!
  - **Makrohranila:** `proteins_100g`, `carbohydrates_100g`, `fat_100g` (če manjkajo -> `0` ali opozorilo uporabniku).
  - **Mikrohranila (če obstajajo):** `vitamin-c_100g`, `iron_100g`, `calcium_100g` (pozor na enote: OFF pogosto vrača vrednosti v gramih na 100 g -> pretvorba v mg `× 1000` glede na `*_unit`).

### 5.2 USDA FoodData Central API (osnovna živila in mikrohranila)

- **Endpoint za iskanje:** `GET https://api.nal.usda.gov/fdc/v1/foods/search?query={q}&dataType=Foundation,SR%20Legacy&pageSize=15&api_key={KEY}`
- **Zakaj `Foundation,SR Legacy`:** Ti dve zbirki vsebujeta čista osnovna živila brez embalaže (piščančje prsi, banane, jajca, oves, špinača) z zanesljivimi mikrohranili.
- **Mapiranje hranil po USDA ID-jih:**
  - `1008` -> Energija (kcal)
  - `1003` -> Beljakovine (g)
  - `1005` -> Ogljikovi hidrati (g)
  - `1004` -> Maščobe (g)
  - `1162` -> Vitamin C (mg)
  - `1089` -> Železo (mg)
  - `1087` -> Kalcij (mg)
- **Varnost ključa:** API ključ shranjen v `.env` (dodan v `.gitignore`), v repozitoriju pa le predloga `.env.example`.

### 5.3 Potek skeniranja in 30-dnevno predpomnjenje

```mermaid
sequenceDiagram
    actor U as Uporabnik (Luka)
    participant Cam as Skener (expo-camera)
    participant Svc as FoodCacheService
    participant DB as SQLite (zivila)
    participant API as Open Food Facts API

    U->>Cam: Poskenira črtno kodo
    Cam->>Svc: lookupByBarcode(code)
    Svc->>DB: SELECT * FROM zivila WHERE crtna_koda = ?
    alt Najdeno v DB in starost <= 30 dni
        DB-->>Svc: Lokalni zapis živila
        Svc-->>Cam: Vrni živilo (brez klica API)
    else Ni v DB ali starejše od 30 dni
        Svc->>API: GET /api/v2/product/{code}.json (timeout 8s)
        alt API uspešen (200 in status=1)
            API-->>Svc: JSON izdelka
            Svc->>Svc: Normalizacija (kcal/kJ, null varno)
            Svc->>DB: UPSERT v tabelo zivila + nov datum
            Svc-->>Cam: Vrni živilo
        else Napaka 5xx
            Svc->>API: 1x ponovni poskus (po 1s)
            API-->>Svc: Napaka / Timeout
            Svc-->>Cam: Če obstaja star zapis v DB -> vrni starega, sicer ponudi ročni vnos
        else 404 / Ni v API / Brez interneta
            Svc-->>Cam: Obvestilo + odpri obrazec za ročni vnos (koda predizpolnjena)
        end
    end
    Cam->>U: Odpri modal za vnos gramov in obroka
    U->>DB: Potrdi -> INSERT v dnevnik_prehrane
    DB-->>U: Posodobi 4 krožne grafe na zaslonu Dan
```

### 5.4 Matrika obravnave napak (vseh 4 scenarijev iz PDF-ja)

| Scenarij                                         | Odziv aplikacije                                                                                                                                                                                                |
| :----------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Brez interneta / timeout (8 s)**               | Najprej preveri lokalno SQLite bazo (tudi če je zapis starejši od 30 dni, ga uporabi z oznako _"lokalni podatki"_). Če izdelka ni, prikaže nevsiljivo obvestilo in gumb **"Dodaj ročno"**.                      |
| **Črtne kode ni v API-ju**                       | Prikaže obvestilo _"Izdelka ni v bazi Open Food Facts"_ in neposredno ponudi odprtje ročnega obrazca s predizpolnjeno črtno kodo; po shranjevanju ostane trajno v SQLite.                                       |
| **Napaka strežnika (HTTP 5xx)**                  | Samodejno poskusi **še natanko enkrat** (po 1000 ms zamika). Če ponovno spodleti, javi napako in ponudi ročni vnos.                                                                                             |
| **Manjkajoče vrednosti (npr. brez mikrohranil)** | Parser manjkajoča polja nastavi na `null` (mikrohranila) ali opozori pri manjkajočih makrih; aplikacija se nikoli ne sesuje (`NaN` in `undefined` sta strogo preprečena), uporabnik lahko vrednosti dopiše sam. |

---

## 6. Arhitektura aplikacije in struktura map

Ta struktura bo neposredna osnova za zahtevano datoteko `ARCHITECTURE.md` v repozitoriju.

```mermaid
flowchart TD
    subgraph UI["Predstavitveni sloj (Expo Router + Komponente)"]
        S1["Dan (4 krožni grafi + obroki)"]
        S2["Skener (expo-camera)"]
        S3["Živila & Recepti (iskanje + ročni vnos)"]
        S4["Statistika & Cilji"]
    end

    subgraph Logic["Poslovna logika (src/services)"]
        L1["nutritionCalc.ts (preračun gramov, seštevki)"]
        L2["foodLookupService.ts (30-dnevni cache + fallback)"]
        L3["syncService.ts (Dodatek: sinhronizacija)"]
    end

    subgraph Data["Podatkovni sloj (src/db & src/api)"]
        D1["SQLite repozitoriji (4 tabele + recepti)"]
        D2["openFoodFactsApi.ts"]
        D3["usdaApi.ts"]
    end

    UI --> Logic
    Logic --> Data
```

### Predlagana struktura repozitorija

```text
calorieTracker/
├── .github/workflows/ci.yml      # GitHub Actions: ESLint, Prettier, tsc, Jest
├── app/                          # Expo Router zasloni
│   ├── _layout.tsx               # Inicializacija SQLite + Theme/SafeArea
│   ├── (tabs)/
│   │   ├── _layout.tsx           # Spodnja navigacija + sredinski gumb Skener
│   │   ├── index.tsx             # Pregled dneva (4 krožni grafi + obroki)
│   │   ├── foods.tsx             # Živila, lokalno/USDA iskanje, recepti
│   │   ├── stats.tsx             # Statistika (Dodatek D)
│   │   └── goals.tsx             # Profil, dnevni cilji, sinhronizacija
│   ├── scanner.tsx               # Celozaslonski skener črtne kode (modal)
│   └── manual-food.tsx           # Obrazec za ročni vnos živila (modal)
├── src/
│   ├── theme/                    # Barve, tipografija, razmiki (Sveža zelena)
│   ├── types/                    # TypeScript modeli (Food, DiaryEntry, Goals...)
│   ├── db/
│   │   ├── database.ts           # Odpiranje baze in migracije (user_version)
│   │   ├── userRepo.ts
│   │   ├── foodRepo.ts
│   │   ├── diaryRepo.ts
│   │   ├── goalsRepo.ts
│   │   └── recipeRepo.ts         # Dodatek D
│   ├── api/
│   │   ├── httpClient.ts         # Timeout + 1x retry pri 5xx
│   │   ├── openFoodFacts.ts      # Parser + varna pretvorba kJ/kcal
│   │   └── usda.ts               # Iskanje osnovnih živil + mikrohranila
│   ├── services/
│   │   ├── nutritionCalc.ts      # Čiste funkcije (lahke za unit teste!)
│   │   ├── foodLookupService.ts  # Logika 30-dnevnega predpomnjenja
│   │   └── syncService.ts        # Dodatek D: offline-first sinhronizacija
│   └── components/
│       ├── MacroRing.tsx         # SVG krožni graf (react-native-svg)
│       ├── MacroSummaryRow.tsx   # Vrstica 4 krožnih grafov + mikrohranila
│       ├── MealSectionCard.tsx   # Kartica obroka (Zajtrk/Kosilo/...)
│       └── AddToDiaryModal.tsx   # Modal za grame, hitre gumbe in preračun
├── __tests__/
│   ├── unit/
│   │   ├── nutritionCalc.test.ts
│   │   ├── openFoodFacts.test.ts
│   │   ├── usda.test.ts
│   │   └── foodLookupService.test.ts
│   └── components/
│       ├── MacroSummaryRow.test.tsx
│       └── ManualFoodForm.test.tsx
├── ARCHITECTURE.md               # Zahtevana arhitekturna dokumentacija
├── eas.json                      # Konfiguracija za Android APK build (O4)
└── package.json
```

---

## 7. Kako se lotiti izvedbe – Fazni načrt po korakih

Razvoj je razdeljen v **7 zaporednih faz**. Faze 0–5 v celoti izpolnijo vse obvezne pogoje za pozitivno oceno (**O2, O3, O4** + testi + CI), fazi 6 in 7 pa nadgradita aplikacijo z vsemi dodatki (**D**).

### Faza 0: Inicializacija, Git tok, slog kode in CI

- **Cilj:** Čisto okolje, kjer vsak push samodejno preveri kakovost kode.
- **Naloge:**
  1. Ustvari Expo projekt s TypeScript + Expo Router predlogo (`npx create-expo-app`).
  2. Nastavi Git veji `main` (stabilna) in `develop` (razvojna); vsako naslednjo fazo delaj na svoji feature veji (npr. `feat/sqlite-schema`) in združuj prek Pull Requesta.
  3. Namesti in nastavi **ESLint**, **Prettier**, **Jest** (`jest-expo`) in `@testing-library/react-native`.
  4. Ustvari `.github/workflows/ci.yml`, ki ob pushu in PR požene: `npm run lint`, `npm run format:check`, `npx tsc --noEmit` in `npm test`.
  5. Pripravi začetno datoteko `ARCHITECTURE.md` in `.env.example`.

### Faza 1: Lokalna baza SQLite (O2) in jedrni izračuni

- **Cilj:** Delujoča baza s 4 tabelami in 100 % stestirana matematika hranil.
- **Naloge:**
  1. Namesti `expo-sqlite` in napiši `src/db/database.ts` z ustvarjanjem vseh 4 tabel, tujimi ključi (`PRAGMA foreign_keys = ON`) in 3 indeksi.
  2. Ob prvem zagonu samodejno ustvari privzetega uporabnika in začetne cilje, da aplikacija takoj deluje brez praznega stanja.
  3. Implementiraj repozitorije (`userRepo`, `foodRepo`, `diaryRepo`, `goalsRepo`) s parametriziranimi poizvedbami (zaščita pred SQL injection).
  4. Napiši čiste funkcije v `nutritionCalc.ts`:
     - `calculateMacrosForGrams(food, grams)` — preračun na grame in zaokroževanje na 1 decimalko.
     - `calculateDailyTotals(entries)` — seštevek kalorij, makrov in mikrohranil za dan ter po posameznem obroku.
     - `calculateProgressPercent(current, target)` — varen izračun odstotka (brez deljenja z 0).
  5. Napiši **Jest unit teste** za `nutritionCalc.ts`.

### Faza 2: Zunanja API-ja, predpomnjenje in napake (O3)

- **Cilj:** Zanesljiv prenos izdelkov iz obeh API-jev, ki nikoli ne sesuje aplikacije.
- **Naloge:**
  1. Implementiraj `httpClient.ts` z `AbortController` (timeout 8 s) in natanko 1 ponovnim poskusom pri napakah `5xx`.
  2. Implementiraj `openFoodFacts.ts`: parsiranje izdelka, strogo ločevanje `kcal` in `kJ`, varno branje praznih/manjkajočih polj.
  3. Implementiraj `usda.ts`: iskanje osnovnih živil brez embalaže ter branje makrov in mikrohranil (Vit C, Fe, Ca).
  4. Implementiraj `foodLookupService.ts`: najprej SQLite -> preveri `datum_shranjevanja <= 30 dni` -> klic API -> shranjevanje v SQLite -> ob napaki vrni ustrezen tipiziran rezultat (`found_local`, `found_api`, `not_found`, `offline_error`).
  5. Napiši **Jest unit teste** z mockanimi API odgovori, vključno z najmanj 4 robnimi primeri:
     - manjkajoča mikrohranila (`null`),
     - samo `energy-kj_100g` brez `energy-kcal_100g`,
     - črtna koda ne obstaja (`status: 0`),
     - strežniška napaka 500 -> uspešen 2. poskus (retry) in neuspešen 2. poskus -> fallback.

### Faza 3: UI tema in jedrni zasloni (Pregled dneva, Živila, Cilji)

- **Cilj:** Celoten uporabniški vmesnik za ročno beleženje in spremljanje napredka.
- **Naloge:**
  1. Ustvari `src/theme/theme.ts` z vsemi barvami palete _Sveža fitnes zelena_.
  2. Zgradi spodnjo navigacijo v `app/(tabs)/_layout.tsx` z izstopajočim sredinskim zelenim gumbom.
  3. Zgradi komponento `MacroRing.tsx` (z `react-native-svg`) in `MacroSummaryRow.tsx` (4 kompaktni krožni grafi v eni vrstici).
  4. Zgradi zaslon `Dan`: kartica 4 krožnih grafov + 4 kartice obrokov (`Zajtrk`, `Kosilo`, `Večerja`, `Malica`) + urejanje/brisanje vnosov.
  5. Zgradi `AddToDiaryModal.tsx` (izbira obroka, vnos gramov, hitri gumbi `50g/100g/150g/200g`, preračun v živo).
  6. Zgradi zaslon `Živila` (hitro lokalno iskanje + zavihek za USDA iskanje) in modal `manual-food.tsx` (ročni vnos z validacijo).
  7. Zgradi zaslon `Cilji` (profil uporabnika + urejanje dnevnih ciljev).
  8. Napiši **komponentna Jest testa**: prikaz napredka na `MacroSummaryRow` in dodajanje živila prek ročnega obrazca.

### Faza 4: Skener črtnih kod in celoten pretok

- **Cilj:** Delujoče skeniranje v živo od kamere do posodobljenih krožnih grafov.
- **Naloge:**
  1. Namesti `expo-camera` in `expo-haptics`, nastavi Android dovoljenje `CAMERA` v `app.json`.
  2. Zgradi `app/scanner.tsx` z lepim prosojnim okvirjem, gumbom za bliskavico, zaščito pred večkratnim branjem iste kode in obravnavo zavrnjenega dovoljenja za kamero.
  3. Poveži skener s `foodLookupService.ts` -> ob zadetku odpri `AddToDiaryModal`, ob neznani kodi odpri `manual-food.tsx` s predizpolnjeno črtno kodo.
  4. Posodobi `ARCHITECTURE.md` z dejansko končno strukturo in opisom toka skeniranja.

### Faza 5: Samostojen Android Build (O4) in verifikacija na napravi

- **Cilj:** Nameščena samostojna `.apk` aplikacija na fizičnem Android telefonu.
- **Naloge:**
  1. Nastavi `eas.json` s profilom `preview` (`"buildType": "apk"`).
  2. Izvedi `eas build -p android --profile preview` (ali lokalno `npx expo prebuild` + Android Studio build).
  3. Namesti APK na telefon in izvedi ročni testni scenarij:
     - skeniranje 3 pravih izdelkov iz trgovine (preverba kcal/makrov z embalažo!),
     - izklop interneta (Airplane mode) -> ponovno skeniranje istega izdelka (mora takoj najti v SQLite!),
     - skeniranje neznane kode brez interneta -> obvestilo + ročni vnos,
     - ponovni zagon aplikacije -> vsi vnosi in cilji morajo ostati shranjeni.

### Faza 6: Dodatki (D) – Mikrohranila, Zgodovina po dnevih in Statistika

- **Cilj:** Poglobljen vpogled v prehrano skozi čas.
- **Naloge:**
  1. **Mikrohranila:** Dodaj zložljiv odsek pod 4 krožnimi grafi za Vitamin C, Železo in Kalcij (izračunano iz dnevnega vnosa; manjkajoči podatki se prikažejo pregledno kot "ni podatka za X izdelkov").
  2. **Zgodovina po dnevih:** Dodaj preklapljanje datumov `< >` in izbirnik datuma (koledar) v glavi zaslona `Dan`, pri čemer se za izbrani datum naložijo cilji, ki so veljali na tisti dan (`WHERE datum <= ? ORDER BY datum DESC LIMIT 1`).
  3. **Statistika (`stats.tsx`):** Dodaj 7-dnevni in 30-dnevni stolpčni graf kalorij (`react-native-svg`), črto povprečja/cilja in odstotke makrohranil.

### Faza 7: Dodatki (D) – Recepti, Odzivnost zaslonov in Sinhronizacija

- **Cilj:** Zaključeni vsi dodatki iz PDF-ja.
- **Naloge:**
  1. **Recepti:** Dodaj zavihek `Recepti` znotraj zaslona `Živila`. Uporabnik izbere sestavine iz lokalnih/USDA živil, določi grame in število porcij; aplikacija izračuna hranilno vrednost na porcijo in omogoči enostaven vpis v dnevnik.
  2. **Prilagajanje različnim zaslonom:** Preveri postavitev na manjših (5.5") in večjih (6.7"+) zaslonih — uporabi `SafeAreaView`, dinamično širino krožnih grafov (`useWindowDimensions`), `ScrollView`/`FlatList` brez odrezanih gumbov in `KeyboardAvoidingView` pri vnosnih obrazcih.
  3. **Sinhronizacija med napravami:** Offline-first pristop — SQLite ostane glavni vir resnice, vsaka sprememba ima `updated_at` in `sync_status` (`pending` / `synced`). Ob vzpostavitvi povezave in prijavi (npr. Supabase Auth + Postgres ali Firebase Firestore) `syncService.ts` sinhronizira nesinhronizirane zapise s strategijo _last-write-wins_ in varno hrani žetone v `expo-secure-store`.

---

## 8. Strategija kakovosti, testiranja in preverjanja AI kode

### Obvezni avtomatizirani testi (GitHub Actions CI)

- **Unit testi (Jest):**
  - Preračun kalorij in makrov za poljubne grame (0 g, 37 g, 100 g, 250 g, decimalne vrednosti).
  - Seštevanje celotnega dneva in grupiranje po obrokih.
  - Open Food Facts parser: poln izdelek, manjkajoča mikrohranila, samo `kJ` brez `kcal`, popolnoma prazen `nutriments` objekt.
  - 30-dnevno predpomnjenje: zapis star 10 dni (ne kliče API), zapis star 31 dni (osveži iz API).
- **Komponentni testi (`@testing-library/react-native`):**
  - Zaslon/komponenta dnevnega napredka pravilno prikaže vrednosti in spremeni barvo ob prekoračitvi kalorij.
  - Obrazec za ročni vnos prepreči shranjevanje praznega imena ali negativnih vrednosti in ob veljavnem vnosu shrani živilo.

### Kontrolni seznam pri uporabi AI (točka 7 PDF-ja)

Pri vsakem večjem delu kode, ki ga generira AI:

1. **Ročni pregled enot in robnih primerov:** posebej preveri `kcal` vs. `kJ`, `g` vs. `mg` pri mikrohranilih ter obravnavo `null`/`undefined`.
2. **Lokalna verifikacija:** `npm run lint`, `npm test`, `npx tsc --noEmit`.
3. **Test na pravih podatkih:** preveri vsaj na 2–3 resničnih črtnih kodah izdelkov iz slovenskih trgovin in primerjaj z deklaracijo na embalaži.

---

## Predlog naslednjega koraka

Če se strinjaš s tem načrtom, lahko takoj začnemo s **Fazo 0**: pripravim projektno mapo `calorieTracker`, inicializiram Expo + TypeScript + Expo Router, nastavim ESLint, Prettier, Jest, GitHub CI in napišem začetno `ARCHITECTURE.md` ter podatkovno shemo SQLite (Faza 1).
