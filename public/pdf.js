// A small PDF 1.4 writer. Each page embeds its own browser-rendered JPEG.
// Byte offsets are calculated from Uint8Arrays, not JavaScript string lengths.
export function makePDF(jpegs,sizeMm=210,pixels=2480){
 const enc=new TextEncoder(),parts=[],offsets=[0];let length=0;
 const add=v=>{const bytes=typeof v==='string'?enc.encode(v):v;parts.push(bytes);length+=bytes.length;};
 const object=(id,content)=>{offsets[id]=length;add(`${id} 0 obj\n`);add(content);add('\nendobj\n');};
 const pt=(sizeMm/25.4*72).toFixed(5),kids=jpegs.map((_,i)=>`${3+i*3} 0 R`).join(' ');
 add('%PDF-1.4\n%year-in-six\n');object(1,'<< /Type /Catalog /Pages 2 0 R >>');object(2,`<< /Type /Pages /Count ${jpegs.length} /Kids [${kids}] >>`);
 jpegs.forEach((bytes,i)=>{
  const id=3+i*3;
  object(id,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pt} ${pt}] /Resources << /XObject << /Im0 ${id+1} 0 R >> >> /Contents ${id+2} 0 R >>`);
  offsets[id+1]=length;add(`${id+1} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pixels} /Height ${pixels} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`);add(bytes);add('\nendstream\nendobj\n');
  const content=`q\n${pt} 0 0 ${pt} 0 0 cm\n/Im0 Do\nQ\n`;object(id+2,`<< /Length ${enc.encode(content).length} >>\nstream\n${content}endstream`);
 });
 const xref=length,total=3+jpegs.length*3;add(`xref\n0 ${total}\n0000000000 65535 f \n`);for(let i=1;i<total;i++)add(`${String(offsets[i]).padStart(10,'0')} 00000 n \n`);add(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
 const result=new Uint8Array(length);let at=0;for(const p of parts){result.set(p,at);at+=p.length;}return result;
}
