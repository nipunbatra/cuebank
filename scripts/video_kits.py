"""Edit the existing Cuebank recordings into aligned stereo tracks for video."""
import shutil
import sys
import tempfile
import wave
import zipfile

from master import audio, csv, json, np, Path, peaks, public, rate, read, save, taper

# Each edit uses only the finished WAVs in public/audio. All times in seconds.
def clip(track, key, at, use, db, duration=None, offset=0, fades=None):
    return dict(track=track, id=key, at=at, use=use, db=db, duration=duration,
                offset=offset, fades=fades)

def feature(key, at, use, db=0, *edit):
    return clip('Foreground', key, at, use, db, *edit)

def bed(key, at, duration, offset=0, db=-5):
    return clip('Background', key, at, 'Narration', db, duration, offset, (.75, 1.1))

def fx(key, at, use, db=-6):
    return clip('Effects', key, at, use, db)

def room(key, at, duration, db=-14):
    return clip('Ambience', key, at, 'Location sound', db, duration, 0, (.5, .8))

edits = [
    ('demo', 'Product demo', 60, 'Introduce a tool, walk through two steps and end with a call to action.',
     [(5, 23), (28, 46)], [
        feature('prism', 0, 'Title'),
        room('studio', 2, 47, -9),
        bed('laneway', 3.5, 20.5, 1),
        fx('click', 5, 'Open app'), fx('keyboard', 11.4, 'Type a command', -9),
        fx('cursor', 18.2, 'Animate counter', -5), fx('swirl', 23.4, 'Change view', -4),
        feature('pivot', 24, 'Chapter'), bed('laneway', 26.5, 21.5, 23),
        fx('slide', 29, 'Show panel'), fx('blip', 36, 'Plot a point', -8),
        fx('unlock', 46, 'Show result'), feature('orbitend', 48.3, 'End screen', -1)
    ]),
    ('lesson', 'Quiz lesson', 45, 'Set up a question, leave a thinking pause and reveal the answer.',
     [(5, 16), (23, 30)], [
        feature('seed', 0, 'Title'), room('studio', 1, 32, -8),
        bed('timelapse', 4.5, 12.5, 10, -9), fx('chalk', 6, 'Draw diagram', -7),
        fx('pen', 13, 'Underline'), fx('page', 16, 'Turn page', -8),
        feature('riddle', 17, 'Thinking pause'), fx('flash', 22, 'Reveal answer', -7),
        bed('timelapse', 22.35, 8.65, 30, -9), fx('book', 30, 'Close book', -8),
        feature('signoff', 31.2, 'End card', -1), fx('crowd', 33, 'Applause', -11)
    ]),
    ('field', 'India field diary', 90, 'Follow a campus visit from arrival to a Garba celebration at dusk.',
     [(8, 33), (57, 78)], [
        room('campus', 0, 35, -10), feature('peacock', .25, 'Opening titles'),
        fx('gravel', 4.6, 'Arrive on foot', -9), bed('indigo', 7, 27, 8),
        fx('bag', 14, 'Unpack gear'), fx('shutter', 25, 'Take photo'),
        fx('silk', 33.4, 'Reveal location'), feature('garba', 34, 'Festival montage', -2, 21, 8, (.15, .95)),
        fx('crowd', 51.5, 'Audience', -8), room('crickets', 53, 37, -16),
        bed('indigo', 55, 24.8, 46), fx('shutter', 70, 'Final portrait'),
        fx('page', 79, 'Turn to credits'), feature('porch', 80, 'Credits', -1, 10, 6.95, (.22, .7))
    ]),
    ('documentary', 'Short documentary', 120, 'Open on a wide shot, investigate the evidence and let the landscape take over.',
     [(10, 38), (42, 69)], [
        room('wind', 0, 11, -14), feature('arch', .2, 'Opening titles'),
        room('studio', 8, 62, -10), bed('archive', 9, 30, 4),
        fx('type', 12, 'Date caption'), fx('page', 26, 'Archive photo'),
        fx('door', 39, 'Change room', -7), bed('archive', 41, 29, 38),
        fx('pencil', 51, 'Mark evidence'), fx('swell', 66.1, 'Build to reveal', -9),
        room('forest', 69, 31, -15), feature('blueridge', 70, 'Landscape reveal', -1, 28, 49, (.8, 1.9)),
        feature('curtain', 98, 'Rolling credits', -2)
    ]),
    ('reel', 'City reel', 30, 'Cut a fast city montage around the train doors, street shots and a freeze frame.',
     [(3, 9)], [
        room('metro', 0, 10.5, -12), fx('slate', .08, 'Cold open', -4),
        feature('pivot', .48, 'Title'), bed('laneway', 2.8, 7.2, 15, -4),
        fx('cut', 9.72, 'Whip pan'), room('city', 9.8, 20, -17),
        feature('daytrip', 10, 'Street montage', -2, 17, 7.9, (.03, .4)),
        fx('snap', 15, 'Match cut', -4), fx('shutter', 21, 'Portrait', -3),
        fx('shutter', 26.88, 'Freeze frame', -3), feature('pivot', 27.3, 'Logo')
    ]),
    ('travel', 'River journey', 75, 'Move from a station to a quiet river with sparse East Asian plucked strings.',
     [(5, 28), (35, 55)], [
        room('train', 0, 12, -11), feature('fold', .25, 'Title'),
        bed('paperlake', 3.6, 25, 7, -6), room('stream', 10, 48, -14),
        fx('gravel', 11, 'Step off the train', -10), fx('shutter', 26, 'Detail shot'),
        feature('fold', 30, 'Section break', -1), bed('paperlake', 33, 23, 33, -6),
        fx('drop', 47, 'Water close-up', -5), room('forest', 56, 19, -13),
        feature('river', 56.5, 'Scenic finale', -2, 18.5, 38.7, (1.2, .65))
    ])
]
tracks = ['Foreground', 'Background', 'Effects', 'Ambience']
source = {r['id']: r for r in json.loads((public/'library.json').read_text())}
web = public/'kits'
web.mkdir(exist_ok=True)

