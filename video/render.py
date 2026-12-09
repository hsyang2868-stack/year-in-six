"""Render two Korean assignment videos from documented screenshots; no student data.
python -m pip install --target video/.deps -r video/requirements.txt
python video/render.py
"""
from pathlib import Path
import json
import math
import os
import subprocess
import sys
import wave
from array import array

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / '.deps'))
from PIL import Image, ImageDraw, ImageFont, ImageOps
import imageio_ffmpeg

ROOT = HERE.parent
SHOTS = ROOT / 'screenshots'
BUILD = HERE / 'build'
OUT = HERE / 'output'
BUILD.mkdir(exist_ok=True)
OUT.mkdir(exist_ok=True)
W, H, FPS = 1920, 1080, 24
BG, INK, MUTED, GREEN, PEACH = '#f6f5ef', '#214d42', '#5d6b63', '#e4ecdf', '#f4d6bd'
FONT = ROOT / 'public/assets/NotoSansKR.ttf'

def font(size):
    face = ImageFont.truetype(str(FONT), size)
    face.set_variation_by_axes([650 if size >= 60 else 450])
    return face

def lines(draw, text, xy, size=36, color=INK, width=1750, spacing=15):
    x, y = xy
    for paragraph in text.split('\n'):
        line = ''
        for char in paragraph:
            if draw.textlength(line + char, font=font(size)) > width:
                draw.text((x, y), line, font=font(size), fill=color)
                y += size + spacing
                line = ''
            line += char
        draw.text((x, y), line, font=font(size), fill=color)
        y += size + spacing
    return y

