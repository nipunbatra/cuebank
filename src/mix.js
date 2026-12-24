// The source files are 48 kHz, stereo PCM16. Render the same samples for
// playback and export, retaining full precision until the last conversion.
const rate = 48000
const sources = new Map()

async function pcm(id) {
  if (sources.has(id)) return sources.get(id)
  const res = await fetch('./audio/' + id + '.wav')
  if (!res.ok) throw Error('Download failed')
  const raw = await res.arrayBuffer()
  const view = new DataView(raw)
  if (view.getUint16(20,true)!==1 || view.getUint16(22,true)!==2 ||
      view.getUint32(24,true)!==rate || view.getUint16(34,true)!==16 ||
      view.getUint32(36)!==0x64617461 || view.getUint32(40,true)!==raw.byteLength-44) {
    throw Error('Invalid stereo PCM input')
  }
  const audio = { samples: new Int16Array(raw, 44), header: raw.slice(0, 44) }
  if(sources.size>=8) sources.delete(sources.keys().next().value)
  sources.set(id, audio)
  return audio
}

export async function renderMix(layers) {
  const buffers = await Promise.all(layers.map(l => pcm(l.id)))
  const starts = layers.map(l => 2 * Math.round(l.start * rate))
  const size = Math.max(...buffers.map((b,i) => b.samples.length * layers[i].times + starts[i]))
  const out = new Float32Array(size)
  buffers.forEach(({samples},i) => {
    const {level, times, bed} = layers[i]
    const n = samples.length * times
    for (let j=0; j<n; j++) {
      const edge = bed ? Math.min(1,j/(rate*.04),(n-1-j)/(rate*.22)) : 1
      out[starts[i]+j] += samples[j%samples.length]*level/100*edge
    }
  })
  let peak=0
  for (const x of out) peak=Math.max(peak,Math.abs(x))
  // Keep relative levels and reduce the whole mix only if needed.
  const gain=Math.min(1, 31000/peak)
  const result = new Int16Array(size)
  for (let i=0;i<size;i++) result[i] = Math.round(out[i]*gain)
  const header = buffers[0].header.slice(0)
  const view = new DataView(header)
  view.setUint32(4,result.byteLength+36,true)
  view.setUint32(40,result.byteLength,true)
  return new Blob([header,result],{type:'audio/wav'})
}
