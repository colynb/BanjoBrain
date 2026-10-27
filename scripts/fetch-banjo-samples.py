"""Restore only pinned/hashed audio files from the checked-in manifest.
No repository code is downloaded or executed. Requires curl.
"""
import hashlib
import json
import subprocess
from pathlib import Path
base=Path(__file__).resolve().parents[1]/'apps/mobile/assets/audio/banjo'
manifest=json.loads((base/'manifest.json').read_text())
for sample in manifest['samples']:
    path=base/sample['file']
    if path.exists() and hashlib.sha256(path.read_bytes()).hexdigest()==sample['sha256']: continue
    temporary=path.with_suffix('.download')
    try:
        subprocess.run(['curl','-fsSL',sample['source'],'-o',str(temporary)],check=True)
        assert hashlib.sha256(temporary.read_bytes()).hexdigest()==sample['sha256'],f'Unexpected bytes: {sample["file"]}'
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)
print('Pinned banjo samples are present and verified.')
