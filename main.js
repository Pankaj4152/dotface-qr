import QR from 'qrcode'

const $=s=>document.querySelector(s)
const canvas=$('canvas'), ctx=canvas.getContext('2d',{willReadFrequently:true})
let light=1,contrast=1,photo=null,payment='',style=0,timer,verified=false
const demo=new Image()
demo.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800"><rect width="800" height="800" fill="#ffca7c"/><circle cx="400" cy="410" r="350" fill="#ff7155"/><path d="M130 450L150 100 330 250Q400 225 470 250L650 100 670 450Q700 720 400 720T130 450" fill="#252238"/><g fill="#c9f8ad"><ellipse cx="280" cy="430" rx="79" ry="90"/><ellipse cx="520" cy="430" rx="79" ry="90"/></g><g fill="#151229"><ellipse cx="300" cy="430" rx="24" ry="75"/><ellipse cx="540" cy="430" rx="24" ry="75"/></g><path d="M360 530H440L400 570Z" fill="#ffa69a"/><path d="M400 565Q340 645 295 580M400 565Q460 645 505 580" fill="none" stroke="white" stroke-width="12"/></svg>`)
﻿let matrix,last,worker,serial=0,revision=0,frame,editing=0
const pending=new Map(),busy=new Set()
function processFrames(kind,frames,value){
 if(!worker){
  worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'})
  worker.onmessage=({data:{id,result,error}})=>{
   const job=pending.get(id);pending.delete(id)
   if(error)job.reject(Error(error));else job.resolve(result)
  }
  worker.onerror=()=>{for(const job of pending.values())job.reject(Error('Worker unavailable'));pending.clear();worker.terminate();worker=null}
 }
 return new Promise((resolve,reject)=>{
  const id=++serial
  pending.set(id,{resolve,reject})
  worker.postMessage({id,kind,frames,value},frames.map(f=>f.data.buffer))
 })
}
function sample(img,size){
 const c=document.createElement('canvas'),ratio=size/Math.max(img.width,img.height)
 c.width=Math.max(1,Math.round(img.width*ratio));c.height=Math.max(1,Math.round(img.height*ratio))
 const g=c.getContext('2d')
 g.imageSmoothingQuality="high";g.drawImage(img,0,0,c.width,c.height)
 return g.getImageData(0,0,c.width,c.height)
}
function levelPhoto(img){
 const {data}=sample(img,64)
 let sum=0,square=0,n=data.length/4
 for(let i=0;i<data.length;i+=4){
  const y=(data[i]+2*data[i+1]+data[i+2])/4
  sum+=y;square+=y*y
 }
 const mean=sum/n
 light=Math.max(.93,Math.min(1.35,1+(128-mean)/285))
 contrast=Math.max(1,Math.min(1.15,1+(54-Math.sqrt(square/n-mean*mean))/230))
}
function crop([y,x,size],w,h){
 const side=Math.min(w,h,size*2.18)
 $('#zoom').value=100*Math.min(w,h)/side
 const actual=Math.min(w,h)*100/$('#zoom').value
 $('#x').value=w<=actual?50:100*(x-actual*.5)/(w-actual)
 $('#y').value=h<=actual?50:100*(y-actual*.41)/(h-actual)
}

