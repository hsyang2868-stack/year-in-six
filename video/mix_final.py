"""Fit offline speech to the storyboard and create exactly timed subtitles."""
import json
import subprocess
import wave
from render import HERE, imageio_ffmpeg

FINAL=HERE/'final'
BUILD=HERE/'build/final'
ASSETS=FINAL/'public/assets'
OUT=HERE/'output/review-final'
data=json.loads((FINAL/'storyboard.json').read_text(encoding='utf-8'))
ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
report=[]

def duration(path):
    with wave.open(str(path),'rb') as f:
        return f.getnframes()/f.getframerate()

def timestamp(seconds):
    ms=round(seconds*1000)
    return f'{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d},{ms%1000:03d}'

for kind, scenes in data.items():
    subs=[]
    for i,scene in enumerate(scenes):
        raw=[BUILD/f'{kind}-{i+1:02d}-{j}-raw.wav' for j in range(len(scene['narration']))]
        raw_duration=sum(duration(p) for p in raw)
        available=scene['duration']-1.5-.24*(len(raw)-1)
        tempo=max(1,raw_duration/available)
        if tempo>1.35:
            raise ValueError(f'{kind} scene {i+1}: speech too long ({raw_duration:.1f}s in {available:.1f}s), shorten the script')
        offset=.6
        buffers=[]
        scene['subtitles']=[]
        for j,(source,text) in enumerate(zip(raw,scene['narration'])):
            target=BUILD/f'{kind}-{i+1:02d}-{j}-normal.wav'
            subprocess.run([ffmpeg,'-v','error','-y','-i',str(source),'-af',f'atempo={tempo:.6f},loudnorm=I=-18:TP=-2:LRA=8','-ar','48000','-ac','1',str(target)],check=True)
            length=duration(target)
            with wave.open(str(target),'rb') as f:
                assert f.getsampwidth()==2 and f.getnchannels()==1 and f.getframerate()==48000
                buffers.append(f.readframes(f.getnframes()))
            scene['subtitles'].append({'start':offset,'end':offset+length,'text':text})
            subs.append({'start':scene['start']+offset,'end':scene['start']+offset+length,'text':text})
            offset+=length+.24
        with wave.open(str(ASSETS/scene['voice']),'wb') as f:
            f.setparams((1,2,48000,0,'NONE','not compressed'))
            f.writeframes(bytes(round(.6*48000)*2))
            for j,buffer in enumerate(buffers):
                if j:
                    f.writeframes(bytes(round(.24*48000)*2))
                f.writeframes(buffer)
        assert duration(ASSETS/scene['voice'])<scene['duration']-.5
        report.append({'kind':kind,'scene':i+1,'raw_seconds':round(raw_duration,3),'tempo':round(tempo,4),'voice_seconds':round(duration(ASSETS/scene['voice']),3),'slot_seconds':scene['duration']})
    srt='\n\n'.join(f"{i+1}\n{timestamp(s['start'])} --> {timestamp(s['end'])}\n{s['text']}" for i,s in enumerate(subs))+'\n'
    (OUT/f'{kind}-final.ko.srt').write_text(srt,encoding='utf-8')
(FINAL/'scenes.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
(OUT/'narration-timing.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(report,ensure_ascii=False,indent=2))
