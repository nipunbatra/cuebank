import React, {useEffect, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Heart, SlidersHorizontal, MagnifyingGlass, DownloadSimple, Plus, Check, X,
  Repeat, ArrowsDownUp, ArrowUpRight, CaretDown, Lightning, CursorClick, Wind,
  HandPalm, WaveSine, MusicNotes, FilmStrip, LinkSimple, Stack, ArrowRight} from '@phosphor-icons/react'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import './style.css'
import data from './library.json'
import scores from './scores.json'
import {usePlayer,PlayControl,Wave} from './Player'
import Mixer,{byId,layer} from './Mixer'

const categories = {Impacts:Lightning,Motion:Wind,Foley:HandPalm,Ambience:WaveSine,Interface:CursorClick,Cinematic:FilmStrip}
const filters=['All sounds',...Object.keys(categories)]
const scoreFilters=['All scores','Narration','Demos','Cinematic','Upbeat']
const useCases={Narration:['margin','proof','afterhours','horizon'],Demos:['vector','timelapse','afterhours'],Cinematic:['margin','horizon','proof'],Upbeat:['timelapse','courtyard','latitude','vector']}
const library=[...data.items,...scores.items]
const durationText=item=>item.score?Math.floor(Math.round(item.seconds)/60)+':'+String(Math.round(item.seconds)%60).padStart(2,'0'):item.seconds.toFixed(2)+'s'
const choices=new URLSearchParams(location.search)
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
        <span className="mono">0:{set.reel.seconds}</span>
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

function Download({item}) {
  const [copy,setCopy]=useState('Copy WAV link')
  async function copyLink(){
    try{
      await navigator.clipboard.writeText(new URL('./audio/'+item.id+'.wav',document.baseURI).href)
      setCopy('Link copied')
    }catch{setCopy('Copy unavailable')}
  }
  return <>
    <div className="micro mb-3">Download sound</div>
    <h2>{item.title}</h2>
    <p className="sub">{item.category} · {durationText(item)} · Stereo</p>
    {item.description && <p className="sub">{item.description}</p>}
    <div className="mt-6">
      {['wav','mp3'].map(ext=><a key={ext} className="scene" href={'./audio/'+item.id+'.'+ext} download={'Cuebank - '+item.title+'.'+ext}>
        <span className="grow"><strong>{ext.toUpperCase()}</strong><small>{ext==='wav'?'48 kHz, 16-bit PCM · Best for editing':'Compressed copy · Best for sharing'}</small></span>
        <DownloadSimple size={22}/>
      </a>)}
    </div>
    <button onClick={copyLink} className="text-action mt-5" aria-live="polite"><LinkSimple size={18}/>{copy}</button>
  </>
}

