"""Verify bundled files and estimate each actual sample's fundamental pitch.
Requires ffmpeg. Uses only Python stdlib; never executes code from the source repo.
"""
import array
import hashlib
import json
import math
import subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/'apps/mobile/assets/audio/banjo'
manifest=json.loads((BASE/'manifest.json').read_text())
names=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
for sample in manifest['samples']:
    path=BASE/sample['file']; raw=path.read_bytes()
    assert hashlib.sha256(raw).hexdigest()==sample['sha256'],f'Changed sample: {path.name}'
    decoded=subprocess.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-i',str(path),'-ss','0.08','-t','0.3','-ac','1','-ar','8000','-f','f32le','pipe:1'],check=True,capture_output=True).stdout
    signal=array.array('f');signal.frombytes(decoded)
    assert len(signal)>2000, f'Short sample: {path.name}'
    mean=sum(signal)/len(signal); x=[value-mean for value in signal]
    assert sum(v*v for v in x)/len(x)>1e-7, f'Silent sample: {path.name}'
    size=len(x)-110
    correlations={}
    for lag in range(9,111):
        a=x[:size];b=x[lag:lag+size]
        energy=math.sqrt(sum(v*v for v in a)*sum(v*v for v in b))
        correlations[lag]=sum(i*j for i,j in zip(a,b))/energy
    peaks=[lag for lag in range(10,110) if correlations[lag]>correlations[lag-1] and correlations[lag]>=correlations[lag+1]]
    highest=max(correlations[p] for p in peaks)
    # Prefer the first strong period; later multiples can correlate slightly
    # better on a plucked decay and otherwise produce octave-down estimates.
    lag=next(p for p in peaks if correlations[p]>=max(.8, highest*.9))
    left,center,right=correlations[lag-1],correlations[lag],correlations[lag+1]
    lag+=0.5*(left-right)/(left-2*center+right)
    frequency=8000/lag
    label=sample['note'];midi=(int(label[-1])+1)*12+names.index(label[:-1])
    expected=440*2**((midi-69)/12)
    cents=1200*math.log2(frequency/expected)
    assert abs(cents)<45,f'Unexpected sample pitch: {label} measured {frequency:.2f}Hz ({cents:.1f} cents)'
    print(f'PASS: {label:3s} {frequency:7.2f} Hz ({cents:+.1f} cents), source hash unchanged')
print('All ten MP3s decode and match their intended pitches within the measurement tolerance.')
