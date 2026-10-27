# Drill draft: Find C and D with one shape

Status: user-approved instructional rewrite, 2026-10-26. Approved for implementation; not yet bundled in the app. Musical positions are reused from the approved starter set. The user accepted the playing objective, guided repetition, recall, application, reflection and repeat-visit structure after reviewing the draft. Storage/API changes remain implementation proposals.

## Content specification

- Area: Practice → Chords → Movable major shapes.
- Intended player: can pick the four long strings and is ready to try a four-string barre. A short barre/tuning explanation is available without requiring a theory course.
- Playing objective: when prompted with C major or D major, find the reviewed barre position and play strings 4–1 without first revealing its diagram.
- Suggested length: roughly 3–5 minutes, self-paced. Repetition counts are guides; no countdown or speed target.
- Musical scope: standard open G tuning gDGBD, no capo; C major at fret 5 and D major at fret 7. Omit string 5 throughout.
- References: existing approved voicings `c-barre-5` and `d-barre-7`. No new voicing, inversion, tuning or fingering is introduced.
- Notation: fret lists below run strings **5 → 1**; horizontal diagrams run **1 at top → 5 at bottom** with the neck notch ending at physical fret 5.

## Learner-facing sequence

Each numbered section is one small screen/task. Quoted text is proposed app copy. Authoring notes describe behavior and are not learner copy.

### 1. Get the shape

**Headline:** Find C and D.

**Instruction:** “One shape. Two places. Play only strings 4–1.”

Show the reviewed C diagram initially, with large C / D selectors and existing Hear chord / individual-note controls. Both positions remain available without reading another page.

| Chord | Barre fret | Frets, strings 5 → 1 |
| --- | --- | --- |
| C major | 5 | ×–5–5–5–5 |
| D major | 7 | ×–7–7–7–7 |

**Mascot hint:** “Lay your index finger across the four long strings at the same fret.”

**Optional link:** “What is a barre?” Opens the short explanation below and returns to the same task.

**Primary action:** “Try C.”

### 2. Make C ring

**Headline:** C at fret 5.

Show the C diagram.

**Instruction:** “Barre strings 4–1 at fret 5. Pick 4 → 3 → 2 → 1 slowly.”

**Mascot hint:** “Listen for each string to ring. Adjust your finger and try again if one is muted.”

Existing reference audio is available; it does not assess the player's sound.

**Primary action:** “Try D.”

### 3. Move to D

**Headline:** Same shape. Fret 7.

Show the D diagram.

**Instruction:** “Move the barre two frets toward the pot. Pick 4 → 3 → 2 → 1.”

**Mascot hint:** “This is D major. Keep the fifth string silent.”

**Optional link:** “Why does moving the shape change the chord?”

**Primary action:** “Practice the move.”

### 4. Repeat the movement

**Headline:** C → D → C.

**Instruction:** “Play C at fret 5, D at fret 7, then C again. Repeat that sequence four times.”

**Supporting line:** “One gentle brush across strings 4–1 for each chord. Pause between chords whenever you need.”

Show the sequence and the two reviewed diagrams via C / D selectors. Keep the instruction visible while changing diagrams. Reference audio plays only after a tap.

**Mascot hint:** “A clear chord matters more than a quick change.”

**Primary action:** “Try without the diagram.”

The app does not count brushes, listen to the banjo or auto-advance. Advancing is the player's acknowledgment that they attempted the task.

### 5. Recall the position

**Headline:** Find D major.

**Instruction:** “Try it on your banjo first. Then reveal the position to check.”

Initial state shows the chord name only. Hide the fret number, fretboard, note buttons, fingering and answer-bearing accessibility text. Do not leak the answer through a caption or preselected tab.

**Action:** “Reveal position.”

After reveal, show the approved D diagram and “D major: barre strings 4–1 at fret 7.” Offer reference audio and “Try once more” to hide it again.

**Primary action after reveal:** “Next chord.”

Repeat the same interaction for **C major**, revealing fret 5. Finish with “Use both chords.” This is a physical recall attempt, not a multiple-choice test or an automatically scored answer.

### 6. Use the shape

**Headline:** D → C → D.

**Instruction:** “Start on D. Play D → C → D twice at a comfortable pace.”

**Supporting line:** “Try to find each position from its chord name. Reveal the diagrams if you need a reminder.”

Start with chord names only. An explicit “Show positions” action reveals both reviewed positions. This changes the starting point and movement direction without introducing an unreviewed chord or key.

**Primary action:** “Finish practice.”

### 7. Reflect and finish

**Headline:** How did that feel?

**Prompt:** “Could you find both positions without looking?”

Single-select choices:

- “Comfortable today.”
- “I needed a reminder.”
- “Still working on the shape.”

**Supporting line:** “Any answer completes this practice round. You can repeat it whenever you like.”

**Primary action:** “Save practice.” Enabled after a choice; avoid preselecting confidence on the player's behalf.

**Completion copy:** “Practice saved. Today you worked on finding C and D with one shape.”

Offer **Repeat drill** and a quieter **Back to Practice**. Do not claim mastery, speed, accuracy or readiness in every key. The app is recording the player's practice and self-report.

## Linked theory, available separately in Learn

### What is a barre?

“A barre uses one finger to fret several strings at the same fret. Here, your index finger holds strings 4–1. The nut gives those long strings a common starting point when they are open; your finger supplies a new starting point when you make a barre.”

Optional clarification: “The short fifth string starts at fret 5 and is left out of this drill.”

### Why does moving the shape change the chord?

“Moving this shape from fret 5 to fret 7 raises all four played notes by two semitones. The notes keep the same relationship, so the chord stays major.”

Expandable example, strings 4 → 1:

- “C major at fret 5: G–C–E–G.”
- “D major at fret 7: A–D–F♯–A.”

### Which note names this shape?

“The root is on string 3: C at fret 5, D at fret 7. The root names the chord, even though it is not the lowest note in these voicings.”

Link back to **Find C and D with one shape**. No required theory quiz between the player and their practice.

## Repeat visits

Proposal: retain the full guided introduction on first use and always make it available as “Review the shape.” After one completed round, the normal repeat entry begins at **Repeat the movement**, followed by recall, application and reflection. Do not silently skip guidance for someone who wants to review it.

Use this same drill on later days; do not imply every day needs a new lesson. Random keys and additional positions are outside this reviewed draft.

## Content review and implementation boundary

Confirmed: the primary/secondary content hierarchy, visual style, existing C/D musical positions, and this instructional sequence including repetition, recall, reflection and repeat entry. Adding confidence or other new fields to synced progress is an implementation proposal; the content approval does not establish a new assessment model or convert old quiz results.

Before implementation:

1. User content review complete: accepted as a useful daily round with this repetition/recall balance.
2. Instrument-in-hand check of clarity/finger guidance; existing note/fret checks remain applicable.
3. Specify the minimal player states for reveal/repeat/reflection. Keep quiz scores separate from practice confidence and preserve existing completions. Do not convert historical quiz results into self-reported playing ability.
4. Add only the approved flow; no microphone grading, adaptive scheduler, new keys or chord families in this change.

Musical cross-check: approved frets at 5 produce G3–C4–E4–G4; frets at 7 produce A3–D4–F♯4–A4. Both contain the named major triad; the root is on string 3. Physical movement 7 minus 5 is two frets. Fifth string remains omitted. The instructional sequence was approved by the user on 2026-10-26; instrument-in-hand review of the rewritten sequence has not been reported.
