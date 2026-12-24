import React, {useRef,useState,useEffect} from 'react'
import {LinkSimple,DownloadSimple,SkipBack,SkipForward, X, Copy, FileAudio, Check} from '@phosphor-icons/react'
import {PlayControl,Wave} from './Player'
import {byId} from './Mixer'

export const kits={
  'Lectures':['seed','riddle','chalk','book','pen','studio','linen','margin','proof','marker','pencil','page','click','blip','unlock','flash','negative','slide','kaveri'],
  'Product demos':['prism','pivot','orbitend','cursor','glow','laneway','vector','stepwell','latitude','keyboard','pop','click','dial','whip','slide','zip','shimmer','stamp'],
  'Fieldwork':['campus','peacock','indigo','garba','gravel','bag','saffron','courtyard','neem','river','forest','crickets','rain','stream','train','city','coast','shutter'],
  'Intros & outros':['prism','seed','arch','peacock','signoff','porch','orbitend','curtain','slate','latitude','horizon','lantern','timelapse','swoop','orbit','glitch','bass','cable','ice','gate','slam'],
  'Quiet scenes':['paperlake','trace','studio','linen','proof','cedar','moonjar','neem','margin','kaveri','afterhours','rain','wind','fire','kelp']
}
export const scoreGroups={
  Intros:['prism','seed','arch','peacock','latitude'],
  Background:['linen','indigo','trace','archive','laneway','paperlake','margin','proof','afterhours','neem','moonjar','cedar','vector','kaveri','river','courtyard'],
  Foreground:['daytrip','sprint','garba','blueridge','latitude','horizon','stepwell','lantern','timelapse','saffron'],
  Chapters:['pivot','leaf','riddle','fold'],
  Outros:['signoff','porch','orbitend','curtain'],
  Indian:['neem','stepwell','kaveri','saffron','indigo','peacock','garba'],
  'East Asian':['cedar','river','lantern','moonjar','paperlake','fold'],
  Narration:['linen','indigo','trace','archive','laneway','paperlake','margin','proof','afterhours','horizon','neem','cedar','moonjar','river'],
  Demos:['prism','pivot','orbitend','laneway','vector','timelapse','afterhours','stepwell','lantern'],
  Cinematic:['arch','curtain','blueridge','archive','margin','horizon','proof','saffron','river'],
  Upbeat:['daytrip','garba','sprint','signoff','timelapse','courtyard','latitude','vector','stepwell','lantern']
}
const synonyms={
  whoosh:'swish swoosh sweep swish transition',motion:'animation',cinematic:'film movie scene',
  interface:'user feedback app ux ui web',ambience:'ambient background soundscape loop',
  foley:'physical object everyday',impacts:'impact hit punch',indian:'india desi south asia',
  japanese:'japan east asia oriental',chinese:'china east asia oriental',korean:'korea east asia oriental',
  narration:'voiceover explainer teaching lecture speech',demos:'demo tutorial screencast product',
  intros:'opener opening logo title',outros:'ending closer credits end screen',chapters:'bumper interlude change',
  foreground:'montage feature',background:'underscore bed',upbeat:'happy energetic bright',quiet:'soft gentle calm slow',water:'liquid'
}
export function matches(item,query) {
  const groups=[...Object.entries(kits),...Object.entries(scoreGroups)].filter(([,ids])=>ids.includes(item.id)).map(([name])=>name)
  const raw=[item.id,item.title,item.category,item.tags,item.description,...groups,item.score?'music instrumental score soundtrack':'effect sfx audio'].join(' ').toLowerCase()
  const index=raw+' '+Object.entries(synonyms).filter(([word])=>raw.includes(word)).map(([,extra])=>extra).join(' ')
  return query.toLowerCase().trim().replace(/[-_,]+/g,' ').split(/\s+/).every(term=>index.includes(term))
}
export function clock(t) {
  const s=Math.floor(t||0)
  return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
}
export function PlayerBar({player,items,onDownload}) {
  const item=byId[player.now.id]
  const elapsed=useRef(null)
  useEffect(()=>{
    if(!item) return
    function tick(){if(elapsed.current)elapsed.current.textContent=clock(player.audio.currentTime)}
    tick()
    player.audio.addEventListener('timeupdate',tick)
    return ()=>player.audio.removeEventListener('timeupdate',tick)
  },[player.audio,item])
  if(!item || !items.includes(item))return null
  function step(d){player.toggle(items[(items.indexOf(item)+d+items.length)%items.length])}
  return <aside className="player-bar" aria-label="Now playing">
    <div className="frame">
      <button className="icon" aria-label="Previous sound" onClick={()=>step(-1)}><SkipBack weight="fill" size={18}/></button>
      <PlayControl item={item} player={player} compact loop={player.audio.loop}/>
      <button className="icon" aria-label="Next sound" onClick={()=>step(1)}><SkipForward weight="fill" size={18}/></button>
      <span className="current-title">{item.title}</span>
      <span className="elapsed mono" ref={elapsed}/>
      <Wave item={item} player={player} loop={player.audio.loop}/>
      <span className="mono total">{item.seconds<1?item.seconds.toFixed(2)+'s':clock(item.seconds)}</span>
      <button className="icon" aria-label="Get current sound" onClick={()=>onDownload(item)}><DownloadSimple size={21}/></button>
      <button className="icon" aria-label="Dismiss player" onClick={player.stop}><X size={18}/></button>
    </div>
  </aside>
}

