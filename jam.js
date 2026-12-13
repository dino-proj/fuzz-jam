const $=id=>document.getElementById(id)
const songs=[
  {name:'果酱派对',bpm:108,roots:[48,45,41,43],tune:[64,67,69,67,72,69,67,64,65,69,72,76,74,71,67,62]},
  {name:'月光汽水',bpm:84,roots:[50,43,48,45],tune:[65,69,72,76,74,71,69,67,64,67,71,74,72,69,67,64]},
  {name:'蹦跳星球',bpm:132,roots:[45,41,48,43],tune:[69,72,76,79,77,72,69,65,67,72,76,72,71,67,62,67]}
]
let song=0,bpm=songs[0].bpm,playing=false,muted=false
let audio,master,noise,timer,step=0,nextTime=0
const attack=.012, floor=.0001
const peaks=[.46,.24,.145,.065,.068]
const notes=members.map(()=>[])
const enabled=members.map(()=>true)
const channels=[]
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const dancers=[]
const buttons=members.map(([part,key,color],i)=>{
  const button=document.createElement('button')
  button.className='member'
  button.style.setProperty('--color',color)
  button.innerHTML=`<span class="label"><kbd>${key}</kbd>${part}</span>`
  const canvas=document.createElement('canvas')
  const paint=createPerformer(canvas,i)
  paint()
  button.prepend(canvas)
  const dancer={canvas,paint,dx:members[i][5],dy:0,smile:0,side:1,hitAt:-Infinity,blinkAt:900+i*670}
  dancers.push(dancer)
  button.onclick=()=>{
    dancer.hitAt=performance.now()
    dancer.side*=-1
    if(!playing){
      enabled.fill(false)
      enabled[i]=true
      step=0
      start()
    }else{
      enabled[i]=!enabled[i]
      if(!enabled.some(Boolean))stop()
      else update()
    }
  }
  $('band').append(button)
  return button
})

let pointer,frame,lastFrame=0
document.addEventListener('pointermove',event=>{
  if(event.pointerType!=='touch')pointer={x:event.clientX,y:event.clientY}
})
document.documentElement.addEventListener('pointerleave',()=>pointer=null)
window.addEventListener('blur',()=>pointer=null)

// Height, lean and squash give each part its own accent on the same clock.
const moves=[[4,4,.15],[2,8,.07],[13,3,.09],[5,7,.12],[9,6,.06]]
function audibleTime(now){
  const stamp=audio.getOutputTimestamp?.()
  const latency=(audio.outputLatency||0)+(audio.baseLatency||0)
  if(stamp?.performanceTime>0){
    const time=stamp.contextTime+(now-stamp.performanceTime)/1000
    // Some WebViews return a near-zero contextTime even while audio advances.
    if(stamp.contextTime>0 && audio.currentTime-time<latency+.1){
      return Math.min(audio.currentTime,time)
    }
  }
  return audio.currentTime-latency
}

function articulation(i,time,now){
  let voice=0,pitch=0
  for(const event of notes[i]){
    const age=time-event.time
    if(age<0){
      // Let the preceding vowel close just before a new attack, not between chord tones.
      voice*=Math.min(1,-age/.045)
      break
    }
    if(age>=event.length)continue
    if(!event.started){
      event.started=true
      if(event.accent&&enabled[i]){
        dancers[i].hitAt=now-age*1000
        dancers[i].side*=-1
      }
    }
    if(!enabled[i]||muted)continue
    // Match the gain envelope, compressing the range so softer tails stay visible.
    const level=age<attack ? event.volume*age/attack :
      event.volume*(floor/event.volume)**((age-attack)/(event.length-attack))
    const release=Math.min(1,(event.length-age)/.035)
    const opening=(level/peaks[i])**.32*release
    if(opening>voice){
      voice=opening
      pitch=event.pitch
    }
  }
  return {voice,pitch}
}

