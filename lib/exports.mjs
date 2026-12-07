// UTF-8 CSV with spreadsheet-formula injection protection, preserving multiline text.
export function csv(rows){return '\ufeff'+rows.map(row=>row.map(v=>{let s=String(v??'');if(/^[\s]*[=+@-]/.test(s)||/^[\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}).join(',')).join('\r\n');}
const table=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
const updateCRC=(crc,bytes)=>{for(const b of bytes)crc=table[(crc^b)&255]^(crc>>>8);return crc;};
function record(length,fields,name){const out=new Uint8Array(length+(name?.length||0)),v=new DataView(out.buffer);for(const [at,value,size] of fields)size===2?v.setUint16(at,value,true):v.setUint32(at,value>>>0,true);if(name)out.set(name,length);return out;}
export function zipStream(entries){
 async function* generate(){let offset=0;const central=[];for await(const file of entries){const name=new TextEncoder().encode(file.name),start=offset,header=record(30,[[0,0x04034b50,4],[4,20,2],[6,0x0808,2],[8,0,2],[12,0x21,2],[26,name.length,2]],name);yield header;offset+=header.length;let size=0,crc=0xffffffff;
   if(file.bytes){crc=updateCRC(crc,file.bytes);size=file.bytes.length;yield file.bytes;offset+=size;}else{const reader=file.body.getReader();try{while(true){const {done,value}=await reader.read();if(done)break;crc=updateCRC(crc,value);size+=value.length;if(size>0xffffffff)throw Error('파일이 너무 큽니다.');offset+=value.length;yield value;}}finally{await reader.cancel().catch(()=>{});}}
   crc=(crc^0xffffffff)>>>0;const descriptor=record(16,[[0,0x08074b50,4],[4,crc,4],[8,size,4],[12,size,4]]);yield descriptor;offset+=16;
   central.push(record(46,[[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0x0808,2],[10,0,2],[14,0x21,2],[16,crc,4],[20,size,4],[24,size,4],[28,name.length,2],[42,start,4]],name));
  }const start=offset;for(const row of central){yield row;offset+=row.length;}if(offset>0xffffffff||central.length>65535)throw Error('ZIP 크기 제한을 넘었습니다.');yield record(22,[[0,0x06054b50,4],[8,central.length,2],[10,central.length,2],[12,offset-start,4],[16,start,4]]);}
 const iterator=generate();return new ReadableStream({async pull(controller){try{const {done,value}=await iterator.next();done?controller.close():controller.enqueue(value);}catch(e){controller.error(e);}},async cancel(){await iterator.return();}});
}
