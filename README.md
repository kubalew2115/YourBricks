# YourBricks

**Twoja kolekcja LEGO. Wszystko w jednym miejscu.**

![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![CSS](https://img.shields.io/badge/CSS-1572B6?style=flat-square&logo=css&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-222222?style=flat-square&logo=github&logoColor=white)

[![Uruchom aplikację](https://img.shields.io/badge/Uruchom_aplikację-238636?style=for-the-badge)](https://kubalew2115.github.io/YourBricks/)

[Przeglądaj zestawy](https://kubalew2115.github.io/YourBricks/#zestawy) · [Minifigurki](https://kubalew2115.github.io/YourBricks/#figurki) · [Moje konto](https://kubalew2115.github.io/YourBricks/#konto)

[![YourBricks — podgląd aplikacji](docs/yourbricks.png)](https://kubalew2115.github.io/YourBricks/)

---

## O projekcie

YourBricks to aplikacja webowa stworzona z myślą o kolekcjonerach i miłośnikach LEGO, umożliwiająca zarządzanie kolekcją, odkrywanie nowych zestawów, monitorowanie cen oraz szacowanie wartości posiadanych modeli.

Projekt powstał z połączenia dwóch moich zainteresowań — LEGO i programowania. Chciałem stworzyć miejsce, w którym można nie tylko katalogować własne zestawy, ale również odkrywać historię kolekcji, analizować jej wartość i planować kolejne zakupy.

YourBricks łączy rozbudowany katalog produktów, automatycznie aktualizowane dane cenowe oraz nowoczesny interfejs inspirowany estetyką LEGO.

## YourBricks w liczbach

| Parametr | Wartość |
|---|---:|
| Zestawy w katalogu | 29 000+ |
| Historia monitorowania cen | Do 30 dni |
| Aktualizacja danych | Codziennie |
| Historyczne kursy walut | 1999–2026 |
| Synchronizacja kolekcji | Między urządzeniami po zalogowaniu |
| Dostęp do aplikacji | Bezpłatny |

## Funkcjonalności

| Funkcja | Opis |
|---|---|
| Katalog zestawów | Przeglądanie ponad 29 000 zestawów LEGO |
| Katalog minifigurek | Wyszukiwanie figurek i powiązanych zestawów |
| Moja kolekcja | Zarządzanie posiadanymi zestawami |
| Lista życzeń | Zapisywanie zestawów planowanych do zakupu |
| Monitorowanie cen | Porównywanie dostępnych ofert |
| Historia cen | Analizowanie zmian cen i ostatnich obniżek |
| Wycena kolekcji | Szacowanie wartości nowych i używanych zestawów |
| Statystyki | Podsumowanie kolekcji i liczby elementów |
| Instrukcje budowania | Bezpośrednie odnośniki do instrukcji LEGO |
| Udostępnianie | Generowanie linków do własnej kolekcji |
| Konta użytkowników | Rejestracja i logowanie |
| Synchronizacja | Dostęp do kolekcji na różnych urządzeniach |
| Tryb gościa | Korzystanie z aplikacji bez rejestracji |

## Katalog LEGO

Katalog YourBricks wykorzystuje dane Rebrickable, umożliwiając przeglądanie zestawów z różnych lat, serii i kategorii.

W zależności od dostępności danych użytkownik może sprawdzić:

- Nazwę i numer katalogowy zestawu.
- Rok premiery.
- Serię LEGO.
- Liczbę elementów.
- Zdjęcia zestawu.
- Powiązane minifigurki.
- Dostępne oferty cenowe.
- Oficjalne instrukcje budowania.

Katalog jest automatycznie aktualizowany za pomocą GitHub Actions.

## Zarządzanie kolekcją

YourBricks pozwala tworzyć własną cyfrową kolekcję LEGO i przechowywać informacje o posiadanych oraz planowanych zestawach.

### Moja kolekcja

Dodawaj posiadane zestawy, sprawdzaj łączną liczbę elementów i analizuj szacowaną wartość swojej kolekcji.

### Lista życzeń

Zapisuj zestawy, które planujesz kupić w przyszłości, i sprawdzaj dostępne oferty oraz historię cen.

### Udostępnianie

Wygeneruj link do swojej kolekcji i udostępnij go znajomym. Link zawiera stan kolekcji z momentu jego utworzenia i nie wymaga od odbiorcy posiadania konta.

## Monitorowanie cen

YourBricks automatycznie pobiera dane cenowe z dostępnych źródeł i tworzy historię najniższych zarejestrowanych ofert.

System umożliwia:

- Porównywanie dostępnych cen zestawów.
- Analizowanie historii cen z ostatnich 30 dni.
- Sprawdzanie ostatnich obniżek.
- Porównywanie ceny rynkowej z katalogową.
- Przeliczanie zagranicznych cen na polskie złote.

Dane są aktualizowane codziennie za pomocą automatycznego workflow GitHub Actions.

## Wycena kolekcji

Moduł wyceny umożliwia oszacowanie wartości całej kolekcji na podstawie dostępnych danych katalogowych, rynkowych i historycznych.

| Parametr | Opis |
|---|---|
| Wartość premierowa | Szacowana wartość zestawów w momencie wydania |
| Wartość nowych zestawów | Szacowana aktualna wartość nowych modeli |
| Wartość używanych zestawów | Symulacja uwzględniająca stan kolekcji |
| Zestawy zaplombowane | Możliwość uwzględnienia pełnej wartości nowego zestawu |
| Historyczne kursy walut | Przeliczanie zagranicznych cen według roku wydania |

W przypadku braku bezpośrednich danych system wykorzystuje ceny katalogowe oraz szacunki oparte na porównywalnych produktach.

Wszystkie wyceny mają charakter orientacyjny i nie stanowią gwarantowanej wartości sprzedaży.

<details>
<summary><strong>Metodologia wyceny</strong></summary>

### Ceny premierowe

Polskie ceny katalogowe są traktowane jako przybliżenie cen obowiązujących w momencie premiery.

Zagraniczne ceny katalogowe są przeliczane na podstawie średnich historycznych kursów walut Europejskiego Banku Centralnego z roku wydania zestawu.

W przypadku braku odpowiedniego kursu wykorzystywane są dane NBP.

Ceny nie są korygowane o inflację.

### Szacunki katalogowe

W przypadku braku ceny katalogowej system wykorzystuje medianę cen porównywalnych produktów, uwzględniając między innymi kategorię i liczbę elementów.

Dla zestawów klocków stosowana jest normalizacja ceny względem liczby elementów podniesionej do potęgi 0,78.

### Szacunki rynkowe

Wycena rynkowa wykorzystuje dostępne oferty oraz relacje pomiędzy cenami katalogowymi i rynkowymi porównywalnych zestawów.

Szacunki nie uwzględniają indywidualnego stanu ani kompletności każdego modelu.

### Zestawy używane

Domyślna symulacja wartości używanych zestawów wykorzystuje współczynnik 29% wartości nowego zestawu, oparty na danych [BrickStats](https://brickstats.com/guides/lego-set-value).

Użytkownik może samodzielnie zmienić ten współczynnik oraz oznaczyć wybrane zestawy jako zaplombowane.

Osobne minifigurki nie są uwzględniane w wycenie kolekcji.

</details>

## Konta i synchronizacja

Z aplikacji można korzystać zarówno bez rejestracji, jak i po utworzeniu konta.

| Funkcja | Tryb gościa | Konto użytkownika |
|---|:---:|:---:|
| Przeglądanie katalogu | Tak | Tak |
| Monitorowanie cen | Tak | Tak |
| Zarządzanie kolekcją | Tak | Tak |
| Lista życzeń | Tak | Tak |
| Lokalny zapis danych | Tak | Tak |
| Synchronizacja między urządzeniami | Nie | Tak |

Dane gościa są przechowywane lokalnie w przeglądarce. Po zalogowaniu można skopiować istniejącą kolekcję na konto użytkownika.

System uwierzytelniania i przechowywania danych kont wykorzystuje Supabase.

## Design i interfejs

Warstwa wizualna YourBricks została zaprojektowana z myślą o połączeniu charakterystycznej estetyki LEGO z nowoczesnym interfejsem aplikacji webowej.

Projekt wykorzystuje:

- Responsywny układ dostosowany do różnych ekranów.
- Interaktywne karty zestawów.
- Animowane elementy interfejsu.
- Karuzelę prezentującą wybrane zestawy.
- Autorskie animacje CSS i Web Animations API.
- Możliwość zatrzymania animacji.
- Typografię opartą na kroju Manrope.

Inspiracją dla warstwy wizualnej był projekt [Lego Website Redesign](https://dribbble.com/shots/27218567-Lego-Website-Redesign) autorstwa Dinary Gizzatulliny.

## Stack technologiczny

| Technologia | Zastosowanie |
|---|---|
| JavaScript | Logika aplikacji i interakcje |
| HTML | Struktura interfejsu |
| CSS | Stylowanie i animacje |
| Web Animations API | Animacje interfejsu |
| Python | Przetwarzanie katalogu i danych cenowych |
| JSON | Przechowywanie danych katalogowych |
| LocalStorage | Lokalny zapis danych |
| Supabase | Uwierzytelnianie i synchronizacja |
| PostgreSQL | Baza danych użytkowników w Supabase |
| GitHub Actions | Automatyzacja aktualizacji i wdrożeń |
| GitHub Pages | Hosting aplikacji |

## Architektura

```mermaid
flowchart TD
    A[Rebrickable] --> D[Python]
    B[Źródła cen] --> D
    C[EBC i NBP] --> D
    D --> E[Dane JSON]
    E --> F[GitHub Actions]
    F --> G[GitHub Pages]
    G --> H[YourBricks]
    H --> I[LocalStorage]
    H <--> J[Supabase]
    J --> K[PostgreSQL]
```

Dane katalogowe i cenowe są przetwarzane przez skrypty Python, a następnie publikowane w postaci statycznych plików JSON.

Warstwa aplikacji działa w przeglądarce użytkownika. Supabase odpowiada za uwierzytelnianie oraz synchronizację danych zalogowanych użytkowników.

## Automatyzacja

Projekt wykorzystuje GitHub Actions do automatycznego przetwarzania danych i publikowania aplikacji.

Workflow odpowiada za:

- Aktualizację katalogu zestawów.
- Pobieranie dostępnych ofert cenowych.
- Aktualizację historii cen.
- Przygotowanie plików produkcyjnych.
- Wdrażanie aplikacji na GitHub Pages.

Automatyczna aktualizacja jest uruchamiana codziennie o 05:37 UTC oraz po zmianach w gałęzi `main`.

W przypadku błędu pobierania danych poprzednia publikacja pozostaje dostępna.

## Uruchomienie lokalne

Wymagania:

- Node.js 22.
- Python 3.10 lub nowszy.
- npm.

```bash
git clone https://github.com/kubalew2115/YourBricks.git
cd YourBricks
npm ci
npm run build
python build.py
python -m http.server 8000 --directory site --bind 127.0.0.1
```

Aplikacja będzie dostępna pod adresem:

[http://127.0.0.1:8000/](http://127.0.0.1:8000/)

Jeżeli katalog `site/catalog.json` jest już dostępny, ponowne generowanie katalogu można pominąć.

<details>
<summary><strong>Konfiguracja Supabase</strong></summary>

1. Utwórz projekt w Supabase.
2. Wykonaj zawartość pliku `schema.sql` w SQL Editor.
3. Skonfiguruj uwierzytelnianie za pomocą adresu e-mail i hasła.
4. Ustaw minimalną długość hasła na 8 znaków i włącz potwierdzanie adresu e-mail.
5. Skonfiguruj adresy przekierowań oraz SMTP.
6. Uzupełnij plik `config.js` adresem projektu oraz publicznym kluczem Supabase.
7. Uruchom `npm ci` oraz `npm run build`.

Plik `config.js` jest publiczny. Nie należy umieszczać w nim prywatnych kluczy, klucza `service_role` ani danych dostępowych do bazy.

Bez konfiguracji Supabase aplikacja pozostaje dostępna w trybie gościa.

</details>

<details>
<summary><strong>Wdrożenie na GitHub Pages</strong></summary>

1. Otwórz ustawienia repozytorium.
2. Przejdź do sekcji Settings → Pages.
3. Wybierz GitHub Actions jako źródło publikacji.
4. Przejdź do zakładki Actions i uruchom workflow YourBricks.

Publikowany jest wyłącznie katalog `site`.

Kolejne zmiany w gałęzi `main` automatycznie uruchamiają proces publikacji.

</details>

<details>
<summary><strong>Monitorowanie cen i dane historyczne</strong></summary>

Skrypt `prices.py` odpowiada za pobieranie ofert, przetwarzanie cen oraz aktualizowanie historii.

Historia jest zapisywana w pliku `site/prices.json` i obejmuje do 30 dni najniższych zarejestrowanych ofert bez kosztów dostawy.

Oferty, które nie zostały odświeżone przez 36 godzin, są oznaczane jako archiwalne.

Do historii trafiają wyłącznie rzeczywiste oferty, a nie wartości szacowane przez algorytm.

Historyczne kursy walut można wygenerować poleceniem:

```bash
python annual_rates.py eurofxref-hist.zip
```

Zagraniczne ceny katalogowe można zaimportować poleceniem:

```bash
python import_retail.py legosets.csv
```

</details>

## Źródła danych

| Źródło | Zastosowanie |
|---|---|
| [Rebrickable](https://rebrickable.com/downloads/) | Katalog zestawów i minifigurek |
| [zklocków.pl](https://zklockow.pl/lego) | Dane cenowe |
| [Niutics](https://niutics.pl/okazje/salony/api/) | Oferty cenowe |
| [Narodowy Bank Polski](https://api.nbp.pl/) | Kursy walut |
| [Europejski Bank Centralny](https://www.ecb.europa.eu/) | Historyczne kursy walut |
| [Brickset](https://github.com/jbryer/brickset) | Archiwalne ceny katalogowe |
| [BrickStats](https://brickstats.com/guides/lego-set-value) | Dane referencyjne dotyczące wartości zestawów |
| [LEGO](https://www.lego.com/) | Instrukcje budowania |

## Prywatność

YourBricks umożliwia korzystanie z podstawowych funkcjonalności bez tworzenia konta.

Dane gościa są przechowywane lokalnie w przeglądarce. Dane zalogowanych użytkowników są synchronizowane za pośrednictwem Supabase.

Dane kont użytkowników nie są przekazywane do zewnętrznych źródeł cenowych.

Udostępnione linki do kolekcji zawierają informacje o produktach widocznych dla odbiorcy.

## Rozwój projektu

Sugestie dotyczące nowych funkcjonalności, zgłoszenia błędów oraz propozycje usprawnień można przesyłać za pośrednictwem zakładki [Issues](https://github.com/kubalew2115/YourBricks/issues).

Jeżeli projekt okazał się przydatny, możesz wesprzeć jego rozwój, zostawiając gwiazdkę na GitHubie.

## Autorstwo i licencje

YourBricks jest niezależnym projektem fanowskim i nie jest oficjalnie powiązany z Grupą LEGO.

LEGO oraz powiązane nazwy, znaki towarowe i fotografie należą do ich prawowitych właścicieli.

Font Manrope jest udostępniany na licencji SIL Open Font License.

<details>
<summary><strong>Źródła materiałów graficznych</strong></summary>

- [10328 Bouquet of Roses](https://a.allegroimg.com/original/115883/e9af4fc14c0d825ac7666acb8a64/LEGO-ROZE-Bukiet-kwiatow-roze-gipsowka-IDEALNY-PREZENT-LEGO-ICONS-Marka-LEGO)
- [42172 McLaren P1](https://images.babycity.lt/images/media/cache/product_details_hd_size/catalog/d/c/b/5/dcb5d2e3958dce6dfafd8441d7597af74258ba69_42172_SECONDARY_IMAGE_6.jpg)
- [10281 Bonsai Tree](https://www.lego.com/cdn/cs/set/assets/blt0fcbab42ab76d7d4/bonsai_tree.jpg?dpr=2&format=jpg&quality=80&width=700)

Inspiracja projektu graficznego:

[Lego Website Redesign — Dinara Gizzatullina](https://dribbble.com/shots/27218567-Lego-Website-Redesign)

</details>

---

<div align="center">

**YourBricks — Collect. Discover. Build.**

Developed by [Jakub Lewandowski](https://github.com/kubalew2115)

[![GitHub](https://img.shields.io/badge/GitHub-kubalew2115-181717?style=flat-square&logo=github)](https://github.com/kubalew2115)

</div>
