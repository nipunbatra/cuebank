"""Edits of supplied stereo Sound takes. No synthesized audio."""
import sys
from master import root, rate, audio, read, save, taper, Path, csv, np, json, peaks

# Cut to the usable tail, balance integrated loudness and preserve the stereo image.
score_edits = {
    'margin': (0,147,4.3,1),
    'vector': (0,128,5.1,1),
    'courtyard': (0,138,-4.8,.8),
    'horizon': (0,147,4.2,.7),
    'afterhours': (0,150,2,.35),
    'proof': (1.85,149,-4.1,.9),
    'timelapse': (0,113.5,-2.2,.8),
    'latitude': (0,135,-1.2,7.5),
    'neem':(3,133.5,3.2,.7),'stepwell':(0,122,12.1,.8),
    'kaveri':(.73,57.6,-.5,.7),'saffron':(1.92,126.3,7.0,.8),
    'cedar':(.2,130.2,9.2,.9),'river':(1.5,58.7,-1.1,.7),
    'lantern':(1.94,121.8,7.5,.8),'moonjar':(1.19,57.6,1.4,.7)
}
long_edits = {
    'launch':(.14,25.6,.12,1.4,1.3),
    'avalanche':(.26,26.4,.05,1.0,2.0),
    'storm':(0,30,.5,1.3,-2),
    'foundry':(.28,12.0,.03,1.45,-1.8),
    'gate':(.26,17.5,.04,.7,-.4),
    'coast':(0,45,.5,1.4,9.6)
}
def balance(d):
    for key,(a,b,db,fade) in score_edits.items():
        name='latitude2' if key=='latitude' else key
        x=read(d/(name+'.wav'))[round(a*rate):round(b*rate)]
        pauses={'cedar':(60.34,62.28),'lantern':(56.56,59.81),'saffron':(56.97,59.72)}
        if key in pauses:
            before,after=pauses[key]
            x=np.concatenate((taper(x[:round((before-a)*rate)],0,.11),taper(x[round((after-a)*rate):],.08,0)))
        if key=='vector':
            # Remove only the quiet portion of the break between the two passages.
            x=np.concatenate((taper(x[:int(rate*56.31)],0,.09),taper(x[int(rate*59.84):],.055,0)))
        save(audio/key,taper(x,.008,fade)*10**(db/20))
    for key,(a,b,attack,fade,db) in long_edits.items():
        x=read(d/(key+'.wav'))[round(a*rate):round(b*rate)]
        if key=='storm':
            # Retain the thunderclap while bringing up the preceding rain.
            x=x*np.interp(np.arange(len(x))/rate,[0,10,12.3,14,19],[4,4,1,1,2.1])[:,None]
        save(audio/key,taper(x,attack,fade)*10**(db/20))

def index():
    items=[]
    for entry in csv.DictReader((root/'scripts/scores.csv').read_text().splitlines()):
        x=read(audio/(entry['id']+'.wav'))
        items.append(dict(entry,score=True,seconds=round(len(x)/rate,4),peaks=peaks(x)))
    # Audition reel with short, separate excerpts of each finished track.
    excerpts=[]
    for track,at in zip(items,[7,20,12,39,9,23,22,4,23,10,9,67,65,19,17,11]):
        x=read(audio/(track['id']+'.wav'))[rate*at:rate*(at+7)]
        excerpts.append(taper(x,.28,.63))
    save(audio/'regions-reel',np.concatenate(excerpts[8:]))
    reel=np.concatenate(excerpts)
    save(audio/'scores-reel',reel)
    data=dict(items=items,reel=dict(id='scores-reel',title='Instrumental preview',seconds=len(reel)/rate,peaks=peaks(reel)))
    (root/'src/scores.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
    for i in items:
        del i['peaks']
        i.update(wav='audio/'+i['id']+'.wav',mp3='audio/'+i['id']+'.mp3')
    (root/'public/scores.json').write_text(json.dumps(items,indent=2)+'\n')

if __name__=='__main__':
    if len(sys.argv)>1:balance(Path(sys.argv[1]))
    index()
