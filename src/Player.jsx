import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Play, Pause } from '@phosphor-icons/react'

// Keep one audio element so switching between short cues is immediate.
export function usePlayer(onError) {
  const [audio] = useState(() => new Audio())
  const [now,setNow] = useState({ id: null, playing: false })
  const current = useRef(null)

  useEffect(() => {
    function finished() {
      if (audio.ended) setNow({id:current.current,playing:false})
    }
    audio.addEventListener('ended',finished)
    return () => {audio.removeEventListener('ended',finished); audio.pause()}
  },[audio])

  function stop() {
    current.current=null
    audio.pause()
    setNow({id:null,playing:false})
  }
  function toggle(item, position, looping=false) {
    const {id}=item
    if (current.current===id && !audio.paused && position==null) {
      audio.pause()
      setNow({id,playing:false})
      return
    }
    if (current.current!==id || audio.error) {
      audio.pause()
      audio.src = item.url || './audio/'+id+(item.score || id.endsWith('reel') || item.category==='Cinematic'?'.mp3':'.wav')
      current.current=id
    }
    audio.loop=looping
    if (position!=null) audio.currentTime=position*item.seconds
    else if (audio.ended) audio.currentTime=0
    setNow({id,playing:true})
    audio.play().catch(e=>{
      if(e.name!=='AbortError' && current.current===id) {
        stop()
        onError('Playback failed. Check your connection and try again.')
      }
    })
  }
  return {audio,now,toggle,stop}
}

export function PlayControl({item,player,loop=false,children,compact=false}) {
  const playing = player.now.id===item.id && player.now.playing
  const name = (playing?'Pause ':'Play ')+(compact?'current sound':item.title)
  return <button className={'playControl '+(playing?'playing':'')} aria-label={name}
    title={name} onClick={()=>player.toggle(item,null,loop)}>
    {playing ? <Pause size={17} weight="fill"/> : <Play size={17} weight="fill"/>}
    {children && <span>{playing?'Pause reel':children}</span>}
  </button>
}

export function Wave({item,player,loop=false,cover=false}) {
  const wave=useRef(null)
  const slider=useRef(null)
  const active=player.now.id===item.id
  const path=useMemo(()=>{
    const count = cover?74:136
    const peaks = Array.from({length:count},(_,i)=>{
      const bucket=item.peaks.slice(Math.floor(i*item.peaks.length/count),Math.floor((i+1)*item.peaks.length/count))
      return Math.max(...bucket)
    })
    const max = Math.max(...peaks)
    return peaks.map((peak,i)=>{
      const size=2+18*(peak/max)**(cover?.67:.76)
      return 'M'+(1.5+3*i)+' '+(22-size).toFixed(1)+'v'+(2*size).toFixed(1)
    }).join('')
  },[item,cover])
  useEffect(()=>{
    let raf
    function draw(){
      const pos=active && !player.audio.ended ? Math.min(1,player.audio.currentTime/item.seconds) : 0
      wave.current.style.setProperty('--progress',(pos*100)+'%')
      slider.current.value=pos
    }
    function animate(){
      draw()
      if(active && player.now.playing) raf=requestAnimationFrame(animate)
    }
    animate()
    return ()=>cancelAnimationFrame(raf)
  },[active,player.now.playing,player.audio,item.seconds])
  return <div className="wave" ref={wave}>
    <svg aria-hidden="true" viewBox={cover?'0 0 222 44':'0 0 408 44'} preserveAspectRatio="none">
      <path d={path}/>
      <path d={path} className="progress"/>
    </svg>
    <input type="range" min="0" max="1" step="0.005" defaultValue={0}
      ref={slider} aria-label={'Seek in '+item.title}
      onChange={e=>player.toggle(item,Math.min(.999,Number(e.target.value)),loop)}/>
  </div>
}
