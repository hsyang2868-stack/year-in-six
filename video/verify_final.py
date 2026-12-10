"""Verify final encodes, audio timing, sampled scenes and preservation of drafts."""
import hashlib
import json
import re
import subprocess
from render import HERE, ROOT, Image, ImageDraw, font, imageio_ffmpeg

OUT=HERE/'output/review-final'
BUILD=HERE/'build/final'
ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
story=json.loads((HERE/'final/scenes.json').read_text(encoding='utf-8'))
reports=[]
for kind,expected in [('process',168),('trailer',45)]:
    video=OUT/f'{kind}-final.mp4'
    probe=subprocess.run([ffmpeg,'-hide_banner','-i',str(video)],capture_output=True,text=True,encoding='utf-8',errors='replace').stderr
    match=re.search(r'Duration: (\d+):(\d+):([\d.]+)',probe)
    assert match,probe
    duration=int(match[1])*3600+int(match[2])*60+float(match[3])
    assert abs(duration-expected)<.1,duration
    assert '1920x1080' in probe and '24 fps' in probe and 'Audio: aac' in probe,probe
    decoded=subprocess.run([ffmpeg,'-v','error','-i',str(video),'-f','null','-'],capture_output=True,text=True,encoding='utf-8',errors='replace')
    assert decoded.returncode==0 and not decoded.stderr.strip(),decoded.stderr
    volume=subprocess.run([ffmpeg,'-hide_banner','-nostats','-i',str(video),'-vn','-af','volumedetect','-f','null','-'],capture_output=True,text=True,encoding='utf-8',errors='replace').stderr
    peak=float(re.search(r'max_volume: ([-\d.]+) dB',volume)[1])
    mean=float(re.search(r'mean_volume: ([-\d.]+) dB',volume)[1])
    assert -35<mean<-10,(kind,mean)
    assert peak<-.1,(kind,peak)
    scenes=story[kind]
    sheet=Image.new('RGB',(1440,310*((len(scenes)+2)//3)),'#f6f5ef')
    draw=ImageDraw.Draw(sheet)
    for i,scene in enumerate(scenes):
        for subtitle in scene['subtitles']:
            assert 0<=subtitle['start']<subtitle['end']<scene['duration']
        frame=OUT/f'{kind}-encoded-scene-{i+1:02d}.jpg'
        moment=scene['start']+min(2.5,scene['duration']/2)
        subprocess.run([ffmpeg,'-v','error','-y','-ss',str(moment),'-i',str(video),'-frames:v','1','-q:v','2',str(frame)],check=True)
        with Image.open(frame) as image:
            sheet.paste(image.resize((480,270)),((i%3)*480,(i//3)*310))
        draw.text(((i%3)*480+10,(i//3)*310+275),f"{i+1:02d} · {scene['start']}–{scene['start']+scene['duration']} s",font=font(22),fill='#214d42')
    sheet.save(OUT/f'{kind}-contact-sheet.jpg',quality=93)
    reports.append({'file':video.name,'seconds':duration,'width':1920,'height':1080,'fps':24,'audio':'AAC Korean synthetic narration + original synthesized music','full_decode':'passed','subtitles':'burned in and external Korean SRT','mean_volume_db':mean,'peak_volume_db':peak,'sampled_scenes':len(scenes),'sha256':hashlib.sha256(video.read_bytes()).hexdigest(),'size_bytes':video.stat().st_size})

preserved=[]
for relative in ['video/output/process.mp4','video/output/trailer.mp4','video/output/remotion/process-remotion.mp4','video/output/remotion/trailer-remotion.mp4','video/output/final/process-final.mp4','video/output/final/trailer-final.mp4']:
    original=subprocess.run(['git','show',f'HEAD:{relative}'],cwd=ROOT,capture_output=True,check=True).stdout
    current=(ROOT/relative).read_bytes()
    assert original==current,f'Existing draft changed: {relative}'
    preserved.append({'file':relative,'unchanged':True,'sha256':hashlib.sha256(current).hexdigest()})
result={'final_videos':reports,'preserved_drafts':preserved,'visual_review':'See contact sheets and individual encoded scene frames; manual inspection recorded in WORKLOG.md','actual_school_students_in_video':False}
(OUT/'validation.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(result,ensure_ascii=False,indent=2))
