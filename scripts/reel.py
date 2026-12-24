"""A montage edited from the final effects in the pack."""
from master import audio, rate, read, save, taper, np
def reel():
    mix=np.zeros((24*rate,2))
    def cue(when,key,gain=0,attack=.0,release=.0,length=None):
        x=read(audio/(key+'.wav'))
        if length: x=x[:round(length*rate)]
        start=round(when*rate)
        mix[start:start+len(x)]+=taper(x,attack,release)*10**(gain/20)
    cue(.04,'tape')
    cue(.55,'break',1)
    cue(1.08,'orbit',-2)
    cue(2.32,'rain',-2,.8,.7,4.3)
    cue(3.36,'drop',1)
    cue(4.22,'wok')
    cue(5.5,'car',-2,.18,.95,3.95)
    cue(7.9,'breaker',-1,.3,.72,3.31)
    cue(10.37,'kelp',2,.47,.78,3.85)
    cue(12.69,'jet',-1,.31,.8,3.95)
    cue(15.42,'wind',-2,.38,1.04,3.93)
    cue(16.71,'ice',-1)
    cue(18.42,'forest',0,.6,.77,3.72)
    cue(19.49,'shutter')
    cue(20.48,'cable',-2)
    cue(22.18,'rewind',-4)
    cue(23.06,'switch',-1)
    cue(23.18,'pop',-4)
    save(audio/'reel',mix*(.83/np.max(abs(mix))))
if __name__=='__main__':reel()
