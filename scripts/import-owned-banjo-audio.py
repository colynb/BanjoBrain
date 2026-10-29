"""Import user-owned natural notes and derive missing pitches. Requires ffmpeg."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1])
base = root / 'apps/mobile/assets/audio/banjo'
names = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
flats = {'C#':'Db','D#':'Eb','F#':'Gb','G#':'Ab','A#':'Bb'}
def label(midi):
    return names[midi % 12] + str(midi // 12 - 1)
def filename(midi):
    return flats.get(names[midi % 12], names[midi % 12]) + str(midi // 12 - 1) + '.mp3'
originals = {m: source / filename(m) for m in range(48,84) if '#' not in label(m)}
for path in originals.values():
    if not path.is_file():
        raise FileNotFoundError(path)
samples = []
for midi in range(48,85):
    origin = midi if midi in originals else min(originals, key=lambda m: (abs(m-midi),m))
    path = base / filename(midi)
    shift = midi - origin
    if shift == 0:
        shutil.copyfile(originals[origin], path)
    else:
        subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(originals[origin]),'-af',f'aresample=48000,asetrate={48000*2**(shift/12)},aresample=48000','-c:a','libmp3lame','-q:a','2',str(path)],check=True)
    raw = path.read_bytes()
    samples.append(dict(note=label(midi),file=path.name,source=originals[origin].name,semitones=shift,sourceSha256=hashlib.sha256(originals[origin].read_bytes()).hexdigest(),sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw)))
(base/'manifest.json').write_text(json.dumps(dict(provenance='User-owned recordings supplied 2026-10-29; natural notes copied unchanged, other pitches derived with ffmpeg.',samples=samples),indent=2)+'\n')
(root/'apps/mobile/src/banjo-samples.ts').write_text('// User-owned recordings; derived pitches documented in assets/audio/banjo/manifest.json.\nexport const banjoSamples:Record<string,number>={\n'+''.join(f"  '{s['note']}':require('../assets/audio/banjo/{s['file']}'),\n" for s in samples)+'};\n')
