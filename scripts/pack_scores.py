"""Bundle large files at deploy time to keep the ZIP out of git."""
from pathlib import Path
import sys, zipfile, json
folder = Path(__file__).resolve().parents[1]/'public'
output = Path(sys.argv[1])
with zipfile.ZipFile(output,'w',zipfile.ZIP_DEFLATED,compresslevel=2) as z:
    for track in json.loads((folder/'scores.json').read_text()):
        for kind in ['wav','mp3']:
            z.write(folder/track[kind], 'Cuebank Scores/'+kind.upper()+'/'+track['title']+'.'+kind)
    z.write(folder.parent/'scripts/scores.csv','Cuebank Scores/scores.csv')
    z.writestr('Cuebank Scores/Readme.txt','Cuebank instrumental scores, volume 01\n\nOriginal instrumental audio generated with OpenAI Sound. Edited for duration, fades and level balance. Each WAV is 48 kHz, 16-bit stereo PCM. MP3 copies and a cue list are included.\n\nhttps://nipunbatra.github.io/cuebank/?tab=scores\n')
with zipfile.ZipFile(output) as z:
    assert z.testzip() is None
    print('Verified',len(z.namelist()),'entries in',output.name)
