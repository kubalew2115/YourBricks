# YourBricks

Statyczny katalog LEGO w języku polskim. Bez PHP, serwera bazy danych i kont użytkowników.

## Lokalnie

W katalogu repozytorium uruchom w Pythonie 3.10 lub nowszym

```
python build.py
python -m http.server 8000 --directory site --bind 127.0.0.1
```

Otwórz http://127.0.0.1:8000/. Pierwsze polecenie odświeża katalog. Można je pominąć, gdy istnieje site/catalog.json.

## GitHub Pages

W Settings → Pages wybierz GitHub Actions. W Actions → YourBricks można ręcznie uruchomić publikację. Workflow odświeża dane przy zmianach main i codziennie o 05:37 UTC. Publikuje tylko site. W razie błędu pobierania poprzednia publikacja pozostaje dostępna.

## Dane

Katalog korzysta z [plików Rebrickable](https://rebrickable.com/downloads/), a lista części z [API v3](https://rebrickable.com/api/v3/docs/). Na stronie zestawu wybierz Pobierz części i podaj własny klucz z ustawień konta Rebrickable. Klucz jest przechowywany tylko w pamięci otwartej strony. Nie umieszczaj kluczy w repozytorium.

Listy są lokalne dla przeglądarki i adresu witryny. Usunięcie danych witryny usuwa listy. Link udostępniania zawiera numery produktów widoczne dla odbiorcy i nie aktualizuje się po zmianie kolekcji. Długie linki mogą być obcinane przez komunikatory.
