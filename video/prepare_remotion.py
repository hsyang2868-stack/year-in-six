"""Reuse the original script and real screenshots without touching old exports."""
import json
import shutil
from render import HERE, ROOT, SHOTS, PROCESS, TRAILER, Image, music

assets=HERE/'public'/'assets'
assets.mkdir(parents=True,exist_ok=True)
shutil.copy2(ROOT/'public/assets/NotoSansKR.ttf',assets/'NotoSansKR.ttf')
shutil.copy2(ROOT/'public/assets/OFL.txt',assets/'OFL.txt')

def prepare(name,source):
    scenes=[]
    start=0
    for i,original in enumerate(source):
        s=dict(original)
        if name=='trailer' and i==0:
            s.update(title='초등 고학년을 위한\n사진 여섯 장의 회고 앨범',sub='올해의 나 · 여섯 장의 기억',body='사진을 고르고\n내 말로 돌아보면\n\n한 해의 성장이\n8쪽 PDF로 남아요')
        if name=='trailer' and i==len(source)-1:
            s.update(title='나의 사진으로, 나의 이야기를',sub='올해의 나 · 여섯 장의 기억',body='사진 6장 + 마음 + 이야기\n나만의 8쪽 PDF 앨범\n\n예시 앨범으로 시작해 보세요\ngithub.com/hsyang2868-stack/year-in-six',size=45)
        if 'pair' in s:
            pair=[]
            for j,(filename,crop) in enumerate(s['pair']):
                target=f'{name}-{i+1:02d}-{j}.png'
                with Image.open(SHOTS/filename) as im:
                    im.crop(crop).convert('RGB').save(assets/target)
                pair.append(dict(asset=target,source=filename,crop=crop))
            s['pair']=pair
        elif 'image' in s:
            target=f'{name}-{i+1:02d}.png'
            with Image.open(SHOTS/s['image']) as im:
                if s.get('crop'): im=im.crop(s['crop'])
                im.convert('RGB').save(assets/target)
            s['asset']=target
        s['start']=start
        start+=s['duration']
        scenes.append(s)
    assert start== (150 if name=='process' else 45)
    music(assets/f'{name}-music.wav',start)
    return scenes

data={name:prepare(name,source) for name,source in [('process',PROCESS),('trailer',TRAILER)]}
(HERE/'remotion'/'scenes.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
print('Prepared 150s process and 45s trailer assets; old MP4s untouched.')
