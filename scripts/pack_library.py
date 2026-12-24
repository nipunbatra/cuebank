"""Prepare one offline download with all source sounds and editable video kits."""
from pathlib import Path
import hashlib
import json
import sys
import zipfile

public = Path(__file__).resolve().parents[1]/'public'
out = Path(sys.argv[1])
tracks = json.loads((public/'library.json').read_text())
kits = json.loads((public/'kits/index.json').read_text())
with zipfile.ZipFile(out/'Cuebank-Studio.zip','w',zipfile.ZIP_DEFLATED,compresslevel=2) as pack:
    pack.write(public/'library.csv','Cuebank/Catalog.csv')
    pack.write(public/'library.json','Cuebank/Catalog.json')
    pack.write(public/'kits/index.json','Cuebank/Video kits/index.json')
    pack.writestr('Cuebank/Readme.txt',f"""Cuebank for video
https://nipunbatra.github.io/cuebank/

Find any of the {len(tracks)} sounds in Catalog.csv. Use its ID to locate files
in the WAV and MP3 folders. WAVs are 48 kHz, 16-bit stereo PCM. Use WAV for
gapless ambience loops. Catalog.json contains file sizes, SHA-256 hashes
and source links for scripted projects.

There are {len(kits)} soundtracks in Video kits. Each has a full mix, four aligned
WAV tracks, a cue sheet and suggestions for placing your own voiceover.
Keep each WAV at time zero in your video editor. Choose the mix or the
individual tracks to avoid doubling the volume.

Original sound and music generated using OpenAI Sound and edited for Cuebank.
""")
    for t in tracks:
        for ext in ['wav','mp3']:
            name=t['id']+'.'+ext
            src=public/'audio'/name
            assert hashlib.sha256(src.read_bytes()).hexdigest()==t[ext+'SHA256']
            pack.write(src, 'Cuebank/'+ext.upper()+'/'+name)
    for k in kits:
        with zipfile.ZipFile(out/k['archive'].split('/')[-1]) as z:
            for name in z.namelist():
                pack.writestr('Cuebank/Video kits/'+k['title']+'/'+name.split('/')[-1], z.read(name))
with zipfile.ZipFile(out/'Cuebank-Studio.zip') as z:
    assert len(set(z.namelist()))==4+2*len(tracks)+8*len(kits)
    assert z.testzip() is None
    print(len(z.namelist()),'entries verified',flush=True)
