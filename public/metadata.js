import {validDate} from './core.js';

// Read only EXIF DateTimeOriginal from JPEG. Never retain GPS or camera details.
export function readPhotoDate(buffer){
 try{
  const v=new DataView(buffer);if(v.byteLength<4||v.getUint16(0)!==0xffd8)return null;
  let pos=2;
  while(pos+4<=v.byteLength){
   if(v.getUint8(pos)!==0xff)return null;
   const marker=v.getUint8(pos+1);pos+=2;
   if(marker===0xda||marker===0xd9)return null;
   if(marker===0x01||(marker>=0xd0&&marker<=0xd7))continue;
   const length=v.getUint16(pos),end=pos+length;if(length<2||end>v.byteLength)return null;
   if(marker===0xe1&&length>=16&&v.getUint32(pos+2)===0x45786966&&v.getUint16(pos+6)===0){
    const start=pos+8,order=v.getUint16(start),le=order===0x4949;
    if(!le&&order!==0x4d4d)return null;
    const has=(o,n)=>Number.isInteger(o)&&o>=start&&o+n<=end;
    const u16=o=>{if(!has(o,2))throw Error();return v.getUint16(o,le);};
    const u32=o=>{if(!has(o,4))throw Error();return v.getUint32(o,le);};
    if(u16(start+2)!==42)return null;
    const find=(offset,tag)=>{const base=start+offset,n=u16(base);if(n>512||!has(base+2,n*12+4))return null;for(let i=0;i<n;i++){const at=base+2+i*12;if(u16(at)===tag)return at;}return null;};
    const exif=find(u32(start+4),0x8769);
    if(exif===null||u16(exif+2)!==4||u32(exif+4)!==1)return null;
    const date=find(u32(exif+8),0x9003);
    if(date===null||u16(date+2)!==2||u32(date+4)!==20)return null;
    const at=start+u32(date+8);if(!has(at,20))return null;
    const raw=String.fromCharCode(...new Uint8Array(buffer,at,19));
    if(!/^\d{4}:\d{2}:\d{2} \d{2}:\d{2}:\d{2}$/.test(raw))return null;
    const value=raw.slice(0,10).replaceAll(':','-');return validDate(value)?value:null;
   }
   pos=end;
  }
 }catch{/* Missing, malformed, or truncated EXIF does not block photo upload. */}
 return null;
}
