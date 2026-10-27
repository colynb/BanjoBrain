# BanjoBrain content architecture

2026-10-26. Planning document; no new lesson examples are approved by this document.

## Confirmed direction

The primary experience is daily banjo drills: practical repetition that builds the player's ability to find and play chords, keys and scales on demand in a jam. This is the long-term learning goal, not a promise that the starter release covers every chord, key or scale.

The secondary experience is music theory for banjo players, supporting the drills and serving beginners and experienced players who need a refresher. A player should be able to reach a useful playing task without first completing a theory course.

Keep the approved visual style. User reports it works on mobile. The attached D-shape conversation is a reference for instructional organization, not validated source material for shipped voicings or answer keys.

## Proposed navigation

| Area | Main question | Contents |
| --- | --- | --- |
| Practice (default) | What should I play today? | Today's drill, resume, repeat a drill, compact practice history |
| Learn | Why does this work? | Short topic explanations and examples, linked to relevant drills |
| Account (utility) | Where are my settings? | Sign-in/account details, sync state, sound credits, account deletion |

Practice and Learn are the two content destinations. Progress belongs inside Practice for v1; it does not require its own destination. No new reward system or large dashboard.

## Content hierarchy

- Practice area → skill family → repeatable drill → short practice steps.
- Learn area → concept → concise explanation → musical example → related drill.
- One concept can support several drills; one drill may link to several concepts. Do not duplicate the full explanation inside every drill.

Proposed skill families for the eventual library:

1. Chords: movable shapes, chord qualities and finding a named chord.
2. Chord movement: inversions, nearby voicings, progressions and transposition.
3. Scales: locating and playing scale patterns, then relating them to chords and keys.

These organize future content; they do not authorize filling out every family before release. Empty families should not appear as unusable sections in v1.

## Repeatable drill structure

Each drill needs one observable playing objective and a clear start/end. Example objective format: “Find and play [approved chord/shape] from a named root.” Avoid vague titles such as “Understand major chords.”

| Step | Player action | App support |
| --- | --- | --- |
| Orient | See the target and any starting position | One sentence, tuning/string scope, one accurate diagram |
| Play | Repeat a small movement on their banjo | Short instruction; tap to hear reference notes/chord |
| Recall | Attempt the target before revealing the diagram | Prompt first; explicit reveal button; no grading of unseen playing |
| Apply | Try the same skill in another approved location/key or short sequence | One controlled variation, rather than several new concepts |
| Reflect | Report whether it felt comfortable or needs another pass | Honest self-report; optional short knowledge check where useful |

Suggested duration: around five minutes, with no forced timer. The player controls when to advance. A drill can be repeated tomorrow; it is not merely a lesson to finish once.

Self-report, diagram reveal and recall steps are proposals requiring implementation planning. They are not implemented by this document. Keep v1 free of microphone assessment or claims to measure playing accuracy.

## Theory structure

Each topic should answer a specific practical question. Proposed concept groups:

- Fretboard basics: tuning, string numbers, frets, note names and the short fifth string.
- Chord basics: root, third, fifth; major/minor/seventh chord construction.
- Shapes and inversions: how a shape moves, root locations, why the lowest note can change.
- Keys and progressions: scale degrees, I–IV–V, transposition.
- Scales in practice: intervals and connecting scale notes to chord tones.

A topic opens with the short useful answer, then one checked example and a “Practice this” link. Extra explanation can expand. Beginners can follow a suggested reading order; returning players can open a topic directly. Do not split these audiences into separate duplicated courses for v1.

Within a drill, use a specific contextual link such as “Why does this shape move?” rather than an ambiguous generic “Why?” wherever the topic is known.

## How the current starter set fits

| Current content | Proposed role |
| --- | --- |
| Meet open G / read the diagram | Brief foundation/reference topic plus optional first-use orientation |
| Move C/D major barres | First repeatable movable-shape drill, using only already approved positions |
| G–C–D–G | Application drill for changing chords in a short progression |
| Nut as fixed barre, root versus lowest note, I–IV–V | Linked theory explanations rather than competing primary tasks |
| Multiple-choice questions | Small knowledge checks supporting practice; not the definition of a successful playing session |

Existing approval validates the current musical examples, not this proposed reorganization. Do not silently relabel old quiz scores as playing proficiency or delete prior completions.

The current set is a useful foundation, but is too narrow to demonstrate the full long-term jam-readiness goal. Decide the minimum meaningful release repertoire through a content review, not by automatically importing the earlier twelve placeholder topics.

## Proposed release sequence

1. Agree on this organization and the initial player's starting ability. Working assumption: can hold/pick the banjo and play something already, but lacks confident fretboard recall. Theory remains accessible to beginners.
2. Rewrite one existing approved barre drill into the structure above, with an exact objective, repetition instructions, recall prompt and linked theory. Review the content before coding a new flow.
3. Draft a small curriculum map showing each proposed drill, prerequisites, supported theory and repeat variations. Prefer fewer well-connected drills over broad coverage.
4. Independently validate every new note/fret/string/voicing/fingering/answer; obtain explicit content approval. Include a player/teacher instrument-in-hand review.
5. Implement the minimal Practice/Learn organization and reviewed drill structure. Preserve existing history, account isolation, sync and deletion. Specify progress changes separately if needed.
6. Verify with a player: can they say what to practice, start quickly, perform the physical task and return to it tomorrow? A quiz result alone is insufficient evidence.

## Success criteria

- Opening the app presents one clear daily playing task.
- Player knows what to play, how to repeat it and when that round is finished.
- Related theory is easy to find without interrupting the practice sequence.
- A returning player can repeat a useful drill without rereading the introduction.
- Completion records practice; quiz scores and self-reported playing confidence are clearly distinguished.
- No content claims comprehensive chord/scale mastery or automated playing assessment.

## Decisions still needed

- Minimum release drill set and starting level, including whether scales belong in v1 or a later content update.
- Exact recall/self-report interaction and how much is needed for the first repeatable drill.
- Whether v1 daily selection is a simple curated sequence/repeat choice. Recommendation: start here; adaptive scheduling is unnecessary before a useful drill library exists.
