export const QUESTIONS=['가장 즐거웠던 순간','용기 내어 도전한 순간','함께해서 좋았던 순간','새롭게 발견한 순간','내가 자랑스러웠던 순간','오래 간직하고 싶은 순간'];
export const STARTERS=['그날 가장 기억나는 것은…','처음에는 어려웠지만…','함께한 덕분에…','이번에 처음 알게 된 것은…','스스로 뿌듯했던 이유는…','미래의 나도 기억했으면 하는 것은…'];
export const EMOTION_GROUPS={
 '기쁨과 즐거움':['기쁨','신남','즐거움','설렘','행복','뿌듯함'],
 '편안함과 연결':['평온','안심','고마움','다정함','든든함','사랑'],
 '놀람과 호기심':['놀람','궁금함','신기함','기대','용기'],
 '슬픔과 그리움':['슬픔','서운함','외로움','그리움','아쉬움'],
 '걱정과 두려움':['걱정','긴장','두려움','불안','부끄러움'],
 '화남과 답답함':['화남','속상함','답답함','억울함','실망']
};
export const EMOTIONS=Object.values(EMOTION_GROUPS).flat();
export const WRITING_PROMPTS={
 growth:[['도전','처음에는 어려웠던 일은 '],['꾸준함','포기하지 않고 계속해 본 일은 '],['친구','친구와 함께하며 배운 것은 '],['배려','다른 사람의 마음을 생각하며 '],['새로운 발견','올해 새롭게 알게 된 나의 모습은 '],['마음 표현','내 마음을 표현하기 위해 '],['나만의 속도','아직 연습 중이지만 조금 나아진 것은 ']],
 letter:[['응원','내년의 나야, 너를 응원해. '],['도전','내년에 한번 해 보고 싶은 일은 '],['괜찮아','잘되지 않는 날에도 '],['건강과 쉼','몸과 마음이 지칠 때는 '],['친구','내년에도 친구들과 '],['잊지 말자','꼭 기억했으면 하는 것은 '],['나에게 약속','나 자신에게 약속하고 싶은 것은 ']]
};
export const memoryEmotions=m=>m.emotions??(m.emotion?[m.emotion]:[]);
export function appendPrompt(value,prompt,max=200){const next=value?value+(value.endsWith('\n')?'':'\n')+prompt:prompt;return count(next)<=max?next:null;}
export function validDate(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const d=new Date(value+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===value&&value>='1900-01-01'&&value<='2100-12-31';}
export function dragPosition(m,dx,dy,width,height){
 if(!m.photo||m.fit!=='cover')return {positionX:m.positionX,positionY:m.positionY};
 const rw=m.rotation%180?m.photo.height:m.photo.width,rh=m.rotation%180?m.photo.width:m.photo.height,scale=Math.max(width/rw,height/rh);
 const x=width-rw*scale,y=height-rh*scale,clamp=n=>Math.max(0,Math.min(100,n));
 return {positionX:Math.abs(x)>.01?clamp(m.positionX+dx/x*100):m.positionX,positionY:Math.abs(y)>.01?clamp(m.positionY+dy/y*100):m.positionY};
}
export const LIMITS={title:25,body:200,name:20,albumTitle:30};
export const count=s=>Array.from(s||'').length;
export const trimTo=(s,n)=>Array.from(s||'').slice(0,n).join('');
export const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const photoSlot=()=>({photo:null,rotation:0,fit:'contain',positionX:50,positionY:50});
export const albumPhotos=a=>[a.frontCover,...a.memories,a.backCover];
export function moveMemory(a,from,to){if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>5||to>5||from===to)return;const [m]=a.memories.splice(from,1);a.memories.splice(to,0,m);}
export function createAlbum(){return {format:'year-in-six',version:1,title:'나의 반짝이던 순간들',year:2026,name:'',coverIndex:0,frontCover:photoSlot(),backCover:photoSlot(),memories:QUESTIONS.map(q=>({question:q,title:'',body:'',emotions:[],date:'',...photoSlot()})),growth:'',letter:'',updatedAt:null};}
export function issues(a){
 const out=[];
 if(!a.frontCover?.photo)out.push({page:0,label:'앞표지 사진을 골라 주세요.'});
 if(!a.backCover?.photo)out.push({page:7,label:'뒤표지 사진을 골라 주세요.'});
 if(!a.title.trim())out.push({page:0,label:'표지 제목을 적어 주세요.'});
 if(!a.name.trim())out.push({page:0,label:'이름이나 별명을 적어 주세요.'});
 a.memories.forEach((m,i)=>{if(!m.photo)out.push({page:i+1,label:`기억 ${i+1}의 사진을 골라 주세요.`});if(!m.title.trim())out.push({page:i+1,label:`기억 ${i+1}의 제목을 적어 주세요.`});if(!m.body.trim())out.push({page:i+1,label:`기억 ${i+1}의 이야기를 적어 주세요.`});});
 if(!a.growth.trim())out.push({page:7,label:'올해 성장한 점을 적어 주세요.'});
 if(!a.letter.trim())out.push({page:7,label:'내년의 나에게 편지를 적어 주세요.'});
 return out;
}
function normalizePhotoSlot(m){
 if(!m||typeof m!=='object')throw new Error('사진 형식이 올바르지 않아요.');
 const p=m.photo;
 if(p!==null&&(!p||typeof p.data!=='string'||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.data)||p.data.length>16000000||!Number.isInteger(p.width)||!Number.isInteger(p.height)||p.width<1||p.height<1||p.width>10000||p.height>10000))throw new Error('사진 데이터가 올바르지 않아요.');
 if(![0,90,180,270].includes(m.rotation)||!['contain','cover'].includes(m.fit)||!Number.isFinite(m.positionX)||!Number.isFinite(m.positionY)||m.positionX<0||m.positionX>100||m.positionY<0||m.positionY>100)throw new Error('사진 배치 정보가 올바르지 않아요.');
 return {rotation:m.rotation,fit:m.fit,positionX:m.positionX,positionY:m.positionY,photo:p?{data:p.data,width:p.width,height:p.height,name:typeof p.name==='string'?p.name.slice(0,100):'사진',...(validDate(p.takenAt)?{takenAt:p.takenAt}:{})}:null};
}
export function normalizeAlbum(raw){
 if(!raw||raw.format!=='year-in-six'||raw.version!==1||!Array.isArray(raw.memories)||raw.memories.length!==6)throw new Error('이 웹에서 저장한 작업 파일을 선택해 주세요.');
 const a=createAlbum(),str=(v,max)=>{if(typeof v!=='string'||count(v)>max)throw new Error('작업 파일의 글자 수나 형식이 올바르지 않아요.');return v;};
 a.title=str(raw.title,30);a.name=str(raw.name,20);a.growth=str(raw.growth,200);a.letter=str(raw.letter,200);
 if(!Number.isInteger(raw.year)||raw.year<2000||raw.year>2100)throw new Error('연도가 올바르지 않아요.');a.year=raw.year;
 if(!Number.isInteger(raw.coverIndex)||raw.coverIndex<0||raw.coverIndex>5)throw new Error('표지 사진 번호가 올바르지 않아요.');a.coverIndex=raw.coverIndex;
 a.memories=raw.memories.map((m,i)=>{
   if(!m||typeof m!=='object')throw new Error('기억 페이지 형식이 올바르지 않아요.');
   const slot=normalizePhotoSlot(m);
   const emotions=memoryEmotions(m);
   if(!QUESTIONS.includes(m.question)||!Array.isArray(emotions)||emotions.length>EMOTIONS.length||emotions.some(v=>!EMOTIONS.includes(v)))throw new Error('질문이나 감정 정보가 올바르지 않아요.');
   if(m.date!==undefined&&m.date!==''&&!validDate(m.date))throw new Error('기억의 날짜가 올바르지 않아요.');
   return {...a.memories[i],question:m.question,title:str(m.title,25),body:str(m.body,200),emotions:[...new Set(emotions)],date:m.date||'',...slot};
 });
 for(const key of ['frontCover','backCover']){
  const slot=raw[key]===undefined?(key==='frontCover'?a.memories[a.coverIndex]:photoSlot()):raw[key];
  a[key]=normalizePhotoSlot(slot);
 }
 a.updatedAt=typeof raw.updatedAt==='string'?raw.updatedAt:null;if(typeof raw.studentId==='string'&&/^[a-f0-9-]{36}$/.test(raw.studentId))a.studentId=raw.studentId;return a;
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