function dance(now){
  frame=requestAnimationFrame(dance)
  if(!playing&&now-lastFrame<1000/32)return
  lastFrame=now
  const time=playing?audibleTime(now):0
  const bounds=pointer?buttons.map(b=>b.getBoundingClientRect()):null
  dancers.forEach((d,i)=>{
    const {voice,pitch}=articulation(i,time,now)
    const t=now/1000
    const sway=Math.sin(t*(2.2+i*.19)+i*2)
    const resting=playing&&!enabled[i]
    const [height,lean,squash]=moves[i]
    const phase=Math.min(1,Math.max(0,now-d.hitAt)/Math.min(470,42000/bpm))
    const lift=Math.sin(Math.PI*phase)**2
    const spring=Math.sin(phase*Math.PI*3)*(1-phase)
    const hop=playing?0:Math.max(0,Math.sin(t*.93-i*.24))**36
    const jump=lift*height+hop*6
    const tilt=(resting ? .6 : 2)*sway+d.side*lean*lift
    const stretch=.024*sway-squash*spring+.04*hop
    d.canvas.style.transform=`translateY(${-jump}%) rotate(${tilt}deg) scale(${1-stretch*.65},${1+stretch})`
    d.canvas.parentElement.style.setProperty('--shadow',1-jump*.035)

    let x=members[i][5],y=0
    if(pointer){
      const box=bounds[i]
      x=(pointer.x-box.left)/box.width-.5
      y=(pointer.y-box.top)/box.width-.66
      const distance=Math.hypot(x,y,.45)
      x*=8/distance
      y*=8/distance
    }else if(Math.sin(t*1.4+i*.7)>.38){
      x=i===4?-7:i===0?7:Math.cos(t*.73)>0?7:-7
      y=-3
    }
    d.dx+=(x-d.dx)*.28
    d.dy+=(y-d.dy)*.28
    d.smile+=((pointer&&buttons[i].matches(':hover')?1:0)-d.smile)*.25
    if(now>d.blinkAt+105)d.blinkAt=now+1800+Math.random()*3600
    const blink=Math.min(1,Math.abs(now-d.blinkAt)/90)
    d.paint({
      dx:d.dx,dy:d.dy,lid:resting ? .08 : blink,smile:d.smile,
      voice,pitch,
      kick:d.side*lift+sway*.22,
      swing:.15*sway+.42*d.side*spring
    })
  })
}
function motionPreference(){
  cancelAnimationFrame(frame)
  if(!reduced.matches)frame=requestAnimationFrame(dance)
  else for(const d of dancers){
    d.canvas.style.transform=''
    d.canvas.parentElement.style.removeProperty('--shadow')
    d.paint()
  }
}
reduced.addEventListener('change',motionPreference)
motionPreference()

function setup(){
  audio=new AudioContext()
  master=audio.createGain()
  master.connect(audio.destination)
  for(const member of members){
    const gain=audio.createGain()
    gain.connect(master)
    channels.push(gain)
  }
  noise=audio.createBuffer(1,audio.sampleRate*.2,audio.sampleRate)
  const data=noise.getChannelData(0)
  for(let n=0;n<data.length;n++)data[n]=Math.random()*2-1
}

function note(i,time,midi,length,volume,type='sine'){
  const events=notes[i]
  const accent=events.at(-1)?.time!==time && !(i===0&&midi===7400)
  const pitch=type==='noise'?1:Math.max(0,Math.min(1,(midi-60)/19))
  const env=audio.createGain()
  const src=type==='noise'?audio.createBufferSource():audio.createOscillator()
  events.push({time,length,volume,pitch,accent,src,started:false})
  if(type==='noise'){
    src.buffer=noise
    const filter=audio.createBiquadFilter()
    filter.type='highpass'
    filter.frequency.value=midi
    src.connect(filter).connect(env)
  }else{
    src.type=type
    src.frequency.setValueAtTime(440*2**((midi-69)/12),time)
    if(i===0)src.frequency.exponentialRampToValueAtTime(48,time+.12)
    if(i===2)src.frequency.exponentialRampToValueAtTime(440*2**((midi-68.7)/12),time+.07)
    src.connect(env)
  }
  env.gain.setValueAtTime(0,time)
  env.gain.linearRampToValueAtTime(volume,time+attack)
  env.gain.exponentialRampToValueAtTime(floor,time+length)
  env.connect(channels[i])
  src.start(time)
  src.stop(time+length)
}

