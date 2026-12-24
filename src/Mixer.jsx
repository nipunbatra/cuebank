import React, {useEffect, useState} from 'react'
import {DownloadSimple, Play, Stop, Trash, Plus, Stack} from '@phosphor-icons/react'
import {renderMix} from './mix'
import data from './library.json'

import scores from './scores.json'
export const byId = Object.fromEntries([...data.items,...scores.items].map(item=>[item.id,item]))
export const layer = (id, level=80, start=0) => ({
  id,level,start,times:1,bed:byId[id].category==='Ambience'
})
const scenes = [
  ['Frozen lake',[layer('wind',50),layer('ice',90,1.2),layer('cable',28,2.2)]],
  ['Night drive',[layer('rain',68),layer('city',34),layer('car',94,1.5)]],
  ['Slide reveal',[layer('swoop',54),layer('stamp',74,1.28),layer('shimmer',42,1.36)]],
  ['Deep dive',[layer('breaker',68),layer('kelp',90,2.1),layer('drop',78,4.5)]]
]
export default function Mixer({layers,setLayers,close,player}) {
  const [mix,setMix] = useState(null)
  const [error,setError] = useState(false)
  const [revision,retry]=useState(0)
  const duration=Math.max(0,...layers.map(l=>l.start+byId[l.id].seconds*l.times))
  const range=Math.max(12,...layers.map(l=>l.start),...layers.map(l=>Math.ceil(byId[l.id].seconds*l.times)))
  const playing=player.now.id==='mix' && player.now.playing
  const silent=layers.every(l=>l.level===0)

  useEffect(()=>{
    let alive=true, url
    setError(false)
    setMix(null)
    const timer=setTimeout(async()=>{
      if(!layers.length || silent) return
      try {
        const wav=await renderMix(layers)
        if(!alive) return
        url=URL.createObjectURL(wav)
        setMix({url,id:'mix',seconds:duration})
      }catch{if(alive)setError(true)}
    },140)
    return ()=>{alive=false;clearTimeout(timer);if(url)URL.revokeObjectURL(url)}
  },[layers,revision])

  function change(next){
    player.stop()
    setMix(null)
    setLayers(next)
  }
  function update(id,values){
    change(layers.map(l=>l.id===id?{...l,...values}:l))
  }
  return <>
    <h2>Mixer</h2>
    <p className="sub">{layers.length?'Set levels and start times. Changes stay in this browser.':'Combine up to six sounds. Start with a scene or add sounds from the library.'}</p>
    {!layers.length && <div className="scenes mt-6">
      {scenes.map(([name,tracks])=><button className="scene" key={name} onClick={()=>change(tracks)}>
        <Stack size={24}/><span><strong>{name}</strong><small>{tracks.map(t=>byId[t.id].title).join(' + ')}</small></span>
        <Plus size={19}/>
      </button>)}
    </div>}
    {layers.length>0 && <div className="tracks">
      {layers.map(l=><div className="track" key={l.id}>
        <div className="flex items-center gap-3">
          <h3>{byId[l.id].title}</h3>
          {l.bed && <select aria-label={'Repeats of '+byId[l.id].title} value={l.times} onChange={e=>update(l.id,{times:+e.target.value})}>
            {[1,2,3,4].map(t=><option value={t} key={t}>{t}×</option>)}
          </select>}
          <button className="icon ml-auto" aria-label={'Remove '+byId[l.id].title} title="Remove layer" onClick={()=>change(layers.filter(a=>a.id!==l.id))}><Trash size={18}/></button>
        </div>
        <div className="grid grid-cols-2 gap-6">
          <label>Level <span>{l.level}%</span>
            <input aria-label={byId[l.id].title+' level'} type="range" value={l.level} min={0} max={100} onChange={e=>update(l.id,{level:+e.target.value})}/>
          </label>
          <label>Start <span>{l.start.toFixed(2)}s</span>
            <input aria-label={byId[l.id].title+' start'} type="range" value={l.start} min={0} max={range} step=".05" onChange={e=>update(l.id,{start:+e.target.value})}/>
          </label>
        </div>
      </div>)}
    </div>}
    <div className="pt-4 flex items-center justify-between gap-3">
      {layers.length<6?<button className="text-action" onClick={close}><Plus size={16}/> Add sounds</button>:<span>6 layers</span>}
      {layers.length>0 && <span className="mono text-xs">{duration.toFixed(2)}s · Stereo</span>}
    </div>
    {layers.length>0 && <div className="mix-controls">
      {error?<p role="alert">Couldn’t load the audio. <button className="underline" onClick={()=>retry(revision+1)}>Try again</button></p>:
      silent?<p>Raise a level to hear the mix.</p>:<>
        <button className="dark-button" disabled={!mix} onClick={()=>playing?player.stop():player.toggle(mix)}>
          {playing?<Stop weight="fill"/>:<Play weight="fill"/>}{playing?'Stop':mix?'Play mix':'Preparing…'}
        </button>
        <a className="light-button" aria-disabled={!mix} href={mix?.url} download="Cuebank-Mix.wav"><DownloadSimple size={18}/>Export WAV</a>
      </>}
    </div>}
  </>
}