export function CopyButton({title, value, Icon=LinkSimple}) {
  const [label,setLabel]=useState('')
  return <button type="button" className="text-action" onClick={async()=>{
    try{await navigator.clipboard.writeText(value);setLabel('Copied')}
    catch {setLabel('Select link');window.prompt('Copy this reference',value)}
    setTimeout(()=>setLabel(''),1800)
  }}>{label==='Copied'?<Check size={16}/>:<Icon size={16}/>} {label||title}</button>
}

export function Reference({item}) {
  const page=new URL('?sound='+item.id,document.baseURI).href
  return <section className="reference">
    <div className="micro">Use in a project</div>
    <div className="copy-links">
      <CopyButton title="Page link" value={page}/>
      <CopyButton title="WAV link" value={new URL('./audio/'+item.id+'.wav',document.baseURI).href} Icon={FileAudio}/>
      <CopyButton title="Markdown" value={'['+item.title+' · Cuebank]('+page+')'} Icon={Copy}/>
    </div>
    <div className="ref-id"><code>{item.id}</code><CopyButton title="Copy ID" value={item.id} Icon={Copy}/></div>
  </section>
}

export function ProjectPack({items}) {
  const [format,setFormat]=useState('wav')
  const [status,setStatus]=useState('')
  const [download,setDownload]=useState(null)
  const [error,setError]=useState('')
  const [name,setName]=useState('My project')
  const cancel=useRef(new AbortController())
  useEffect(()=>()=>cancel.current.abort(),[])
  useEffect(()=>()=>{if(download)URL.revokeObjectURL(download)},[download])
  async function build(){
    const signal=cancel.current.signal
    try {
      setStatus('Preparing…')
      setError('')
      const [{Zip,ZipPassThrough,strToU8},response]=await Promise.all([import('fflate'),fetch('./library.json',{signal})])
      if(!response.ok)throw Error()
      const all=await response.json()
      const list=items.map(i=>all.find(x=>x.id===i.id))
      const chunks=[]
      const zip=new Zip((err,chunk,final)=>{
        if(err)throw err
        chunks.push(chunk)
        if(final && !signal.aborted){
          setDownload(URL.createObjectURL(new Blob(chunks,{type:'application/zip'})))
          setStatus('')
        }
      })
      function include(filename,bytes){
        const file=new ZipPassThrough(filename)
        zip.add(file)
        file.push(bytes,true)
      }
      include('cuebank.json',strToU8(JSON.stringify(list,null,2)))
      include('sources.md',strToU8('# '+name+'\n\n'+list.map(i=>'- ['+i.title+']('+i.page+') · '+i.id+'.'+format+' · '+i.seconds+'s').join('\n')))
      for(const [i,info] of list.entries()){
        setStatus('Packing '+(i+1)+' of '+list.length)
        const res=await fetch('./audio/'+info.id+'.'+format,{signal})
        if(!res.ok)throw Error()
        const buf=await res.arrayBuffer()
        if(buf.byteLength!==info[format+'Bytes'])throw Error()
        include(info.id+'.'+format, new Uint8Array(buf))
      }
      zip.end()
    }catch{if(!signal.aborted){setStatus('');setError('A file didn’t load. Try again when you’re connected.')}}
  }
  const file=(name.trim().replace(/[^\p{L}\p{N}_ -]+/gu,'').trim()||'Cuebank')+'.zip'
  return <>
    <h2>Project pack</h2>
    <p className="sub">{items.length} selected {items.length===1?'sound':'sounds'} with source links and a JSON catalog. Your selection stays in this browser.</p>
    <label className="pack-input">Project name
      <input value={name} maxLength={70} disabled={!!status} onChange={e=>{setName(e.target.value);setDownload(null)}}/>
    </label>
    <label className="pack-input">Audio format
      <select value={format} disabled={!!status} onChange={e=>{setFormat(e.target.value);setDownload(null)}}>
        <option value="wav">WAV · 48 kHz stereo · {Math.ceil(items.reduce((s,i)=>s+i.seconds,0)*.192)} MB</option>
        <option value="mp3">MP3 · Smaller files</option>
      </select>
    </label>
    <div className="project-list">{items.map(i=><div key={i.id}>{i.title}<code>{i.id}</code></div>)}</div>
    {error && <p role="alert">{error}</p>}
    {download?<a className="dark-button w-full" download={file} href={download}><DownloadSimple size={18}/>Download ZIP</a>:
       <button className="dark-button w-full" disabled={!!status} onClick={build}>{status||'Prepare ZIP'}</button>}
  </>
}