def shot(name, box, crop=None):
    im = Image.open(SHOTS / name).convert('RGB')
    if crop:
        im = im.crop(crop)
    im = ImageOps.contain(im, (box[2], box[3]), Image.Resampling.LANCZOS)
    return im, (box[0] + (box[2]-im.width)//2, box[1] + (box[3]-im.height)//2)

def base(label, title, sub, index, total):
    im = Image.new('RGB', (W,H), BG)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((65,48,480,99), radius=25, fill=GREEN)
    d.text((88,54),label,font=font(27),fill=INK)
    lines(d,title,(70,128),64)
    lines(d,sub,(74,222),31,MUTED)
    d.line((70,1006,1850,1006),fill='#d3dbd0',width=2)
    d.text((72,1020),'올해의 나 · 여섯 장의 기억  |  예시 그림 사용',font=font(24),fill=MUTED)
    d.text((1660,1020),f'{index:02d} / {total:02d}',font=font(24),fill=MUTED)
    return im

def make_scene(s, label, idx, total):
    im = base(label,s['title'],s['sub'],idx,total)
    d = ImageDraw.Draw(im)
    if 'pair' in s:
        for k, item in enumerate(s['pair']):
            x = 70+k*910
            d.rounded_rectangle((x,318,x+870,900),radius=22,fill='white')
            d.rounded_rectangle((x+20,330,x+150,378),radius=18,fill=GREEN if k else PEACH)
            d.text((x+45,334),'수정 후' if k else '수정 전',font=font(26),fill=INK)
            pic,pos=shot(item[0],(x+20,390,830,490),item[1])
            im.paste(pic,pos)
        lines(d,s['note'],(78,925),29,width=1770)
    elif 'image' in s:
        pic,pos=shot(s['image'],(70,320,1120,650),s.get('crop'))
        im.paste(pic,pos)
        d.rounded_rectangle((1230,340,1850,950),radius=28,fill=GREEN)
        lines(d,s['body'],(1270,390),38,width=530,spacing=26)
    else:
        d.rounded_rectangle((70,335,1850,950),radius=32,fill=GREEN)
        lines(d,s['body'],(125,385),s.get('size',46),width=1650,spacing=28)
    return im

PROCESS = [
 dict(duration=12,title='사진 여섯 장에서 시작한 한 해 회고',sub='개발 과정 소개 · 2026.12.06–12.09',image='2026-12-06-initial-pdf-01.png',body='대상\n초등 고학년 학생\n\n목표\n자기 사진과 글로\n8쪽 PDF 앨범 만들기'),
 dict(duration=12,title='AI의 첫 결과를, 실제 사용 목적에 맞추기',sub='첫 구현 → 사용 피드백 → 개선 → 검증',body='12/6   사진 6장 · 회고 · PDF · 저장과 복원\n12/7   사진 조작 · 감정 · 글쓰기 도움 · 교사 자료함\n12/8   학생 코드 단축 · 기억 카드 · 진행 안내\n12/9   실제 기록을 모아 영상 제작',size=42),
 dict(duration=13,title='사용자가 직접 요청한 불편',sub='prompts.md에 보관한 12/7 요청문 중 발췌',body='“사진 좌우 위치와 사진 위아래 위치를 드래그로 바꾸기.”\n“여러 감정을 선택할 수 있게 하기.”\n“키워드를 선택하고 적어 나가는게\n학생들이 시작하기 쉬울 것 같아.”',size=42),
 dict(duration=16,title='개선 1 · 사진을 보면서 구도 맞추기',sub='슬라이더 중심 → 미리보기 사진 직접 드래그 + 방향키',pair=[('2026-12-07-memory-before.jpg',(380,985,895,1115)),('2026-12-07-emotions-after.jpg',(380,1550,895,1745))],note='이유: 조절값보다 사진을 보며 움직이는 방식이 쉽다. 드래그 조작 검수는 WORKLOG.md에 기록.'),
 dict(duration=16,title='개선 2 · 한 순간의 여러 마음 표현하기',sub='감정 6개 중 하나 → 6개 범주에서 32개 감정 복수 선택',pair=[('2026-12-07-memory-before.jpg',(380,670,895,752)),('2026-12-07-emotions-after.jpg',(380,670,895,1305))],note='이유: 기쁘면서 긴장할 수도 있다. 선택한 마음은 개별 해제하고 PDF에도 함께 표시.'),
 dict(duration=16,title='개선 3 · 빈칸 앞에서 막히지 않도록',sub='글상자와 안내문 → 키워드와 문장 시작 도움',pair=[('2026-12-07-writing-before.jpg',(380,380,900,930)),('2026-12-07-writing-after.jpg',(380,415,900,1235))],note='이유: 글의 시작을 돕되 학생의 이야기는 직접 쓴다. 기존 글 뒤에 시작 문장을 추가.'),
 dict(duration=13,title='화면 배치에도 사용 흐름을 담기',sub='12/8 개선 · 첫 화면 / 기억 카드 / 진행 표시',body='시작: 큰 코드 입력란으로 접속 위치를 명확하게\n작성: 사진 6장에 제목과 작성 상태를 함께 표시\n완성: 사진·이야기·표지·회고의 준비 현황 안내\n추가: 학생 신규 접속 코드를 영문·숫자 4자리로',size=41),
 dict(duration=13,title='교사는 완성된 결과를 한곳에서',sub='학생 코드 접속 → 완성본 제출 → 교사 전용 자료함',image='2026-12-07-teacher-90-photos.jpg',body='가상 학생 15명\n사진 90장 검수\n\n사진 ZIP\n글·감정 CSV\n회고·편지 CSV'),
 dict(duration=14,title='작동했다는 말에는 검증 기록을',sub='기능마다 자동 검사와 실제 브라우저 확인 범위를 구분',body='자동 검사 28개 · 타입 검사 · 빌드 통과 (12/8 기록)\n브라우저: 감정 복수 선택 · 사진 위치 · 저장 복원 확인\n모바일: 390px 화면 배치와 가로 넘침 확인\n남은 실기 확인: 실제 기기 터치 · 학교망 동시 제출',size=39),
 dict(duration=13,title='완성 화면과 개선 이유를 함께 남겼다',sub='코드·요청문·캡처·변경 이력이 연결되는 과제',body='공개 저장소   github.com/hsyang2868-stack/year-in-six\n작업 기록      prompts.md · WORKLOG.md · VALIDATION.md\n전후 비교      screenshots/ · CHECKLIST.md\n다음 단계      12/10 최종 검수와 제출 · 5일차 커밋',size=39),
 dict(duration=12,title='학생의 이야기가 남는 도구',sub='올해의 나 · 여섯 장의 기억',image='2026-12-06-initial-pdf-08.png',body='AI가 만든 첫 화면에\n사용자의 이유를 더해\n\n사진은 기억으로,\n기억은 나만의\n앨범으로.'),
]
TRAILER = [
 dict(duration=7,title='올해, 어떤 순간을 간직하고 싶나요?',sub='올해의 나 · 여섯 장의 기억',image='2026-12-06-initial-pdf-01.png',body='사진 여섯 장으로\n돌아보는 한 해\n\n나의 사진,\n나의 이야기'),
 dict(duration=8,title='1 · 사진을 고르고, 구도를 맞춰요',sub='기억하고 싶은 장면이 잘 보이도록',image='2026-12-07-emotions-after.jpg',crop=(945,325,1505,875),body='마우스·손가락으로\n사진 위치 조절\n\n순서를 바꾸고\n표지 사진도 선택'),
 dict(duration=8,title='2 · 그날의 마음과 이야기를 남겨요',sub='기쁨도, 용기도, 긴장도 함께',image='2026-12-07-emotions-after.jpg',crop=(390,675,890,1300),body='여러 감정을 골라요\n\n짧아도 좋아요\n내 말로 기억을\n적어 보세요'),
 dict(duration=8,title='3 · 조금 더 자란 나에게 편지를',sub='키워드가 첫 문장을 도와줘요',image='2026-12-07-writing-after.jpg',crop=(390,420,890,1230),body='올해 발견한 나\n\n내년의 나에게\n전하고 싶은 말\n\n직접 이어 쓰기'),
 dict(duration=7,title='4 · 여덟 쪽의 앨범으로 간직해요',sub='표지 + 여섯 개의 기억 + 나에게 쓰는 편지',image='2026-12-06-initial-contact-sheet.png',body='PDF 내려받기\n작업 파일로 보관\n\n학생 코드를 쓰면\n선생님께 제출'),
 dict(duration=7,title='사진은 기억이 되고, 기억은 내 이야기가 돼요',sub='초등 고학년을 위한 한 해 회고 앨범',body='올해의 나 · 여섯 장의 기억\n\n지금 예시 앨범으로 만나 보세요\ngithub.com/hsyang2868-stack/year-in-six',size=48),
]

def music(path, duration):
    # Original quiet four-note motif synthesized by this code; no borrowed recording.
    rate=22050
    buf=array('h')
    notes=[261.63,329.63,392,329.63,293.66,349.23,440,349.23]
    for i in range(duration*rate):
        t=i/rate
        beat=t%0.75
        freq=notes[int(t/0.75)%len(notes)]
        envelope=math.sin(math.pi*min(beat/.08,1)/2)*math.exp(-beat*3)
        fade=min(1,t/2,(duration-t)/3)
        value=(math.sin(2*math.pi*freq*t)+.2*math.sin(4*math.pi*freq*t))*.035*envelope*fade
        buf.append(int(32767*value))
    if sys.byteorder!='little': buf.byteswap()
    with wave.open(str(path),'wb') as f:
        f.setparams((1,2,rate,0,'NONE','not compressed'))
        f.writeframes(buf.tobytes())

def run(args):
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-loglevel','error','-y']+args,check=True)

def render(name, scenes, label):
    folder=BUILD/name
    folder.mkdir(exist_ok=True)
    elapsed=0
    timeline=[]
    for i,s in enumerate(scenes,1):
        png=folder/f'{i:02d}.png'
        make_scene(s,label,i,len(scenes)).save(png)
        segment=folder/f'{i:02d}.mp4'
        # Gentle zoom, short fade-in, all text safely inside the frame.
        run(['-loop','1','-i',str(png),'-vf',f"zoompan=z='min(zoom+0.000018,1.012)':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s={W}x{H}:fps={FPS},fade=t=in:st=0:d=0.3",'-t',str(s['duration']),'-c:v','libx264','-preset','veryfast','-crf','23','-pix_fmt','yuv420p',str(segment)])
        timeline.append(dict(start=elapsed,end=elapsed+s['duration'],**s))
        elapsed+=s['duration']
        print(f'{name}: scene {i}/{len(scenes)}',flush=True)
    concat=folder/'concat.txt'
    concat.write_text('\n'.join(f"file '{i:02d}.mp4'" for i in range(1,len(scenes)+1)),encoding='utf-8')
    wav=folder/'music.wav'
    music(wav,elapsed)
    target=OUT/f'{name}.mp4'
    run(['-f','concat','-safe','0','-i',str(concat),'-i',str(wav),'-c:v','copy','-c:a','aac','-b:a','128k','-t',str(elapsed),'-movflags','+faststart',str(target)])
    (OUT/f'{name}-timeline.json').write_text(json.dumps(timeline,ensure_ascii=False,indent=2),encoding='utf-8')
    return dict(file=target.name,duration=elapsed,width=W,height=H,fps=FPS,scenes=len(scenes))

if __name__=='__main__':
    selected=sys.argv[1:]
    results=[]
    for name,scenes,label in [('process',PROCESS,'개발 과정 · 실제 개선 기록'),('trailer',TRAILER,'올해의 나 · 서비스 소개')]:
        if not selected or name in selected:
            results.append(render(name,scenes,label))
    (OUT/'render-report.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps(results,ensure_ascii=False),flush=True)
