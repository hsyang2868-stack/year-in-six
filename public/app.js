import {albumProgress,memoryState} from './progress.js';
import {QUESTIONS,STARTERS,EMOTION_GROUPS,WRITING_PROMPTS,memoryEmotions,appendPrompt,dragPosition,validDate,createAlbum,normalizeAlbum,issues,swapMemory,count,trimTo,escapeHTML as e,photoQuality} from './core.js';
import {readPhotoDate} from './metadata.js';
import {readAlbum,writeAlbum} from './storage.js';
import {renderPage,loadImage,clearImages,downloadBlob,jpegBytes} from './render.js';
import {makePDF} from './pdf.js';
import {demoAlbum} from './demo.js';
import {mountClassroom,currentStudent,sendSubmission} from './classroom.js';
const main=document.querySelector('main'),header=document.querySelector('#header-actions');
let album=createAlbum(),hasSaved=false,view='home',step=0,page=0,saveTimer,previewTimer,previewToken=0,saveQueue=Promise.resolve(),uploadTarget=null,busy=false,lastSaveError=false,pendingSave=false;
const pageName=i=>i===0?'표지':i===7?'편지':`기억 ${i}`;
const meaningful=a=>a.name||a.memories.some(m=>m.photo||m.body||m.title)||a.growth||a.letter;
function emotionPicker(m){const selected=memoryEmotions(m);return `<div class="field"><span class="field-label" id="emotion-label">그날의 마음 · 여러 개 골라도 좋아요</span><p class="starter">큰 마음의 갈래를 펼쳐서 골라요. 기쁘면서도 긴장될 수 있어요.</p><div class="selected-emotions" id="selected-emotions" role="group" aria-label="선택한 감정">${selectedFeelings(selected)}</div><div class="emotion-groups" aria-labelledby="emotion-label">${Object.entries(EMOTION_GROUPS).map(([group,values])=>`<details ${values.some(v=>selected.includes(v))?'open':''}><summary>${group}</summary><div class="emotion-list">${values.map(v=>`<button class="emotion ${selected.includes(v)?'selected':''}" data-emotion="${v}" aria-pressed="${selected.includes(v)}">${v}</button>`).join('')}</div></details>`).join('')}</div></div>`;}
function selectedFeelings(values){return values.length?values.map(v=>`<button class="emotion selected" data-remove-emotion="${v}" aria-label="${v} 선택 해제">${v} ×</button>`).join(''):'<span class="starter">지금 떠오르는 마음을 골라 보세요. 고르지 않아도 괜찮아요.</span>';}
function writingHelp(key){return `<div class="writing-help"><span class="field-label">${key==='growth'?'어떤 모습이 자랐나요?':'어떤 말을 전하고 싶나요?'}</span><p class="starter">키워드를 누르면 문장 시작을 더해요. 나의 경험으로 이어 써 보세요.</p><div class="emotion-list" role="group" aria-label="${key==='growth'?'성장 회고':'편지'} 글쓰기 키워드">${WRITING_PROMPTS[key].map(([label],i)=>`<button class="emotion" data-writing="${key}" data-prompt="${i}">${label}</button>`).join('')}</div></div>`;}
function photoInfo(m){return `${m.photo?`<div class="note photo-info"><strong>사진 속 기억의 단서</strong><div>파일 이름: ${e(m.photo.name)} · ${m.photo.width} × ${m.photo.height}px</div>${m.photo.takenAt?`<div>사진에 기록된 촬영일: ${e(m.photo.takenAt)}</div><button class="button quiet" data-action="use-photo-date">이 날짜를 기억에 넣기</button>`:'<div>읽을 수 있는 촬영일이 없어요. 기억나는 날짜를 직접 적어도 좋아요.</div>'}<div>촬영일은 카메라 설정에 따라 다를 수 있어요. 날짜를 확인해 주세요.</div></div>`:''}<div class="field"><label for="memory-date">기억의 날짜 (선택)</label><input id="memory-date" type="date" min="1900-01-01" max="2100-12-31" data-field="date" value="${e(m.date||'')}"><p class="starter">모르면 비워 두세요. 입력한 날짜는 기억 페이지에 함께 나와요.</p></div>`;}
function toast(message){const el=document.querySelector('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('visible'),5500);}
async function confirmChange(title,description='현재 내용을 바꾸기 전에 작업 파일로 저장해 두세요.'){const d=document.querySelector('#confirm-dialog');document.querySelector('#confirm-title').textContent=title;document.querySelector('#confirm-description').textContent=description;d.showModal();return new Promise(resolve=>d.addEventListener('close',()=>resolve(d.returnValue==='ok'),{once:true}));}
function save(){refreshProgress();album.updatedAt=new Date().toISOString();pendingSave=true;clearTimeout(saveTimer);setSaveStatus('저장 중…');saveTimer=setTimeout(flushSave,500);}
function flushSave(){clearTimeout(saveTimer);const snapshot=structuredClone(album);saveQueue=saveQueue.catch(()=>{}).then(async()=>{try{await writeAlbum(snapshot);hasSaved=true;lastSaveError=false;if(snapshot.updatedAt===album.updatedAt)pendingSave=false;setSaveStatus(pendingSave?'저장 중…':'이 기기에 자동 저장됨');}catch{lastSaveError=true;setSaveStatus('자동 저장 실패 · 작업 파일로 저장해 주세요',true);toast('브라우저 저장 공간을 사용할 수 없어요. 상단의 작업 저장을 눌러 파일로 간직해 주세요.');}});return saveQueue;}
function setSaveStatus(message,error=false){const el=document.querySelector('#save-status');if(el){el.textContent=message;el.classList.toggle('error',error);}}
function focusMain(){main.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
function render(){previewToken++;clearTimeout(previewTimer);header.innerHTML=view==='home'?'<button class="button quiet" data-action="restore">작업 불러오기</button>':'<button class="button quiet" data-action="backup">작업 저장</button><button class="button quiet" data-action="restore">불러오기</button>';if(view==='home')renderHome();else renderEditor();}
function renderHome(){
 main.innerHTML=`<section class="hero"><div class="hero-copy"><div class="year-tag">${album.year} / 나의 한 해 기록</div><h1>올해의 나를,<br><em>여섯 장에 담아요.</em></h1><p>함께 웃었던 날도, 처음 도전했던 순간도.<br>사진과 나의 이야기로 한 해를 간직해요.</p><div class="hero-buttons"><button class="button primary" data-action="${hasSaved&&meaningful(album)?'resume':'start'}">${hasSaved&&meaningful(album)?'내 앨범 이어 만들기':'코드 없이 먼저 만들어 보기'}</button><button class="button secondary" data-action="demo">예시 앨범 보기</button></div><div class="privacy-line">사진과 글은 이 기기에 자동 저장돼요.</div></div><div class="memory-board" aria-label="사진과 짧은 이야기로 만드는 앨범 예시"><div class="board-caption"><span>나의 한 해, 여섯 개의 장면</span><span>MEMORY ARCHIVE</span></div><figure class="board-photo board-photo-one"><img src="./assets/sample-1.svg" alt="학교 운동장을 그린 예시 그림"><figcaption><b>01</b> 함께여서 더 즐거웠던 날</figcaption></figure><figure class="board-photo board-photo-two"><img src="./assets/sample-3.svg" alt="앨범에 넣을 수 있는 예시 그림"><figcaption><b>02</b> 처음이라 더 기억나는 순간</figcaption></figure><div class="board-note">잘 찍은 사진보다<br><strong>내가 간직하고 싶은 순간.</strong><span>사진 6장 + 나의 이야기</span></div><span class="board-star" aria-hidden="true">✳</span></div></section>${hasSaved&&meaningful(album)?`<section class="resume"><div><strong>${e(album.name||'나')}의 이야기를 이어 가요</strong><p>사진 ${albumProgress(album).photos}/6 · 이야기 ${albumProgress(album).stories}/6 · 이 브라우저에 저장한 작업</p></div><button class="button secondary" data-action="resume">이어서 만들기</button></section>`:''}<section class="how"><div><div class="eyebrow">사진에서 이야기로</div><h2>나만의 앨범이 되는 순서</h2></div><div class="how-steps"><div><div class="step-symbol" aria-hidden="true">01</div><h3>사진 고르기</h3><p>올해 간직하고 싶은<br>여섯 순간을 골라요.</p></div><div><div class="step-symbol" aria-hidden="true">02</div><h3>기억 쓰기</h3><p>무슨 일이 있었는지,<br>어떤 마음이었는지 적어요.</p></div><div><div class="step-symbol" aria-hidden="true">03</div><h3>앨범 완성하기</h3><p>표지와 편지를 더한 뒤<br>PDF 저장 · 선생님께 제출해요.</p></div></div></section><div class="restore-hint">저장해 둔 작업 파일이 있나요?<button class="button quiet" data-action="restore">작업 파일 불러오기</button></div>`;
}
function progressContent(){
 const p=albumProgress(album);
 return `<div class="progress-heading"><strong>나의 앨범 준비</strong><span>${p.done} / ${p.total}개 준비</span></div><div class="album-progress-track" role="progressbar" aria-label="앨범 준비" aria-valuemin="0" aria-valuemax="${p.total}" aria-valuenow="${p.done}"><span style="width:${p.done/p.total*100}%"></span></div><div class="progress-counts"><span><b>사진</b> ${p.photos}/6</span><span><b>이야기</b> ${p.stories}/6</span><span><b>표지</b> ${p.cover}/1</span><span><b>회고·편지</b> ${p.letters}/2</span></div><div class="progress-next">${p.next?`<span>다음 할 일 · ${e(p.next.label)}</span><button class="button quiet" data-page="${p.next.page}">이어서 채우기</button>`:'<span>모두 준비됐어요. 앨범 완성 단계에서 확인하고 제출해 주세요.</span>'}</div>`;
}
function refreshProgress(){const el=document.querySelector('#album-progress');if(el)el.innerHTML=progressContent();}
function memoryCards(){return album.memories.map((m,i)=>{const state=memoryState(m);return `<article class="memory-card ${state.complete?'is-complete':''}"><button class="memory-card-photo" data-upload="${i}" aria-label="기억 ${i+1} 사진 ${m.photo?'바꾸기':'고르기'}">${m.photo?`<img src="${m.photo.data}" alt="기억 ${i+1}에 선택한 사진">`:'<span class="slot-plus" aria-hidden="true">+</span><span>사진 고르기</span>'}<span class="memory-number">기억 ${i+1}</span></button><div class="memory-card-content"><span class="memory-status">${state.complete?'✓ ':''}${state.label}</span><h3>${e(m.title.trim()||'어떤 순간이었나요?')}</h3><p>${e(m.body.trim()||m.question)}</p><button class="button quiet" data-page="${i+1}" aria-label="기억 ${i+1} ${state.story?'이야기 고치기':'이야기 쓰기'}">${state.story?'이야기 고치기':'이야기 쓰기'}</button></div></article>`;}).join('');}
function renderEditor(){
 const tabs=['사진 고르기','기억 쓰기','표지와 편지','앨범 완성'];
 main.innerHTML=`<div class="editor-shell ${step===0?'photo-step':''}"><div class="editor-top"><h1>나의 기억을 엮는 시간</h1><span id="save-status" class="save-status ${lastSaveError?'error':''}" role="status">${lastSaveError?'자동 저장 실패 · 작업 파일로 저장해 주세요':hasSaved?'이 기기에 자동 저장됨':'사진과 글은 내 기기에 저장돼요'}</span></div><section id="album-progress" class="album-progress" aria-label="나의 앨범 작성 현황">${progressContent()}</section><nav class="step-tabs" aria-label="앨범 만들기 단계">${tabs.map((t,i)=>`<button data-step="${i}" class="${step===i?'active':''}" ${step===i?'aria-current="step"':''}><span>${i+1}</span>${t}</button>`).join('')}</nav><div class="workspace"><section class="form-panel" aria-label="앨범 편집">${formContent()}<div class="nav-buttons"><button class="button secondary" data-action="previous">${step===0?'처음 화면':'이전'}</button><button class="button primary" data-action="next">${nextLabel()}</button></div></section><aside class="preview-panel" aria-label="앨범 미리보기"><div class="preview-heading"><span>ALBUM PREVIEW</span><span>210 × 210 mm · 8쪽</span></div><div class="canvas-frame" id="page-preview" aria-label="${pageName(page)} 미리보기"><div class="loading">앨범을 펼치고 있어요…</div></div><div class="preview-controls"><button class="button quiet" data-action="preview-prev" aria-label="이전 페이지 보기">이전 쪽</button><span id="preview-label">${pageName(page)} · ${page+1} / 8</span><button class="button quiet" data-action="preview-next" aria-label="다음 페이지 보기">다음 쪽</button></div><nav class="page-strip" aria-label="편집할 페이지">${Array.from({length:8},(_,i)=>`<button class="page-chip ${page===i?'active':''}" data-page="${i}" aria-label="${pageName(i)} 편집" ${page===i?'aria-current="page"':''}>${i===0?'표지':i===7?'편지':i}</button>`).join('')}</nav></aside></div></div>`;
 refreshPreview();if(step===3)renderThumbnails();
}
function nextLabel(){if(step===0)return '기억 쓰기';if(step===1)return page<6?'다음 기억':'표지 꾸미기';if(step===2)return page===0?'편지 쓰기':'앨범 확인하기';return 'PDF 저장하기';}
function field(label,key,value,max,textarea=false,placeholder=''){
 return `<div class="field"><label for="field-${key}">${label}</label>${textarea?`<textarea id="field-${key}" data-field="${key}" data-max="${max}" placeholder="${e(placeholder)}" aria-describedby="count-${key}">${e(value)}</textarea>`:`<input id="field-${key}" data-field="${key}" data-max="${max}" value="${e(value)}" placeholder="${e(placeholder)}" aria-describedby="count-${key}">`}<div class="field-meta"><span>${textarea?'짧아도 좋아요. 나의 말로 적어 보세요.':''}</span><span id="count-${key}" data-count="${key}">${count(value)} / ${max}</span></div></div>`;
}
function formContent(){
 if(step===0){const total=album.memories.filter(m=>m.photo).length;return `<div class="panel-label">나의 여섯 장면</div><h2>어떤 순간을 간직할까요?</h2><p class="intro">올해를 떠올리게 하는 사진 여섯 장을 골라요.<br>사진은 나중에도 바꿀 수 있어요.</p><div class="photo-grid memory-grid">${memoryCards()}</div><div class="upload-area" id="drop-zone"><button class="button secondary" data-action="upload">사진 한 번에 고르기</button><div>여기에 사진을 끌어 놓아도 좋아요.<br>JPG · PNG · WebP / 한 장당 최대 20MB</div></div><div class="note">${total} / 6장 선택했어요. HEIC 사진은 JPG로 바꾼 뒤 넣어 주세요. 메신저에서 받은 작은 사진보다 원본 사진이 선명해요.</div>`;}
 if(step===1){const i=Math.max(0,page-1),m=album.memories[i];return `<div class="panel-label">기억 ${i+1} / 6</div><h2>사진 속 이야기를 들려줘요.</h2><p class="intro">정답은 없어요. 그때의 나를 떠올려 보세요.</p><div class="move-actions"><button class="button quiet" data-action="move-left" ${i===0?'disabled':''}>앞으로 옮기기</button><button class="button quiet" data-action="move-right" ${i===5?'disabled':''}>뒤로 옮기기</button></div><div class="field"><label for="question">생각을 여는 질문</label><select id="question" data-field="question">${QUESTIONS.map(q=>`<option ${m.question===q?'selected':''}>${q}</option>`).join('')}</select></div>${field('이 순간의 제목','title',m.title,25,false,'예: 처음으로 끝까지 달린 날')}${emotionPicker(m)}${field('기억하고 싶은 이야기','body',m.body,200,true,'그때 무슨 일이 있었나요? 나는 어떤 마음이었나요?')}<p class="starter" id="starter">이렇게 시작해 봐요: “${STARTERS[QUESTIONS.indexOf(m.question)]}”</p><div class="photo-toolbar"><button class="button secondary" data-upload="${i}">${m.photo?'사진 바꾸기':'사진 고르기'}</button><button class="button secondary" data-action="rotate" ${m.photo?'':'disabled'}>90° 회전</button><button class="button secondary" data-action="fit" ${m.photo?'':'disabled'}>${m.fit==='contain'?'꽉 채우기':'사진 전체 보기'}</button></div>${m.photo?`<div class="note">${m.fit==='cover'?'미리보기의 사진을 마우스나 손가락으로 끌어 구도를 바꿔요. 잘리는 방향으로 움직일 수 있어요.':'사진을 움직이려면 ‘꽉 채우기’를 눌러 주세요.'}</div>`:''}${m.fit==='cover'?'<div class="position-fields"><div class="field"><label for="positionX">사진 좌우 위치</label><input id="positionX" data-field="positionX" type="range" min="0" max="100" value="'+m.positionX+'"></div><div class="field"><label for="positionY">사진 위아래 위치</label><input id="positionY" data-field="positionY" type="range" min="0" max="100" value="'+m.positionY+'"></div></div>':''}${photoInfo(m)}${photoQuality(m)?`<div class="note warning">${photoQuality(m)}</div>`:''}`;}
 if(step===2&&page===0)return `<div class="panel-label">이야기의 시작</div><h2>나의 앨범에 이름을 붙여요.</h2><p class="intro">이 한 해를 한마디로 표현한다면?<br>나를 닮은 제목과 대표 사진을 골라요.</p>${field('앨범 제목','albumTitle',album.title,30,false,'예: 나의 반짝이던 순간들')}<div class="two-fields">${field('이름 또는 별명','name',album.name,20,false,'어떻게 불리고 싶나요?')}<div class="field"><label for="year">기록할 해</label><input id="year" type="number" min="2000" max="2100" data-field="year" value="${album.year}"><div class="field-meta">2000~2100</div></div></div><div class="field"><span class="field-label">표지에 넣을 사진</span><div class="cover-grid" role="group" aria-label="표지 사진 선택">${album.memories.map((m,i)=>`<button class="cover-choice ${album.coverIndex===i?'selected':''}" data-cover="${i}" aria-label="사진 ${i+1}을 표지로 선택" aria-pressed="${album.coverIndex===i}">${m.photo?`<img src="${m.photo.data}" alt="사진 ${i+1}">`:i+1}</button>`).join('')}</div></div><div class="note">사진 배치와 회전은 ‘기억 쓰기’에서 조정할 수 있어요.</div>`;
 if(step===2)return `<div class="panel-label">이야기의 마지막</div><h2>조금 더 자란 나에게.</h2><p class="intro">사진 여섯 장을 돌아보니 어떤 내가 보이나요?<br>마지막 페이지에 나를 위한 말을 남겨요.</p>${writingHelp('growth')}${field('올해, 나는 이렇게 자랐어요','growth',album.growth,200,true,'예전의 나와 달라진 점, 새롭게 알게 된 나의 모습을 적어요. ...도 할 수 있게 됐어요. ...를 배웠어요.')}${writingHelp('letter')}${field('내년의 나에게 보내는 편지','letter',album.letter,200,true,'내년의 나에게 바라는 것, 응원하고 싶은 말을 적어요. ...해도 괜찮아. ...를 잊지 말자.')}<div class="note">멋진 문장보다 솔직한 마음이 좋아요. 지금의 내가 미래의 나에게 주는 선물이에요.</div>`;
 const missing=issues(album),complete=8-new Set(missing.map(x=>x.page)).size;
 return `<div class="panel-label">하나뿐인 나의 앨범</div><h2>${missing.length?'마지막으로 살펴볼까요?':'나의 한 해가 한 권이 됐어요.'}</h2><p class="intro">사진과 글을 확인하고 PDF로 간직해요.<br>작은 표지를 누르면 그 페이지를 고칠 수 있어요.</p><div class="review-score"><strong>${complete}<small style="font-size:20px;font-weight:400"> / 8</small></strong><span>페이지 준비 완료</span></div><div class="progress-track"><div style="width:${complete/8*100}%"></div></div><div class="review-pages">${Array.from({length:8},(_,i)=>`<button class="review-page" data-page="${i}" id="thumb-${i}" aria-label="${pageName(i)} 편집">${pageName(i)}</button>`).join('')}</div>${missing.length?`<ul class="issue-list">${missing.map(x=>`<li><button data-page="${x.page}">${e(x.label)}</button></li>`).join('')}</ul>`:'<div class="note">사진 여섯 장과 이야기가 모두 준비됐어요.</div>'}${album.memories.some(photoQuality)?'<div class="note warning">작은 사진이 있어요. PDF로 저장할 수 있지만 인쇄하면 흐릿할 수 있으니 확인해 주세요.</div>':''}<div class="export-box submission-box"><h3>선생님께 완성본 보내기</h3><p>사진 6장·이야기·감정·성장 회고·편지와 PDF를 제출해요. 제출한 내용만 선생님께 보여요.</p><button class="button primary" data-action="submit">선생님께 제출하기</button><div id="submit-progress" class="export-progress" role="status" aria-live="polite"></div></div><div class="export-box"><button class="button primary" data-action="export">8쪽 앨범 PDF 저장</button><div class="export-progress" id="export-progress" role="status" aria-live="polite"></div><p>정사각 210 × 210mm · 8쪽<br>보관·일반 출력용 PDF예요. 스냅스 주문 규격은 별도로 확인해 주세요.</p></div><div class="note">다음에 이어 쓰려면 상단의 ‘작업 저장’을 눌러 주세요. PDF 파일은 다시 편집할 수 없어요. 자동 저장은 이 브라우저에서만 유지돼요.</div>`;
}
async function refreshPreview(){
 const token=++previewToken,target=document.querySelector('#page-preview');if(!target)return;
 try{const canvas=await renderPage(structuredClone(album),page);if(token!==previewToken)return;target.replaceChildren(canvas);target.setAttribute('aria-label',pageName(page)+' 미리보기');bindPhotoDrag(canvas);}
 catch(error){if(token===previewToken){target.innerHTML='';const p=document.createElement('p');p.className='preview-error';p.textContent=error.message;target.append(p);}}
}
function schedulePreview(){clearTimeout(previewTimer);previewToken++;previewTimer=setTimeout(refreshPreview,220);}
let photoDrag=null,dragFrame=0;
function bindPhotoDrag(){const target=document.querySelector('#page-preview'),m=album.memories[page-1],enabled=step===1&&m?.photo&&m.fit==='cover';target.classList.toggle('draggable-photo',!!enabled);target.tabIndex=enabled?0:-1;if(enabled)target.setAttribute('aria-label',`${pageName(page)} 미리보기. 사진을 끌거나 방향키로 구도를 조절하세요.`);}
document.addEventListener('pointerdown',ev=>{const target=ev.target.closest('#page-preview.draggable-photo');if(!target||busy||!ev.isPrimary||ev.button!==0)return;const rect=target.getBoundingClientRect(),x=(ev.clientX-rect.left)/rect.width,y=(ev.clientY-rect.top)/rect.height;if(x<.07||x>.93||y<.214||y>.634)return;const m=album.memories[page-1];photoDrag={id:ev.pointerId,target,rect,m,base:{...m},x:ev.clientX,y:ev.clientY};target.setPointerCapture(ev.pointerId);target.classList.add('dragging-photo');ev.preventDefault();});
document.addEventListener('pointermove',ev=>{const d=photoDrag;if(!d||ev.pointerId!==d.id)return;Object.assign(d.m,dragPosition(d.base,(ev.clientX-d.x)/d.rect.width*1000,(ev.clientY-d.y)/d.rect.height*1000,860,420));for(const key of ['positionX','positionY']){const el=document.querySelector(`[data-field="${key}"]`);if(el)el.value=d.m[key];}save();if(!dragFrame)dragFrame=requestAnimationFrame(()=>{dragFrame=0;refreshPreview();});});
function endPhotoDrag(ev){const d=photoDrag;if(!d||ev.pointerId!==d.id)return;photoDrag=null;d.target.classList.remove('dragging-photo');if(d.target.hasPointerCapture(d.id))d.target.releasePointerCapture(d.id);save();schedulePreview();}
document.addEventListener('pointerup',endPhotoDrag);document.addEventListener('pointercancel',endPhotoDrag);document.addEventListener('lostpointercapture',endPhotoDrag);
document.addEventListener('keydown',ev=>{if(busy||!ev.target.matches('#page-preview.draggable-photo')||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(ev.key))return;ev.preventDefault();const m=album.memories[page-1];Object.assign(m,dragPosition(m,ev.key==='ArrowRight'?20:ev.key==='ArrowLeft'?-20:0,ev.key==='ArrowDown'?20:ev.key==='ArrowUp'?-20:0,860,420));for(const key of ['positionX','positionY'])document.querySelector(`[data-field="${key}"]`).value=m[key];save();schedulePreview();});
async function renderThumbnails(){const token=previewToken,snapshot=structuredClone(album);for(let i=0;i<8;i++){try{const canvas=await renderPage(snapshot,i,300);const target=document.querySelector('#thumb-'+i);if(!target||token!==previewToken)return;target.replaceChildren(canvas);}catch{const target=document.querySelector('#thumb-'+i);if(target)target.textContent=pageName(i)+' · 글 확인';}}}
function choosePage(i){page=i;step=(i===0||i===7)?2:1;render();focusMain();}
function goStep(i){step=i;if(i===0)page=0;if(i===1&&(page<1||page>6))page=1;if(i===2&&page!==7)page=0;if(i===3)page=0;render();focusMain();}
async function startNew(demo=false){if(meaningful(album)&&!await confirmChange(demo?'예시 앨범으로 바꿀까요?':'새 앨범을 만들까요?'))return;busy=true;try{clearImages();album=demo?await demoAlbum():createAlbum();const student=currentStudent();if(student&&!demo){album.studentId=student.id;album.name=student.name;album.year=student.year;}view='editor';step=demo?3:0;page=0;save();render();focusMain();if(demo)toast('예시 그림과 이야기예요. 나의 사진과 글로 바꿔도 좋아요.');}catch(err){toast(err.message);}finally{busy=false;}}
function backup(){const filename=`${album.year}-${safeName(album.name||'나')}-앨범작업.yearbook`;downloadBlob(new Blob([JSON.stringify(album)],{type:'application/json'}),filename);toast('사진과 글이 담긴 작업 파일을 저장했어요. 다른 기기에서도 불러올 수 있어요.');}
function safeName(s){return s.replace(/[<>:"/\\|?*\x00-\x1f]/g,'').slice(0,40)||'앨범';}
async function importAlbum(file){
 if(!file)return;if(file.size>100*1024*1024){toast('작업 파일은 100MB 이하로 골라 주세요.');return;}
 try{const candidate=normalizeAlbum(JSON.parse(await file.text()));for(const m of candidate.memories){if(m.photo){const img=await loadImage(m.photo.data);if(img.naturalWidth!==m.photo.width||img.naturalHeight!==m.photo.height)throw new Error('사진 크기 정보가 일치하지 않아요.');}}
  if(meaningful(album)&&!await confirmChange('불러온 앨범으로 바꿀까요?'))return;
  clearImages();album=candidate;view='editor';step=0;page=0;save();render();focusMain();toast('사진과 이야기를 불러왔어요.');
 }catch(err){toast(err instanceof SyntaxError?'작업 파일을 읽을 수 없어요. .yearbook 파일을 골라 주세요.':err.message);}
}
async function processPhoto(file){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error(`${file.name}: JPG, PNG, WebP 사진을 골라 주세요.`);
 if(file.size>20*1024*1024)throw new Error(`${file.name}: 사진 한 장은 20MB 이하로 골라 주세요.`);
 const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(new Error('사진을 읽지 못했어요.'));r.readAsDataURL(file);});
 const takenAt=readPhotoDate(await file.arrayBuffer());
 const img=await loadImage(data);if(img.naturalWidth*img.naturalHeight>60000000)throw new Error('사진 크기가 너무 커요. 6천만 화소 이하로 줄여 주세요.');
 const scale=Math.min(1,4000/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);return {data:c.toDataURL('image/jpeg',.94),width:c.width,height:c.height,name:file.name.slice(0,100),...(takenAt?{takenAt}:{})};
}
async function addPhotos(files){
 if(!files.length)return;busy=true;const inputTarget=uploadTarget;uploadTarget=null;
 const slots=inputTarget!==null?[inputTarget]:album.memories.map((m,i)=>!m.photo?i:-1).filter(i=>i>=0);
 if(!slots.length){toast('여섯 장을 모두 골랐어요. 바꾸려는 사진을 눌러 주세요.');busy=false;return;}
 let added=0,errors=[];
 try{for(const [i,file] of Array.from(files).slice(0,slots.length).entries()){try{const photo=await processPhoto(file),m=album.memories[slots[i]];m.photo=photo;m.rotation=0;m.fit='contain';m.positionX=m.positionY=50;added++;}catch(err){errors.push(err.message);}}
 clearImages();if(added)save();render();toast(errors.length?errors.join(' '):`${added}장의 사진을 담았어요.${files.length>slots.length?' 남은 사진은 넣지 않았어요.':''}`);
 }finally{busy=false;}
}
async function exportPDF(){
 const missing=issues(album);if(missing.length){toast(missing[0].label);choosePage(missing[0].page);return;}
 busy=true;const snapshot=structuredClone(album),buttons=document.querySelectorAll('button');buttons.forEach(b=>b.disabled=true);const progress=document.querySelector('#export-progress');
 try{await flushSave();const jpegs=[];for(let i=0;i<8;i++){if(progress)progress.textContent=`${i+1} / 8쪽 만드는 중… 잠시만 기다려 주세요.`;await new Promise(r=>setTimeout(r,20));const c=await renderPage(snapshot,i,2480);jpegs.push(await jpegBytes(c));c.width=c.height=1;}
  const bytes=makePDF(jpegs);downloadBlob(new Blob([bytes],{type:'application/pdf'}),`${snapshot.year}-${safeName(snapshot.name)}-여섯장의기억.pdf`);if(progress)progress.textContent='PDF를 만들었어요. 다운로드한 파일을 열어 확인해 주세요.';toast('8쪽 앨범 PDF를 저장했어요. 나만의 한 해를 오래 간직해요.');
 }catch(err){if(progress)progress.textContent=err.message;toast('PDF를 만들지 못했어요. '+err.message);}
 finally{busy=false;buttons.forEach(b=>b.disabled=false);}
}
document.addEventListener('click',async event=>{
 const b=event.target.closest('button');if(!b||busy)return;
 const invalid=document.querySelector('.form-panel :is(input,textarea):invalid');if(invalid&&(b.dataset.step!==undefined||b.dataset.page!==undefined||['next','previous'].includes(b.dataset.action))){invalid.reportValidity();return;}
 if(b.dataset.step!==undefined){goStep(Number(b.dataset.step));return;}
 if(b.dataset.page!==undefined){choosePage(Number(b.dataset.page));return;}
 if(b.dataset.upload!==undefined){uploadTarget=Number(b.dataset.upload);document.querySelector('#photo-files').multiple=false;document.querySelector('#photo-files').click();return;}
 if(b.dataset.cover!==undefined){album.coverIndex=Number(b.dataset.cover);save();render();return;}
 if(b.dataset.emotion||b.dataset.removeEmotion){const m=album.memories[page-1],v=b.dataset.emotion||b.dataset.removeEmotion;const values=memoryEmotions(m);m.emotions=values.includes(v)?values.filter(x=>x!==v):[...values,v];save();document.querySelectorAll('[data-emotion]').forEach(el=>{const selected=m.emotions.includes(el.dataset.emotion);el.classList.toggle('selected',selected);el.setAttribute('aria-pressed',String(selected));});document.querySelector('#selected-emotions').innerHTML=selectedFeelings(m.emotions);schedulePreview();return;}
 if(b.dataset.writing){const key=b.dataset.writing,prompt=WRITING_PROMPTS[key]?.[Number(b.dataset.prompt)]?.[1];if(!prompt)return;const value=appendPrompt(album[key],prompt);if(value===null){toast('글이 200자를 넘어요. 쓴 글을 조금 다듬은 뒤 키워드를 더해 주세요.');return;}const el=document.querySelector(`[data-field="${key}"]`);el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));el.focus();el.setSelectionRange(value.length,value.length);return;}

 const action=b.dataset.action;
 if(action==='start')await startNew();
 if(action==='demo')await startNew(true);
 if(action==='resume'){view='editor';goStep(0);}
 if(action==='backup')backup();
 if(action==='restore')document.querySelector('#restore-file').click();
 if(action==='upload'){uploadTarget=null;document.querySelector('#photo-files').multiple=true;document.querySelector('#photo-files').click();}
 if(action==='next'){if(step===3){await exportPDF();return;}if(step===1&&page<6)choosePage(page+1);else if(step===2&&page===0)choosePage(7);else goStep(step+1);}
 if(action==='previous'){if(step===0){view='home';render();focusMain();}else if(step===1&&page>1)choosePage(page-1);else if(step===2&&page===7)choosePage(0);else goStep(step-1);}
 if(action==='preview-prev'||action==='preview-next'){page=(page+(action==='preview-next'?1:7))%8;if(step===1||step===2){choosePage(page);}else{refreshPreview();document.querySelector('#preview-label').textContent=`${pageName(page)} · ${page+1} / 8`;document.querySelectorAll('[data-page]').forEach(el=>el.classList.toggle('active',Number(el.dataset.page)===page));}}
 if(action==='use-photo-date'){const m=album.memories[page-1];if(m.photo?.takenAt){if(m.date&&m.date!==m.photo.takenAt&&!await confirmChange('기억의 날짜를 사진 촬영일로 바꿀까요?'))return;m.date=m.photo.takenAt;save();render();}return;}
 if(action==='rotate'){const m=album.memories[page-1];m.rotation=(m.rotation+90)%360;save();render();}
 if(action==='fit'){const m=album.memories[page-1];m.fit=m.fit==='contain'?'cover':'contain';save();render();}
 if(action==='move-left'||action==='move-right'){const i=page-1,to=i+(action==='move-left'?-1:1);swapMemory(album,i,to);save();choosePage(to+1);}
 if(action==='export')await exportPDF();
 if(action==='submit')await submitToTeacher();
});
document.addEventListener('input',event=>{
 const el=event.target,key=el.dataset.field;if(!key||busy||event.isComposing)return;
 let value=el.value;
 if(el.dataset.max){const max=Number(el.dataset.max);value=trimTo(value,max);if(value!==el.value)el.value=value;const indicator=document.querySelector(`[data-count="${key}"]`);if(indicator)indicator.textContent=`${count(value)} / ${max}`;}
 if(key==='year'){const n=Number(value);el.setCustomValidity(Number.isInteger(n)&&n>=2000&&n<=2100?'':'2000부터 2100 사이의 연도를 적어 주세요.');if(!el.checkValidity())return;album.year=n;}
 else if(key==='date'){el.setCustomValidity(!value||validDate(value)?'':'날짜를 확인해 주세요.');if(!el.checkValidity())return;album.memories[page-1].date=value;}
 else if(key==='albumTitle')album.title=value;
 else if(['name','growth','letter'].includes(key))album[key]=value;
 else{album.memories[page-1][key]=['positionX','positionY'].includes(key)?Number(value):value;if(key==='question')document.querySelector('#starter').textContent=`이렇게 시작해 봐요: “${STARTERS[QUESTIONS.indexOf(value)]}”`;}
 save();schedulePreview();
});
document.addEventListener('compositionend',event=>{if(event.target.dataset.field)event.target.dispatchEvent(new Event('input',{bubbles:true}));});
document.querySelector('#photo-files').addEventListener('change',async ev=>{const files=Array.from(ev.target.files);ev.target.value='';await addPhotos(files);});
document.querySelector('#restore-file').addEventListener('change',async ev=>{const file=ev.target.files[0];ev.target.value='';busy=true;try{await importAlbum(file);}finally{busy=false;}});
document.addEventListener('dragover',ev=>{const z=ev.target.closest('#drop-zone');if(z){ev.preventDefault();z.classList.add('dragging');}});
document.addEventListener('dragleave',ev=>{const z=ev.target.closest('#drop-zone');if(z&&!z.contains(ev.relatedTarget))z.classList.remove('dragging');});
document.addEventListener('drop',async ev=>{const z=ev.target.closest('#drop-zone');if(z){ev.preventDefault();z.classList.remove('dragging');if(busy)return;uploadTarget=null;await addPhotos(Array.from(ev.dataTransfer.files));}});
document.querySelector('.brand').addEventListener('click',ev=>{ev.preventDefault();if(busy)return;flushSave();view='home';render();focusMain();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&meaningful(album))flushSave();});
window.addEventListener('beforeunload',ev=>{if(busy||lastSaveError||pendingSave){flushSave();ev.preventDefault();ev.returnValue='';}});
main.innerHTML='<div class="loading"><h1>올해의 나</h1><p>기억을 담을 자리를 준비하고 있어요.</p></div>';
try{const saved=await readAlbum();if(saved){album=normalizeAlbum(saved);hasSaved=true;}}catch{lastSaveError=true;toast('저장된 앨범을 불러오지 못했어요. 작업 파일이 있다면 불러와 주세요.');}
render();

async function bindStudent(student){
 if(busy)return;
 if(album.studentId&&album.studentId!==student.id){if(!await confirmChange(`${student.name}의 새 앨범을 시작할까요?`,'이 기기에 있는 다른 학생의 작업은 새 앨범으로 바뀝니다. 필요한 작업 파일을 먼저 저장해 주세요.'))return;clearImages();album=createAlbum();}
 else if(!album.studentId&&meaningful(album)&&!await confirmChange(`이 작업을 ${student.name}의 앨범으로 연결할까요?`,'현재 사진과 글은 유지하고 이름과 학년도를 학생 정보에 맞춥니다. 예시 앨범은 실제 제출 전에 나의 사진과 글로 바꿔 주세요.'))return;
 album.studentId=student.id;album.name=student.name;album.year=student.year;save();view='editor';goStep(0);toast(`${student.name}의 앨범을 시작해요.`);
}
async function submitToTeacher(){
 const student=currentStudent();if(!student){toast('화면 위의 개인 코드 입력란에서 먼저 접속해 주세요.');document.querySelector('#student-code')?.focus();return;}
 if(album.studentId!==student.id){toast('화면 위의 ‘내 정보로 앨범 시작’을 눌러 제출할 학생을 확인해 주세요.');return;}
 const missing=issues(album);if(missing.length){toast(missing[0].label);choosePage(missing[0].page);return;}
 if(!await confirmChange(`${student.grade}학년 ${student.room}반 ${student.number}번 ${student.name}의 앨범을 제출할까요?`,'사진 6장과 작성한 글·감정, 완성 PDF를 교사 자료함에 보냅니다. 이미 제출했다면 새 완성본으로 교체합니다. 이후 수정한 내용은 다시 제출해야 반영됩니다.'))return;
 busy=true;const controls=[...document.querySelectorAll('button,input,textarea,select')],states=controls.map(c=>c.disabled);controls.forEach(c=>c.disabled=true);const progress=document.querySelector('#submit-progress');const update=message=>{if(progress)progress.textContent=message;};
 try{await flushSave();const snapshot=structuredClone(album);snapshot.name=student.name;snapshot.year=student.year;const jpegs=[];for(let i=0;i<8;i++){update(`PDF ${i+1} / 8쪽 준비 중…`);await new Promise(r=>setTimeout(r,20));const canvas=await renderPage(snapshot,i,2480);jpegs.push(await jpegBytes(canvas));canvas.width=canvas.height=1;}const pdf=new Blob([makePDF(jpegs)],{type:'application/pdf'});await sendSubmission(snapshot,pdf,update);update('선생님께 제출했어요. 수정한 뒤에는 다시 제출해 주세요.');toast('사진과 이야기를 선생님께 제출했어요.');}
 catch(error){update('제출하지 못했어요. '+error.message);toast(error.message);}
 finally{busy=false;controls.forEach((c,i)=>c.disabled=states[i]);}
}
await mountClassroom({onStudent:()=>{},onBind:bindStudent,toast,confirmLogout:()=>confirmChange('학생 접속을 끝낼까요?','공용 기기에 다음 학생의 사진이 섞이지 않도록 이 브라우저의 편집 작업을 비웁니다. 이어 쓸 작업은 상단 ‘작업 저장’으로 먼저 보관해 주세요. 제출한 앨범은 교사 자료함에 남습니다.'),onLogout:async()=>{clearImages();album=createAlbum();await flushSave();hasSaved=false;view='home';render();focusMain();}});
