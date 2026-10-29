# BanjoBrain — Codex Implementation Handoff

**Status:** Approved direction for the first playable vertical slice  
**Date:** October 28, 2026  
**Implementation target:** Existing React Native / Expo project  
**Objective:** Ship a working **Find the Same Note** banjo-playing workout, not a theory quiz prototype.

## 1. Product intent (read first)

BanjoBrain helps students **become better five-string bluegrass banjo players through regular, informed playing practice**. Music theory is the tool that makes practice meaningful, not the end goal. The app is a daily-practice companion, analogous to a fitness app: workouts are the main activity; the Learn and Practice libraries supply the explanation and targeted practice needed to perform them correctly.

The first vertical slice must answer this question: **Can someone pick up a real banjo, open BanjoBrain, and spend five meaningful minutes practicing a musical relationship?**

Do not reduce the workout to five multiple-choice questions or require an on-screen answer to prove a physical note was played. The app **cannot verify physical banjo playing** in this MVP; let the learner advance manually. Interactive fretboard sounds and diagrams are teaching aids.

### Established product principles

- Encourage actual instrument playing with a metronome, not merely tapping an app.
- Teach transferable relationships and patterns, not rote diagram memorization.
- Allow unfamiliar concepts and stretching beyond comfort zones; lesson explanations are always available contextually.
- Student autonomy: no punitive scoring, failure states, lives, prerequisite locks, or compulsory order.
- Long-term **goals** are distinct from **daily reps**. Do not label a daily workout a “daily goal.”
- Avoid claims of **mastery**: BanjoBrain cannot observe full physical playing ability.
- All workouts may be accessed from day one. No quantified difficulty levels in the MVP.

## 2. This handoff's scope

**Build one complete vertical slice** for the workout **Find the Same Note**:

1. One workout entry point integrated into the **existing** app navigation (use existing route patterns).
2. Exactly **five deliberately sequenced, played exercises**, with real-banjo instructions.
3. Accurate, interactive five-string banjo fretboard for note discovery and optional example playback.
4. Audible metronome with adjustable BPM.
5. Count-up practice timer, `00:00` onward, with a **five-minute target but no automatic cutoff**.
6. In-workout contextual learning help using the same visual tools.
7. Automatic persistence of in-progress exercise, elapsed practice time, and relevant student selections; resume after leaving/reopening.
8. Completion state and **Practice again**, creating a fresh attempt with musically valid variations.
9. Basic recording of completed practice, elapsed time, and date for later Progress integration.

**Do not build yet:** complete recommendation engine, full workout library, activity analytics dashboards, skill classification/ratings, difficulty-level ranking, adaptive difficulty, video content production, sophisticated achievements/streaks, microphone pitch detection, or an elaborate onboarding flow. Use existing Clerk authentication infrastructure rather than rebuilding it.

**Do not redesign:** Existing approved UI or app shell. Keep four established root tabs **Today / Learn / Practice / Progress**. The focused workout can hide bottom tabs, consistent with existing lesson-flow conventions. Respect current project's tokens/components, especially flat Duolingo-inspired styling: cream/deep navy, restrained muted green/rust/blue, rounded cards, minimal decoration, one strong headline per screen; avoid photographs, gradients, excessive shadows, and mascot redesign.

## 3. Workout content contract

**Workout ID:** `find-the-same-note`  
**Display title:** `Find the Same Note`  
**Purpose:** Recognize that the same named note exists in multiple places on a banjo, physically locate and play it across strings/positions, and move between positions in rhythm.  
**Instrument:** Standard bluegrass five-string banjo, open G: **g4–D3–G3–B3–D4** (fifth drone, then strings 4→1).  
**Initial fret range:** open through fret 7 on full-length strings 1–4.

### Suggested five-exercise sequence for the first version

This is a **content proposal to validate musically**, not permission to ship unchecked note coordinates. Each exercise should prompt the student to play their actual banjo and optionally use the interactive fretboard for support.

1. **Find your first A.** On a full-length string, find and play an A. Encourage listening to its sound, optionally checking the fretboard example.
2. **Find A somewhere else.** Find and play A in a *different* position; emphasize that two fret positions can have the same note name even when the octave differs.
3. **Switch between two As.** Alternate two positions slowly, initially without metronome or using its click as desired; keep the note name constant.
4. **Find another note twice.** Use a generated valid note name with at least two distinct reachable positions in frets 0–7. Find and play both.
5. **Play a short note-location drill.** Alternate between two positions for that note with a steady beat; identify what changed (string/fret/octave) and what stayed the same (note name).

**Important:** These are five exercise prompts within a practice session, **not five automatically graded theory questions**. No microphone assessment. Provide a simple, explicit manual **Next exercise** action. At exercise 5, enable **Finish workout**. Use neutral, encouraging instructions; avoid claiming the learner played correctly.

