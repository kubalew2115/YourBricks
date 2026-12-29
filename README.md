# YourBricks 

**Ile klocków stoi u Ciebie na półce?**

YourBricks powstało z mojej zajawki na LEGO i programowanie. Możesz tu zebrać w jednym miejscu zestawy, które już masz, i te, na które jeszcze polujesz. A kiedy dodasz ostatni zestaw z półki, zajrzyj do podsumowania i sprawdź, ile to razem klocków.

**[Otwórz YourBricks ↗](https://kubalew2115.github.io/YourBricks/)** · [Zestawy](https://kubalew2115.github.io/YourBricks/#zestawy) · [Minifigurki](https://kubalew2115.github.io/YourBricks/#figurki) · [Moje konto](https://kubalew2115.github.io/YourBricks/#konto)

[![Strona główna YourBricks z minifigurką astronauty i zestawem Bukiet róż](docs/yourbricks.png)](https://kubalew2115.github.io/YourBricks/)

## Od czego zacząć?

- **Masz numer zestawu?** Wpisz go w wyszukiwarkę. W katalogu jest ponad 29 000 zestawów, a przy każdym znajdziesz link do instrukcji LEGO.
- **Szukasz konkretnej minifigurki?** Otwórz jej kartę i zobacz, w których zestawach występuje.
- **Czekasz na lepszą cenę?** Dodaj zestaw do listy życzeń. Tam, gdzie są dostępne oferty, sprawdzisz historię cen i ostatnie obniżki.
- **Chcesz pokazać komuś kolekcję?** Udostępnij ją jednym linkiem. Odbiorca zobaczy jej kopię z chwili udostępnienia.

Możesz zacząć bez konta. Listy gościa zostają w przeglądarce, a po zalogowaniu możesz je skopiować na konto i korzystać z nich na innych urządzeniach.

## Jak liczę wartość kolekcji?

Na koncie porównasz szacowany koszt zakupu w roku premiery z wyceną nowych i używanych zestawów. Każdy zestaw wchodzi do sumy. W szczegółach widać źródło kwoty. Gdy brakuje ofert i modelu rynkowego, używamy ceny katalogowej lub mediany kategorii, a przy zbyt małej próbie mediany produktów bez danych o liczbie elementów. Osobne minifigurki pomijamy.

Cenę katalogową PL traktujemy jako przybliżenie ceny premierowej. Zagraniczne ceny w panelu kolekcji przeliczamy według średnich kursów z roku wydania. Plik annual_rates.json powstaje przez `python annual_rates.py eurofxref-hist.zip` z [archiwum EBC](https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist.zip) od 1999 do 2026 r. W razie braku kursu historycznego używamy przeliczenia NBP z pliku cen. Kwot nie korygujemy o inflację.

Symulacja zakłada na początku, że wszystkie zestawy są używane. Suwak startuje od 29% wartości nowego zestawu, zgodnie z [medianą BrickStats](https://brickstats.com/guides/lego-set-value) dla 8 459 zestawów z ceną nowego powyżej 20 USD. To założenie dla całej kolekcji, bez polskich danych transakcyjnych dla poszczególnych modeli. Zestawy oznaczone jako zaplombowane wchodzą do wyceny w pełnej cenie nowego. Stan i suwak są zapisywane lokalnie dla danego konta.

## Od strony technicznej

**JavaScript · CSS · Python · Supabase · GitHub Pages**

<details>
<summary><strong>Uruchomienie lokalne i publikacja</strong></summary>

### Lokalnie

W katalogu repozytorium uruchom w Pythonie 3.10 lub nowszym

```
npm ci
npm run build
python build.py
python -m http.server 8000 --directory site --bind 127.0.0.1
```

Otwórz http://127.0.0.1:8000/. Polecenie python build.py odświeża katalog. Można je pominąć, gdy istnieje site/catalog.json.

### GitHub Pages

W Settings → Pages wybierz GitHub Actions. W Actions → YourBricks można ręcznie uruchomić publikację. Workflow odświeża dane przy zmianach main i codziennie o 05:37 UTC. Publikuje tylko site. W razie błędu pobierania poprzednia publikacja pozostaje dostępna.

</details>

<details>
<summary><strong>Katalog i konta użytkowników</strong></summary>

### Dane

Katalog korzysta z [plików Rebrickable](https://rebrickable.com/downloads/). Gdy źródło podaje zero elementów, strona wyświetla „Brak danych”.

Listy gościa są lokalne dla przeglądarki i adresu witryny. Usunięcie danych witryny usuwa listy gościa. Link udostępniania zawiera numery produktów widoczne dla odbiorcy i nie aktualizuje się po zmianie kolekcji. Długie linki mogą być obcinane przez komunikatory.

### Konta

1. W nowym projekcie Supabase wykonaj raz schema.sql w SQL Editor. Tabela yourbricks_items ma osobne wpisy dla każdej kombinacji użytkownika, listy i produktu.
2. W Authentication włącz logowanie e-mailem i hasłem, ustaw minimum 8 znaków oraz potwierdzanie adresu. W URL Configuration ustaw Site URL i dozwolony adres powrotu na https://kubalew2115.github.io/YourBricks/. Do testów dodaj http://127.0.0.1:8000/. Skonfiguruj SMTP do wysyłki wiadomości użytkownikom.
3. W config.js wpisz URL projektu i publiczny klucz sb_publishable_... z panelu Connect. Ten plik jest publiczny. Nie wpisuj tam klucza secret, service_role ani hasła do bazy. Przy pustej konfiguracji dostępny jest tylko tryb gościa.
4. Uruchom npm ci i npm run build w Node.js 22. Przetestuj rejestrację, link z wiadomości, odzyskiwanie hasła, wylogowanie i listy dwóch użytkowników przed scaleniem do main.

Listy konta są pobierane przy logowaniu i odświeżaniu strony. Zmiany zapisują się w bazie. Na stronie Moje konto można skopiować własne pozycje z trybu gościa. Kopia lokalna pozostaje na urządzeniu.

</details>

<details>
<summary><strong>Ceny i historia pomiarów</strong></summary>

### Monitorowanie cen

GitHub Actions uruchamia `python prices.py` po odświeżeniu katalogu. Wymagane są Python 3 i curl. Odczyt raz dziennie korzysta z [listy zklocków.pl](https://zklockow.pl/lego), [API Niutics](https://niutics.pl/okazje/salony/api/) i [tabeli A NBP](https://api.nbp.pl/api/exchangerates/tables/a/). Dane kont nie trafiają do źródeł cen.

- Historia w `site/prices.json` obejmuje do 30 dni minimów ofert w groszach bez kosztów dostawy. Po 36 godzinach bez odświeżenia oferty stają się archiwalne. Zmiana liczby źródeł może wpływać na różnice między dniami.
- Oferty dotyczą wariantu -1 lub losowego opakowania -0. Dla zklocków.pl sprawdzamy rok i, jeśli dostępna, liczbę elementów. Niepełna lista zachowuje poprzedni odczyt. Przy awarii Niutics zostają oferty z porównywarki.
- Polska cena katalogowa pochodzi z bieżącej listy lub ręcznego `retail.json`. Pozostałe ceny katalogowe pochodzą z archiwum [Brickset, zbiór legosets](https://github.com/jbryer/brickset), kolejno DE, UK, US, CA. Plik `foreign.json` można odtworzyć przez `python import_retail.py legosets.csv` po eksporcie `data/legosets.rda` do CSV bez indeksu. Import sprawdza numer, wariant, rok i znane liczby elementów. Kurs NBP z podanego dnia nie uwzględnia inflacji ani różnic podatkowych.
- Szacunek katalogowy opiera się na medianie co najmniej pięciu porównywalnych produktów. Dla klocków normalizujemy cenę przez liczbę elementów do potęgi 0,78 i stopniowo rozszerzamy grupę porównawczą. Dla książek i akcesoriów stosujemy mediany kategorii. Dla wielopaków sumujemy składniki z Rebrickable, jeśli wszystkie mają wycenę.
- Szacunek rynkowy wykorzystuje podobne oferty lub medianę relacji ceny do katalogu z co najmniej ośmiu obserwacji w danej serii i roczniku lub szerszej grupie roczników. Przy braku porównywalnych cen katalogowych tę relację można zastosować odwrotnie do znanej oferty. Szacunki są orientacyjne, zwłaszcza dla zestawów wycofanych. Nie uwzględniają stanu ani kompletności. Do historii trafiają wyłącznie rzeczywiste oferty.

</details>

<details>
<summary><strong>Projekt graficzny, zdjęcia i licencje</strong></summary>

### Warstwa wizualna

Układ i kadrowanie inspirowane [Lego Website Redesign Dinary Gizzatulliny](https://dribbble.com/shots/27218567-Lego-Website-Redesign). Autorskie animacje w studio.js oraz site/style.css używają CSS i Web Animations API. Opcja zatrzymania ruchu znajduje się w stopce. Font Manrope udostępniono na licencji SIL OFL dołączonej w site/manrope-license.txt.

Zdjęcia zestawów LEGO w karuzeli

- [10328 Bouquet of Roses](https://a.allegroimg.com/original/115883/e9af4fc14c0d825ac7666acb8a64/LEGO-ROZE-Bukiet-kwiatow-roze-gipsowka-IDEALNY-PREZENT-LEGO-ICONS-Marka-LEGO)
- [42172 McLaren P1](https://images.babycity.lt/images/media/cache/product_details_hd_size/catalog/d/c/b/5/dcb5d2e3958dce6dfafd8441d7597af74258ba69_42172_SECONDARY_IMAGE_6.jpg)
- [10281 Bonsai Tree](https://www.lego.com/cdn/cs/set/assets/blt0fcbab42ab76d7d4/bonsai_tree.jpg?dpr=2&format=jpg&quality=80&width=700)

Prawa do fotografii i znaków towarowych przysługują ich właścicielom.

</details>

---

YourBricks to niezależny projekt fanowski, niezwiązany z Grupą LEGO.
