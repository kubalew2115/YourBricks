import csv, gzip, io, json, urllib.request, time
from pathlib import Path
from datetime import datetime, timezone

def rows(name):
    for attempt in range(3):
        try:
            url = f'https://cdn.rebrickable.com/media/downloads/{name}.csv.gz'
            with urllib.request.urlopen(url, timeout=60) as response:
                data = gzip.decompress(response.read()).decode('utf-8-sig')
            records = list(csv.DictReader(io.StringIO(data)))
            if not records:
                raise ValueError(name)
            print(name, len(records), records[0])
            return records
        except Exception:
            if attempt == 2:
                raise
            time.sleep(3)

themes = {r['id']: [r['name'], r['parent_id']] for r in rows('themes')}
sets = [[r['set_num'], r['name'], int(r['num_parts']), r['img_url'], int(r['year']), r['theme_id']] for r in rows('sets')]
figs = [[r['fig_num'], r['name'], int(r['num_parts']), r['img_url']] for r in rows('minifigs')]
latest = {}
for r in rows('inventories'):
    key = r['set_num']
    if key not in latest or int(r['version']) > int(latest[key]['version']):
        latest[key] = r
ids = {r['id']: key for key, r in latest.items()}
bundles = {}
for r in rows('inventory_sets'):
    if r['inventory_id'] in ids:
        bundles.setdefault(ids[r['inventory_id']], []).append([r['set_num'], int(r['quantity'])])
contents = {}
for r in rows('inventory_minifigs'):
    if r['inventory_id'] in ids:
        contents.setdefault(ids[r['inventory_id']], []).append([r['fig_num'], int(r['quantity'])])
if len(sets)<10000 or len(figs)<5000 or len(contents)<1000:
    raise ValueError('Niepełny katalog')
catalog = dict(date=datetime.now(timezone.utc).date().isoformat(), sets=sets, figs=figs, themes=themes, contents=contents, bundles=bundles)
Path('site/catalog.json').write_text(json.dumps(catalog, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
