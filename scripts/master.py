"""Cut and level the source takes. Requires Python 3, NumPy and ffmpeg."""
import csv, sys, wave, subprocess, json, zipfile
import numpy as np
from pathlib import Path
root=Path(__file__).resolve().parent.parent
public=root/'public'
audio=public/'audio'
catalog=list(csv.DictReader((root/'scripts/catalog.csv').read_text().splitlines()))
rate=48000

def read(path):
    with wave.open(str(path)) as f:
        assert f.getnchannels()==2 and f.getsampwidth()==2 and f.getframerate()==rate
        return np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').reshape(-1,2).astype('float64')/32768

def save(path,x):
    assert abs(x).max() < 1
    with wave.open(str(path.with_suffix('.wav')),'wb') as f:
        f.setparams((2,2,rate,0,'NONE','not compressed'))
        f.writeframes(np.rint(x*32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(path.with_suffix('.wav')),'-codec:a','libmp3lame','-q:a','2',str(path.with_suffix('.mp3'))],check=True)

def taper(x,attack,release):
    x=x.copy()
    for y,t in [(x,attack),(x[::-1],release)]:
        n=min(len(y)//2,round(t*rate))
        if n: y[:n]*=np.sin(np.linspace(0,np.pi/2,n)[:,None])**2
    return x

def join(x,secs):
    # The wrap is an unmodified pair of neighboring samples from inside the source.
    n=round(rate*secs)
    t=np.linspace(0,np.pi/2,n)[:,None]
    seam=x[-n:]*np.cos(t)+x[:n]*np.sin(t)
    return np.concatenate([x[n:-n],seam])

def level(x,bed=False,trim=0):
    ms10=rate//100
    env=(x[:len(x)//ms10*ms10].reshape(-1,ms10*2)**2).mean(axis=1)
    active=np.sqrt(np.max(np.convolve(env,np.ones(12)/12)))
    gain=min(10**((-21 if bed else -15)/20)/active,0.81/np.max(abs(x)))
    return x*gain*10**(trim/20)

def peaks(x):
    a=[np.abs(s).max() for s in np.array_split(x,260)]
    return np.rint(100*(np.array(a)/max(a))**0.66).astype(int).tolist()

cuts={'ice':(.38,2.99),'break':(0,1.39),'tape':(.17,1.2),'wind':(.7,11.8),'wok':(0,3.7)}
# Center short piercing cues below the heavy hits. Let the longer engine pass fall away.
trims={'pop':-5,'unlock':-6,'rewind':-4,'whip':-2,'drop':-3,'ice':-2,'car':-2,'jet':-2,'thud':-2,'cable':-3,'orbit':-2,'city':-3,'forest':-4,'wind':-2}
def master(folder):
    for item in catalog:
        key=item['id']
        x=read(folder/(key+'.wav'))
        x-=x.mean(axis=0)
        if key in cuts:
            a,b=cuts[key]
            x=x[int(a*rate):int(b*rate)]
        assert abs(x).max()>0.0002,key
        if item['category']=='Ambience':
            x=join(x,1.6)
        else:
            hit=np.nonzero(abs(x).max(axis=1)>0.005*abs(x).max())[0]
            x=x[max(0,hit[0]-720):hit[-1]+3600]
            if key == 'car':
                x=taper(x,0.28,1.15)
            else:
                x=taper(x,0.0015,0.045)
        # Control isolated spikes on dry paper, rain and metal without crushing the tail.
        if key in {'page','rain','wok','switch','click'}:
            x=np.tanh(x*(2.6 if key in {'rain','page'} else 1.7)/np.max(abs(x)))
        x=level(x,item['category']=='Ambience',trims.get(key,0))
        save(audio/key,x)

def package():
    index=[]
    files=[]
    for item in catalog:
        key=item['id']
        x=read(audio/(key+'.wav'))
        index.append(dict(item,seconds=round(len(x)/rate,4),peaks=peaks(x)))
        for extension in ('wav','mp3'):
            files.append((audio/(key+'.'+extension),'Cuebank Vol 01/'+extension.upper()+'/'+item['category']+'/'+item['title']+'.'+extension))
    with zipfile.ZipFile(public/'Cuebank-Vol-01.zip','w',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
        for source,name in files:z.write(source,name)
        z.write(root/'scripts/catalog.csv','Cuebank Vol 01/catalog.csv')
        z.writestr('Cuebank Vol 01/Readme.txt','Cuebank, Vol. 01\n\nStereo effects made with OpenAI Sound, edited for this collection.\nAll WAV files are 48 kHz, 16-bit PCM. Use WAV for seamless ambience loops. MP3 copies are included for sharing.\n\nhttps://nipunbatra.github.io/cuebank/\n')
    reel=read(audio/'reel.wav')
    (root/'src/library.json').write_text(json.dumps(dict(items=index,reel=dict(id='reel',title='Volume 01 preview',seconds=len(reel)/rate,peaks=peaks(reel)),packBytes=(public/'Cuebank-Vol-01.zip').stat().st_size),separators=(',',':'))+'\n')

if __name__=='__main__':
    if len(sys.argv)>1:master(Path(sys.argv[1]))
    else:package()
