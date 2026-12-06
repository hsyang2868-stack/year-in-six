export const QUESTIONS=['가장 즐거웠던 순간','용기 내어 도전한 순간','함께해서 좋았던 순간','새롭게 발견한 순간','내가 자랑스러웠던 순간','오래 간직하고 싶은 순간'];
export const STARTERS=['그날 가장 기억나는 것은…','처음에는 어려웠지만…','함께한 덕분에…','이번에 처음 알게 된 것은…','스스로 뿌듯했던 이유는…','미래의 나도 기억했으면 하는 것은…'];
export const EMOTIONS=['기쁨','설렘','뿌듯함','고마움','용기','평온'];
export const LIMITS={title:25,body:200,name:20,albumTitle:30};
export const count=s=>Array.from(s||'').length;
export const trimTo=(s,n)=>Array.from(s||'').slice(0,n).join('');
export const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function createAlbum(){return {format:'year-in-six',version:1,title:'나의 반짝이던 순간들',year:2026,name:'',coverIndex:0,memories:QUESTIONS.map((q,i)=>({question:q,title:'',body:'',emotion:EMOTIONS[i],photo:null,rotation:0,fit:'contain',positionX:50,positionY:50})),growth:'',letter:'',updatedAt:null};}
export function issues(a){
 const out=[];
 if(!a.title.trim())out.push({page:0,label:'표지 제목을 적어 주세요.'});
 if(!a.name.trim())out.push({page:0,label:'이름이나 별명을 적어 주세요.'});
 a.memories.forEach((m,i)=>{if(!m.photo)out.push({page:i+1,label:`기억 ${i+1}의 사진을 골라 주세요.`});if(!m.title.trim())out.push({page:i+1,label:`기억 ${i+1}의 제목을 적어 주세요.`});if(!m.body.trim())out.push({page:i+1,label:`기억 ${i+1}의 이야기를 적어 주세요.`});});
 if(!a.growth.trim())out.push({page:7,label:'올해 성장한 점을 적어 주세요.'});
 if(!a.letter.trim())out.push({page:7,label:'내년의 나에게 편지를 적어 주세요.'});
 return out;
}
export function normalizeAlbum(raw){
 if(!raw||raw.format!=='year-in-six'||raw.version!==1||!Array.isArray(raw.memories)||raw.memories.length!==6)throw new Error('이 웹에서 저장한 작업 파일을 선택해 주세요.');
 const a=createAlbum(),str=(v,max)=>{if(typeof v!=='string'||count(v)>max)throw new Error('작업 파일의 글자 수나 형식이 올바르지 않아요.');return v;};
 a.title=str(raw.title,30);a.name=str(raw.name,20);a.growth=str(raw.growth,200);a.letter=str(raw.letter,200);
 if(!Number.isInteger(raw.year)||raw.year<2000||raw.year>2100)throw new Error('연도가 올바르지 않아요.');a.year=raw.year;
 if(!Number.isInteger(raw.coverIndex)||raw.coverIndex<0||raw.coverIndex>5)throw new Error('표지 사진 번호가 올바르지 않아요.');a.coverIndex=raw.coverIndex;
 a.memories=raw.memories.map((m,i)=>{
   if(!m||typeof m!=='object')throw new Error('기억 페이지 형식이 올바르지 않아요.');
   const p=m.photo;
   if(p!==null&&(!p||typeof p.data!=='string'||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.data)||p.data.length>16000000||!Number.isInteger(p.width)||!Number.isInteger(p.height)||p.width<1||p.height<1||p.width>10000||p.height>10000))throw new Error('사진 데이터가 올바르지 않아요.');
   if(![0,90,180,270].includes(m.rotation)||!['contain','cover'].includes(m.fit)||!Number.isFinite(m.positionX)||!Number.isFinite(m.positionY)||m.positionX<0||m.positionX>100||m.positionY<0||m.positionY>100)throw new Error('사진 배치 정보가 올바르지 않아요.');
   if(!QUESTIONS.includes(m.question)||!EMOTIONS.includes(m.emotion))throw new Error('질문이나 감정 정보가 올바르지 않아요.');
   return {...a.memories[i],question:m.question,title:str(m.title,25),body:str(m.body,200),emotion:m.emotion,rotation:m.rotation,fit:m.fit,positionX:m.positionX,positionY:m.positionY,photo:p?{data:p.data,width:p.width,height:p.height,name:typeof p.name==='string'?p.name.slice(0,100):'사진'}:null};
 });a.updatedAt=typeof raw.updatedAt==='string'?raw.updatedAt:null;return a;
}
export function swapMemory(a,from,to){if(from===to||from<0||to<0||from>5||to>5)return;[a.memories[from],a.memories[to]]=[a.memories[to],a.memories[from]];if(a.coverIndex===from)a.coverIndex=to;else if(a.coverIndex===to)a.coverIndex=from;}
export function wrapText(ctx,text,maxWidth){
 const lines=[];
 for(const paragraph of String(text).split('\n')){let line='';for(const c of Array.from(paragraph)){if(line&&ctx.measureText(line+c).width>maxWidth){lines.push(line);line=c;}else line+=c;}lines.push(line);}
 return lines;
}
export function fitParagraph(text,width,height,measure,preferred=23,minimum=18){
 for(const ratio of [1.45,1.25])for(let size=preferred;size>=minimum;size--){const lines=wrapText({measureText:t=>({width:measure(t,size)})},text,width),lineHeight=Math.ceil(size*ratio);if((lines.length-1)*lineHeight+size<=height)return {lines,size,lineHeight};}
 return null;
}
export function photoQuality(m){if(!m.photo)return null;const w=m.rotation%180?m.photo.height:m.photo.width,h=m.rotation%180?m.photo.width:m.photo.height;const scale=(m.fit==='cover'?Math.max:Math.min)(2133/w,1042/h);return scale>1.25?'인쇄하면 사진이 흐릿할 수 있어요. 더 큰 원본 사진을 권해요.':null;}
