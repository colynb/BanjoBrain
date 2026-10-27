# First practice drill: implementation plan

2026-10-26. Content approved in DRILL-01-MAJOR-BARRE.md. No application or database changes made by this plan.

## Findings from the current implementation

The existing player is a learn → practice → scored quiz → summary state machine. CompletedSession requires a positive quiz total; Supabase enforces the same constraint. A completed playing round cannot honestly be represented as a correct quiz answer. Confidence is not currently stored. Old unfinished workouts identify a specific lesson version and must retain their original content/flow.

## Smallest credible implementation

1. Introduce a versioned playing-drill flow for the approved barre round. Retain the earlier lesson version for resuming unfinished quizzes and interpreting historical results.
2. Add deterministic steps: orientation, C, D, repetition, recall D, recall C, application, reflection, completion. Persist the current step using the existing per-account unfinished-workout cache. Keep diagram reveal explicit; render no answer-bearing visual or accessibility content before reveal.
3. Reuse the approved fretboards, audio controls, mascot and visual components. Contextual theory opens inline and returns to the same task. Initial theory content can be shared with a later Learn destination; do not build a large theory library in this slice.
4. Distinguish a completed playing round from a scored quiz in the progress model and API. Recommended representation: an explicit session kind, nullable quiz score for practice, and optional enumerated self-reported confidence. Existing records remain quiz records with their exact original scores. Use an additive migration and backward-compatible local reader; do not fabricate 0/1 or 1/1 assessment results.
5. Repeat entry starts with movement practice after a completed round; “Review the shape” remains available. No adaptive scheduling or new musical positions.
6. Present the saved-practice confirmation, repeat action and return to Practice. Keep pending upload/failure understandable. Completion must remain stable across retry, sign-out, deletion and resume.

## Success criteria / meaningful checks

- A player can finish this round by playing and reflecting, without a mandatory theory quiz.
- Recall hides the fret numbers, diagram, note buttons, captions and answer-bearing accessibility descriptions until deliberate reveal.
- Interrupt/reopen resumes the same task for the same account; other accounts cannot see it.
- Any reflection choice completes practice; none is represented as correctness or mastery.
- An earlier saved quiz can still resume, and previous quiz scores/history remain intact.
- An offline completion syncs once after retry; confidence and session kind survive cloud recovery if included in the accepted schema.
- Existing progress isolation/deletion tests still pass; add deterministic transition and historical-data compatibility checks for this new flow.
- On a phone, the task, diagram/reveal and primary action remain readable with larger text.

## Sequencing

Build this one vertical slice before reorganizing all navigation. After the round works and is reviewed on a banjo, map the small release curriculum into Practice and its linked Learn topics. “Any chord/key/scale at a jam” remains the long-term goal, not the release coverage claim.
