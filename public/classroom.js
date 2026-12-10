import {albumPhotos,escapeHTML as e} from './core.js';
import {codeInputHint} from './entry.js';
export async function api(path,options={}){
 let response;try{response=await fetch('/api/'+path,{credentials:'same-origin',...options,headers:{'X-Album-Request':'1',...(typeof options.body==='string'?{'Content-Type':'application/json'}:{}),...options.headers}});}catch{throw Object.assign(Error('인터넷 연결을 확인한 뒤 다시 시도해 주세요. 이 기기의 작업은 그대로 남아 있어요.'),{network:true});}
 let data;try{data=await response.json();}catch{throw Error('제출함에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');}
 if(!response.ok)throw Object.assign(Error(data.error||'요청을 마치지 못했어요.'),{status:response.status});return data;
}
let student=null,submittedAt=null,callbacks,working=false,currentView='home';
export const currentStudent=()=>student;
const root=document.querySelector('#classroom-connection');
export function setClassroomView(view){
 const changed=currentView!==view;currentView=view;
 root.classList.toggle('is-editor',view==='editor');
 const details=root.querySelector('details');
 if(details&&(changed||view==='home'))details.open=view==='home';
 if(changed){const message=root.querySelector('#student-login-message');if(message)message.textContent='';root.querySelector('#student-code')?.removeAttribute('aria-invalid');}
}
export function showCodeEntry(){const details=root.querySelector('details');if(details)details.open=true;const input=root.querySelector('#student-code');input?.scrollIntoView({block:'center',behavior:'instant'});input?.focus({preventScroll:true});root.classList.add('attention');setTimeout(()=>root.classList.remove('attention'),2500);}
function draw(){
 root.classList.toggle('is-student',!!student);
 if(student)root.innerHTML=`<div><strong>${student.year}학년도 · ${student.grade}학년 ${student.room}반 · ${student.number}번 ${e(student.name)}</strong><p>${submittedAt?'마지막 제출: '+new Date(submittedAt*1000).toLocaleString('ko-KR'):'완성한 뒤 선생님께 제출해 주세요.'} 수정한 내용은 다시 제출해야 선생님께 보여요.</p></div><div class="classroom-actions"><button class="button secondary" data-classroom="bind">내 정보로 앨범 시작</button><button class="button quiet" data-classroom="logout">학생 접속 끝내기</button></div>`;
 else if(!root.querySelector('#student-code-form'))root.innerHTML=document.querySelector('#code-entry-template').innerHTML;
 const submit=root.querySelector('button[type="submit"]');if(submit)submit.disabled=false;
 setClassroomView(currentView);
}
export async function mountClassroom(options){callbacks=options;draw();root.addEventListener('input',ev=>{if(ev.target.id==='student-code'){root.querySelector('#student-login-message').textContent='';ev.target.removeAttribute('aria-invalid');}});root.addEventListener('submit',async ev=>{if(ev.target.id!=='student-code-form')return;ev.preventDefault();if(working)return;const message=root.querySelector('#student-login-message'),input=root.querySelector('#student-code'),hint=codeInputHint(input.value);if(hint){message.textContent=hint;input.setAttribute('aria-invalid','true');input.focus();return;}working=true;const button=ev.target.querySelector('button');button.disabled=true;message.textContent='접속 중…';try{const data=await api('student/login',{method:'POST',body:JSON.stringify({code:new FormData(ev.target).get('code')})});student=data.student;submittedAt=null;callbacks.onStudent(student);draw();await callbacks.onBind(student);}catch(error){message.textContent=error.message;input.setAttribute('aria-invalid','true');button.disabled=false;}finally{working=false;}});
 root.addEventListener('click',async ev=>{const action=ev.target.closest('[data-classroom]')?.dataset.classroom;if(!action||working)return;if(action==='bind'){await callbacks.onBind(student);return;}if(action==='logout'){if(!await callbacks.confirmLogout())return;working=true;try{await api('student/logout',{method:'POST',body:'{}'});student=null;submittedAt=null;await callbacks.onLogout();draw();}catch(error){callbacks.toast(error.message);}finally{working=false;}}});
 try{const data=await api('student/me');student=data.student;submittedAt=data.submittedAt;callbacks.onStudent(student);draw();}catch(error){if(error.status!==401)root.querySelector('p').textContent='제출함에 연결되지 않았어요. 앨범 편집과 작업 파일 저장은 계속 사용할 수 있어요.';}
}
export function setSubmitted(time){submittedAt=time;draw();}
export async function sendSubmission(album,pdf,onProgress){
 const manifest=structuredClone(album);for(const m of albumPhotos(manifest))delete m.photo.data;
 const {id}=await api('student/submissions',{method:'POST',body:JSON.stringify(manifest)});
 try{
  for(let i=0;i<8;i++){
   onProgress(`사진 ${i+1} / 8장 보내는 중…`);let blob;
   const p=albumPhotos(album)[i].photo;
   if(p.data.startsWith('data:image/jpeg;'))blob=await (await fetch(p.data)).blob();
   else{const img=new Image();img.src=p.data;await img.decode();const c=document.createElement('canvas');c.width=p.width;c.height=p.height;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0);blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.94));}
   await api(`student/submissions/${id}/files/${i===0?'front-cover':i===7?'back-cover':'photo-'+(i-1)}`,{method:'PUT',body:blob});
  }
  onProgress('완성 PDF 보내는 중…');await api(`student/submissions/${id}/files/pdf`,{method:'PUT',body:pdf});onProgress('제출 확인 중…');let result;try{result=await api(`student/submissions/${id}/complete`,{method:'POST',body:'{}'});}catch(error){if(!error.network)throw error;onProgress('제출 결과를 다시 확인하고 있어요…');result=await api(`student/submissions/${id}/complete`,{method:'POST',body:'{}'});}setSubmitted(result.submittedAt);return result;
 }catch(error){await api(`student/submissions/${id}`,{method:'DELETE',body:'{}'}).catch(()=>{});throw error;}
}
