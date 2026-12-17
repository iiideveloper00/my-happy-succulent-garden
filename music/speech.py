from pathlib import Path
import os,sys,json,numpy as np,soundfile as sf,opencc
from scipy import signal
ROOT=Path(__file__).resolve().parent
VOICES=ROOT.parent/'qa/voice-tools'
OUT=ROOT/'out'
OUT.mkdir(exist_ok=True)
sys.path.insert(0,str(VOICES))
import sherpa_onnx as lib
os.chdir(VOICES/'kokoro-multi-lang-v1_1')
kok=lib.OfflineTtsKokoroModelConfig(model='model.onnx',voices='voices.bin',tokens='tokens.txt',data_dir='espeak-ng-data',lexicon='lexicon-zh.txt',lang='zh')
model=lib.OfflineTts(lib.OfflineTtsConfig(model=lib.OfflineTtsModelConfig(kokoro=kok,num_threads=3,provider="cpu")))
conv=opencc.OpenCC('t2s')
def say(line,sid):
    audio=model.generate(conv.convert(line),sid=sid,speed=1.015)
    fs=audio.sample_rate
    x=np.asarray(audio.samples,dtype=float)
    x=signal.sosfilt(signal.butter(2,86,btype="highpass",fs=fs,output="sos"),x)
    hot=np.flatnonzero(abs(x)>.007)
    x=x[max(0,hot[0]-int(fs*.064)):hot[-1]+int(fs*.14)]
    x*=min(.65/np.max(abs(x)),.11/np.sqrt(np.mean(x*x)+1e-9))
    for a in (x,x[::-1]):
        a[:320]*=np.linspace(0,1,320)**1.6
    return np.pad(x,(720,1200)),fs
if len(sys.argv)>1 and sys.argv[1]=='test':
    takes=[]
    for sid in [3,5,8,14,28,40,48,58,68]:
        x,fs=say('挑一片完整的葉子。',sid)
        print(sid,len(x)/fs)
        takes.extend([x,np.zeros(int(fs*.25))])
    sf.write(OUT/'casting.wav',np.concatenate(takes),fs)
    sys.exit()

cues=json.loads((ROOT/'cues.json').read_text(encoding='utf8'))
audit=[]
for k,v in cues.items():
    if len(sys.argv)>1 and k not in sys.argv[1:] and (OUT/('voice-'+k+'.wav')).exists():
        x,fs=sf.read(OUT/('voice-'+k+'.wav'))
    else:
        x,fs=say(v,14)
    print(k, round(len(x)/fs,2))
    sf.write(OUT/('voice-'+k+'.wav'),x,fs)
    audit.extend([x,np.zeros(int(fs*.23))])
sf.write(OUT/'prompts.wav',np.concatenate(audit),fs)
