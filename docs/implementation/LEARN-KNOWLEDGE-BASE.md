# Learn knowledge base — 2026-10-28

The latest user direction replaces active workouts with a free exploration library. Existing flat cream/forest/navy/rust visuals, Caprasimo headline, thumb-pick mascot, sign-in and Account remain. Today/Practice/Progress and completion controls are removed from the visible experience. Legacy records and deletion cleanup remain intact; browsing creates no attempts, completion records or new cloud data.

## Implemented

- Fretboard Fundamentals: fret mechanics, diminishing spacing, half steps and octave at fret 12. Four string pages (D4, B3, G3, D3) with actual piano-key geometry, beginning at the open pitch, through exactly one octave. Either input updates the same selected physical string/fret/MIDI pitch and plays both timbres. Fifth remains drawn at fret 5 but cannot be tapped here; other strings are subdued and inactive on a specific string page.
- One full-octave keyboard fits the content width. Selecting fret 8 or above on it switches the board to 8–12; range buttons allow returning. It does not forcibly advance when tapping fret 7, which would obscure the note just selected. No animation infrastructure.
- Find Your Notes: twelve freely selectable names, aliases, both ranges, optional reveal and direct-tap banjo audio. All five physically available strings remain active in this reference. No finish gates or timer.
- Building Chords: major triad primer, G/C/D first then A/B/E/F, correct scale spelling (F scale displays B-flat), scale-degree 1–3–5 formula and possible chord-tone locations. Optional show/hide; no prescribed fingering. Transposition introduction allows changing root and seeing the corresponding tones. Fifth muted on these beginner chord boards.
- Picky gives a general discovery hint. No shape recognition or acoustic detection is implemented or claimed. Individual on-screen taps sound individual notes; students can sound combinations together on their real banjo.
- Account entry and deletion/keyboard handling retained. Returning from Account preserves library page; audio stops on Account entry. Audio stops on page change/background and keyed players release on unmount.

## Small architecture

`LearnLibrary.tsx` owns ephemeral category/page/selection state. `learn-model.ts` derives keyboard pitches and locations from `pitch-model.ts`, with explicit major-scale/triad definitions. `LearningSound.tsx` waits until both bundled samples load, then starts both using existing expo-audio; no new dependency/backend/native module. `NoteFretboard.tsx` adds active-string, muted-fifth and externally controlled audio options while preserving archived consumers.

25 piano samples D3–D5 are bundled from the same pinned MIDI.js FluidR3 source as the banjo samples, with SHA-256 manifest and in-app attribution. Reproducible source URLs are in `assets/audio/piano/manifest.json`. `scripts/verify-banjo-audio.py --piano` decodes, checks hashes and measures fundamental pitch (45-cent measurement tolerance); the default remains banjo. No audio has been transposed or synthesized.

## Verification

- TypeScript passes; 61 tests pass (56 existing + 5 new tests covering all 52 string/piano mappings, octave boundary, black-key geometry, range changes, all seven major triads/scale intervals/chord locations, pinned audio identities).
- All 25 piano MP3s decode and pass pitch/hash verification.
- Browser QA: library categories, four string pages, bidirectional D4→A♯4 at fret 8→D5 at fret 12, range transitions, note references, chord reveal and Account return. Screenshots in docs/design/learn-library-home.png and learn-piano-string.png.
- iOS/Android JS/assets export checked separately. No signed native rebuild or physical-device QA performed this turn.

## Remaining decisions and release boundaries

This is draft educational content, not a production content approval. The user approved direction; the correction that 1–3–5 means scale degrees (major offsets 0/4/7), not fret counts, is explicitly taught. A major is A–C♯–E; G is G–B–D. Other chord qualities change the formula and are excluded here. Validate final prose and any comfortable-fingering suggestions with the user before release.

Physical-phone audio latency, paired timbre balance, silent-mode/background behavior, touch comfort and VoiceOver/TalkBack need review. Pair playback is for comparison, not sample-accurate metronome timing. No new learning history is tracked. How this Learn-only direction changes the earlier cloud-progress/store-release commitments remains to be settled after content review; no speculative infrastructure added.

