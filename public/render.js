import {wrapText,fitParagraph,memoryEmotions} from './core.js';
const ink='#244f42',muted='#69776d',paper='#fffef9',peach='#edc0a3';
const images=new Map();
export async function loadImage(src){if(images.has(src))return images.get(src);const promise=new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error('사진을 열 수 없어요. 다른 사진으로 바꿔 주세요.'));i.src=src;});images.set(src,promise);try{return await promise;}catch(e){images.delete(src);throw e;}}
export function clearImages(){images.clear();}
export async function ensureFont(sample='한글 Album 2026'){await document.fonts.load('400 24px "Album Sans"',sample);await document.fonts.load('700 32px "Album Sans"',sample);if(!document.fonts.check('400 24px "Album Sans"',sample))throw new Error('한글 글꼴을 불러오지 못했어요. 인터넷 연결을 확인한 뒤 다시 눌러 주세요.');}
function font(c,size,weight=400){c.font=`${weight} ${size}px "Album Sans",sans-serif`;}
function text(c,value,x,y,size=24,color=ink,weight=400){font(c,size,weight);c.fillStyle=color;c.fillText(value,x,y);}
function paragraph(c,value,x,y,width,size=23,lineHeight=38,maxLines=12,color=ink){font(c,size);c.fillStyle=color;const lines=wrapText(c,value,width);if(lines.length>maxLines)throw new Error('글이 페이지를 넘어요. 줄바꿈을 줄이거나 조금 짧게 적어 주세요.');lines.forEach((line,i)=>c.fillText(line,x,y+i*lineHeight));return lines.length;}
function fitted(c,value,x,y,width,height,size=23){const layout=fitParagraph(value,width,height,(s,n)=>{font(c,n);return c.measureText(s).width;},size);if(!layout)throw new Error('줄바꿈이 너무 많아요. 빈 줄을 줄인 뒤 다시 확인해 주세요.');font(c,layout.size);c.fillStyle=ink;layout.lines.forEach((line,i)=>c.fillText(line,x,y+i*layout.lineHeight));}
function flower(c,x,y,r=23){c.save();c.translate(x,y);c.fillStyle=peach;for(let i=0;i<6;i++){c.rotate(Math.PI/3);c.beginPath();c.ellipse(0,-r*.65,r*.35,r*.7,0,0,Math.PI*2);c.fill();}c.fillStyle=paper;c.beginPath();c.arc(0,0,r*.25,0,Math.PI*2);c.fill();c.restore();}
async function photo(c,m,x,y,w,h){
 c.fillStyle='#e8ede5';c.fillRect(x,y,w,h);
 if(!m?.photo){text(c,'여기에 나의 사진이 들어가요',x+32,y+h/2,23,muted);return;}
 const img=await loadImage(m.photo.data),rot=m.rotation*Math.PI/180;
 const rw=m.rotation%180?img.naturalHeight:img.naturalWidth,rh=m.rotation%180?img.naturalWidth:img.naturalHeight;
 const scale=(m.fit==='cover'?Math.max:Math.min)(w/rw,h/rh),dw=rw*scale,dh=rh*scale;
 const px=m.fit==='cover'?m.positionX/100:.5,py=m.fit==='cover'?m.positionY/100:.5;
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(x+(w-dw)*px+dw/2,y+(h-dh)*py+dh/2);c.rotate(rot);c.drawImage(img,-img.naturalWidth*scale/2,-img.naturalHeight*scale/2,img.naturalWidth*scale,img.naturalHeight*scale);c.restore();
}
export async function renderPage(album,index,pixels=1240){
 await ensureFont([album.title,album.name,album.growth,album.letter,...album.memories.flatMap(m=>[m.question,m.title,m.body,...memoryEmotions(m)])].join(' '));const canvas=document.createElement('canvas');canvas.width=canvas.height=pixels;const c=canvas.getContext('2d',{alpha:false});c.scale(pixels/1000,pixels/1000);c.textBaseline='top';c.fillStyle=paper;c.fillRect(0,0,1000,1000);
 if(index===0){
  c.fillStyle=ink;c.fillRect(0,0,1000,1000);text(c,`${album.year} · MY YEAR IN SIX MEMORIES`,70,66,18,'#d8e2d8',500);flower(c,900,80,27);
  c.save();c.translate(500,390);c.rotate(-.035);c.fillStyle=paper;c.fillRect(-340,-240,680,540);await photo(c,album.frontCover,-318,-218,636,452);text(c,'여섯 장의 사진, 하나뿐인 나의 이야기',-289,258,18,ink);c.restore();
  paragraph(c,album.title||'나의 반짝이던 순간들',70,740,860,48,65,2,'#fffef9');text(c,album.name?`${album.name}의 한 해`:'나의 한 해',73,913,23,'#e7c8ac');
 }else if(index===7){
  await photo(c,album.backCover,70,35,860,170);text(c,'조금 더 자란 나에게',70,211,23,ink,700);
  c.fillStyle='#eef1e9';c.fillRect(70,240,860,286);text(c,'올해, 나는 이렇게 자랐어요',100,269,24,ink,700);fitted(c,album.growth||'올해 새롭게 알게 된 나의 모습을 적어 보세요.',100,324,800,180,22);
  c.fillStyle='#f8ece1';c.fillRect(70,556,860,300);text(c,'내년의 나에게 보내는 편지',100,587,24,ink,700);fitted(c,album.letter||'내년의 나에게 전하고 싶은 말을 적어 보세요.',100,642,800,190,22);
  text(c,album.name?`${album.year}년의 ${album.name}가`:`${album.year}년의 내가`,70,918,20,muted);text(c,'08',900,923,17,muted);
 }else{
  const m=album.memories[index-1];text(c,`MEMORY ${String(index).padStart(2,'0')}  /  ${m.question}`,70,55,17,muted,500);flower(c,907,76,21);
  paragraph(c,m.title||'이 순간에 이름을 붙여 주세요',70,106,860,35,46,2,ink);
  if(m.date)text(c,m.date.replaceAll('-','.'),70,189,16,muted);
  await photo(c,m,70,214,860,420);
  const feelings=memoryEmotions(m);if(feelings.length){const value=feelings.join(' · '),layout=fitParagraph(value,824,52,(s,n)=>{font(c,n);return c.measureText(s).width;},17,12);if(!layout)throw new Error('감정을 표시하지 못했어요. 선택한 감정을 확인해 주세요.');c.fillStyle='#e5ecdf';c.beginPath();c.roundRect(70,651,860,66,12);c.fill();font(c,layout.size);c.fillStyle=ink;layout.lines.forEach((line,i)=>c.fillText(line,88,658+i*layout.lineHeight));}
  fitted(c,m.body||'이 사진 속에는 어떤 이야기가 있나요?\n나만의 기억을 천천히 꺼내 보세요.',70,731,860,185,23);
  c.fillStyle='#d9dfd5';c.fillRect(70,929,860,1);text(c,`${album.year} · ${album.name||'나'}의 여섯 장의 기억`,70,948,14,muted);text(c,String(index+1).padStart(2,'0'),905,947,15,muted);
 }
 return canvas;
}
export function downloadBlob(blob,filename){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);}
export async function jpegBytes(canvas){const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('사진 변환에 실패했어요.')),'image/jpeg',.94));return new Uint8Array(await blob.arrayBuffer());}
