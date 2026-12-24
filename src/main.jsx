import React, {useEffect, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Heart, SlidersHorizontal, MagnifyingGlass, DownloadSimple, Plus, Check, X,
  Repeat, ArrowsDownUp, ArrowUpRight, CaretDown, Lightning, CursorClick, Wind,
  HandPalm, WaveSine, MusicNotes, FilmStrip, Stack, ArrowRight, Books, Shuffle, Clock, FolderSimple, CaretRight} from '@phosphor-icons/react'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import './style.css'
import VideoKits, {videoKits, release} from './VideoKits'
import data from './library.json'
import scores from './scores.json'
import {usePlayer,PlayControl,Wave} from './Player'
import Mixer,{byId,layer} from './Mixer'

import {CopyButton,PlayerBar,ProjectPack,Reference,kits,scoreGroups,matches,clock} from './Discover'

const categories = {Impacts:Lightning,Motion:Wind,Foley:HandPalm,Ambience:WaveSine,Interface:CursorClick,Cinematic:FilmStrip}
const filters=['All sounds',...Object.keys(categories)]
const scoreFilters=['All scores',...Object.keys(scoreGroups)]
const lengthOptions=['Any length','Under 1s','1–5s','5–30s','30s–2 min','Over 2 min']
const inRange=[()=>true,s=>s<1,s=>s>=1 && s<5,s=>s>=5 && s<30,s=>s>=30 && s<=120,s=>s>120]
const library=[...data.items,...scores.items]
const durationText=item=>item.score?Math.floor(Math.round(item.seconds)/60)+':'+String(Math.round(item.seconds)%60).padStart(2,'0'):item.seconds.toFixed(2)+'s'
const choices=new URLSearchParams(location.search)
const initialItem=Object.hasOwn(byId,choices.get('sound'))?byId[choices.get('sound')]:null
const initialKit=Object.hasOwn(kits,choices.get('kit'))?choices.get('kit'):''
const sortIds=['featured','short','long','name','newest']
const sorts=['Featured','Shortest first','Longest first','Name A–Z','Newest first']
const compare=[null,(a,b)=>a.seconds-b.seconds,(a,b)=>b.seconds-a.seconds,(a,b)=>a.title.localeCompare(b.title),(a,b)=>library.indexOf(b)-library.indexOf(a)]
const repository='https://github.com/nipunbatra/cuebank'

function useLibraryState(key,validate){
  const storageKey='cuebank.vol1.'+key
  const [state,setState]=useState(()=>{
    try {
      const value=JSON.parse(localStorage.getItem(storageKey))
      return Array.isArray(value)?value.filter(validate):[]
    } catch {return []}
  })
  useEffect(()=>{
    try {localStorage.setItem(storageKey,JSON.stringify(state))}catch{/* session-only in restricted browsing */}
  },[storageKey,state])
  return [state,setState]
}

function Cover({player,music}) {
  const set=music?scores:data
  return <section className="cover" aria-label="Volume one">
    <div className="art" aria-hidden="true">
      <svg className="echo" viewBox="0 0 220 300" preserveAspectRatio="none">
        {Array.from({length:22},(_,i)=><path key={i} d={'M 0 '+(163+i*1.9)+' C 89 '+(180+i*.6)+', 120 '+(-8+i*15)+', 220 '+(56+i*11)}/>)}
      </svg>
      <img src="./images/recorder.webp" alt="" fetchPriority="high"/>
    </div>
    <div className="cover-copy">
      <div className="edition mono"><b>VOL. 01</b><span className="edition-line"/>{set.items.length} {music?"tracks":"sounds"} <span className="format"><i/> 48 kHz <i/> Stereo</span></div>
      <h1>{music?'Film Scores':'Sound Effects'}</h1>
      <div className="reel flex items-center">
        <PlayControl item={set.reel} player={player}>Play reel</PlayControl>
        <Wave item={set.reel} player={player} cover/>
        <span className="mono">{clock(set.reel.seconds)}</span>
      </div>
    </div>
  </section>
}

function Modal({title,close,children}) {
  const ref=useRef(null)
  useEffect(()=>{
    const node=ref.current
    node.showModal()
    return ()=>node.close()
  },[])
  return <dialog ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();close()}}
    onClick={e=>{if(e.target===ref.current) close()}}>
    <div className="dialog-inner">
      <button className="icon close" aria-label="Close" onClick={close}><X size={20}/></button>
      {children}
    </div>
  </dialog>
}

