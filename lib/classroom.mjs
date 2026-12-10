import {normalizeAlbum,issues,validDate} from '../public/core.js';
import {zipStream,csv} from './exports.mjs';

const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const now=()=>Math.floor(Date.now()/1000);
export const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,'0')).join('');
export function randomCode(){const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let code;do{code=Array.from(crypto.getRandomValues(new Uint8Array(4)),n=>alphabet[n%32]).join('');}while(!/[A-Z]/.test(code)||!/[2-9]/.test(code));return code;}
async function codeKey(env){if(!/^[a-f0-9]{64}$/.test(env.STUDENT_CODE_KEY||''))fail(503,'학생 코드 보관 설정을 확인해 주세요.');return crypto.subtle.importKey('raw',Uint8Array.from(env.STUDENT_CODE_KEY.match(/../g),v=>parseInt(v,16)),'AES-GCM',false,['encrypt','decrypt']);}
async function encryptCode(env,code,id){const iv=crypto.getRandomValues(new Uint8Array(12)),bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(id)},await codeKey(env),new TextEncoder().encode(code));return [...iv,...new Uint8Array(bytes)].map(v=>v.toString(16).padStart(2,'0')).join('');}
async function decryptCode(env,row){if(!row.code_cipher)return null;const bytes=Uint8Array.from(row.code_cipher.match(/../g),v=>parseInt(v,16));return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:new TextEncoder().encode(row.id)},await codeKey(env),bytes.slice(12)));}
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
export function isTeacher(user,env){return !!user?.userId&&!!user?.email&&String(env.TEACHER_EMAILS||'').split(',').map(v=>v.trim().toLowerCase()).filter(Boolean).includes(user.email.toLowerCase());}
const cleanName=s=>String(s).replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,80);
const query=(db,sql,...args)=>db.prepare(sql).bind(...args);
const all=async(db,sql,...args)=>(await query(db,sql,...args).all()).results;
// Check both persisted codes and this batch; the unique index also guards concurrent issuers.
async function issueCodes(env,students,write){
 for(let attempt=0;attempt<10;attempt++){
  const reserved=new Set();
  for(const s of students){
   let available=false;
   for(let retry=0;retry<100;retry++){
    const code=randomCode(),digest=await hash(code);
    if(reserved.has(digest)||await query(env.DB,'SELECT id FROM students WHERE code_hash=?',digest).first())continue;
    reserved.add(digest);s.code=code;available=true;break;
   }
   if(!available)fail(503,'코드를 발급하지 못했어요. 잠시 후 다시 시도해 주세요.');
  }
  try{return await write();}catch(error){if(!/UNIQUE constraint failed: students\.code_hash/.test(String(error)+String(error.cause||'')))throw error;}
 }
 fail(503,'코드를 발급하지 못했어요. 잠시 후 다시 시도해 주세요.');
}
function integer(v,min,max,label){if(!Number.isInteger(v)||v<min||v>max)fail(400,`${label}을 확인해 주세요.`);return v;}
function string(v,max,label){if(typeof v!=='string'||!v.trim()||Array.from(v).length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v))fail(400,`${label}을 확인해 주세요.`);return v.trim();}
async function readBody(request,max){
 if(Number(request.headers.get('Content-Length'))>max)fail(413,'파일이 너무 커요. 사진이나 PDF 크기를 줄여 주세요.');
 const reader=request.body?.getReader();if(!reader)fail(400,'보낼 내용이 없어요.');const parts=[];let length=0;
 while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>max){await reader.cancel();fail(413,'파일이 너무 커요. 사진이나 PDF 크기를 줄여 주세요.');}parts.push(value);}
 const bytes=new Uint8Array(length);let at=0;for(const part of parts){bytes.set(part,at);at+=part.length;}return bytes;
}
async function body(request,max=160000){try{return JSON.parse(new TextDecoder().decode(await readBody(request,max)));}catch(e){if(e.status)throw e;fail(400,'보낸 내용을 읽을 수 없어요.');}}
function csrf(request){const origin=request.headers.get('Origin');if((origin&&origin!==new URL(request.url).origin)||request.headers.get('Sec-Fetch-Site')==='cross-site'||request.headers.get('X-Album-Request')!=='1')fail(403,'이 웹에서 다시 시도해 주세요.');}
const cookieName=env=>env.localDev?'yearbook_student':'__Host-yearbook-student';
const cookie=(env,value,age)=>`${cookieName(env)}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${env.localDev?'':'; Secure'}`;
async function studentAuth(request,env){
 const value=request.headers.get('Cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(cookieName(env)+'='))?.split('=')[1];
 if(!value||!/^[a-f0-9]{64}$/.test(value))fail(401,'개인 코드로 다시 접속해 주세요.');
 const s=await query(env.DB,`SELECT s.*,c.year,c.grade,c.room,c.label FROM student_sessions t JOIN students s ON s.id=t.student_id JOIN classes c ON c.id=s.class_id WHERE t.token_hash=? AND t.expires_at>? AND t.code_version=s.code_version`,await hash(value),now()).first();
 if(!s)fail(401,'접속이 끝났어요. 개인 코드로 다시 들어와 주세요.');return s;
}
const studentInfo=s=>({id:s.id,classId:s.class_id,year:s.year,grade:s.grade,room:s.room,number:s.number,name:s.name,label:s.label});
async function ownedClass(env,user,id){const c=await query(env.DB,'SELECT * FROM classes WHERE id=? AND teacher_id=?',id,user.userId).first();if(!c)fail(404,'학급을 찾을 수 없어요.');return c;}
async function ownedSubmission(env,user,id){const s=await query(env.DB,`SELECT a.*,s.name,s.number,s.class_id,c.year,c.grade,c.room FROM submissions a JOIN students s ON a.student_id=s.id JOIN classes c ON s.class_id=c.id WHERE a.id=? AND c.teacher_id=? AND a.status='submitted'`,id,user.userId).first();if(!s)fail(404,'제출물을 찾을 수 없어요.');return s;}
async function ownUpload(env,student,id){const s=await query(env.DB,"SELECT * FROM submissions WHERE id=? AND student_id=? AND status='uploading'",id,student.id).first();if(!s||s.created_at<now()-3600)fail(409,'제출 준비 시간이 끝났어요. 앨범을 다시 제출해 주세요.');return s;}
async function eraseSubmission(env,id){const keys=await all(env.DB,'SELECT object_key FROM submission_files WHERE submission_id=?',id);if(keys.length)await env.BUCKET.delete(keys.map(v=>v.object_key));await env.DB.batch([query(env.DB,'DELETE FROM submission_files WHERE submission_id=?',id),query(env.DB,'DELETE FROM submissions WHERE id=?',id)]);}
async function rateLimit(request,env){const address=request.headers.get('CF-Connecting-IP')||'local';const bucket=Math.floor(now()/900),key=await hash(`login:${bucket}:${address}`);const row=await query(env.DB,'INSERT INTO request_limits (key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count',key,now()+900).first();await query(env.DB,'DELETE FROM request_limits WHERE expires_at<?',now()).run();if(row.count>120)fail(429,'접속 시도가 많아요. 15분 뒤 다시 시도해 주세요.');}
export function submissionManifest(raw,s){
 if(!raw||!Array.isArray(raw.memories))fail(400,'앨범을 확인해 주세요.');
 if(raw.studentId!==s.id)fail(409,'접속한 학생과 앨범의 학생이 달라요. 개인 코드로 다시 접속한 뒤 내 정보를 확인해 주세요.');
 const filled={...raw,name:s.name,year:s.year,memories:raw.memories.map(m=>({...m,photo:m.photo?{...m.photo,data:'data:image/jpeg;base64,/9j/2Q=='}:null}))};
 for(const key of ['frontCover','backCover'])if(raw[key]?.photo)filled[key]={...raw[key],photo:{...raw[key].photo,data:'data:image/jpeg;base64,/9j/2Q=='}};
 let album;try{album=normalizeAlbum(filled);}catch(e){fail(400,e.message);}
 const missing=issues(album);if(missing.length)fail(400,missing[0].label);
 for(const m of [album.frontCover,...album.memories,album.backCover]){delete m.photo.data;}
 return album;
}
async function classData(env,user,id){
 const classroom=await ownedClass(env,user,id);
 const students=await all(env.DB,'SELECT id,number,name,code_cipher FROM students WHERE class_id=? ORDER BY number',id);
 const rows=await all(env.DB,`SELECT a.id,a.student_id,a.album_json,a.submitted_at,s.number,s.name FROM submissions a JOIN students s ON a.student_id=s.id WHERE s.class_id=? AND a.status='submitted' ORDER BY s.number`,id);
 const visibleStudents=await Promise.all(students.map(async row=>({id:row.id,number:row.number,name:row.name,code:await decryptCode(env,row)})));
 return {classroom,students:visibleStudents,submissions:rows.map(r=>({id:r.id,studentId:r.student_id,number:r.number,name:r.name,submittedAt:r.submitted_at,album:JSON.parse(r.album_json)}))};
}
const prefix=(c,s)=>`${c.year}_${c.grade}학년_${c.room}반_${String(s.number).padStart(2,'0')}_${cleanName(s.name)}`;
export function exportRows(data){
 const memories=[['학년도','학년','반','번호','이름','기억번호','질문','제목','이야기','감정','기억날짜','사진파일명','제출시각']];
 const letters=[['학년도','학년','반','번호','이름','올해 성장한 점','내년의 나에게 보내는 편지','제출시각']];
 for(const s of data.submissions){const c=data.classroom,info=[c.year,c.grade,c.room,s.number,s.name],date=new Date(s.submittedAt*1000).toLocaleString('sv-SE',{timeZone:'Asia/Seoul'})+' +09:00';s.album.memories.forEach((m,i)=>memories.push([...info,i+1,m.question,m.title,m.body,m.emotions.join(' · '),m.date,`${prefix(c,s)}_기억${i+1}.jpg`,date]));letters.push([...info,s.album.growth,s.album.letter,date]);}return {memories,letters};
}
function attachment(name,type){return {'Content-Type':type,'Content-Disposition':`attachment; filename*=UTF-8''${encodeURIComponent(name)}`,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};}
/** @param {Request} request @param {any} env @param {{userId:string,email:string}|null} [user] */
export async function handleClassroom(request,env,user=null){
 try{
  const path=new URL(request.url).pathname.replace(/^\/api\/?/,'').split('/').filter(Boolean),method=request.method;
  if(!env.DB||!env.BUCKET)fail(503,'제출함을 준비 중이에요. 잠시 후 다시 시도해 주세요.');
  if(!['GET','HEAD'].includes(method))csrf(request);
  if(path[0]==='student'){
   if(path[1]==='login'&&method==='POST'){
    await rateLimit(request,env);const input=await body(request,1000),code=String(input.code||'').toUpperCase().replace(/[\s-]/g,'');
    if(!/^(?:[A-HJ-NP-Z2-9]{4}|[A-HJ-NP-Z2-9]{16})$/.test(code))fail(401,'개인 코드를 확인해 주세요.');
    const s=await query(env.DB,'SELECT s.*,c.year,c.grade,c.room,c.label FROM students s JOIN classes c ON c.id=s.class_id WHERE s.code_hash=?',await hash(code)).first();if(!s)fail(401,'개인 코드를 확인해 주세요.');
    const value=token();await env.DB.batch([query(env.DB,'DELETE FROM student_sessions WHERE expires_at<?',now()),query(env.DB,'INSERT INTO student_sessions (token_hash,student_id,code_version,expires_at) VALUES (?,?,?,?)',await hash(value),s.id,s.code_version,now()+43200)]);return json({student:studentInfo(s)},200,{'Set-Cookie':cookie(env,value,43200)});
   }
   if(path[1]==='logout'&&method==='POST'){
    const value=request.headers.get('Cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(cookieName(env)+'='))?.split('=')[1];if(value)await query(env.DB,'DELETE FROM student_sessions WHERE token_hash=?',await hash(value)).run();return json({ok:true},200,{'Set-Cookie':cookie(env,'',0)});
   }
   const s=await studentAuth(request,env);
   if(path[1]==='me'&&method==='GET'){const latest=await query(env.DB,"SELECT submitted_at FROM submissions WHERE student_id=? AND status='submitted'",s.id).first();return json({student:studentInfo(s),submittedAt:latest?.submitted_at||null});}
   if(path[1]==='submissions'&&path.length===2&&method==='POST'){
    const album=submissionManifest(await body(request),s);
    const old=await all(env.DB,"SELECT id FROM submissions WHERE student_id=? AND status='uploading'",s.id);for(const row of old)await eraseSubmission(env,row.id);
    const id=crypto.randomUUID();await query(env.DB,"INSERT INTO submissions (id,student_id,status,album_json,created_at) VALUES (?,?,'uploading',?,?)",id,s.id,JSON.stringify(album),now()).run();return json({id},201);
   }
   if(path[1]==='submissions'&&path[2]){
    if(path[3]==='complete'&&path.length===4&&method==='POST'){const done=await query(env.DB,"SELECT submitted_at FROM submissions WHERE id=? AND student_id=? AND status='submitted'",path[2],s.id).first();if(done)return json({ok:true,submittedAt:done.submitted_at});}
    const submission=await ownUpload(env,s,path[2]);
    if(path.length===3&&method==='DELETE'){await eraseSubmission(env,submission.id);return json({ok:true});}
    if(path[3]==='files'&&path.length===5&&method==='PUT'){
     const kind=path[4];if(!/^(photo-[0-5]|front-cover|back-cover|pdf)$/.test(kind))fail(404,'파일을 찾을 수 없어요.');
     const isPDF=kind==='pdf',bytes=await readBody(request,(isPDF?25:10)*1024*1024);
     if(isPDF?new TextDecoder().decode(bytes.subarray(0,5))!=='%PDF-':bytes.length<4||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255)fail(400,isPDF?'PDF 파일을 확인해 주세요.':'앨범용 JPG 사진을 확인해 주세요.');
     const key=`submissions/${s.id}/${submission.id}/${kind}`,contentType=isPDF?'application/pdf':'image/jpeg';
     await env.BUCKET.put(key,bytes,{httpMetadata:{contentType}});
     await query(env.DB,'INSERT INTO submission_files (submission_id,kind,object_key,size,content_type) VALUES (?,?,?,?,?) ON CONFLICT(submission_id,kind) DO UPDATE SET size=excluded.size,content_type=excluded.content_type',submission.id,kind,key,bytes.length,contentType).run();return json({ok:true});
    }
    if(path[3]==='complete'&&path.length===4&&method==='POST'){
     const stored=await all(env.DB,'SELECT kind,object_key FROM submission_files WHERE submission_id=?',submission.id);
     if(!['front-cover','photo-0','photo-1','photo-2','photo-3','photo-4','photo-5','back-cover','pdf'].every(kind=>stored.some(f=>f.kind===kind)))fail(409,'아직 사진이나 PDF를 모두 보내지 못했어요. 다시 제출해 주세요.');
     for(const file of stored)if(!await env.BUCKET.head(file.object_key))fail(409,'파일 저장을 확인하지 못했어요. 다시 제출해 주세요.');
     const submittedAt=now();await env.DB.batch([query(env.DB,"UPDATE submissions SET status='replaced' WHERE student_id=? AND status='submitted'",s.id),query(env.DB,"UPDATE submissions SET status='submitted',submitted_at=? WHERE id=? AND status='uploading'",submittedAt,submission.id)]);
     const previous=await all(env.DB,"SELECT id FROM submissions WHERE student_id=? AND status='replaced'",s.id);for(const item of previous)await eraseSubmission(env,item.id);
     return json({ok:true,submittedAt});
    }
   }
   fail(404,'요청한 기능을 찾을 수 없어요.');
  }
  if(path[0]!=='teacher')fail(404,'요청한 기능을 찾을 수 없어요.');
  if(!isTeacher(user,env))fail(user?403:401,user?'이 계정은 교사 자료함 권한이 없어요. 운영자에게 본인 ChatGPT 로그인 이메일 등록을 요청해 주세요.':'교사 계정으로 로그인해 주세요.');
  if(path[1]==='me'&&method==='GET')return json({email:user.email});
  if(path[1]==='classes'&&path.length===2){
   if(method==='GET')return json({classes:await all(env.DB,`SELECT c.*,(SELECT count(*) FROM students s WHERE s.class_id=c.id) student_count,(SELECT count(*) FROM submissions a JOIN students s ON a.student_id=s.id WHERE s.class_id=c.id AND a.status='submitted') submitted_count FROM classes c WHERE teacher_id=? ORDER BY year DESC,grade,room`,user.userId)});
   if(method==='POST'){const input=await body(request,2000),id=crypto.randomUUID(),year=integer(input.year,2000,2100,'학년도'),grade=integer(input.grade,1,6,'학년'),room=integer(input.room,1,99,'반'),label=string(input.label||`${grade}학년 ${room}반`,50,'학급 이름');await query(env.DB,'INSERT INTO classes (id,teacher_id,year,grade,room,label,created_at) VALUES (?,?,?,?,?,?,?)',id,user.userId,year,grade,room,label,now()).run();return json({id},201);}
  }
  if(path[1]==='classes'&&path[2]){
   const c=await ownedClass(env,user,path[2]);
   if(path.length===3&&method==='GET')return json(await classData(env,user,c.id));
   if(path.length===3&&method==='DELETE'){const input=await body(request,1000);if(input.confirm!==c.label)fail(400,'삭제할 학급 이름을 정확히 적어 주세요.');const subs=await all(env.DB,'SELECT a.id FROM submissions a JOIN students s ON a.student_id=s.id WHERE s.class_id=?',c.id);for(const a of subs)await eraseSubmission(env,a.id);await env.DB.batch([query(env.DB,'DELETE FROM student_sessions WHERE student_id IN (SELECT id FROM students WHERE class_id=?)',c.id),query(env.DB,'DELETE FROM students WHERE class_id=?',c.id),query(env.DB,'DELETE FROM classes WHERE id=? AND teacher_id=?',c.id,user.userId)]);return json({ok:true});}
   if(path[3]==='students'&&path.length===4&&method==='POST'){
    const input=await body(request,16000);if(!Array.isArray(input.students)||input.students.length<1||input.students.length>50)fail(400,'학생은 한 번에 1~50명 등록해 주세요.');
    const existing=await all(env.DB,'SELECT number FROM students WHERE class_id=?',c.id),numbers=new Set(existing.map(s=>s.number));if(existing.length+input.students.length>50)fail(400,'학급당 50명까지 등록할 수 있어요.');const students=[];
    for(const item of input.students){const number=integer(item.number,1,99,'번호'),name=string(item.name,20,'이름');if(numbers.has(number))fail(409,`${number}번이 중복돼요. 번호를 확인해 주세요.`);numbers.add(number);students.push({id:crypto.randomUUID(),number,name});}
    await issueCodes(env,students,async()=>{const statements=[];for(const s of students)statements.push(query(env.DB,'INSERT INTO students (id,class_id,number,name,code_hash,code_cipher,code_version,created_at) VALUES (?,?,?,?,?,?,1,?)',s.id,c.id,s.number,s.name,await hash(s.code),await encryptCode(env,s.code,s.id),now()));await env.DB.batch(statements);});return json({students},201);
   }
   if(['photos.zip','memories.csv','letters.csv'].includes(path[3])&&path.length===4&&method==='GET'){
    const data=await classData(env,user,c.id),rows=exportRows(data),base=`${c.year}_${c.grade}학년_${c.room}반`;
    if(path[3]!=='photos.zip'){const values=path[3]==='memories.csv'?rows.memories:rows.letters;return new Response(csv(values),{headers:attachment(`${base}_${path[3]==='memories.csv'?'사진별이야기':'성장과편지'}.csv`,'text/csv; charset=utf-8')});}
    async function* entries(){yield {name:'사진별이야기.csv',bytes:new TextEncoder().encode(csv(rows.memories))};yield {name:'성장과편지.csv',bytes:new TextEncoder().encode(csv(rows.letters))};for(const s of data.submissions)for(let i=0;i<6;i++){const f=await query(env.DB,'SELECT object_key FROM submission_files WHERE submission_id=? AND kind=?',s.id,`photo-${i}`).first();const obj=f&&await env.BUCKET.get(f.object_key);if(!obj)throw Error('저장 사진을 읽지 못했습니다.');yield {name:`${prefix(c,s)}_기억${i+1}.jpg`,body:obj.body};}for(const s of data.submissions)for(const [kind,label] of [['front-cover','앞표지'],['back-cover','뒤표지']]){const f=await query(env.DB,'SELECT object_key FROM submission_files WHERE submission_id=? AND kind=?',s.id,kind).first();if(!f)continue;const obj=await env.BUCKET.get(f.object_key);if(!obj)throw Error('저장 표지를 읽지 못했습니다.');yield {name:`${prefix(c,s)}_${label}.jpg`,body:obj.body};}}
    return new Response(zipStream(entries()),{headers:attachment(`${base}_사진과이야기.zip`,'application/zip')});
   }
  }
  if(path[1]==='students'&&path[2]&&path[3]==='code'&&path.length===4&&method==='POST'){
   const s=await query(env.DB,'SELECT s.* FROM students s JOIN classes c ON s.class_id=c.id WHERE s.id=? AND c.teacher_id=?',path[2],user.userId).first();if(!s)fail(404,'학생을 찾을 수 없어요.');const student={id:s.id,number:s.number,name:s.name};await issueCodes(env,[student],async()=>{await env.DB.batch([query(env.DB,'UPDATE students SET code_hash=?,code_cipher=?,code_version=code_version+1 WHERE id=?',await hash(student.code),await encryptCode(env,student.code,s.id),s.id),query(env.DB,'DELETE FROM student_sessions WHERE student_id=?',s.id)]);});return json({student});
  }
  if(path[1]==='submissions'&&path[2]&&path[3]==='files'&&path.length===5&&method==='GET'){
   const s=await ownedSubmission(env,user,path[2]),kind=path[4];if(!/^(photo-[0-5]|front-cover|back-cover|pdf)$/.test(kind))fail(404,'파일을 찾을 수 없어요.');const file=await query(env.DB,'SELECT * FROM submission_files WHERE submission_id=? AND kind=?',s.id,kind).first(),obj=file&&await env.BUCKET.get(file.object_key);if(!obj)fail(404,'파일을 찾을 수 없어요.');
   const name=`${prefix(s,s)}_${kind==='pdf'?'앨범.pdf':kind==='front-cover'?'앞표지.jpg':kind==='back-cover'?'뒤표지.jpg':`기억${Number(kind.slice(6))+1}.jpg`}`,download=new URL(request.url).searchParams.has('download');return new Response(obj.body,{headers:{'Content-Type':file.content_type,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin',...(download?{'Content-Disposition':attachment(name,file.content_type)['Content-Disposition']}:{})}});
  }
  fail(404,'요청한 기능을 찾을 수 없어요.');
 }catch(error){if(!error.status)console.error('Classroom request failed',error.name);return json({error:error.status?error.message:'저장소 작업을 마치지 못했어요. 잠시 후 다시 시도해 주세요.'},error.status||500);}
}