References checked: [Expo Audio SDK 58](https://docs.expo.dev/versions/latest/sdk/audio/), [Open Music Theory: triads](https://open-musictheory.github.io/docs/fundamentals/triads/), [MIDI.js source/license](https://github.com/gleitz/midi-js-soundfonts/tree/044fab8e1456bfafc5776e86dfd6bb8697149aef).

## Follow-up: scales before chords

User explicitly approved inserting Understanding Scales before Building Chords. The new page connects half/whole steps (W–W–H–W–W–W–H) to numbered G-major scale degrees 1–8 on string 3. Numbered notes and the linked piano/fretboard share the existing paired sound and range-switch behavior. Degree 7 is F♯ at fret 11; degree 8 is G at fret 12. The chord category links back to the scale introduction, and the scale page links forward to chords. There are no completion gates. Browser verified category order, scale-degree-seven selection and upper-range switch; typecheck and all 61 existing tests pass. No additional native export/device testing for this follow-up. Content remains draft.

## Follow-up: piano-first Fundamentals index

The user clarified that the index is mainly a piano-key review introducing banjo strings. It now begins with that analogy, a short white/black-key review, and the playable D4–D5 keyboard with paired piano/banjo sound. The page then connects the next piano key to one fret and introduces the four long open-G strings through comparison links. Fret-spacing physics is a collapsed optional explanation after the links. Typecheck and diff check pass; browser verified the new hierarchy and F♯/G♭ key selection. No new music data, packages, persistence or native changes. Screenshot: docs/design/fundamentals-piano-intro.png.

## Follow-up: one shared fretboard, all long strings

The user replaced per-string navigation with one Fundamentals page. It defaults to string 1/D4. All four long strings are directly tappable on the same board; tapping changes the selected string and shifts the piano’s complete octave to that string’s open pitch while highlighting and sounding the chosen fret. The fifth string remains anatomically visible and muted. Removed the string route, per-string cards, next-string links and index/subpage split. Piano-key review and optional fret-spacing explanation remain below the shared comparison. No extra selector buttons.

`NoteFretboard` now accepts opt-in `allowStringSelection`, separating visual active-string emphasis from the input restriction used by scale pages. Browser verified default D4, direct B3/G3/D3 selection, piano-to-fourth-string fret 12, range return retaining string selection, and the absence of fifth-string touch targets. Type checking and all 61 tests pass. Screenshot: docs/design/fundamentals-shared-strings.png. No physical-device testing or native export repeated for this UI-only follow-up.

## Reinforcing major-scale steps

Added the reusable W–W–H–W–W–W–H visual recipe (2–2–1–2–2–2–1 frets) at the introduction and beside the playable instruments. Replaced isolated scale-note buttons with named interval moves plus a start-on-G action. Selecting each move highlights its place in the pattern and explains exact physical fret distances. Explain why the half steps are B–C and F♯–G, and why E–F♯ must span two frets. Chord scale-numbering reminder also repeats the construction recipe. The step list derives from a tested model, ending at fret 12; new deterministic test covers cumulative frets, all seven intervals, note destinations and the two half steps. Typecheck and all 62 tests pass; browser verified B–C and E–F♯ transitions and upper range. Piano buttons still sound piano only, fretboard taps banjo only. No timing/completion flow added.

## Continuous neck and styling trial

User approved a continuous scrollable 0–12 board and requested fretboard visual refinement. Fundamentals and Scales opt into a 900-point board with proportional fret spacing, direct hit regions aligned to geometry, horizontal swipe, and selection-driven scroll reveal. Fret 12 remains at least 44 points wide; lower frets are wider. Existing two-part note/chord reference pages retain their ranges. Styling is flat off-white/navy with subtle fret wires/inlays, selected-string tint and solid rust selected note; fifth-string notch and start remain physically at fret 5.

Two new tests verify shrinking fret widths through 12 and clamped scroll reveal without recentering already-visible notes. All 64 tests and typecheck pass. Browser checked piano→fret12 auto-scroll, return to open, upper-fret string selection, manual horizontal scroll, correct fifth-string notch, and existing reference-board sizing. Native JS/assets exports pass for iOS/Android; no signed native rebuild/physical-device QA this turn. A subsequent caption-only refinement moves the fifth-string explanation outside the scrolling SVG. Screenshot: docs/design/continuous-fretboard.png.