function Download({item,player,related,choose}) {
  return <>
    <div className="micro mb-3">{item.score?'Film score':'Sound effect'}</div>
    <h2>{item.title}</h2>
    <p className="sub">{item.category} · {durationText(item)} · Stereo</p>
    {item.description && <p className="sub">{item.description}</p>}
    <div className="track-preview"><PlayControl item={item} player={player}/><Wave item={item} player={player}/></div>
    <p className="keywords">{item.tags.split(' / ').join('  ·  ')}</p>
    <div className="mt-6">
      {['wav','mp3'].map(ext=><a key={ext} className="scene" href={'./audio/'+item.id+'.'+ext} download={'Cuebank - '+item.title+'.'+ext}>
        <span className="grow"><strong>{ext.toUpperCase()}</strong><small>{ext==='wav'?'48 kHz, 16-bit PCM · Best for editing':'Compressed copy · Best for sharing'}</small></span>
        <DownloadSimple size={22}/>
      </a>)}
    </div>
    <Reference item={item}/>
    <div className="related">
      <div className="micro">More like this</div>
      {related.map(next=><button key={next.id} onClick={()=>choose(next)}>{next.title}<span>{durationText(next)}</span><CaretRight size={15}/></button>)}
    </div>
  </>
}

function SoundRow({item,player,saved,added,onSave,onAdd,onDownload}) {
  const {id,title,category}=item
  const Symbol=item.score?MusicNotes:categories[category]
  const [loop,setLoop]=useState(false)
  const active=player.now.id===id
  const saveName=(saved?'Unsave ':'Save ')+title
  const addName=added?'Open mixer with '+title:'Add '+title+' to mixer'
  return <li className={'sound-row columns '+(item.score?'score-row ':'')+(active&&player.now.playing?'active':'')}>
    <div className="sound-name flex items-center min-w-0">
      <PlayControl item={item} player={player} loop={loop}/>
      <div className="name-wrap">
        <a className="title" href={'?sound='+item.id} title={'Details and links for '+title}
          onClick={e=>{if(!e.ctrlKey && !e.metaKey && !e.shiftKey){e.preventDefault();onDownload()}}}>{title}</a>
        <span className="compact-meta">{category} <span>·</span> {durationText(item)}</span>
        <div className="use-note">{item.description||item.tags.split(' / ').slice(0,3).join(' · ')}</div>
      </div>
      {category==='Ambience' && <button className={'loop icon '+(loop?'selected':'')} aria-label={'Loop '+title}
        aria-pressed={loop} title={loop?'Disable loop':'Enable loop'} onClick={()=>{
          if(active) player.audio.loop=!loop
          setLoop(!loop)
        }}><Repeat size={17} weight="bold"/></button>}
    </div>
    <Wave item={item} player={player} loop={loop}/>
    <div className="duration mono">{durationText(item)}</div>
    <div className="category"><Symbol size={17}/>{category}</div>
    <div className="actions flex items-center justify-end">
      <button className={'icon '+(saved?'selected':'')} title={saveName} aria-label={saveName} aria-pressed={saved} onClick={onSave}>
        <Heart size={21} weight={saved?'fill':'regular'}/>
      </button>
      <button className={'icon '+(added?'included':'')} aria-label={addName} title={addName} onClick={onAdd}>
        {added?<Check size={20} weight="bold"/>:<Plus size={21}/>}
      </button>
      <button className="icon" aria-label={'Download '+title} title="Download WAV or MP3" onClick={onDownload}><DownloadSimple size={21}/></button>
    </div>
  </li>
}

