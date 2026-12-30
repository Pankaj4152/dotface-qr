import wasmURL from 'zxing-wasm/reader/zxing_reader.wasm?url'
let scanner
async function read(frame){
 scanner??=import('zxing-wasm/reader').then(api=>{
  api.prepareZXingModule({overrides:{locateFile:()=>wasmURL}})
  return api
 })
 const {readBarcodes}=await scanner
 const [qr]=await readBarcodes(frame,{formats:['QRCode'],maxNumberOfSymbols:1,textMode:'Plain'})
 return qr?.text
}
﻿self.onmessage=async({data:{id,kind,frames,value}})=>{
 try{
  let result
  if(kind==='face'){
   // The CommonJS detector assigns its default options to a global.
   globalThis.params=undefined
   const {runFaceDetector}= (await import('face-detector-self-contained')).default
   const {data,width,height}=frames[0]
   for(let i=0;i<data.length;i+=4)for(let j=0;j<3;j++)data[i+j]*=1.35
   const faces=runFaceDetector(data,width,height,{shiftfactor:.06,minsize:30,maxsize:Math.min(width,height),scalefactor:1.09})
   result=faces.filter(f=>f[3]>12).sort((a,b)=>b[3]*b[2]-a[3]*a[2])[0]
  }else{
   result=kind==='check'?(await Promise.all(frames.map(read))).every(text=>text===value):await read(frames[0])
  }
  self.postMessage({id,result})
 }catch(e){self.postMessage({id,error:String(e)})}
}


