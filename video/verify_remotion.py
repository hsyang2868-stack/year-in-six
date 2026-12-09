"""Validate real Remotion MP4s and prove the original MP4s are unchanged."""
import hashlib
import json
import re
import subprocess
from render import HERE, OUT, BUILD, Image, ImageDraw, font, imageio_ffmpeg

folder=OUT/'remotion'
reports=[]
for name,expected in [('process',150),('trailer',45)]:
    path=folder/f'{name}-remotion.mp4'
    exe=imageio_ffmpeg.get_ffmpeg_exe()
    probe=subprocess.run([exe,'-hide_banner','-i',str(path)],capture_output=True,text=True,encoding='utf-8',errors='replace').stderr
    match=re.search(r'Duration: (\d+):(\d+):([\d.]+)',probe)
    assert match,probe
    duration=int(match[1])*3600+int(match[2])*60+float(match[3])
    assert abs(duration-expected)<.1,duration
    assert '1920x1080' in probe and '24 fps' in probe and 'Audio: aac' in probe,probe
    decoded=subprocess.run([exe,'-v','error','-i',str(path),'-f','null','-'],capture_output=True,text=True,encoding='utf-8',errors='replace')
    assert decoded.returncode==0 and not decoded.stderr.strip(),decoded.stderr
    timeline=json.loads((folder/f'{name}-timeline.json').read_text(encoding='utf-8'))
    sheet=Image.new('RGB',(1440,310*((len(timeline)+2)//3)),'#f6f5ef')
    d=ImageDraw.Draw(sheet)
    for i,s in enumerate(timeline):
        frame=BUILD/f'remotion-{name}-{i:02d}.png'
        subprocess.run([exe,'-v','error','-y','-ss',str(s['start']+s['duration']/2),'-i',str(path),'-frames:v','1',str(frame)],check=True)
        with Image.open(frame) as im:
            sheet.paste(im.resize((480,270)),((i%3)*480,(i//3)*310))
        d.text(((i%3)*480+10,(i//3)*310+275),f"{i+1:02d} · {s['start']}–{s['start']+s['duration']} s",font=font(22),fill='#214d42')
    sheet.save(folder/f'{name}-contact-sheet.jpg',quality=92)
    original=OUT/f'{name}.mp4'
    committed=subprocess.run(['git','show',f'HEAD:video/output/{name}.mp4'],cwd=HERE.parent,capture_output=True,check=True).stdout
    assert original.read_bytes()==committed,f'Original {name} MP4 changed'
    reports.append(dict(file=path.name,duration_seconds=duration,width=1920,height=1080,fps=24,audio='AAC',full_decode='passed',sampled_scenes=len(timeline),size_bytes=path.stat().st_size,original_mp4_unchanged=True,original_sha256=hashlib.sha256(committed).hexdigest(),remotion_sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
(folder/'validation.json').write_text(json.dumps(reports,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(reports,ensure_ascii=False,indent=2))
