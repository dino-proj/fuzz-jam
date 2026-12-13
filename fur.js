const members = [
  // part, key, fur, body radii, gaze
  ['鼓点','A','#ff6147',94,86,4],
  ['贝斯','S','#ffbf16',91,105,2],
  ['主唱','D','#51b3ff',100,111,0],
  ['键盘','F','#94d940',93,81,-3],
  ['和声','G','#ba86ff',90,97,-4]
]

function createPerformer(canvas,i){
  const [, ,color,w,h,look]=members[i]
  const coat=document.createElement('canvas')
  canvas.width=coat.width=560
  canvas.height=coat.height=640
  let c=coat.getContext('2d')
  c.scale(2,2)
  c.translate(140,280-h)
  let seed=1327+i
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const ink='#241b21'
  function oval(x,y,a,b,fill,tilt=0){
    c.fillStyle=fill
    c.beginPath()
    c.ellipse(x,y,a,b,tilt,0,2*Math.PI)
    c.fill()
  }
  function line(x,y,a,b,u,v,size,stroke=ink){
    c.beginPath()
    c.lineCap='round'
    c.lineWidth=size
    c.strokeStyle=stroke
    c.moveTo(x,y)
    c.quadraticCurveTo(a,b,u,v)
    c.stroke()
  }
  if(i===2){
    line(-106,-4,-102,-147,0,-140,17)
    line(0,-140,102,-147,106,-4,17)
    line(-104,-20,-94,-140,0,-144,4,'#71646b')
  }
  oval(0,0,w,h,color)
  const rgb=color.slice(1).match(/../g).map(n=>parseInt(n,16))
  // Paint the outer fringe first, combing the front fibres over their roots.
  for(let r=1;r>0;r-=.009){
    for(let n=0;n<390*r;n++){
      const a=random()*Math.PI*2
      const x=r*Math.cos(a),y=r*Math.sin(a)
      const wave=Math.sin(10*x+4*y)+Math.cos(14*y-3*x)
      const length=9+random()*16
      const dx=length*(x+.23*wave+random()*.55-.27)
      const dy=length*(y+.42*(1-r)+random()*.54-.27)
      const light=.15-.25*y-.12*x-.29*r*r+.046*wave+.37*(random()-.5)
      const tint=rgb.map(v=>Math.round(light>0?v+(255-v)*light:v*(1+light)))
      const px=x*w,py=y*h
      line(px,py,px+dx*.35+random()*5-2,py+dy*.6,px+dx,py+dy,.45+random()*.95,`rgb(${tint})`)
    }
  }
  if(i===2){
    for(const s of [-1,1]){
      oval(s*112,-1,19,46,ink,s*-.09)
      oval(s*120,-3,13,38,'#584c52',s*-.09)
      oval(s*123,-4,10,33,'#2d252b',s*-.09)
      oval(s*125,-7,4,17,'#ffce44')
    }
  }
  c=canvas.getContext('2d')
  c.scale(2,2)
  c.translate(140,280-h)

  function accessory(swing){
    c.save()
    if(i===1){
      c.translate(0,-112)
      c.rotate(swing)
      c.translate(0,112)
      line(0,-112,2,-133,13,-145,5,'#448633')
      oval(22,-146,22,10,'#63b52d',-.45)
      oval(-10,-139,17,9,'#84ce35',.54)
    }else if(i===4){
      c.translate(55,-98)
      c.rotate(.43+swing)
      for(const s of [-1,1]){
        oval(s*18,0,18,24,'#da305d',s*.22)
        oval(s*19,-3,17,21,'#ff5776',s*.22)
        line(s*7,1,s*14,-3,s*20,-3,4,'#d63055')
      }
      oval(0,0,10,13,'#ff93a7')
    }
    c.restore()
  }

  function eye(s,dx,dy,lid){
    const x=s*(i===2?32:27)
    const y=-17+s*(i===0?4:-2)
    const size=i===2?31:26
    c.save()
    c.translate(x,y)
    if(lid<.18){
      line(-17,3,0,-10,17,3,6)
    }else{
      c.scale(1,lid)
      oval(0,3,size+1,size+6,'#34101732')
      oval(0,0,size,size+5,'#fffef6')
      const px=dx-s*3,py=dy+2
      oval(px,py,size*.53,size*.65,'#21191b')
      oval(px-4,py-6,4.5,5,'white')
      oval(px+5,py+5,2,2,'#fff8f0')
    }
    c.restore()
  }

  function mouth(voice,pitch,smile){
    const height=voice*[21-13*pitch,21,24+6*pitch,13,20][i]
    const width=15+smile*5+voice*[3+10*pitch,-3,5+7*pitch,10,1][i]
    const y=27+voice*7+height*.35
    const curve=(12+smile*6)*(1-voice)
    const round=width*(.33+.67*voice)
    // Both lips share the same curve at rest and separate around the corners.
    c.beginPath()
    c.moveTo(-width,y)
    c.bezierCurveTo(-round,y+curve-height*1.33,round,y+curve-height*1.33,width,y)
    c.bezierCurveTo(round,y+curve+height*1.33,-round,y+curve+height*1.33,-width,y)
    c.closePath()
    c.fillStyle=c.strokeStyle=ink
    c.lineWidth=5-voice*2
    c.lineJoin='round'
    c.fill()
    c.stroke()
    if(height>3){
      c.save()
      c.clip()
      c.globalAlpha=Math.min(1,(height-3)/6)
      oval(0,y+curve*.75+height*.8,width*.74,height*.49,'#ff7792')
      c.restore()
    }
  }

  return ({dx=look,dy=0,lid=1,voice=0,pitch=0,swing=0,kick=0,smile=0}={})=>{
    c.clearRect(-140,h-280,280,320)
    for(const s of [-1,1]){
      const lift=Math.max(0,s*kick)
      const x=s*(44+lift*10),y=h+11-lift*9
      oval(x,y,24,13,ink,s*(.11+lift*.5))
      oval(x-6,y-4,10,3,'#504346')
    }
    c.drawImage(coat,-140,h-280,280,320)
    accessory(swing)
    c.save()
    c.translate(dx*1.35,dy+(i===3?-6:0))
    for(const s of [-1,1]){
      eye(s,dx,dy,lid)
      oval(s*58,18,13+smile*3,7+smile*2,'#ff547687',s*-.18)
      const raise=voice*7+smile*5
      if(i===0)line(s*18,-53-raise,s*27,-62-raise,s*41,-57-raise,6)
      if(i===3)line(s*17,-52-raise,s*26,-55-raise,s*38,-52-raise,5)
    }
    mouth(voice,pitch,smile)
    c.restore()
  }
}
