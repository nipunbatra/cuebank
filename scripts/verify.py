"""Check the public catalog, audio and pack before deployment."""
import hashlib
import json
import shutil
import subprocess
import wave
import zipfile
from collections import Counter
from pathlib import Path

root = Path(__file__).resolve().parents[1]
public = root/'public'
library = json.loads((root/'src/library.json').read_text())
catalog = json.loads((public/'catalog.json').read_text())
archive = public/'Cuebank-Vol-01.zip'
assert archive.stat().st_size == library['packBytes']
assert len(catalog) == len(library['items']) == len({item['id'] for item in catalog})
seen = set()

def check_pair(key, seconds):
    wav = public/'audio'/(key+'.wav')
    mp3 = wav.with_suffix('.mp3')
    raw = wav.read_bytes()
    assert raw[36:40] == b'data' and mp3.stat().st_size > 400, key
    with wave.open(str(wav)) as f:
        frames = f.getnframes()
        assert (f.getframerate(), f.getnchannels(), f.getsampwidth()) == (48000, 2, 2)
        assert abs(frames/48000 - seconds) <= .0001, key
        samples = memoryview(f.readframes(frames)).cast('h')
        assert 1000 < max(max(samples),-min(samples)) < 32000, key
    digest = hashlib.sha256(raw).digest()
    assert digest not in seen, key
    seen.add(digest)
    if shutil.which('ffmpeg'):
        decoded = subprocess.check_output(['ffmpeg','-v','error','-xerror','-i',
            str(mp3),'-ar','48000','-ac','2','-f','s16le','-'])
        assert abs(len(decoded)//4 - frames) <= 1152, key

with zipfile.ZipFile(archive) as pack:
    assert len(pack.namelist()) == len(catalog)*2+2
    for meta, item in zip(catalog, library['items']):
        assert all(meta[k]==item[k] for k in ('id','title','category','seconds'))
        assert meta['loop'] == (item['category']=='Ambience')
        assert len(item['peaks'])==260 and max(item['peaks'])==100
        check_pair(meta['id'],meta['seconds'])
        for ext in ['wav','mp3']:
            name = '/'.join(['Cuebank Vol 01',ext.upper(),item['category'],item['title']+'.'+ext])
            assert pack.read(name)==(public/meta[ext]).read_bytes(), name
    assert pack.read('Cuebank Vol 01/catalog.csv') == (root/'scripts/catalog.csv').read_bytes()
    assert pack.testzip() is None

check_pair('reel',library['reel']['seconds'])
print(len(catalog),'effects plus the reel passed. MP3 decoding:',bool(shutil.which('ffmpeg')))
print(dict(Counter(i['category'] for i in catalog)))

scores = json.loads((root/'src/scores.json').read_text())
for item in scores['items']+[scores['reel']]:
    check_pair(item['id'],item['seconds'])
print(len(scores['items']),'scores plus their preview passed')

check_pair('regions-reel',56)
records=json.loads((public/'library.json').read_text())
assert len(records)==len(catalog)+len(scores['items'])
for r in records:
    for kind in ('wav','mp3'):
        raw=(public/'audio'/(r['id']+'.'+kind)).read_bytes()
        assert len(raw)==r[kind+'Bytes'] and hashlib.sha256(raw).hexdigest()==r[kind+'SHA256']
print('Verified project catalog and hashes')