function arrange(n,t){
  const {roots,tune}=songs[song]
  const root=roots[Math.floor(n/16)],beat=n%16,unit=15/bpm
  const third=[45,50].includes(root)?3:4
  const melody=tune[Math.floor(n/4)]
  if([0,6,8,14].includes(beat)){
    note(0,t,51,.33,.46)
  }
  if(beat%8===4){
    note(0,t,1300,.19,.22,'noise')
  }
  if(n%2===0)note(0,t,7400,.072,.09,'noise')
  if([0,3,6,10,12].includes(beat)){
    note(1,t,root-12+(beat===10?7:0),unit*4,.24,'triangle')
  }
  if([[0,3,6,8,12],[0,6,10],[0,2,5,8,11,14]][song].includes(beat)){
    note(2,t,melody,unit*3,.145,'triangle')
    note(2,t,melody+12,unit*1.6,.052)
  }
  if([2,7,10,15].includes(beat)){
    for(const offset of [0,third,7])note(3,t,root+12+offset,unit*4,.065)
  }
  if([4,12,14].includes(beat)){
    note(4,t,root+(beat===14?24:19),unit*5,.068)
    note(4,t,root+31,unit*2,.025)
  }
}

function schedule(){
  const time=audibleTime(performance.now())
  for(const events of notes){
    while(events.length&&events[0].time+events[0].length<time)events.shift()
  }
  if(nextTime<audio.currentTime-.15)nextTime=audio.currentTime+.01
  while(nextTime<audio.currentTime+.09){
    arrange(step,nextTime)
    step=(step+1)%64
    nextTime+=15/bpm
  }
}
function start(){
  if(!audio)setup()
  audio.resume()
  playing=true
  nextTime=audio.currentTime+.03
  update()
  schedule()
  timer=setInterval(schedule,25)
}
function stop(){
  clearInterval(timer)
  for(const events of notes){
    for(const event of events)event.src.stop(Math.min(event.time+event.length,audio.currentTime+.035))
    events.length=0
  }
  playing=false
  if(!enabled.some(Boolean)){
    enabled.fill(true)
    step=0
  }
  update()
}
function update(){
  document.body.classList.toggle('playing',playing)
  $('track').textContent=songs[song].name
  $('speed').textContent=bpm
  $('slower').disabled=bpm<=60
  $('faster').disabled=bpm>=180
  $('hint').textContent=playing?'点击毛球，加入或休息':'点击毛球，听听它的声音'
  $('play').setAttribute('aria-label',playing?'暂停':enabled.every(Boolean)?'开始合奏':'播放所选声部')
  $('play').querySelector('use').setAttribute('href',playing?'#pause':'#start')
  $('mute').setAttribute('aria-label',muted?'打开声音':'静音')
  $('mute').querySelector('use').setAttribute('href',muted?'#silent':'#sound')
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',enabled[i]))
  if(audio){
    master.gain.setTargetAtTime(muted||!playing?0:.75,audio.currentTime,.012)
    channels.forEach((ch,i)=>ch.gain.setTargetAtTime(enabled[i]?1:0,audio.currentTime,.01))
  }
}
function change(delta){
  song=(song+delta+songs.length)%songs.length
  bpm=songs[song].bpm
  step=0
  update()
}
$('play').onclick=()=>playing?stop():start()
$('mute').onclick=()=>{muted=!muted;update()}
$('prev').onclick=()=>change(-1)
$('forward').onclick=()=>change(1)
$('slower').onclick=()=>{bpm=Math.max(60,bpm-2);update()}
$('faster').onclick=()=>{bpm=Math.min(180,bpm+2);update()}
const dialog=document.querySelector('dialog')
$('help').onclick=()=>dialog.showModal()
$('close').onclick=()=>dialog.close()
document.addEventListener('keydown',event=>{
  if(dialog.open||event.repeat||event.ctrlKey||event.altKey||event.metaKey)return
  if(event.code==='Space'){
    event.preventDefault()
    $('play').click()
  }
  const i=members.findIndex(m=>event.code==='Key'+m[1])
  if(i>=0)buttons[i].click()
})
update()
