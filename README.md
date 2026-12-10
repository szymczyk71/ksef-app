# KSeF Manager

Aplikacja desktopowa do przeglądania faktur z KSeF. Umożliwia pobranie XML, podgląd i zapis PDF oraz eksport paczek przelewów PLI. Lista faktur korzysta z lokalnej bazy SQLite synchronizowanej z produkcyjnym API KSeF.

## Instalacja i aktualizacja

- **Windows 64-bit:** pobierz i uruchom instalator `.exe` z [GitHub Releases](https://github.com/szymczyk71/ksef-app/releases). Aktualizacje Windows są sprawdzane przy uruchomieniu aplikacji.
- **macOS 13 (Ventura) lub nowszy:** pobierz `.dmg` odpowiedni dla procesora (Apple Silicon albo Intel), otwórz go i przenieś KSeF Manager do katalogu Aplikacje. Kolejne wersje na macOS instaluje się ręcznie.

Po aktywacji licencji wybierz właściwą firmę i wpisz jej NIP oraz token KSeF z uprawnieniem do odczytu faktur. Aktualizacja w tym samym profilu użytkownika powinna zachować ustawienia i historię. Po przejściu na 2.2.9 pierwsze wyszukiwanie może potrwać dłużej, ponieważ aplikacja ponownie sprawdzi pobrane zakresy.

## Praca lokalna

Wymagany jest Node.js 22.12 lub nowszy. Na Windows zainstaluj zależności w katalogu repozytorium poleceniem `npx --yes --package=npm@11.15.0 npm ci`. Na macOS, tak samo jak w workflow, użyj `npx --yes --package=npm@11.15.0 npm install --no-audit --no-fund`.

Po instalacji uruchom:

```sh
npm test
npm start
```

Testy używają przykładowych faktur, lokalnej bazy w pamięci i symulowanych odpowiedzi API.

## Budowanie instalatorów

Po instalacji zależności uruchom komendę na odpowiednim systemie. Wynik będzie w katalogu `dist/`.

**Windows x64 (.exe)**

```powershell
npm run build:win -- --x64 --publish never
```

**macOS (.dmg)**

```sh
npm run build:mac -- --publish never
```

Na macOS komenda domyślnie buduje dla bieżącej architektury. Wariant można wskazać przez `--arm64` dla Apple Silicon albo `--x64` dla Intela. Do dystrybucji klientom używaj podpisanych instalatorów i notaryzowanej aplikacji macOS.

## Publikowanie wydania

1. Ustaw tę samą wersję w `package.json` i `package-lock.json`. Uruchom `npm test`.
2. Push na `main` lub `master` uruchamia [workflow macOS](.github/workflows/build.yaml), który buduje i publikuje `.dmg` na GitHub Releases.
3. Na Windows uruchom `npm run publish:win -- --x64`, aby opublikować instalator NSIS i metadane aktualizacji dla tej samej wersji. Skrypt wymaga dostępu do wydania w repozytorium GitHub, np. przez `GH_TOKEN` w środowisku lub lokalnym `.env`.
4. Sprawdź w wydaniu oba instalatory oraz pliki Windows do automatycznej aktualizacji, w tym `latest.yml`. Informacje dla klientów o zmianach i wymaganiach dopisz w opisie wydania.

Pliki aplikacji pakowane do instalatora są wymienione w `build.files` w `package.json`. Przy dodawaniu pliku potrzebnego do uruchomienia zaktualizuj tę listę. Dane dostępowe i lokalny `.env` trzymaj poza repozytorium i paczką aplikacji.