function SoundRow({item,player,saved,added,onSave,onAdd,onDownload}) {
  const {id,title,category,seconds}=item
  const Symbol=item.score?MusicNotes:categories[category]
  const [loop,setLoop]=useState(false)
  const active=player.now.id===id
  const saveName=(saved?'Unsave ':'Save ')+title
  const addName=added?'Open mixer with '+title:'Add '+title+' to mixer'
  return <li className={'sound-row columns '+(item.score?'score-row ':'')+(active&&player.now.playing?'active':'')}>
    <div className="sound-name flex items-center">
      <PlayControl item={item} player={player} loop={loop}/>
      <div className="name-wrap">
        <button className="title" onClick={()=>player.toggle(item,null,loop)}>{title}</button>
        <span className="compact-meta">{category} <span>·</span> {durationText(item)}</span>
        {item.score && <div className="use-note">{item.description}</div>}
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
  const [tab,setTab]=useState(choices.get('tab')==='scores'?'Scores':'Library')
  const music=tab==='Scores'
  const options=music?scoreFilters:tab==='Saved'?['All saved','Effects','Scores']:filters
  const [saved,setSaved]=useLibraryState('saved',id=>Object.hasOwn(byId,id))
  const [layers,setLayers]=useLibraryState('mix',l=>l && Object.hasOwn(byId,l.id) && l.level>=0 && l.level<=100 && l.times>=1 && l.times<=4 && l.start>=0 && l.start<=160)
  const [category,setCategory]=useState(options.includes(choices.get('category'))?choices.get('category'):options[0])
  const [query,setQuery]=useState('')
  const [sort,setSort]=useState(()=>new URLSearchParams(location.search).get('sort')==='newest'?4:0)
  const [modal,setModal]=useState(null)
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
      if (e.key==='/' && !modal && !e.metaKey && !e.ctrlKey && !e.altKey && document.activeElement!==search.current){
        e.preventDefault()
        search.current.focus()
      }
    }
    window.addEventListener('keydown',keys)
    return ()=>window.removeEventListener('keydown',keys)
  },[modal])

  function browse(next){
    player.stop()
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
    if (sort===4) url.searchParams.set('sort','newest')
    history.replaceState({},'',url)
  },[tab,category,sort])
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
  const terms=query.trim().toLowerCase().split(/\s+/)
  const collection=tab==='Saved'?library.filter(item=>saved.includes(item.id)):music?scores.items:data.items
  const results=collection.filter(item=>{
    const words=[item.title,item.category,item.tags,item.description,item.score?'music instrumental background score':item.category==='Ambience'?'loop background':'one shot'].join(' ').toLowerCase()
    const match = category===options[0] || (music ? useCases[category]?.includes(item.id)
      : tab==='Saved' ? (category==='Scores')===Boolean(item.score) : category===item.category)
    return match && terms.every(t=>words.includes(t))
  })
  if(sort)results.sort(compare[sort])

  return <>
    <header>
      <div className="frame header-inner">
        <a href="./" aria-label="Cuebank home" className="brand" onClick={e=>{e.preventDefault();browse('Library')}}>
          <img src="./mark.svg" alt="" width="36" height="36"/>Cuebank
        </a>
        <nav aria-label="Main">
          <button className={tab==='Library'?'current':''} aria-pressed={tab==='Library'} onClick={()=>browse('Library')}>Effects</button>
          <button className={music?'current':''} aria-pressed={music} onClick={()=>browse('Scores')}><MusicNotes size={18}/> Scores</button>
          <button className={tab==='Saved'?'current':''} aria-pressed={tab==='Saved'} onClick={()=>browse('Saved')}>
            <Heart size={18}/> Saved {saved.length>0&&<sup>{saved.length}</sup>}
          </button>
          <button onClick={openMixer}><SlidersHorizontal size={19}/> Mixer {layers.length>0&&<sup>{layers.length}</sup>}</button>
        </nav>
        <a className="dark-button pack ml-auto" href={music?'./Cuebank-Scores.zip':"./Cuebank-Vol-01.zip?v="+data.packBytes} download title={music?'All instrumental scores · WAV and MP3':'WAV and MP3 · '+(data.packBytes/1e6).toFixed(1)+' MB ZIP'}>
          <DownloadSimple size={19}/>{music?'Get scores':'Download pack'}
        </a>
      </div>
    </header>
    <main className="frame">
      {tab!=='Saved'?<Cover player={player} music={music}/>:<section className="saved-head">
        <h1>Saved sounds</h1>
        <p className="sub">{saved.length} {saved.length===1?'sound':'sounds'} saved in this browser.</p>
      </section>}
      <div className="tools">
        <div className={"categories "+(music?"score-categories":tab==="Library"?"fx-categories":"")} aria-label="Filter by category">
          {options.map(name=><button key={name} aria-pressed={category===name}
            onClick={()=>{player.stop();setCategory(name)}}>{name}</button>)}
        </div>
        <div className="search">
          <MagnifyingGlass size={20}/>
          <input type="text" aria-label="Search sounds" ref={search} placeholder={music?"Search scores…":"Search sounds…"} value={query}
            onKeyDown={e=>{if(e.key==='Escape'){setQuery('');search.current.blur()}}}
            onChange={e=>{player.stop();setQuery(e.target.value)}}/>
          {query?<button aria-label="Clear search" className="icon" onClick={()=>{setQuery('');search.current.focus()}}><X size={17}/></button>:<kbd>/</kbd>}
        </div>
      </div>
      <div className="columns table-head micro">
        <div>{music?"Score":"Sound"} <span aria-live="polite">({results.length})</span></div>
        <div>Waveform</div>
        <div>Duration</div>
        <div>{music?"Style":"Category"}</div>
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
        onDownload={()=>{player.stop();setModal(item)}}
      />)}</ul>:<div className="empty">
        {collection.length===0?<><Heart size={30}/><h2>Save a sound for later</h2>
          <p>Use the heart next to a sound to keep it here.</p>
          <button className="dark-button" onClick={()=>browse('Library')}>Browse library</button></>:
          <><MagnifyingGlass size={30}/><h2>No matching sounds</h2>
            <button className="dark-button" onClick={()=>{setQuery('');setCategory(options[0])}}>Clear filters</button></>}
      </div>}
    </main>
    <footer className="frame flex items-center justify-between gap-3">
      <span>Made with OpenAI Sound</span><a href={repository} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={15}/></a>
    </footer>
    {modal && <Modal title={modal==='mixer'?'Mixer':'Download '+modal.title} close={()=>{player.stop();setModal(null)}}>
      {modal==='mixer'? <Mixer player={player} layers={layers} setLayers={setLayers} close={()=>{player.stop();setModal(null);if(tab==='Saved')browse('Library')}}/>:<Download item={modal}/>}
    </Modal>}
    {toast && !modal && <div className="toast" role="status">
      {toast.mix&&<Stack size={19}/>}{toast.msg}
      {toast.mix && <button onClick={openMixer}>Mixer <ArrowRight size={15}/></button>}
    </div>}
  </>
}
createRoot(document.getElementById('root')).render(<Library/>)
