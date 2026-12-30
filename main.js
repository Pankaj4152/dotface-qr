import QR from 'qrcode'
import jsQR from 'jsqr'
const $=s=>document.querySelector(s)
const canvas=$('canvas'), ctx=canvas.getContext('2d',{willReadFrequently:true})
let photo=null,payment='',style=0,timer,verified=false
const demo=new Image()
demo.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800"><rect width="800" height="800" fill="#ffca7c"/><circle cx="400" cy="410" r="350" fill="#ff7155"/><path d="M130 450L150 100 330 250Q400 225 470 250L650 100 670 450Q700 720 400 720T130 450" fill="#252238"/><g fill="#c9f8ad"><ellipse cx="280" cy="430" rx="79" ry="90"/><ellipse cx="520" cy="430" rx="79" ry="90"/></g><g fill="#151229"><ellipse cx="300" cy="430" rx="24" ry="75"/><ellipse cx="540" cy="430" rx="24" ry="75"/></g><path d="M360 530H440L400 570Z" fill="#ffa69a"/><path d="M400 565Q340 645 295 580M400 565Q460 645 505 580" fill="none" stroke="white" stroke-width="12"/></svg>`)
function read(c){
 const {width:w,height:h}=c
 return jsQR(c.getContext('2d').getImageData(0,0,w,h).data,w,h)?.data
}
function draw(level){
 const matrix=QR.create(payment||'Dotface sample only',{errorCorrectionLevel:'M'}).modules
 const n=matrix.size,s=24,w=(n+8)*s,p=photo||demo
 canvas.width=canvas.height=w
 ctx.fillStyle='white';ctx.fillRect(0,0,w,w)
 const a=Math.min(p.width,p.height)*100/$("#zoom").value
 ctx.filter=style===2?'grayscale(1)':'none'
 ctx.drawImage(p,(p.width-a)*$("#x").value/100,(p.height-a)*$("#y").value/100,a,a,96,96,n*s,n*s)
 ctx.filter='none'
 const data=ctx.getImageData(0,0,w,w).data
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const X=(x+4)*s,Y=(y+4)*s,d=matrix.get(y,x),k=((Y+12)*w+X+12)*4
  const l=(data[k]+2*data[k+1]+data[k+2])/4,m=d?l:255-l
  const fixed=x===6||y===6||(x<8&&y<8)||(x>=n-8&&y<8)||(x<8&&y>=n-8)
  const color=d?['#14162b','#082449','#101010'][style]:'#fff'
  ctx.fillStyle=color
  if(fixed||!level){ctx.fillRect(X,Y,s,s);continue}
  if(m<85*level)continue
  ctx.globalAlpha=.82*(1-level)+.06
  ctx.fillRect(X,Y,s,s)
  ctx.globalAlpha=1
  const r=12-6.6*level
  if(style===1){
   const g=ctx.createLinearGradient(X,Y,X+20,Y+20)
   g.addColorStop(0,d?'#6be1ff':'#c7ecff');g.addColorStop(.36,color);g.addColorStop(1,d?'#091630':'#def')
   ctx.fillStyle=g
  }
  ctx.beginPath();ctx.roundRect(X+12-r,Y+12-r,r*2,r*2,style===0?r:style===1?4:0);ctx.fill()
 }
}
function check(){
 const test=document.createElement('canvas')
 const c=test.getContext('2d',{willReadFrequently:true})
 return [420,660].every(size=>{
  test.width=test.height=size;c.drawImage(canvas,0,0,size,size)
  return read(test)===payment
 })
}
function disable(){
 verified=false;$('#png').disabled=$('#web').disabled=true
}
function render(){
 disable()
 let level=Number($('#blend').value)/100
 do{
  draw(level)
  if(!payment||!photo||check())break
  if(!level){$('#error').textContent='Scan check failed. Try another QR.';return}
  level=Math.max(0,level-.08)
 }while(true)
 verified=!!(payment&&photo)
 $('#png').disabled=$('#web').disabled=!verified
 $('#tag').textContent=payment?'YOUR QR':'DEMO'
 $('#status').textContent=verified?'✓ Scan checked':''
 $('footer').textContent=verified?'Test in your payment app before sharing.':'Add both images to export'
 $('output').textContent=Math.round(level*100)+'%'+(Math.round(level*100)<Number($('#blend').value)?' · scan limit':'')
}
function schedule(){
 disable();clearTimeout(timer);$('#status').textContent='Checking…'
 timer=setTimeout(render,120)
}
for(const input of document.querySelectorAll('input[type=file]'))input.onchange=async()=>{
 const file=input.files[0];if(!file)return
 input.value='';$('#error').textContent=''
 const isQR=input.id==='code'
 const caption=input.parentNode.querySelector('small')
 try{
  const img=await createImageBitmap(file)
  if(isQR){
   const c=document.createElement('canvas'),scale=Math.min(1,1800/Math.max(img.width,img.height))
   c.width=img.width*scale;c.height=img.height*scale
   c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close()
   const value=read(c)
   if(!value||value.length>900)throw Error()
   payment=value
  }else{photo?.close();photo=img; $("details").hidden=false; $("#zoom").value=100;$("#x").value=$("#y").value=50}
  caption.textContent=file.name
 }catch{
  if(isQR)payment=''
  else{photo?.close();photo=null}
  caption.textContent='Try another image'
  $('#error').textContent=isQR?'Could not read a QR. Try a clear, cropped screenshot.':'Choose a valid photo.'
 }
 schedule()
}
$('#blend').oninput=()=>{ $('output').textContent=$('#blend').value+'%';schedule() }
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
$('#hint').textContent='Move or drag to tilt'
function save(url,name){
 const a=document.createElement('a');a.href=url;a.download='dotface.'+name;a.click()
}
$('#png').onclick=()=>{if(verified)save(canvas.toDataURL(),'png')}
$('#web').onclick=()=>{
 if(!verified)return
 const html='<meta name="viewport" content="width=device-width, initial-scale=1"><title>Dotface QR</title><body style="margin:0;background:#e8e4fa;display:grid;place-items:center;perspective:1000px;height:100svh"><img alt="Scan QR" draggable="false" style="width:min(92vw,88vh,620px);border-radius:6%;box-shadow:0 7px #ccc5de,0 24px 40px #32204a30;touch-action:none" src="'+canvas.toDataURL()+'"><script>('+tilt.toString()+')(document.querySelector("img"))</script>'
 const url=URL.createObjectURL(new Blob([html],{type:'text/html'}));save(url,'html');setTimeout(()=>URL.revokeObjectURL(url),30000)
}
document.querySelectorAll(".crop input").forEach(el=>el.oninput=schedule)
demo.decode().then(render)

