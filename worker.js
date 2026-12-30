self.onmessage=async({data:{id,kind,frames,value}})=>{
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
   const {default:decode}=await import('jsqr')
   const read=({data,width,height})=>decode(data,width,height,{inversionAttempts:kind==='check'?'dontInvert':'attemptBoth'})?.data
   result=kind==='check'?frames.every(frame=>read(frame)===value):read(frames[0])
  }
  self.postMessage({id,result})
 }catch(e){self.postMessage({id,error:String(e)})}
}


