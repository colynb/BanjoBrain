#!/usr/bin/env python3
"""Prepare user-supplied count-in locally; original recording stays unchanged."""
from pathlib import Path
import hashlib, json, subprocess
ROOT=Path(__file__).resolve().parents[1]
out=ROOT/'apps/mobile/assets/audio/metronome'
source=out/'source-count-in.mp3'
# Boundaries follow four speech islands detected at -38 dB, with consonant/tail margins.
regions=[(.100,.580),(1.525,1.970),(2.755,3.305),(4.045,4.525)]
entries=[]
for number,(start,end) in enumerate(regions,1):
    for suffix,rate in [('',1),('-fast',1.85)]:
        path=out/f'count-{number}{suffix}.wav'
        filters=f'atrim=start={start}:end={end},asetpts=PTS-STARTPTS,atempo={rate},afade=t=in:d=0.004,areverse,afade=t=in:d=0.008,areverse'
        subprocess.run(['ffmpeg','-y','-v','error','-i',str(source),'-af',filters,'-ar','22050','-ac','1','-c:a','pcm_s16le',str(path)],check=True)
        entries.append({'file':path.name,'word':str(number),'sourceStart':start,'sourceEnd':end,'tempoFactor':rate,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
(out/'manifest.json').write_text(json.dumps({'source':'User-supplied ElevenLabs recording','voice':'Megan - Warm & Trusted Training','sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'sampleRate':22050,'channels':1,'files':entries},indent=2)+'\n')
print('Prepared four isolated counts and four faster, pitch-preserved variants.')
