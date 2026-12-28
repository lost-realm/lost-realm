// turns the render layers into the picture files the page loads: node pack.js <layers folder>
const sharp=require('sharp'),{execSync}=require('child_process'),fs=require('fs');const d=process.argv[2];
(async()=>{const P=n=>{execSync(`ffmpeg -v error -y -i ${d}/${n}.ppm -compression_level 1 ${d}/${n}.png`);return`${d}/${n}.png`};const L={};for(const n of['amb','sun','lamp','refl','mask'])L[n]=P(n);
for(const[s,w,h,q]of[['l',3200,2400,80],['s',2240,1680,78]]){const o={};const enc=async(n,W,H,Q)=>(await sharp(L[n]).resize(W,H,{kernel:'lanczos3'}).webp({quality:Q,effort:5,smartSubsample:true}).toBuffer());
o.amb=await enc('amb',w,h,q);o.sun=await enc('sun',w,h,q);o.lamp=await enc('lamp',w>>1,h>>1,70);o.refl=await enc('refl',w>>2,h>>2,70);
const mw=w>>1,mh=h>>1,ch=[];for(let c=0;c<3;c++)ch.push(await sharp(L.mask).resize(mw,mh,{kernel:c===1?'nearest':'cubic'}).extractChannel(c).raw().toBuffer());
o.mask=await sharp(Buffer.concat(ch),{raw:{width:mw,height:mh*3,channels:1}}).webp({quality:86,effort:5}).toBuffer();
fs.writeFileSync(`../js/layers-${s}.js`,'window.LAYERS='+JSON.stringify(Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v.toString('base64')])))+';');console.log(s,Object.entries(o).map(([k,v])=>k+' '+(v.length>>10)+'K').join(', '))}})()
