"""Author the final storyboard, script, assets and offline narration requests.
Run from the repository root. Existing video exports remain untouched.
"""
import json
import shutil
from pathlib import Path
from render import HERE, ROOT, SHOTS, Image, music

FINAL = HERE / 'final'
ASSETS = FINAL / 'public' / 'assets'
BUILD = HERE / 'build' / 'final'
OUT = HERE / 'output' / 'final'
for folder in [FINAL, ASSETS, BUILD, OUT]:
    folder.mkdir(parents=True, exist_ok=True)

def pic(file, crop=None):
    return {'source': file, **({'crop': crop} if crop else {})}

process = [
 dict(duration=12, title='사진은 기억으로,\n기억은 나의 이야기로', sub='초등 고학년을 위한 한 해 회고 앨범 · 12월 6일–10일',
      image=pic('2026-12-10-final-review.jpg',[458,699,868,1109]),
      body='올해의 나\n여섯 장의 기억\n\n기억 6장 + 표지 2장\n나만의 8쪽 PDF',
      narration=['학생들이 자신의 사진으로 한 해를 돌아보는 웹, 올해의 나, 여섯 장의 기억을 만들었습니다.', '사진과 마음, 짧은 글을 여덟 쪽 앨범으로 남기는 것이 목표입니다.']),
 dict(duration=12, title='첫 구현부터 실제 수업 피드백까지',sub='AI와 함께 만들고, 사용 목적에 맞게 고친 5일',
      body='12/6  첫 버전 · 사진과 글 · PDF · 저장과 복원\n12/7  사진 구도 · 감정 · 글쓰기 도움 · 교사 자료함\n12/8  학생 코드 단축 · 기억 카드 · 진행 안내\n12/9  디자인 정리 · 과정 영상 초안\n12/10  학교 사용 피드백 · 최종 수정과 배포',size=36,
      narration=['첫날에는 작동하는 버전을 만들고, 이후에는 사진 조작과 감정 표현, 글쓰기 도움을 고쳤습니다.', '마지막 날에는 학교에서 학생들과 사용한 경험을 바탕으로 다시 수정했습니다.']),
 dict(duration=12, title='개선은 사용자의 말에서 출발했다',sub='prompts.md에 남긴 12월 7일 실제 요청 중 발췌',
      body='“사진 좌우 위치와 사진 위아래 위치를 드래그로 바꾸기.”\n\n“여러 감정을 선택할 수 있게 하기.”\n\n“키워드를 선택하고 적어 나가는게\n학생들이 시작하기 쉬울 것 같아.”',size=36,
      narration=['사진은 직접 움직일 수 있게, 감정은 여러 개 고를 수 있게, 글은 시작하기 쉽게 바꿔 달라고 요청했습니다.', '기능을 늘리기보다 학생이 막히는 지점을 줄이는 데 집중했습니다.']),
 dict(duration=16,title='개선 1 · 사진을 보면서 구도 맞추기',sub='위치 슬라이더 → 미리보기에서 직접 드래그 + 방향키',
      pair=[pic('2026-12-07-memory-before.jpg',[380,985,895,1115]),pic('2026-12-07-emotions-after.jpg',[380,1550,895,1745])],
      note='잘리는 부분을 보면서 조절하도록 · 12/7 실제 수정 전후 화면',
      narration=['처음에는 슬라이더의 값을 바꿔 사진 위치를 조절했습니다. 사진을 보면서 움직이는 방식이 학생에게 더 직관적이라고 판단했습니다.', '그래서 미리보기에서 사진을 직접 끌어 구도를 맞추도록 바꾸고, 방향키 조작도 더했습니다.']),
 dict(duration=16,title='개선 2 · 한 순간의 여러 마음 표현하기',sub='감정 6개 중 하나 → 6개 범주, 32개 감정 복수 선택',
      pair=[pic('2026-12-07-memory-before.jpg',[380,670,895,752]),pic('2026-12-07-emotions-after.jpg',[380,670,895,1305])],
      note='기쁘면서 긴장할 수도 있으니까 · 선택한 감정은 개별 해제 가능',
      narration=['하나의 기억에도 기쁨과 긴장, 고마움이 함께 있을 수 있습니다. 처음의 단일 감정 선택은 이런 마음을 충분히 담기 어려웠습니다.', '마음을 여섯 범주로 나누고, 서른두 감정 중 여러 개를 고르고 지울 수 있게 바꿨습니다.']),
 dict(duration=16,title='개선 3 · 빈칸 앞에서 막히지 않도록',sub='빈 글상자와 안내 → 키워드와 문장 시작 도움',
      pair=[pic('2026-12-07-writing-before.jpg',[380,380,900,930]),pic('2026-12-07-writing-after.jpg',[380,415,900,1235])],
      note='AI가 답을 대신 쓰기보다 · 학생이 자신의 경험으로 이어 쓰도록',
      narration=['회고와 편지에는 글상자만 두는 대신, 도전과 친구, 응원 같은 키워드와 문장 시작 도움을 넣었습니다.', '학생이 고른 문장이 기존 글 뒤에 더해지고, 자신의 경험을 이어 씁니다. 학생의 목소리를 남기기 위한 선택입니다.']),
 dict(duration=14,title='디자인도 사진과 이야기에 맞춰 정리',sub='장식 중심의 화면 → 읽기 쉬운 기억 기록실',
      pair=[pic('2026-12-09-design-home-before.jpg'),pic('2026-12-09-design-home-after.jpg')],
      note='12/9 실제 디자인 전후 · 색상 역할 통일, 그림자와 장식 줄이기',
      narration=['디자인은 종이색 바탕과 초록색 글, 벽돌색 주요 버튼으로 역할을 통일했습니다.', '사진의 테이프 장식과 그림자를 줄이고, 여백과 구분선을 사용해 기억의 내용이 먼저 읽히도록 다듬었습니다.']),
 dict(duration=18,title='학교에서 써 보니, 다시 고칠 점이 보였다',sub='12월 10일 · 학생들과 사용한 뒤 반영한 요청',
      image=pic('2026-12-10-final-cards.jpg',[37,637,560,1550]),
      body='앞표지와 뒤표지는\n기억 사진과 별도로\n→ 총 8장\n\n사진 카드 손잡이를 끌면\n사진과 글이 함께 이동',
      narration=['학교에서 학생들과 사용한 뒤, 앞뒤 표지에는 내용과 다른 사진이 필요하고 순서 변경도 더 쉬워야 한다는 점을 확인했습니다.', '표지 두 장과 기억 여섯 장, 총 여덟 장을 넣도록 바꾸고, 카드 손잡이를 끌면 사진과 글이 함께 이동하게 했습니다.']),
 dict(duration=14,title='교사도 수업 중 바로 사용할 수 있도록',sub='학생은 개인 코드 · 교사는 본인 계정과 자기 학급',
      image=pic('2026-12-10-final-teacher.jpg',[265,320,891,1320]),
      body='신규·재발급 코드는\n명단에서 다시 조회\n\n사진 ZIP · 글/감정 CSV\n\n다른 교사는 이메일 등록 후\n본인 학급을 따로 운영',
      note='화면은 기존 6장 제출판의 가상 학생 15명·사진 90장 · 실제 학생 자료 아님',
      narration=['한 번만 보이던 학생 코드는 신규 발급과 재발급 후 명단에서 다시 확인할 수 있게 고쳤습니다.', '다른 선생님도 로그인 이메일을 등록한 뒤 본인 학급을 운영합니다. 교사마다 학급과 제출 자료를 구분합니다.']),
 dict(duration=14,title='확인한 결과와 남은 검증을 구분했다',sub='12월 10일 검증 기록 · 실제 학생 자료를 자동 검사에 사용하지 않음',
      body='자동 검사 33개 · 타입 검사 · 프로덕션 빌드 통과\n가상 학생 15명 → 사진 120장 · 이야기 90개 제출/ZIP 검증\n실제 브라우저 → 8장 구성 · 드래그 · 코드 재조회 확인\n남은 실기 확인 → 학교 태블릿 터치 · 학교망 동시 제출',size=37,
      narration=['자동 검사 서른세 개와 빌드를 통과했고, 가상 학생으로 사진 백스무 장의 제출을 검증했습니다.', '브라우저도 확인했으며, 학교 태블릿 터치와 동시 제출 검수는 남겨 두었습니다.']),
 dict(duration=12,title='여덟 쪽 앨범과, 다시 이어 쓸 작업 파일',sub='앞표지 + 기억 6쪽 + 뒤표지와 나에게 쓰는 편지',
      image=pic('2026-12-10-final-review.jpg',[37,637,892,1255]),
      body='PDF로 간직하기\n작업 파일로 이어 쓰기\n\n개인 코드로 제출하면\n교사 자료함에서 확인',
      narration=['학생은 앞표지와 여섯 기억, 뒤표지와 편지를 완성해 피디에프로 간직할 수 있습니다.', '작업 파일로 다시 이어 쓰고, 개인 코드로 접속했다면 완성본을 선생님께 제출합니다.']),
 dict(duration=12,title='AI의 첫 결과에, 수업의 이유를 더했다',sub='실제 요청 → 수정 전후 → 변경 이유 → 코드와 검증 기록',
      body='12/6–12/10, 서로 다른 5일의 실제 커밋\n\nCHECKLIST.md · prompts.md · WORKLOG.md\nscreenshots/ · video/\n\ngithub.com/hsyang2868-stack/year-in-six',size=37,
      narration=['이 과정을 요청문과 수정 전후 화면, 체크리스트와 닷새의 커밋으로 남겼습니다.', '앞으로도 실제 수업에서 나온 이유를 반영해, 학생의 이야기가 남는 도구로 다듬겠습니다.']),
]
trailer = [
 dict(duration=7,title='초등 고학년의 한 해,\n나만의 앨범으로',sub='올해의 나 · 여섯 장의 기억',image=pic('2026-12-10-final-review.jpg',[458,699,868,1109]),body='사진과 나의 글이\n성장의 기록으로\n\n8쪽 PDF 회고 앨범',narration=['초등 고학년의 한 해를, 사진과 나의 글로 여덟 쪽 앨범에 담아 보세요.']),
 dict(duration=8,title='간직할 기억 여섯 장, 표지 두 장',sub='사진 8장 · 기억의 순서는 카드 손잡이를 끌어서',image=pic('2026-12-10-final-cards.jpg',[37,637,560,1550]),body='앞표지 1장\n기억 사진 6장\n뒤표지 1장\n\n사진과 글을 함께\n끌어서 순서 변경',narration=['앞뒤 표지와 여섯 기억을 고르고, 카드 손잡이를 끌어 사진과 이야기의 순서를 바꿔요.']),
 dict(duration=8,title='그날의 마음과 나의 이야기를',sub='여러 감정을 함께 · 짧아도 나의 말로',image=pic('2026-12-07-emotions-after.jpg',[390,675,890,1300]),body='기쁨과 긴장도 함께\n\n마음을 고르고\n사진 속 이야기를\n직접 적어 보세요',narration=['기쁨과 긴장, 고마움까지 여러 마음을 고르고, 기억하고 싶은 이야기를 내 말로 적어요.']),
 dict(duration=8,title='조금 더 자란 나에게, 편지를',sub='키워드와 문장 시작 도움이 첫 문장을 열어 줘요',image=pic('2026-12-10-final-letter.jpg',[37,1080,411,1940]),body='올해 새롭게 배운 나\n내년의 나에게 응원\n\n키워드를 골라\n나의 경험으로 이어 쓰기',narration=['글이 막힐 땐 키워드로 시작해 보세요. 올해의 성장과 내년의 나에게 전할 말을 남겨요.']),
 dict(duration=7,title='완성한 앨범을 오래 간직해요',sub='PDF 저장 · 작업 파일로 이어 쓰기 · 선생님께 제출',image=pic('2026-12-10-final-review.jpg',[37,637,892,1255]),body='8쪽 PDF 내려받기\n작업 파일 저장\n\n개인 코드로 접속하면\n완성본을 선생님께 제출',narration=['앨범을 피디에프로 간직하고, 개인 코드로 접속했다면 선생님께 완성본을 제출해요.']),
 dict(duration=7,title='올해의 나, 여섯 장의 기억',sub='예시 앨범으로 지금 만나 보세요',body='사진 8장 · 여섯 개의 기억 · 나의 이야기\n\n초등 고학년을 위한 한 해 회고 앨범\n\nyear-in-six-2026-memories.bronze-basil-7835.chatgpt.site',size=37,narration=['사진은 기억으로, 기억은 나의 이야기로. 올해의 나, 여섯 장의 기억.']),
]

