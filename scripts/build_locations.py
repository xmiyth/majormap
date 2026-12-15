"""Build the offline picker snapshot from GeoNames (CC BY 4.0). No runtime requests."""
import io, json, urllib.request, zipfile
from pathlib import Path
base = 'https://download.geonames.org/export/dump/'
def get(name):
    return urllib.request.urlopen(base + name, timeout=90).read()
countries = {}
for row in get('countryInfo.txt').decode('utf-8').splitlines():
    if row.startswith('#') or not row: continue
    x = row.split('\t')
    if x[0] in ('AN', 'CS'): continue
    countries[x[0]] = {'code': x[0], 'name': x[4], 'cities': set()}
archive = zipfile.ZipFile(io.BytesIO(get('cities1000.zip')))
for row in archive.read('cities1000.txt').decode('utf-8').splitlines():
    x = row.split('\t')
    if x[8] in countries: countries[x[8]]['cities'].add(x[1])
result = [{**v, 'cities': sorted(v['cities'])} for v in sorted(countries.values(), key=lambda x: x['name'])]
path = Path(__file__).resolve().parents[1] / 'src/data/locations.json'
path.write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print({'countries': len(result), 'cities': sum(len(x['cities']) for x in result), 'bytes': path.stat().st_size, 'empty': [x['name'] for x in result if not x['cities']]})
