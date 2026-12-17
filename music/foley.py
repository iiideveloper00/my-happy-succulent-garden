"""Original textures. All noise, pulses and envelopes are generated locally."""
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import butter,sosfilt
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'out'
OUT.mkdir(exist_ok=True)
fs=32000
r=np.random.default_rng(927)
def noise(n,lo,hi):
    s=sosfilt(butter(2,[lo,hi],fs=fs,btype='bandpass',output='sos'),r.standard_normal(n))
    return s/np.std(s)
def save(name,y,rms=.057,loop=False):
    if loop:
        k=fs
        w=np.sin(np.linspace(0,np.pi/2,k))[:,None]
        a=y[k:].copy()
        a[-k:]=a[-k:]*np.sqrt(1-w**2)+y[:k]*w
        y=a
    else:
        for a in (y,y[::-1]):
            k=min(120,len(y)//6)
            a[:k]*=np.sin(np.linspace(0,np.pi/2,k))[:,None]**2
    y*=min(.7/np.max(abs(y)),rms/np.std(y))
    sf.write(OUT/(name+'.wav'),y,fs)
    print(name, np.round([np.max(abs(y)),np.std(y),np.max(abs(y[0]-y[-1]))],4))
def add(y,x,offset,pan=None):
    p=pan if pan is not None else r.uniform(.03,.97)
    k=round(offset*fs)
    if k>=len(y): return
    l=min(len(x),len(y)-k)
    y[k:k+l]+=x[:l,None]*np.sqrt([1-p,p])
def drip(length,freq,drop):
    t=np.arange(int(fs*length))/fs
    a=(1-np.exp(-t*1400))*np.exp(-t*6/length)
    x=np.sin(2*np.pi*freq*(t+drop*t*t/length))
    return a*(.72*x+.28*noise(len(t),freq*.6,freq*1.4))
def leaves(length=.09,band=3000):
    t=np.arange(int(length*fs))/fs
    return np.sin(np.pi*t/length)**1.8*noise(len(t),band*.42,band)
# Soft distant rainfall, close irregular patter on the canopy, and occasional drops in cups.
length=13
y=np.zeros((fs*length,2))
t=np.arange(len(y))/fs
for i in range(2):
    y[:,i]=(noise(len(y),190,1630)*.64+noise(len(y),880,6320)*.58+noise(len(y),84,293)*.31)*(.79+.08*np.cos(2.5*t)+.05*np.sin(.9*t))
for n in range(2110):
    d=r.uniform(.003,.026)
    f=r.uniform(1260,7100)
    a=r.uniform(.24,1.15)
    add(y,(leaves(d,f)+.36*drip(d,f*.68,-.07))*a,r.uniform(0,length))
for n in range(45):
    add(y,drip(r.uniform(.042,.124),r.uniform(616,1740),r.uniform(.05,.38))*r.uniform(1.08,2.28),r.uniform(0,length))
save('rain',y,.047,True)
# Wind is a second loop mixed only during a storm, without thunder or alarms.
y=np.zeros((11*fs,2))
t=np.arange(len(y))/fs
for i in range(2):
    y[:,i]=(noise(len(y),68,348)*.75+noise(len(y),240,1050)*.21)*(.42+.283*np.sin(t*2.2+i*.4)+.22*np.cos(t*.75))
save('wind',y,.05,True)
# Short, gently varied actions. Water streams, glazed pots, foliage and scissors have separate envelopes.
for kind,dur in [('water',.91),('pluck',.32),('snip',.28),('settle',.39),('weed',.39)]:
    y=np.zeros((int(dur*fs),2))
    if kind=='water':
        add(y,.57*leaves(.65,3720),.05,.5)
        for _ in range(128):
            at=r.uniform(.01,.66)
            add(y,drip(r.uniform(.016,.075),r.uniform(530,2050),r.uniform(.06,.71))*r.uniform(.24,.95),at,.35+at*.35)
        add(y,.61*drip(.11,673,.45),.709,.62)
    if kind in ['pluck','weed']:
        for n in range(7): add(y,leaves(r.uniform(.022,.115),r.uniform(1580,4150))*.37,n*.017)
        add(y,drip(.118,338 if kind=='weed' else 544,.65)*1.9,.125,.5)
        if kind=='weed':
            for i in range(12):add(y,.24*leaves(.035,2540),r.uniform(.175,.34))
    if kind=='snip':
        add(y,.52*leaves(.108,4750),0)
        add(y,leaves(.046,6170),.097)
        add(y,drip(.065,2230,-.08),.108)
        add(y,drip(.10,637,-.11),.109)
    if kind=='settle':
        add(y,1.45*drip(.177,218,-.024),.017,.49)
        add(y,.6*drip(.235,804,-.005),.014,.56)
        add(y,.32*leaves(.128,1670),.043,.51)
        add(y,.33*drip(.119,234,-.015),.111)
    save(kind,y,.057)