def prepare(kind, scenes):
    start=0
    for i,scene in enumerate(scenes):
        scene['start']=start
        start+=scene['duration']
        for j,source in enumerate(scene.get('pair', [scene['image']] if scene.get('image') else [])):
            target=f'{kind}-{i+1:02d}-{j}.png'
            with Image.open(SHOTS/source['source']) as im:
                if source.get('crop'):
                    im=im.crop(source['crop'])
                im.convert('RGB').save(ASSETS/target)
            source['asset']=target
        scene['voice']=f'{kind}-{i+1:02d}-voice.wav'
    assert start==(168 if kind=='process' else 45),start
    music(ASSETS/f'{kind}-music.wav',start)
    return scenes

storyboard={kind:prepare(kind, scenes) for kind,scenes in [('process',process),('trailer',trailer)]}
(FINAL/'storyboard.json').write_text(json.dumps(storyboard,ensure_ascii=False,indent=2),encoding='utf-8')
shutil.copy2(ROOT/'public/assets/NotoSansKR.ttf',ASSETS/'NotoSansKR.ttf')
shutil.copy2(ROOT/'public/assets/OFL.txt',ASSETS/'OFL.txt')
requests=[]
script=['# 제출 영상 최종 대본 · 2026-12-10','', '과정 영상 2분 48초 / 트레일러 45초. 내레이션은 한국어 합성음성. 화면은 실제 앱 캡처와 예시 그림이며 실제 학생 자료가 아닙니다.','']
for kind, scenes in storyboard.items():
    script+=['## '+('과정 영상' if kind=='process' else '트레일러'),'']
    for i,scene in enumerate(scenes):
        def tc(t): return f'{t//60:02d}:{t%60:02d}'
        script += [f"### {tc(scene['start'])}–{tc(scene['start']+scene['duration'])} · {scene['title'].replace(chr(10),' ')}",'',f"화면: {scene['sub']}",'', *[text+'\n' for text in scene['narration']]]
        for j,text in enumerate(scene['narration']):
            requests.append({'id':f'{kind}-{i+1:02d}-{j}', 'text':text, 'path':str(BUILD/f'{kind}-{i+1:02d}-{j}-raw.wav')})
(FINAL/'script.md').write_text('\n'.join(script).rstrip()+'\n',encoding='utf-8')
(BUILD/'narration-requests.json').write_text(json.dumps(requests,ensure_ascii=False),encoding='utf-8')
print('Prepared final script: 168-second process, 45-second trailer; 30 Korean voice segments.')
