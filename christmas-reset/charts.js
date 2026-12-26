const TAU = Math.PI * 2
const {sin, cos, min, max, PI, sqrt, abs, pow, floor} = Math
const sat=x=>Math.min(1,Math.max(0,x))
const rgb=(c,a=1)=>'rgba('+c.join(',')+','+sat(a)+')'
const mix=(a,b,k)=>a.map((n,i)=>Math.round(n*(1-k)+b[i]*k))
const white=[255,255,255], black=[0,4,10]
const ink=[11,35,36]
const colors=[[62,255,196],[255,183,46],[255,72,111]]
const dayColors=[[0,165,123],[239,147,7],[230,55,91]]
let seed=8028111
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const stars=Array.from({length:2400},(_,j)=>[j*2.39996,rand()*2-1,rand(),rand(),rand(),rand()])
function linear(c,x,y,X,Y,stops){
 const g=c.createLinearGradient(x,y,X,Y)
 for(const [at,color] of stops)g.addColorStop(at,color)
 return g
}
function circle(c,x,y,r,color){
 c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()
}
function shine(c,x,y,r,color,opacity=1,squash=1){
 if(r<=0||opacity<=0)return
 const g=c.createRadialGradient(0,0,0,0,0,r)
 g.addColorStop(0,rgb(color,opacity));g.addColorStop(.27,rgb(color,opacity*.59));g.addColorStop(.7,rgb(color,opacity*.095));g.addColorStop(1,rgb(color,0))
 c.save();c.translate(x,y);c.scale(1,squash);c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()
}
function spark(c,x,y,r,col,amount){
 shine(c,x,y,r*2.2,col,amount*.45)
 shine(c,x,y,r,mix(col,white,.85),amount,.066)
 shine(c,x,y,r*.08,white,amount,9)
 circle(c,x,y,r*.126,rgb(white,amount))
}
function line(c,x,y,a,b,color,width=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function oval(c,x,y,r,ry,theta,color,l=1,start=0,end=TAU){
 c.beginPath();c.ellipse(x,y,r,ry,theta,start,end);c.strokeStyle=color;c.lineWidth=l;c.stroke()
}
function remaining(c,x,y,r,day){
 const col=day?ink:white
 c.setLineDash([1.4,4.1])
 oval(c,x,y,r,r,0,rgb(col,.27),1)
 c.setLineDash([])
 line(c,x-3,y,x+3,y,rgb(col,.4))
}
function stardust(c,w,h,ratios,tm,day,accent){
 const maxR=min(w*.096,h*.323)
 const peak=max(...ratios,.0001)
 for(let i=0;i<3;i++){
   const x=w*(.5+(i-1)*.307),y=h*.515, hot=accent[i]
   const r=sqrt(ratios[i]/peak)*maxR
   const col=(day?dayColors:colors)[i], rim=mix(col,white,day?.27:.55)
   const angle=[-.36,.32,-.59][i]+.095*sin(tm*.81+i)
   const t=tm*(i===1?-.64:.61)+i*3.1
   if(r<1.5){remaining(c,x,y,maxR*.58,day);continue}
   c.save()
   shine(c,x,y,maxR*1.65,col,day?.115:.106)
   shine(c,x,y,r*1.42,col,day?.18:.21)
   const depth=c.createRadialGradient(x,y,0,x,y,r*1.005)
   depth.addColorStop(0,rgb(mix(black,col,day?.53:.21),day?.95:.83))
   depth.addColorStop(.68,rgb(mix(black,col,day?.60:.25),day?.93:.76))
   depth.addColorStop(.88,rgb(col,day?.69:.36));depth.addColorStop(.99,rgb(col,day?.08:.06))
   circle(c,x,y,r,depth)
   c.globalCompositeOperation=day?'source-over':'lighter'
   const count=floor(1010+1070*sqrt(r/maxR))
   const tones=Array.from({length:16},(_,j)=>rgb(mix(day?mix(col,black,.31):col,white,day?max(0,(j-3)/12):max(0,(j-10)/7)),day?.27+.042*j:.105+.045*j))
   for(let k=0;k<count;k++){
     const [theta,n,q,a,b,z]=stars[(k+241*i)%stars.length]
     const time=theta+t*(.52+q*.11)+.18*sin(n*6+t*.48)
     const radius=r*(.90+.11*a+.027*cos(n*9+time*3-t)+.026*sin(n*12-time*3+t*.7))
     const ring=sqrt(1-n*n)
     const xx=cos(time)*ring, yy=n, zz=sin(time)*ring
     const dx=radius*(xx*.872+yy*.49),dy=radius*(yy*.872-xx*.49)
     const lum=.5+.5*zz
     const radiusPx=(.19+b**3*.48)*(day?1.08:1)*(.88+lum*.37)*min(1.17,w/425)
     const value=sat(.065+.34*lum+.37*q+.12*sin(3*n+t*2+theta)+.29*z**5)
     c.fillStyle=tones[floor(value*15)]
     c.fillRect(x+dx-radiusPx,y+dy-radiusPx,radiusPx*2,radiusPx*2)
   }
   for(let j=0;j<5;j++){
    const rot=angle+sin(j*12+t*.39)*.16
    const a=r*(1.18+j*.047),b=r*(.276+j*.042)
    const start=t*1.75+2.14*j
    oval(c,x,y,a,b,rot,rgb(col,day?.46:.20),day?.85:.55,start,start+4.6)
    oval(c,x,y,a,b,rot,rgb(day?white:rim,day?.74:.54),day?.95:.63,start+.32,start+1.42)
    const dx=a*cos(start+1.42),dy=b*sin(start+1.42)
    const cx=x+dx*cos(rot)-dy*sin(rot),cy=y+dx*sin(rot)+dy*cos(rot)
    shine(c,cx,cy,r*.16,col,day?.24:.58)
    circle(c,cx,cy,min(1.3,r*.028),rgb(day?col:white,.93))
    if(j===2||j===4)spark(c,cx,cy,r*.15,day?mix(col,white,.58):col,.88)
   }
   for(let j=0;j<195;j++){
    const [a,n,b,k,s]=stars[j+196*i]
    const theta=a-t*k*.37
    const far=1.02+pow(b,2)*.72
    const px=x+cos(theta)*r*far,py=y+sin(theta)*r*(1.03+(far-1)*.69)
    c.fillStyle=rgb(col,(1.22-(far-1)*1.5)*(.26+.2*cos(1.4*tm+12*s)))
    c.fillRect(px,py,k+.45,k+.45)
   }
   for(let j=0;j<(day?22:14);j++){
    const [theta,n,q]=stars[j+i*119]
    const p=theta+t*.56
    const cx=x+cos(p)*r*(.45+q*.52),cy=y+sin(p)*r*(.45+q*.52)
    spark(c,cx,cy,r*(.047+.075*abs(n)),day?mix(col,white,.9):col,.5+.44*sin(p*4+tm))
   }
   if(hot>.01){
     oval(c,x,y,r*(1.18+.41*(1-hot)),r*(1.18+.41*(1-hot)),0,rgb(col,hot*.88),1.6)
     shine(c,x,y,r*1.6,col,hot*.34)
   }
   c.restore()
 }
}
function diamond(c,x,y,a,b,r=.155){
 const p=new Path2D()
 p.moveTo(x-r*a,y-b+r*b)
 p.quadraticCurveTo(x,y-b,x+r*a,y-b+r*b)
 p.lineTo(x+a-r*a,y-b*r)
 p.quadraticCurveTo(x+a,y,x+a-r*a,y+b*r)
 p.lineTo(x+r*a,y+b-r*b)
 p.quadraticCurveTo(x,y+b,x-r*a,y+b-r*b)
 p.lineTo(x-a+r*a,y+b*r)
 p.quadraticCurveTo(x-a,y,x-a+r*a,y-b*r)
 p.closePath();return p
}
function slab(c,x,y,a,b,d,color,strength,day,glow){
 const bright=mix(color,white,.7)
 const deep=mix(black,color,day?.61:.26)
 const side=linear(c,x-a,y,x+a,y,[
  [0,rgb(bright,.9)],[.07,rgb(deep,.94)],[.24,rgb(color,.58)],[.47,rgb(mix(black,color,.53),.8)],[.496,rgb(bright,.93)],
  [.514,rgb(color,.78)],[.66,rgb(deep,.93)],[.85,rgb(mix(black,color,.58),.86)],[.96,rgb(bright,.86)],[1,rgb(color,.77)]])
 const top=diamond(c,x,y,a,b)
 const bottom=diamond(c,x,y+d,a,b)
 c.save()
 c.globalAlpha=strength
 c.strokeStyle=rgb(color,.90)
 c.lineWidth=.92;c.fillStyle=side
 c.fill(bottom)
 c.stroke(bottom)
 for(let j=d-.7;j>.05;j-=.7)c.fill(diamond(c,x,y+j,a,b))
 c.fillStyle=linear(c,x-a*.7,y-b,x+a*.5,y+b,[
   [0,rgb(bright,.96)],[.18,rgb(color,.98)],[.49,rgb(mix(deep,color,.7),1)],
   [.69,rgb(mix(white,color,.83),.97)],[1,rgb(color,.97)]])
 c.fill(top)
 c.save()
 c.clip(top)
 const sweep=x+a*(glow*2.6-1.3)
 c.fillStyle=linear(c,sweep-a*.45,y,sweep+a*.45,y+b,[
    [0,rgb(white,0)],[.35,rgb(white,.07)],[.49,rgb(white,.40)],[.59,rgb(white,.04)],[1,rgb(white,0)]])
 c.fillRect(x-a,y-b,a*2,b*2)
 c.restore()
 c.strokeStyle=rgb(bright,.92);c.lineWidth=.84;c.stroke(top)
 c.strokeStyle=rgb(white,.49);c.lineWidth=.5;c.stroke(diamond(c,x,y,a*.89,b*.89))
 c.restore()
}
function prisms(c,w,h,ratios,tm,day,accent){
 const peak=max(...ratios,.0001)
 const a=min(w*.117,h*.34),b=.303*a
 const floorY=h*.84,d=max(1.35,min(a*.07,4.65))
 const room=floorY-b-h*.105
 const step=room/11
 for(let i=0;i<3;i++){
  const col=(day?dayColors:colors)[i],hot=accent[i]
  const x=w*(.5+(i-1)*.307),height=room*ratios[i]/peak
  const neutral=day?[158,179,181]:[81,102,119]
  const on=ratios[i]>0
  const ground=on?col:mix(neutral,col,.42)
  shine(c,x,floorY,a*1.66,ground,day?.19:.18,.32)
  for(let n=0;n<3;n++){
   c.lineWidth=.72
   c.strokeStyle=rgb(ground,(day?.28:.24)*(1-n/3))
   c.stroke(diamond(c,x,floorY+2,a*(1.19+.24*n),b*(1.19+.24*n)))
  }
  if(!on){
    const beam=linear(c,x,floorY-room,x,floorY,[
      [0,rgb(col,0)],[.56,rgb(col,.032)],[1,rgb(col,day?.19:.15)]])
    c.fillStyle=beam
    c.fillRect(x-a*.82,floorY-room,1.64*a,room)
    shine(c,x,floorY-a*.19,a*1.06,col,.16,.6)
    for(let j=0;j<23;j++){
      const [,offset,phase,strength]=stars[53*i+j]
      const u=(phase+tm*.11)%1
      c.fillStyle=rgb(col,.57*(1-u)*strength)
      c.fillRect(x+a*offset*.76,floorY-u*room,1.45,1.45)
    }
  }
  slab(c,x,floorY,a*1.065,b*1.065,d*.62,on?neutral:ground,day?.53:.55,day,.22)
  if(!on)continue
  shine(c,x,floorY-height*.45,a*1.14,col,.125,max(.81,height/a*1.22))
  for(let j=0;j<22;j++){
   const tt=(tm*.18+stars[j+i*31][2])%1
   const z=(j%2?1:-1)
   const u=x+a*z*(.91+.49*stars[87+j][2])
   const y=floorY-tt*(height+17)-2
   c.fillStyle=rgb(col,.6*sin(PI*tt))
   c.fillRect(u,y,1.16,1.16)
  }
  const count=Math.ceil(height/step-.000001)
  for(let j=1;j<=count;j++){
    const lift=height-(count-j)*step
    const y=floorY-lift
    const norm=lift/room
    const s=(sin(tm*1.92-j*.23+.52*i)+1)*.5
    const level=day?.69+.21*norm:.59+.28*norm
    const tint=mix(black,col,level)
    if(j===count)shine(c,x,y,a*1.27,col,.28+hot*.26,.50)
    slab(c,x,y,a,b,min(d,lift*.72),j===count?col:tint,j===count?1:.94,day,s)
    if(j===count){
     let px=x+a*(2*s-1)*.93
     spark(c,px,y+b*(1-abs(px-x)/a),a*(.16+hot*.14),col,.7)
     const inset=.72
     c.strokeStyle=rgb(white,.72)
     c.lineWidth=.9
     c.stroke(diamond(c,x,y,a*inset,b*inset))
    }
  }
 }
}
function orbit(c,w,h,ratios,tm,day,accent){
 const palette=day?dayColors:colors
 const rx=min(w*.295,h*.76), ry=rx*.443, r0=.54
 const cx=w*.5,cy=h*.434, thick=ry*.455
 const count=ratios.filter(x=>x>.0001).length
 const edge=day?ink:white
 const origin=-PI*.56+.21*sin(tm*.65)
 const empty=count===0
 const track=day?[166,189,190]:[69,89,101]
 const slice=[]
 let angle=origin
 for(let i=0;i<(empty?1:3);i++){
   const ratio=empty?1:ratios[i]
   const gap=count>1?min(.026,TAU*ratio*.12):0
   const a=angle+gap,b=angle+TAU*ratio-gap
   if(ratio>0) slice.push([a,b,empty?track:palette[i],i])
   angle+=TAU*ratio
 }
 shine(c,cx,cy+thick+5,rx*1.3,black,day?.14:.34,.47)
 oval(c,cx,cy+thick,rx*1.22,ry*1.17,0,rgb(edge,.11),.8)
 for(let k=0;k<120;k++){
  const theta=TAU*k/120,tick=k%10===0,factor=tick?.055:.021
  const x=cos(theta)*rx*1.205,y=sin(theta)*ry*1.165
  if(y>0||abs(x)>rx*.92)line(c,cx+x,cy+thick+y,cx+x*(1+factor),cy+thick+y*(1+factor),rgb(edge,tick?.39:.18),tick?1.1:.76)
 }
 for(const [a,b,col,i] of slice){
   const theta=(a+b)*.5
   if(!empty)shine(c,cx+cos(theta)*rx*.78,cy+thick+sin(theta)*ry*.8+4,rx*.86,col,.24,.45)
 }
 function seg(a,b,mid,out,y){
   const s=new Path2D()
   s.ellipse(cx,y,rx*out,ry*out,0,a,b)
   s.ellipse(cx,y,rx*mid,ry*mid,0,b,a,true)
   s.closePath()
   return s
 }
 function arc(a,b,r,y,col,l){
   oval(c,cx,y,rx*r,ry*r,0,col,l,a,b)
 }
  for(const [a,b,col] of slice){
   const c0=mix(black,col,day?.55:.27)
   const body=linear(c,cx-rx,cy,cx+rx,cy,[
    [0,rgb(col)],[.065,rgb(c0)],[.16,rgb(mix(black,col,.64))],[.19,rgb(mix(col,white,.46))],
    [.21,rgb(col)],[.31,rgb(c0)],[.46,rgb(mix(black,col,.67))],[.51,rgb(mix(col,white,.27))],[.65,rgb(c0)],[.87,rgb(mix(black,col,.63))],[.943,rgb(mix(col,white,.44))],[1,rgb(c0)]])
   c.fillStyle=body
   for(let j=thick;j>0;j-=.78)c.fill(seg(a,b,r0,1,cy+j))
   arc(a,b,1,cy+thick,rgb(col,.91),1.35)
   arc(a,b,1,cy+thick-2,rgb(white,.32),.65)
   arc(a,b,r0,cy+thick,rgb(col,.77),1.1)
   for(let j=0;j<(b-a)*rx*.8;j++){
     const theta=a+j/(rx*.8)
     if(sin(theta)<0)continue
     const light=sat(.28+.36*sin(theta*74)+.34*cos(theta*4-tm))
     const x=cx+cos(theta)*rx, y=cy+sin(theta)*ry
     line(c,x,y+1,x,y+thick-2,rgb(white,.155*light),.58)
   }
 }
 for(const [a,b,col,i] of slice){
   const hi=mix(white,col,.48)
   const p=seg(a,b,r0,1,cy)
   const mat=c.createRadialGradient(cx,cy,0,cx,cy,rx)
   for(const [t,v] of [[0,hi],[.52,mix(black,col,.64)],[.63,col],[.79,mix(col,white,.16)],[.94,mix(black,col,.84)],[1,hi]])mat.addColorStop(t,rgb(v))
   c.save()
   c.translate(cx,cy);c.scale(1,ry/rx);c.translate(-cx,-cy)
   const face=new Path2D();face.arc(cx,cy,rx,a,b);face.arc(cx,cy,r0*rx,b,a,true);face.closePath()
   c.fillStyle=mat;c.fill(face);c.restore()
   c.save();c.clip(p)
   const spot=cx+sin(tm*.9)*rx*1.22
   c.fillStyle=linear(c,spot-rx*.7,cy-ry,spot+rx*.7,cy+ry*.4,[
    [0,rgb(white,0)],[.25,rgb(white,.02)],[.44,rgb(white,.28)],[.5,rgb(white,.1)],[.58,rgb(white,.44)],[.81,rgb(white,0)],[1,rgb(white,0)]])
   c.fillRect(cx-rx,cy-ry,2*rx,2*ry)
   const texture=linear(c,0,cy-ry,0,cy+ry,[[0,rgb(white,.18)],[.43,rgb(black,.16)],[.88,rgb(col,.33)],[1,rgb(white,.15)]])
   c.fillStyle=texture;c.fillRect(cx-rx,cy-ry,2*rx,2*ry)
   for(let j=0;j<95;j++){
     const [phi,n,z]=stars[127*i+j]
     const theta=a+(b-a)*z,dist=.77+n*.19
     c.fillStyle=rgb(white,.13+.18*sin(phi+tm))
     c.fillRect(cx+cos(theta)*rx*dist,cy+sin(theta)*ry*dist,1,1)
   }
   c.restore()
   arc(a,b,1,cy,rgb(hi,.95),1.6)
   arc(a,b,.977,cy,rgb(white,.69),.78)
   arc(a,b,r0,cy,rgb(white,.85),1.15)
   arc(a,b,r0+.033,cy,rgb(white,.33),.7)
   if(count>1){
     for(const pos of [a,b]){
       line(c,cx+cos(pos)*rx*r0,cy+sin(pos)*ry*r0,cx+cos(pos)*rx,cy+sin(pos)*ry,rgb(white,.71),1)
     }
   }
   const theta=a+(b-a)*(.57+.33*sin(tm*.97+1.7*i))
   if(!empty)spark(c,cx+cos(theta)*rx,cy+sin(theta)*ry,rx*(.116+accent[i]*.04),col,.8)
 }
}

const renderers = { openai: stardust, antigravity: prisms, 'claude-code': orbit }
const canvases = new Map()
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const control = document.querySelector('#motion')
let paused = motion.matches
let animation = 0
let clock = 0
let lastFrame = 0

function render(chart, delta = 0) {
  const { canvas, context, paint } = chart
  const {width, height} = canvas.getBoundingClientRect()
  if (!width || !height) return
  const scale = min(2.5, max(1.5, devicePixelRatio))
  const x = Math.round(width * scale)
  const y = Math.round(height * scale)
  if (canvas.width !== x || canvas.height !== y) {
    canvas.width = x
    canvas.height = y
  }
  context.setTransform(x / width,0,0,y / height,0,0)
  context.clearRect(0,0,width,height)
  if (!chart.target) return
  chart.progress = paused ? 1 : sat(chart.progress + delta / 600)
  const ease = 1 - (1 - chart.progress) ** 3
  chart.current = chart.target.map((v,i) => chart.start[i] + (v - chart.start[i]) * ease)
  chart.flash = chart.flash.map(level => paused ? 0 : max(0,level - delta / 800))
  context.save()
  paint(context,width,height,chart.current,clock,document.documentElement.dataset.theme === 'light',chart.flash)
  context.restore()
}

function tick(now) {
  animation = 0
  const delta = lastFrame ? min(80, now - lastFrame) : 0
  if (!lastFrame || delta >= 1000 / 35) {
    clock += delta / 1000
    lastFrame = now
    for (const chart of canvases.values()) {
      if (chart.visible && chart.animated) render(chart,delta)
    }
  }
  scheduleFrame()
}

function scheduleFrame() {
  if (animation || paused || document.hidden) return
  for (const chart of canvases.values()) {
    if (chart.visible && chart.animated) {
      animation = requestAnimationFrame(tick)
      return
    }
  }
  lastFrame = 0
}

function redraw(){
  for (const chart of canvases.values()) render(chart)
  scheduleFrame()
}

function pause(value) {
  paused = value
  lastFrame = 0
  control.dataset.paused = String(value)
  const text = value ? 'Play animation' : 'Pause animation'
  control.setAttribute('aria-label',text)
  control.title = text
  redraw()
}

const resize = new ResizeObserver(entries => {
  for (const {target} of entries) render(canvases.get(target))
})
const viewport = new IntersectionObserver(entries => {
  for (const {target,isIntersecting} of entries) canvases.get(target).visible = isIntersecting
  scheduleFrame()
})
for (const panel of document.querySelectorAll('.poll')) {
  const canvas = panel.querySelector('canvas')
  canvases.set(canvas, {canvas, context:canvas.getContext('2d'), paint:renderers[panel.id]})
  resize.observe(canvas)
  viewport.observe(canvas)
}
pause(paused)
motion.addEventListener('change', event => pause(event.matches))
control.addEventListener('click', () => pause(!paused))
new MutationObserver(redraw).observe(document.documentElement,{attributes:true, attributeFilter:['data-theme']})
document.addEventListener('visibilitychange',() => {
  lastFrame = 0
  if (!document.hidden) redraw()
})

export function showChart(canvas, ratios, choice) {
  const chart = canvases.get(canvas)
  const empty = ratios.every(n => n === 0)
  const hasPrevious = chart.current?.some(n => n > 0)
  chart.progress = hasPrevious && !empty && !canvas.closest('[hidden]') ? 0 : 1
  chart.start = chart.current || ratios
  chart.target = ratios
  chart.flash = ratios.map((_,i) => choice === i ? 1 : 0)
  chart.animated = !empty || chart.paint === prisms
  render(chart)
  scheduleFrame()
}
