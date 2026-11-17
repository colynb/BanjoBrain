#!/usr/bin/env python3
"""Turn the downloaded Seagull acoustic guitar samples into the app's guitar note set (TEST ONLY).

Usage:
  python3 -I scripts/import-guitar-test-samples.py [guitar-pro/samples/acoustic-seagull]

Takes the medium-loudness note (nNN-mf) for each MIDI note 40-84 (E2-C6), converts it with ffmpeg to the same
format as the banjo samples (MP3, 44.1 kHz, about 128 kbps), peaks each one at -4 dB like the banjo set, and trims it
to 3 seconds with a short fade. Writes apps/mobile/assets/audio/guitar/ (flat-named files, like the banjo set), its
manifest.json, and apps/mobile/src/guitar-samples.ts.

The source is GPL-3.0 (FlameStudios via Guitoro), so these are placeholders for testing. They are to be replaced by
the partner's own recordings before release; re-running this script is not needed for that, just replace the files.
"""
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else REPO / 'guitar-pro/samples/acoustic-seagull'
OUT = REPO / 'apps/mobile/assets/audio/guitar'
MAP = REPO / 'apps/mobile/src/guitar-samples.ts'
SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
PEAK_DB, LENGTH, FADE = -4.0, 3.0, 0.3


def peak_db(path):
    err = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(path), '-af', 'volumedetect', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    return float(re.search(r'max_volume: (-?[\d.]+) dB', err).group(1))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    samples = []
    for midi in range(40, 85):
        found = sorted(SRC.glob(f'n{midi}-mf.*.ogg'))
        if not found:
            raise SystemExit(f'Missing n{midi}-mf in {SRC}')
        src = found[0]
        name = f'{FLATS[midi % 12]}{midi // 12 - 1}'
        dst = OUT / f'{name}.mp3'
        gain = PEAK_DB - peak_db(src)
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(src), '-t', str(LENGTH),
                        '-af', f'volume={gain:.2f}dB,afade=t=out:st={LENGTH - FADE}:d={FADE}',
                        '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '128k', str(dst)], check=True)
        data = dst.read_bytes()
        samples.append({'note': f'{SHARPS[midi % 12]}{midi // 12 - 1}', 'midi': midi, 'file': dst.name, 'source': src.name,
                        'sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data)})
    (OUT / 'manifest.json').write_text(json.dumps({
        'provenance': 'TEST ONLY, not for release. FS Seagull Steel String Acoustic Guitar (FlameStudios, 2008, Gary Campion), '
                      'GPL-3.0-or-later, downloaded from guitoro.com 2026-11-16 (medium-loudness layer). To be replaced by '
                      'owned recordings before release. Made by scripts/import-guitar-test-samples.py.',
        'samples': samples}, indent=2) + '\n')
    lines = [f"  '{s['note']}':require('../assets/audio/guitar/{s['file']}')," for s in samples]
    MAP.write_text('// TEST ONLY: placeholder guitar notes (GPL-3.0, see assets/audio/guitar/manifest.json); replace before release.\n'
                   'export const guitarSamples:Record<string,number>={\n' + '\n'.join(lines) + '\n};\n')
    print(f'{len(samples)} guitar notes written to {OUT}')


if __name__ == '__main__':
    main()