### Ground-truth pitch checks for standard tuning

- 4th string D3: fret 0 D3, fret 7 A3.
- 3rd string G3: fret 0 G3, fret 2 A3.
- 2nd string B3: fret 0 B3 (fret 7 F♯4).
- 1st string D4: fret 0 D4, fret 7 A4.
- Thus A appears at **4th string fret 7 (A3), 3rd string fret 2 (A3), 1st string fret 7 (A4)** within the 0–7 range. A3 and A4 share a note name, **not an identical pitch**.
- The fifth string is the **short g4 drone**, beginning near fret 5 and tuned separately; display correctly, but exclude from initial note-location prompts.

Do not confuse note-name equivalence with octave/pitch equivalence. Derive positions from a single tested pitch/note model, not duplicated hand-authored diagrams. Avoid choosing randomized note prompts with fewer than two distinct valid positions in the enabled range.

## 4. Interactive instrument requirements

- Draw five distinct strings, four full-length strings plus physically short fifth drone string beginning at approximately the fifth fret, with a proper fifth-string tuner / neck notch represented appropriately.
- Accurate, increasing fret intervals; the fifth string must **not** falsely extend to the nut.
- Support open-string positions (fret 0), string/fret selection on strings 1–4, pitch/note labeling when requested, correct octave-aware audio playback, and accessible alternative text/labels.
- No permanently shown answer labels in any find-it-yourself portion; **Show example / Show me how** may reveal positions without destroying exercise state.
- Reuse existing synchronized piano/fretboard components if already present; the piano is optional within this first slice, and its addition must not impede real-banjo playing. If both are present, octave-accurate highlights must remain synchronized.
- Play reference note sounds only on user interaction or explicitly requested demonstrations. Do not assume tapping the illustration represents playing the instrument.

## 5. Timer and metronome: functional requirements, UX intentionally unresolved

**Timer**
- Count **up** from `00:00`; show elapsed practice time.
- At `05:00`, show a subtle nonblocking milestone, such as “Five minutes in! Keep going or finish up.”
- **Never auto-end** the workout at five minutes.
- Track actual elapsed *active practice* time, not wall time during suspended/backgrounded periods or explicit pause.
- Persist time appropriately across route changes/app termination; avoid counting time while the app is not actively running a workout unless intentionally supported.

**Metronome**
- Audible beat with adjustable BPM; use a reliable timing/audio mechanism supported by Expo/React Native.
- Choose a conservative default BPM (e.g., **80 BPM as an initial engineering default**, adjustable and not a pedagogical decree).
- Provide basic start/stop, tempo adjustment, cleanup on leaving/suspending the workout; make sure playback does not continue unexpectedly.
- The **precise combined-versus-independent timer/metronome start/pause UX is deliberately NOT decided**. Implement a minimal functional approach consistent with existing components and isolate its controls so it can be revisited.

**Major UX deferral:** After a playable slice exists, conduct a dedicated **holistic hands-on usability/accessibility pass while holding a banjo and wearing finger picks**. Then decide control sizes, voice/hands-free options, timer/metronome coupling, gestures, wake-lock/landscape, screen visibility, etc. **Do not preemptively lock these interactions now.**

## 6. Contextual learning help

- Every exercise has **Show me how** (or equivalent) to access a short explanation relevant to the exercise, without navigating away permanently or wiping current state.
- Explain why notes repeat across the fretboard; distinguish **note name** from **pitch/octave** when relevant.
- Demonstrate the target note(s) on the instrument diagram, with sound when tapped.
- Close help and resume at exactly the same exercise, elapsed time state, and current selections.
- Avoid multi-screen lecture sequences and mandatory reading before practicing.
- Never require a user to correctly answer an app quiz in order to continue physical practice.

## 7. State model and persistence

Keep **workout definitions** distinct from **workout attempts** (internal “sessions”):

- `WorkoutDefinition`: stable ID, title, description, objective, exactly five ordered `ExerciseTemplate`s, generator configuration.
- `WorkoutAttempt`: unique attempt ID, workout ID, deterministic generation seed / fully materialized generated parameters, current exercise index, exercise-local state, timer accumulated active seconds, started/updated/completed timestamps, completion status.
- `PracticeHistory`: append-only completed-attempt record sufficient for elapsed practice time, date, and basic repeat tracking.

The user-facing UI uses **workout / practice / Practice again**, not jargon like “session management.”

Persist after meaningful actions and on app lifecycle transitions. An unfinished attempt is **In progress**, not a failure. Future product architecture permits **multiple independent in-progress workouts**, even though only one workout is implemented in this slice; don't design storage as a single global mutable timer/index without a per-attempt key.

