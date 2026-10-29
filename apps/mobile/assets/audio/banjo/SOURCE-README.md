# Banjo recordings

User supplied 21 owned MP3s on 2026-10-29, natural notes C3–B5. Originals are copied byte-for-byte. Missing accidentals and C6 are derived by shifting the nearest natural note one semitone with ffmpeg (resampling changes duration as well as pitch). No FluidR3 banjo recordings remain in the active set. Piano samples retain their separate attribution.

Reproduce: `python3 scripts/import-owned-banjo-audio.py /path/to/NOTES`

Verify: `python3 scripts/verify-banjo-audio.py`. Manifest records source hashes, derivations and output hashes.