function Library() {
  const [video,setVideo]=useState(videoKits.find(k=>k.slug===choices.get('video'))||videoKits[0])
  const [tab,setTab]=useState(!initialItem && (choices.has('video')||choices.get('tab')==='video')?'Video':initialItem?.score || choices.get('tab')==='scores'?'Scores':'Library')
  const isVideo=tab==='Video'
  const music=tab==='Scores'
  const options=music?scoreFilters:tab==='Saved'?['All saved','Effects','Scores']:filters
  const [saved,setSaved]=useLibraryState('saved',id=>Object.hasOwn(byId,id))
  const [layers,setLayers]=useLibraryState('mix',l=>l && Object.hasOwn(byId,l.id) && l.level>=0 && l.level<=100 && l.times>=1 && l.times<=4 && l.start>=0 && l.start<=160)
  const [category,setCategory]=useState(options.includes(choices.get('category'))?choices.get('category'):options[0])
  const [query,setQuery]=useState(choices.get('q')||'')
  const [kit,setKit]=useState(initialKit)
  const [length,setLength]=useState(inRange[+choices.get('length')]?+choices.get('length'):0)
  const isSaved=tab==='Saved'
  const globalSearch=!isSaved && query.trim() && category===options[0]
  const mixed=isSaved || globalSearch || kit
  const [scope,setScope]=useState(['Scores','Effects'].includes(choices.get('scope'))?choices.get('scope'):'All')
  const [sort,setSort]=useState(Math.max(0,sortIds.indexOf(choices.get('sort'))))
  const [modal,setModal]=useState(initialItem)
  const [toast,notify]=useState(null)
  const player=usePlayer(msg=>notify({msg}))
  const search=useRef(null)
  useEffect(()=>{
    if(!toast) return
    const timer=setTimeout(()=>notify(null),3200)
    return ()=>clearTimeout(timer)
  },[toast])
  useEffect(()=>{
    function keys(e){
      if (e.key==='/' && search.current && !modal && !e.metaKey && !e.ctrlKey && !e.altKey && document.activeElement!==search.current){
        e.preventDefault()
        search.current.focus()
      }
    }
    window.addEventListener('keydown',keys)
    return ()=>window.removeEventListener('keydown',keys)
  },[modal])

  function browse(next){
    player.stop()
    setKit('');setLength(0);setScope('All')
    setTab(next)
    setQuery('')
    setCategory(next==='Scores'?scoreFilters[0]:next==='Saved'?'All saved':filters[0])
    setSort(0)
    window.scrollTo({top:0})
  }
  useEffect(()=>{
    const url=new URL(location.href)
    url.search=''
    if (music) url.searchParams.set('tab','scores')
    if (tab!=='Saved' && category!==options[0]) url.searchParams.set('category',category)
    if (sort) url.searchParams.set('sort',sortIds[sort])
    if(query && !isSaved)url.searchParams.set('q',query)
    if(kit)url.searchParams.set('kit',kit)
    if(kit && scope!=='All')url.searchParams.set('scope',scope)
    if(length)url.searchParams.set('length',length)
    if(isVideo)url.search='?video='+video.slug
    if(modal?.id)url.search='?sound='+modal.id
    history.replaceState({},'',url)
  },[tab,category,sort,kit,length,query,modal,scope,video])
  function openMixer(){
    player.stop()
    notify(null)
    setModal('mixer')
  }
  function add(item){
    if(layers.some(l=>l.id===item.id)) return openMixer()
    if(layers.length===6){ notify({msg:'Six layers in use. Remove one to add another.',mix:true}); return }
    if(item.score && layers.some(l=>byId[l.id].score)){
      notify({msg:'Remove the current score before adding another.',mix:true})
      return
    }
    setLayers([...layers,layer(item.id,item.score?55:80)])
    notify({msg:item.title+' added',mix:true})
  }
  const collection=isSaved?library.filter(i=>saved.includes(i.id)):kit?kits[kit].map(id=>byId[id]):globalSearch?library:music?scores.items:data.items
  const results=collection.filter(item=>{
    const selected=kit?scope:category
    const match=selected===(kit?'All':options[0]) || (isSaved || kit ? (selected==='Scores')===Boolean(item.score)
      : music ? scoreGroups[category]?.includes(item.id) : selected===item.category)
    return match && inRange[length](item.seconds) && matches(item,query)
  })
  if(sort)results.sort(compare[sort])
  else if(music && !kit && scoreGroups[category]){
    const order=scoreGroups[category]
    results.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id))
  }
  function choose(item){
    player.stop()
    setModal(item)
  }
  function reset(){
    player.stop()
    setQuery('');setKit('');setLength(0);setScope('All');setCategory(options[0])
  }
  function pickKit(name){
    reset();setKit(name===kit?'':name);setSort(0)
  }
  function shuffle(){
    const list=results.length>1?results.filter(i=>i.id!==player.now.id):results
    if(list.length)player.toggle(list[Math.floor(Math.random()*list.length)])
  }
  function similar(item){
    const tags=item.tags.split(' / ')
    const rank=i=>Number(i.category===item.category)*3+i.tags.split(' / ').filter(t=>tags.includes(t)).length
    return library.filter(i=>i.id!==item.id && !!i.score===!!item.score).sort((a,b)=>rank(b)-rank(a)||Math.abs(a.seconds-item.seconds)-Math.abs(b.seconds-item.seconds)).slice(0,3)
  }
  const showBar=byId[player.now.id] && !modal && results.includes(byId[player.now.id])
  return <>
    <a className="skip" href="#browse">Skip to sounds</a>
    <header>
      <div className="frame header-inner">
        <a href="./" aria-label="Cuebank home" className="brand" onClick={e=>{e.preventDefault();browse('Library')}}>
          <img src="./mark.svg" alt="" width="36" height="36"/>Cuebank
        </a>
        <nav aria-label="Main">
          <button className={tab==='Library'?'current':''} aria-pressed={tab==='Library'} onClick={()=>browse('Library')}>Effects</button>
          <button className={music?'current':''} aria-pressed={music} onClick={()=>browse('Scores')}><MusicNotes size={18}/> Scores</button>
          <button className={isVideo?'current':''} aria-pressed={isVideo} onClick={()=>browse('Video')}><FilmStrip size={18}/> Video kits</button>
          <button className={tab==='Saved'?'current':''} aria-pressed={tab==='Saved'} onClick={()=>browse('Saved')}>
            <Heart size={18}/> Saved {saved.length>0&&<sup>{saved.length}</sup>}
          </button>
          <button onClick={openMixer}><SlidersHorizontal size={19}/> Mixer {layers.length>0&&<sup>{layers.length}</sup>}</button>
        </nav>
        {isVideo?<a className="dark-button pack ml-auto" href={release+video.archive} title={video.title+' · Mix, stems and cue sheet'}><DownloadSimple size={19}/>Get kit · {Math.ceil(video.size/1e6)} MB</a>:isSaved||kit?<button className="dark-button pack ml-auto" disabled={!results.length} onClick={()=>choose('pack')}><FolderSimple size={20}/>Project ZIP</button>:<a className="dark-button pack ml-auto" href={music?release+'Cuebank-Scores.zip':"./Cuebank-Vol-01.zip?v="+data.packBytes} download title={music?'All instrumental scores · WAV and MP3':'WAV and MP3 · '+(data.packBytes/1e6).toFixed(1)+' MB ZIP'}>
          <DownloadSimple size={19}/>{music?'Get scores':'Download pack'}
        </a>}
      </div>
    </header>
    <main className="frame">
      {isVideo?<VideoKits video={video} player={player} select={setVideo} choose={choose}/>:<>
      {tab!=='Saved'?<Cover player={player} music={music}/>:<section className="saved-head">
        <h1>Saved sounds</h1>
        <p className="sub">{saved.length} {saved.length===1?'sound':'sounds'} saved in this browser.</p>
      </section>}
      <section id="browse" aria-label="Explore the library">
        <div className="finder">
          <div className="search">
            <MagnifyingGlass size={21}/>
            <input type="text" aria-label="Search sounds" ref={search} placeholder={isSaved?"Search saved sounds":kit?"Search this collection":category!==options[0]?"Search "+category.toLowerCase():"Search all sounds, instruments and uses…"} value={query}
              onKeyDown={e=>{if(e.key==='Escape'){setQuery('');search.current.blur()}}}
              onChange={e=>{player.stop();setQuery(e.target.value)}}/>
            {query?<button aria-label="Clear search" className="icon" onClick={()=>{player.stop();setQuery('');search.current.focus()}}><X size={17}/></button>:<kbd>/</kbd>}
          </div>
          <label className="length-filter">
            <Clock size={19}/>{lengthOptions[length]}<CaretDown size={15}/>
            <select aria-label="Filter by duration" value={length} onChange={e=>{player.stop();setLength(+e.target.value)}}>
              {lengthOptions.map((l,i)=><option key={l} value={i}>{l}</option>)}
            </select>
          </label>
          <button className="shuffle" title="Play a random result" aria-label="Play a random result" disabled={!results.length} onClick={shuffle}><Shuffle size={19}/><span>Surprise me</span></button>
        </div>
        {!isSaved && <div className="quick-kits">
          <span className="micro"><Books size={16}/>Collections</span>
          {Object.keys(kits).map(name=><button key={name} aria-pressed={kit===name} onClick={()=>pickKit(name)}>{name}{kit===name && <X size={13}/>}</button>)}
        </div>}
      <div className="tools">
        <div className={"categories "+(music?"score-categories":tab==="Library"?"fx-categories":"")} aria-label="Filter by category">
          {(kit?['All','Effects','Scores']:options).map(name=><button key={name} aria-pressed={(kit?scope:category)===name}
            onClick={()=>{player.stop();if(kit)setScope(name);else setCategory(name)}}>{name}</button>)}
        </div>
        {!kit && !isSaved && !music && <div className="fast-regions">{['Indian','East Asian'].map(style=><button key={style} className="region-shortcut" onClick={()=>{reset();setTab('Scores');setCategory(style);setSort(0)}}>{style} scores <ArrowUpRight size={15}/></button>)}</div>}
      </div>
      {kit && <div className="kit-label"><span><strong>{kit}</strong> · {results.length} sounds</span><button onClick={reset}>Clear collection <X size={14}/></button></div>}
      </section>
      <div className="columns table-head micro">
        <div>{mixed?"Results":music?"Score":"Sound"} <span aria-live="polite">({results.length})</span></div>
        <div>Waveform</div>
        <div>Duration</div>
        <div>{music&&!mixed?"Style":"Category"}</div>
        <label className="sort" title="Sort sounds">
          <ArrowsDownUp size={15}/>{sorts[sort]}<CaretDown size={13}/>
          <select aria-label="Sort sounds" value={sort} onChange={e=>setSort(+e.target.value)}>
            {sorts.map((name,i)=><option value={i} key={name}>{name}</option>)}
          </select>
        </label>
      </div>
      {results.length>0?<ul className="sound-list">{results.map(item=><SoundRow key={item.id} item={item}
        player={player} saved={saved.includes(item.id)} added={layers.some(l=>l.id===item.id)}
        onAdd={()=>add(item)}
        onSave={()=>{
          if(saved.includes(item.id)){
            if(tab==='Saved' && player.now.id===item.id)player.stop()
            setSaved(saved.filter(id=>id!==item.id))
          }else setSaved([...saved,item.id])
        }}
        onDownload={()=>choose(item)}
      />)}</ul>:<div className="empty">
        {collection.length===0?<><Heart size={30}/><h2>Save a sound for later</h2>
          <p>Use the heart next to a sound to keep it here.</p>
          <button className="dark-button" onClick={()=>browse('Library')}>Browse library</button></>:
          <><MagnifyingGlass size={30}/><h2>No matching sounds</h2>
            <button className="dark-button" onClick={reset}>Clear filters</button></>}
      </div>}
      </>}
    </main>
    {!isVideo && showBar && <PlayerBar player={player} items={results} onDownload={choose}/>}
    <footer className="frame flex items-center justify-between gap-3">
      <span>Made with OpenAI Sound</span><div className="catalog-links">
        <a href={release+'Cuebank-Studio.zip'} title="Every sound, video kit and catalog"><DownloadSimple size={16}/>Complete library · 832 MB</a>
        <a href="./library.csv" download>CSV</a><a href="./library.json">JSON</a></div><a href={repository} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={15}/></a>
    </footer>
    {modal && <Modal title={modal==='mixer'?'Mixer':modal==='pack'?'Project pack':'Download '+modal.title} close={()=>{player.stop();setModal(null)}}>
      {modal==='mixer'? <Mixer player={player} layers={layers} setLayers={setLayers} close={()=>{player.stop();setModal(null);if(tab==='Saved')browse('Library')}}/>:modal==='pack'?<ProjectPack items={results}/>:<Download key={modal.id} item={modal} player={player} choose={choose} related={similar(modal)}/>}
    </Modal>}
    {toast && !modal && <div className="toast" role="status">
      {toast.mix&&<Stack size={19}/>}{toast.msg}
      {toast.mix && <button onClick={openMixer}>Mixer <ArrowRight size={15}/></button>}
    </div>}
  </>
}
createRoot(document.getElementById('root')).render(<Library/>)