Repeating a completed workout starts a **new attempt**, does not overwrite completion history, and uses **fresh valid note/position variants** from deterministic and tested rules. The exercise sequence stays intentional, not randomly shuffled. For the very first run, using the fixed A example is fine; future repeats should vary a validated prompt without changing the skill's basic objective.

Avoid unsupported claims about the student's real-world playing skill. Mark as *completed practice*, not *mastered* or *perfect*.

## 8. Acceptance criteria

1. From the existing app, learner can enter `Find the Same Note` and understand the real-banjo playing objective without a tutorial.
2. Exactly five exercises appear in a deliberate, comprehensible order, with clear next/finish actions.
3. Each exercise can be performed on the physical banjo with a metronome; no microphone or mandatory on-screen correct-answer gate.
4. Fretboard displays correct five-string construction and labels/audio for valid fret/string pitches; verify A positions listed above.
5. Fifth drone string is not erroneously treated as full length and is not used in initial 0–7 note-finding exercises.
6. Timer starts from zero, tracks active playing time, reaches 5:00 with a nonblocking milestone, and continues thereafter.
7. Metronome audibly clicks, tempo is adjustable, and playback does not leak after leaving/pausing the relevant flow.
8. Help opens for a challenge and closes without resetting the exercise or abandoning the workout.
9. Navigate away or relaunch during exercise 3: the workout reopens at exercise 3 with preserved state and accurate elapsed practice time.
10. Complete exercise 5: user sees completion with factual duration and **Practice again**.
11. Practice again creates a separate attempt and valid musical variations, preserving historical completion.
12. No difficulty labels, accuracy percentages, mastery claims, score penalties, prerequisite locks, or misleading claim of checking physical banjo playing.
13. Core business rules are unit-tested (standard tuning, fret→pitch mapping, prompt eligibility, save/resume, attempt restart). Exercise flow receives basic interaction test coverage where project tooling permits.
14. UI fits existing app design tokens, navigation, and architecture rather than establishing an alternate visual system.

## 9. Implementation approach for Codex

1. **Inspect the actual repository first**: existing Expo versions, navigation, auth, shared UI, persisted state, sound libraries, fretboard/piano components, tests. Reuse rather than replace.
2. Establish a **single musical pitch source of truth**, write tests for four full-length strings and short fifth string representation.
3. Implement the five-exercise workout definition and repeatable, validated note-selection logic.
4. Build the workout route, exercise instructions, and contextual explanation using existing app styling.
5. Integrate the accurate interactive fretboard with reference audio.
6. Integrate count-up timer and adjustable metronome behind separable controls/components.
7. Add per-attempt persistence, resume, completion history, and Practice again.
8. Test on iOS and Android as available; report any hardware/Expo audio limitations rather than assuming they're solved.
9. Provide a short implementation report: changed files, architectural choices, how to run, test results, and unresolved usability questions.

Where a design or implementation detail has not been decided, choose the **smallest reversible solution**, document the assumption, and avoid building a speculative feature.

## 10. Relevant established decisions for future phases (not all in scope)

- Root navigation: **Today / Learn / Practice / Progress**.
- Today foregrounds daily practice, **not a daily goal**; long-term musical goals remain distinct.
- Full Workout Library is grouped by **musical topic**, not difficulty.
- All workouts are accessible; some should be unfamiliar and stretch a student's understanding.
- Recommendation switcher: **Choose another workout** → **Back to basics** (fundamental concepts), **Something different** (another musical topic), **Surprise me** (any workout). Skipping has no penalty or inferred ability downgrade.
- Workouts have **exactly five exercises**, intentionally ordered; repeated attempts vary musical examples.
- Multiple workouts may be in progress, each retaining independent state.
- Progress focuses on completed learning, actual recorded practice activity, and optional concepts worth revisiting. Avoid percentages and “mastery.”
- A five-minute practice target is a guide, **not a forced limit**.
- Learn/Practice are on-demand supporting libraries; contextual help belongs inside a workout.
- Sign-in already uses **Clerk** (email, Google, Apple); do not independently redo auth. Keep user progress associated with current architecture.
- Store release eventually requires **native App Store and Google Play** apps; not PWA-only.

## 11. Explicit open items (do not silently pretend these are settled)

- Precise hardware-in-hand interaction design for the timer, metronome, and exercise navigation.
- Whether there is a distinct pause action for the timer, and coupling to metronome controls.
- Best mechanism for audio timing on the actual Expo SDK / target platforms.
- Whether piano visualization is needed in this first played workout or only in contextual learning material.
- Final validated contents, text, and pitch-prompt generator for all five exercises.
- How progress syncs across devices beyond the current project's persistence facilities.

**Definition of done:** A user with a real five-string banjo can complete—and repeat—a coherent five-exercise workout with helpful fretboard examples, an audible metronome, elapsed practice time, and reliable resumption. No need to build the whole app first.
