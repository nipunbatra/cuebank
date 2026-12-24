import React, {useEffect, useRef} from 'react'
import {ArrowUpRight, DownloadSimple, Microphone, Play, FilmStrip} from '@phosphor-icons/react'
import {PlayControl, Wave} from './Player'
import {clock, CopyButton} from './Discover'
import {byId} from './Mixer'
import videoKits from './video.json'
import './video.css'

export {videoKits}
export const release='https://github.com/nipunbatra/cuebank/releases/download/v2.0.0/'
const tracks=['Foreground','Background','Effects','Ambience']

function cueTime(t){
  return clock(t)+'.'+String(Math.round(t*100)%100).padStart(2,'0')
}

function Timeline({video,player}) {
  const active=player.now.id===video.id
  const needle=useRef(null)
  const elapsed=useRef(null)
  const percent=t=>(100*t/video.seconds)+'%'
  useEffect(()=>{
    let frame
    function update(){
      const at=active&&!player.audio.ended ? player.audio.currentTime : 0
      needle.current.style.left=percent(at)
      elapsed.current.textContent=clock(at)
      if(active&&player.now.playing) frame=requestAnimationFrame(update)
    }
    update()
    return ()=>cancelAnimationFrame(frame)
  },[active,player.now.playing,player.audio,video])
  return <section className="timeline" aria-label="Soundtrack timeline">
    <div className="transport">
      <PlayControl item={video} player={player}/>
      <div className="mix-title"><h2>{video.title}</h2>
        <div className="mono"><span ref={elapsed}>0:00</span> / {clock(video.seconds)}</div>
      </div>
      <Wave item={video} player={player}/>
      <a className="icon" href={video.url} download={'Cuebank - '+video.title+'.mp3'} aria-label="Download mix MP3" title="Download mix MP3"><DownloadSimple size={21}/></a>
    </div>
    <div className="video-tracks">
      <div className="track-labels">
        {tracks.map(track=><div key={track} data-track={track}>{track}</div>)}
      </div>
      <div className="lanes">
        {tracks.map(track=><div className="lane" key={track} data-track={track}>
          {video.cues.filter(c=>c.track===track).map(c=>
            <button key={c.at} title={cueTime(c.at)+' · '+c.title+' · '+c.use} aria-label={'Jump to '+c.title+' at '+cueTime(c.at)}
              onClick={()=>player.toggle(video,c.at/video.seconds)}
              style={{left:percent(c.at),width:percent(c.end-c.at)}}>
              <span>{c.title}</span>
            </button>)}
        </div>)}
        <div ref={needle} className="playhead"/>
        <div className="ruler mono">{Array.from({length:6},(_,i)=><span key={i}>{clock(video.seconds*i/5)}</span>)}</div>
      </div>
    </div>
    <div className="voice-slots"><Microphone size={17}/> Add narration
      {video.narration.map(([a,b])=><button key={a} className="mono" title="Play from here" onClick={()=>player.toggle(video,a/video.seconds)}>{clock(a)}–{clock(b)}</button>)}
    </div>
  </section>
}

export default function VideoKits({video,player,select,choose}){
  return <div id="browse" className="video-page">
    <div className="video-heading">
      <div>
        <h1>Video kits</h1>
        <p>Start with a complete soundtrack or edit the four WAV tracks separately.</p>
      </div>
      <CopyButton title="Copy kit link" value={new URL('?video='+video.slug,document.baseURI).href}/>
    </div>
    <div className="video-choices" role="group" aria-label="Choose a video kit">
      {videoKits.map(k=><button key={k.id} aria-pressed={k===video}
        onClick={()=>{if(video!==k){player.stop();select(k)}}}>
        <span className="mono"><FilmStrip size={16}/>{clock(k.seconds)}</span>
        <strong>{k.title}</strong>
      </button>)}
    </div>
    <Timeline video={video} player={player}/>
    <div className="kit-details">
      <div><h2>Cue sheet</h2><p>{video.story}</p></div>
      <a className="light-button" href={release+video.archive}><DownloadSimple size={18}/>Mix, 4 stems &amp; CSV</a>
    </div>
    <div className="cue-grid micro"><span>Time</span><span>In the edit</span><span>Source sound</span><span>Track</span></div>
    <ol>{video.cues.map(c=><li key={c.at+c.track} className="cue-grid" data-track={c.track}>
      <button className="cue-seek mono" title={'Play from '+cueTime(c.at)} onClick={()=>player.toggle(video,c.at/video.seconds)}>
        <Play size={12} weight="fill"/>{cueTime(c.at)}
      </button>
      <span>{c.use}</span>
      <a href={'?sound='+c.id} onClick={e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();choose(byId[c.id])}}}>
        {c.title}<ArrowUpRight size={14}/>
      </a>
      <span className="cue-track">{c.track}</span>
    </li>)}</ol>
    <p className="kit-howto">In your editor, place the four stems at 0:00 and mute the full mix. Keep the silence at the start of each stem so the cues stay in sync.</p>
  </div>
}
