# Starter curriculum v1 — content approval packet

Status: **accepted by the user with the nut/barre clarification; bundled in the development app; production-device QA pending**. Prepared 2026-10-26.

Open [the illustrated review](starter-review.html) for the complete teaching text, physical fretboard diagrams, practice tasks, nine multiple-choice questions and explanations. The canonical draft is `starter-v1.draft.json`; regenerate/check with `python3 scripts/review-starter-curriculum.py`.

## Proposed boundary

Three micro-lessons, approximately five minutes combined on repeat use. Standard five-string banjo in open G, no capo/spikes. Fret/voicing lists explicitly use string order 5 → 1. Diagrams use tab-style visual order: string 1 at the top, string 5 at the bottom. Open pitches: g4, D3, G3, B3, D4 (scientific pitch notation). The lowercase g convention highlights the short high string. These are not guitar diagrams or six-string shapes.

1. **Find the chord inside open G:** read D–G–B–D on the long strings, identify G major and locate G on string 3.
2. **Move one shape to C and D:** barre the four long strings at fret 5 for C and fret 7 for D; identify the third-string root and two-fret movement.
3. **Put G, C and D to work:** connect I–IV–V in G major to G → C → D → G; understand why this workout omits the open fifth string.

Every lesson has one ungraded physical practice task and three graded knowledge questions with immediate explanations. Completion records count quiz answers only, not playing quality. Repeating remains available; no claim of mastery from one completion. D is a major triad here, **not D7**. Minor chords, F/D shape families, seventh chords, other tunings and capoing are outside this first set.

## Independently calculated voicings

Numbers below are physical fret numbers on the four long strings. `x` means do not play, not a fretted note. Every workout omits the short fifth string so the shape movement is unambiguous.

| Chord | Strings 5–1 | Sounding pitches, strings 4–1 | Chord tones | Bass / inversion |
|---|---|---|---|---|
| G major | x–0–0–0–0 | D3–G3–B3–D4 | G–B–D | D / second inversion |
| C major | x–5–5–5–5 | G3–C4–E4–G4 | C–E–G | G / second inversion |
| D major | x–7–7–7–7 | A3–D4–F#4–A4 | D–F#–A | A / second inversion |

The major chord formula is root + 4 + 7 semitones; each full-length-string fret adds one semitone. The third string supplies the root in all three examples. None is mislabeled as root-position. The short fifth string begins at physical fret 5; it is not drawn to the full-length nut. Its open G4 is separate from a fretted position; a first fretted position at physical fret 6 gives G#4 in the idealized model. No fifth-string fretting is taught here. Real fifth-string nuts/pips can vary in setup/intonation.

## Source checks and reasoning

- [Deering: tuning a banjo](https://www.deeringbanjos.com/en-ca/pages/how-to-tune-a-banjo) independently supports the open-G string order. [Deering: five-string banjo for guitar players](https://www.deeringbanjos.com/pages/5-string-banjo-for-guitar-players) supports the high short fifth string, long-string tuning and C/D barre locations. We calculate and teach four-long-string voicings explicitly rather than reuse its generalized wording about barring strings.
- [Deering: how many strings on a banjo](https://www.deeringbanjos.com/blogs/deering-banjos-blog/how-many-strings-on-a-banjo) and [Deering: banjo anatomy](https://www.deeringbanjos.com/blogs/banjo-buying-tips/10368985-banjo-anatomy-101) support the fifth-string start at fret 5. This packet scopes out long-neck exceptions.
- [Fender: major chords](https://www.fender.com/articles/chords/what-is-a-major-chord) supports the major-triad interval structure. [Fender: G-major scale](https://www.fender.com/articles/scales/g-major-guitar-scale) supports the G-major scale and associated chord tones. Only instrument-independent theory is used from Fender; no guitar fingering is imported.
- The stated pitches, inversions, I/IV/V mapping and omitted-fifth reasoning are calculations from that tuning and interval model, not a claim that a source reviewed BanjoBrain's curriculum.

## Validation completed

The standalone Python validator uses its own fixed tuning, chromatic pitch model and major-scale interval model. It checks all 12 played pitches, complete major-triad membership, bass/inversion labels, root-string answers, the two-fret move, scale-degree answers, unique quiz choices and answer indices. It rejects deliberately corrupted fret and answer examples. It also rejects impossible fretted fifth-string positions 1–5 and checks the fifth-string offset. Diagrams and prose are new; nothing from the conceptual screenshots was treated as lesson evidence.

Machine checks and references establish consistency, not independent human endorsement. The user has reviewed and accepted the set. An instrument-in-hand comfort/playability check is not separately documented, and production diagrams still require device QA. The rendered diagrams are review artifacts, not yet approved production components.

## Review history (initial approval request)

Review the illustrated packet, preferably with a banjo in hand. Confirm this exact tuning/scope, the three lesson texts, each suggested fingering, diagrams, questions and explanations. Identify any edits. Once explicitly approved, we can implement the practice flow against this version; implementation must preserve these string/fret conventions and still receive device visual QA before release.

## User review update (2026-10-26)

The user accepted the set and requested the nut/barre connection. Lessons 1 and 2 now explain the nut as a fixed barre at conceptual fret zero, while distinguishing an open chord from a fingered barre technique. The comparison applies to the four long strings here; the fifth string retains its separate starting point. No frets, pitches, voicings or answer keys changed.

User diagram revision: short string 5 is now at the bottom, with 4, 3, 2 and 1 ascending above it. Voicing-array order remains explicitly 5→1; only drawing coordinates changed.
