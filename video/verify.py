"""Decode both complete exports and extract every scene midpoint for visual QA."""
import json
import re
import subprocess
from render import BUILD, OUT, Image, ImageDraw, font, imageio_ffmpeg

reports=[]
for name, lower, upper in [('process',120,180),('trailer',30,60)]:
    path=OUT/f'{name}.mp4'
    exe=imageio_ffmpeg.get_ffmpeg_exe()
    probe=subprocess.run([exe,'-hide_banner','-i',str(path)],capture_output=True,text=True,encoding='utf-8',errors='replace').stderr
    match=re.search(r'Duration: (\d+):(\d+):([\d.]+)',probe)
    assert match, probe
    duration=int(match[1])*3600+int(match[2])*60+float(match[3])
    assert lower<=duration<=upper, duration
    assert '1920x1080' in probe and '24 fps' in probe and 'Audio: aac' in probe, probe
    decoded=subprocess.run([exe,'-v','error','-i',str(path),'-f','null','-'],capture_output=True,text=True,encoding='utf-8',errors='replace')
    assert decoded.returncode==0 and not decoded.stderr.strip(), decoded.stderr
    timeline=json.loads((OUT/f'{name}-timeline.json').read_text(encoding='utf-8'))
    sheet=Image.new('RGB',(1440,310*((len(timeline)+2)//3)),'#f6f5ef')
    d=ImageDraw.Draw(sheet)
    for i,s in enumerate(timeline):
        target=BUILD/f'{name}-qa-{i+1:02d}.png'
        subprocess.run([exe,'-v','error','-y','-ss',str((s['start']+s['end'])/2),'-i',str(path),'-frames:v','1',str(target)],check=True)
        with Image.open(target) as frame:
            sheet.paste(frame.resize((480,270)),((i%3)*480,(i//3)*310))
        d.text(((i%3)*480+10,(i//3)*310+275),f"{i+1:02d} · {s['start']}–{s['end']} s",font=font(22),fill='#214d42')
    sheet.save(OUT/f'{name}-contact-sheet.jpg',quality=92)
    reports.append(dict(file=path.name,duration_seconds=duration,resolution='1920x1080',fps=24,audio='AAC',full_decode='passed',sampled_scenes=len(timeline),size_bytes=path.stat().st_size))
(OUT/'validation.json').write_text(json.dumps(reports,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(reports,ensure_ascii=False,indent=2))
