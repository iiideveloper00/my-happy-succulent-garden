"""WebAudio MP3 assets. Embed only compressed clips and cue labels, no model."""
from pathlib import Path
import json,subprocess,base64,soundfile as sf,hashlib
ROOT=Path(__file__).resolve().parent
out=ROOT/'out'
prompts=json.loads((ROOT/'cues.json').read_text(encoding='utf8'))
clips={}
info={}
for name in ['porch','rain','wind','water','weed','settle','snip','pluck','unfurl']+['voice-'+k for k in prompts]:
    src=out/(name+'.wav')
    target=out/(name+'.mp3')
    hz,chan,br=('32000','2','96k') if name=='porch' else ('32000','2','80k') if name in ['rain','wind'] else ('24000','1','56k')
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(src),'-map_metadata','-1','-codec:a','libmp3lame','-ar',hz,'-ac',chan,'-b:a',br,str(target)],check=True)
    audio=target.read_bytes()
    seconds=sf.info(src).duration
    clips[name]=[seconds,base64.b64encode(audio).decode()]
    info[name]={'seconds':round(seconds,3),'bytes':len(audio),'sha256':hashlib.sha256(audio).hexdigest()}
(out/'sounds.json').write_text(json.dumps({'clips':clips,'prompts':prompts},separators=(',',':'),ensure_ascii=False),encoding='utf8')
(out/'clips.json').write_text(json.dumps(info,indent=1),encoding='utf8')
print('clips',len(clips),'bytes',sum(v['bytes'] for v in info.values()))