def edit_kit(slug, title, seconds, story, narration, cues, directory, output):
    directory.mkdir()
    stems = {track: np.zeros((seconds*rate,2)) for track in tracks}
    rows = []
    for c in sorted(cues, key=lambda c:c['at']):
        info = source[c['id']]
        x = read(audio/(c['id']+'.wav'))[round(rate*c['offset']):]
        if c['duration']:
            n = round(rate*c['duration'])
            if n > len(x):
                assert info['loop'], c
                x = np.tile(x, ((n+len(x)-1)//len(x),1))
            x = x[:n]
        attack, release = c['fades'] or (0,0)
        first = round(rate*c['at'])
        assert 0 <= first and 0 < len(x) <= seconds*rate-first, c
        stems[c['track']][first:first+len(x)] += taper(x,attack,release)*10**(c['db']/20)
        rows.append(dict(at=c['at'], end=round((first+len(x))/rate,4), track=c['track'],
                         use=c['use'], title=info['title'], id=c['id'], offset=c['offset'],
                         gainDb=c['db'], fadeIn=attack, fadeOut=release, page=info['page']))
    mix = sum(stems.values())
    assert max(np.max(abs(x)) for x in [mix,*stems.values()]) < .94
    save(directory/'Mix',mix)
    shutil.copyfile(directory/'Mix.mp3', web/(slug+'.mp3'))
    # Verify the exported stems sum to the mix within PCM16 rounding error.
    rendered = np.zeros_like(mix)
    for name, samples in stems.items():
        path = directory/(name+'.wav')
        with wave.open(str(path),'wb') as f:
            f.setparams((2,2,rate,0,'NONE','not compressed'))
            f.writeframes(np.rint(samples*32767).astype('<i2').tobytes())
        rendered += read(path)
    assert np.max(abs(rendered-read(directory/'Mix.wav'))) <= 2/32768
    with (directory/'Cues.csv').open('w', newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    voice = ' and '.join(f'{a}–{b}s' for a,b in narration)
    (directory/'Readme.txt').write_text(f"""Cuebank / {title} / {seconds} seconds
{story}

Drop Mix.wav at zero for the whole soundtrack. Mix.mp3 is a listening copy.
For independent control, mute Mix and align Foreground.wav, Background.wav,
Effects.wav and Ambience.wav at zero. Keep their leading silence.
Add your voice on a separate track. Suggested narration windows are {voice}.
All WAVs are 48 kHz stereo PCM16. Check the final level after adding speech.

Cues.csv lists source links and edit decisions in seconds. Offset is measured
from the start of the source WAV. Ambience repeats as needed.
Original audio made with OpenAI Sound and edited for Cuebank.
https://nipunbatra.github.io/cuebank/?video={slug}
""")
    name = 'Cuebank-'+slug+'.zip'
    with zipfile.ZipFile(output/name,'w',zipfile.ZIP_DEFLATED,compresslevel=3) as z:
        for path in sorted(directory.iterdir()):
            z.write(path, 'Cuebank '+title+'/'+path.name)
    with zipfile.ZipFile(output/name) as z:
        assert len(z.namelist())==8 and z.testzip() is None
    print(slug, len(rows), round(np.max(abs(mix)),3), flush=True)
    return dict(id='video-'+slug, slug=slug, title=title, seconds=seconds, story=story,
                narration=narration, cues=rows, url='./kits/'+slug+'.mp3', peaks=peaks(mix),
                archive=name, size=(output/name).stat().st_size)

def write_index(kits):
    (public.parent/'src/video.json').write_text(json.dumps(kits,separators=(',',':'))+'\n')
    data=[]
    for kit in kits:
        entry={k:v for k,v in kit.items() if k!='peaks'}
        entry['url']='https://nipunbatra.github.io/cuebank/'+kit['url'][2:]
        entry['archive']='https://github.com/nipunbatra/cuebank/releases/download/v2.0.0/'+kit['archive']
        entry['page']='https://nipunbatra.github.io/cuebank/?video='+kit['slug']
        data.append(entry)
    (web/'index.json').write_text(json.dumps(data,indent=2)+'\n')

if __name__ == '__main__':
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        kits = [edit_kit(*e,Path(temp)/e[0],out) for e in edits]
        write_index(kits)
        for ext in ['wav','mp3']:
            shutil.copyfile(Path(temp)/'demo'/('Mix.'+ext),out/('Cuebank-Product-Demo.'+ext))