function draw(level,s=24){
 if(last!==payment){matrix=QR.create(payment||'Dotface sample only',{errorCorrectionLevel:'M'}).modules;last=payment}
 const n=matrix.size,w=(n+8)*s,p=photo||demo
 if(canvas.width!==w)canvas.width=canvas.height=w
 ctx.fillStyle='white';ctx.fillRect(0,0,w,w)
 const a=Math.min(p.width,p.height)*100/$("#zoom").value
 ctx.filter='brightness('+light+') contrast('+contrast+')'+(style===2?' grayscale(1)':'')
 ctx.drawImage(p,(p.width-a)*$("#x").value/100,(p.height-a)*$("#y").value/100,a,a,4*s,4*s,n*s,n*s)
 ctx.filter='none'
 ctx.save();ctx.scale(s/24,s/24)
 const data=ctx.getImageData(0,0,w,w).data
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const X=(x+4)*24,Y=(y+4)*24,d=matrix.get(y,x),k=((y+4.5)*w+x+4.5)*s*4
  const l=(data[k]+2*data[k+1]+data[k+2])/4,m=d?l:255-l
  const fixed=(x<8&&y<8)||(x>=n-8&&y<8)||(x<8&&y>=n-8)
  const color=d?['#14162b','#082449','#101010'][style]:'#fff'
  ctx.fillStyle=color
  if(fixed||!level){ctx.fillRect(X,Y,24,24);continue}
  if(m<83*level)continue
  ctx.globalAlpha=.09+.91*(1-level)**2
  ctx.fillRect(X,Y,24,24)
  ctx.globalAlpha=1
  ctx.globalAlpha=Math.min(1,1-.42*level+Math.max(0,m-83*level)/160)
  const r=12-7*level
  if(style===1){
   const g=ctx.createLinearGradient(X,Y,X+20,Y+20)
   g.addColorStop(0,d?'#6be1ff':'#c7ecff');g.addColorStop(.36,color);g.addColorStop(1,d?'#091630':'#def')
   ctx.fillStyle=g
  }
  ctx.beginPath();ctx.roundRect(X+12-r,Y+12-r,r*2,r*2,style===2?0:Math.min(4,r));ctx.fill();ctx.globalAlpha=1
 }
 ctx.restore()
}
﻿function schedule(){
 const id=++revision
 verified=false;$('#png').disabled=$('#web').disabled=true
 clearTimeout(timer);cancelAnimationFrame(frame)
 const level=Number($('#blend').value)/100
 $('output').textContent=Math.round(level*100)+'%'
 $('#status').textContent=busy.size?'Adjusting…':photo&&payment?'Checking…':''
 $('#tag').textContent=payment?'YOUR QR':'DEMO'
 frame=requestAnimationFrame(()=>{
  if(!photo&&!demo.naturalWidth)return
  draw(level,12)
  if(!busy.size&&photo&&payment)timer=setTimeout(()=>verify(id,level),85)
 })
}
async function verify(id,level){
 try{
  while(id===revision){
   draw(level)
   const ok=await processFrames('check',[sample(canvas,300),sample(canvas,420),sample(canvas,660)],payment)
   if(id!==revision)return
   if(ok){
    const reduced=level*100+.01<Number($('#blend').value)
    $('#blend').value=Math.round(level*100)
    verified=true;$('#png').disabled=$('#web').disabled=false
    $('#status').textContent='✓ Scan checked'
    $('output').textContent=Math.round(level*100)+'%'+(reduced?' · scan limit':'')
    return
   }
   if(!level)break
   level=Math.max(0,level-.08)
  }
 }catch(e){console.error(e)}
 if(id===revision)$('#status').textContent='Scan check failed'
}
for(const input of document.querySelectorAll('input[type=file]'))input.onchange=async()=>{
 const file=input.files[0];if(!file)return
 const qr=input.id==='code',label=input.parentNode.querySelector('small')
 input.value='';input.disabled=true;busy.add(input)
 $('#error').textContent=''
 if(qr)payment=''
 else{photo?.close();photo=null;light=contrast=1;$('#zoom').value=100;$('#x').value=$('#y').value=50;$('details').hidden=true}
 schedule()
 try{
  const img=await createImageBitmap(file)
  if(qr){
   const source=sample(img,Math.min(1800,Math.max(img.width,img.height)))
   img.close()
   const value=await processFrames('read',[source])
   if(!value||value.length>900)throw Error()
   payment=value;label.textContent='QR detected'
  }else{
   photo=img;levelPhoto(img);$('details').hidden=false
   const source=sample(img,420),{width,height}=source,initial=editing
   label.textContent='Framing…';schedule()
   const face=await processFrames('face',[source]).catch(e=>{console.error(e);return null})
   const portrait=height>width*1.52
   if(initial===editing){
    if(face)crop(face,width,height)
    else if(portrait)crop([height*.35,width*.52,width*.26],width,height)
   }
   label.textContent=initial!==editing?'Custom crop':face?'Face framed':portrait?'Portrait crop':'Center crop'
  }
  input.parentNode.querySelector('em').textContent='✓'
 }catch{
  label.textContent='Try another image'
  input.parentNode.querySelector('em').textContent='＋'
  $('#error').textContent=qr?'Could not read this QR. Try a clearer screenshot.':'Choose a valid photo.'
 }finally{busy.delete(input);input.disabled=false;schedule()}
}
$('#blend').oninput=schedule

document.querySelectorAll('nav button').forEach((btn,i)=>btn.onclick=()=>{
 $('nav [aria-pressed=true]').setAttribute('aria-pressed','false')
 btn.setAttribute('aria-pressed','true');style=i;schedule()
})
function tilt(card){
 const reset=()=>card.style.transform='none'
 card.onpointermove=e=>{
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const r=card.getBoundingClientRect()
  card.style.transform='rotateX('+(0.5-(e.clientY-r.top)/r.height)*10+'deg) rotateY('+((e.clientX-r.left)/r.width-.5)*10+'deg)'
 }
 card.onpointerleave=card.onpointerup=card.onpointercancel=reset
}
tilt($('figure'))

function save(url,name){
 const a=document.createElement('a');a.href=url;a.download='dotface.'+name;a.click()
}
$('#png').onclick=()=>{if(verified)save(canvas.toDataURL(),'png')}
$('#web').onclick=()=>{
 if(!verified)return
 const html='<meta name="viewport" content="width=device-width, initial-scale=1"><title>Dotface QR</title><body style="margin:0;background:#e8e4fa;display:grid;place-items:center;perspective:1000px;height:100svh"><img alt="Scan QR" draggable="false" style="width:min(92vw,88vh,620px);border-radius:6%;box-shadow:0 7px #ccc5de,0 24px 40px #32204a30;touch-action:none" src="'+canvas.toDataURL()+'"><script>('+tilt.toString()+')(document.querySelector("img"))</script>'
 const url=URL.createObjectURL(new Blob([html],{type:'text/html'}));save(url,'html');setTimeout(()=>URL.revokeObjectURL(url),30000)
}
document.querySelectorAll(".crop input").forEach(el=>el.oninput=()=>{editing++;schedule()})
demo.decode().then(schedule)




