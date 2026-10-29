# Find the Same Note — first played workout

Implemented 2026-10-28 from BANJOBRAIN_CODEX_HANDOFF.md, which matches the supplied Downloads handoff.

## Confirmed scope

One workout, exactly five deliberately ordered played exercises. First attempt: find A, find A elsewhere, alternate two As, find another note twice, and alternate that note in rhythm. Manual Next/Finish actions never require an app answer, selected note or minimum duration. Standard five-string open G, full-length strings 1–4, open through fret 7. Fifth drone is displayed from its physical fifth-fret start and excluded from prompts. Five minutes is a guide, not an automatic ending. Clerk, four root tabs and established flat visual style are retained. No new workout library, difficulty rating, recommendations, microphone, piano, onboarding or services.

This supersedes the earlier quiz-first/daily-goal prototype for the development Today entry. New content is still a review build: the handoff calls its sequence a proposal, and musical release approval has not been inferred from implementation approval. Entry is development-only until reviewed. Existing lesson records and routes are retained; legacy prerequisite locks are removed in accordance with the new autonomy principle.

## Architecture and changed files

| File | Responsibility |
| --- | --- |
| apps/mobile/src/pitch-model.ts | Single MIDI/pitch source: open tuning, physical fifth-string start, string/fret mapping, note-name positions, decreasing physical fret spacing |
| apps/mobile/src/played-workout.ts | Definition versus materialized attempts, ordered prompts, deterministic eligible-note/position generation, manual transitions, history projection and monotonic active clock |
| apps/mobile/src/played-store.ts | Account-isolated local store, dictionary keyed by attempt ID, serialized writes, revision protection, immutable completed attempts and deletion tombstone |
| apps/mobile/src/use-played-practice.ts | AsyncStorage adapter, start/repeat, fresh serialized read on resume, visible load/save errors |
| apps/mobile/src/PlayedWorkout.tsx | Focused five-step route, count-up timer, contextual help, manual actions, lifecycle checkpoints, completion and Practice again |
| apps/mobile/src/NoteFretboard.tsx | Generated interactive five-string board, accessible string/fret alternatives, explicit-only reference playback and revealed examples |
| apps/mobile/src/MobileExperience.tsx | Existing route pattern reused for Today/Practice entry, exit/resume, factual local history and existing practice counters |
| apps/mobile/src/Metronome.tsx | Optional controlled tempo/subdivision settings and enabled state; existing callers/defaults preserved |
| apps/mobile/src/use-progress.ts | Local played-practice erasure/blocking participates in existing account-deletion flow |
| apps/mobile/src/banjo-notes.ts | Existing approved chord audio now derives pitches from the same model; regression checks still compare approved note lists |
| apps/mobile/src/banjo-samples.ts and assets/audio/banjo/ | Extend the already licensed, pinned FluidR3 samples to all 20 pitches D3–A4; retain hashes and attribution |
| apps/mobile/src/DesignPreview.tsx | Played practice persists under an isolated preview account; optional practice-fixture query namespace supports independent QA |
| apps/mobile/src/played-workout.test.mts | Eleven new tests of music, generation, timing, progression, resume, storage and deletion |

No dependencies or database migrations added. Per-attempt state is keyed by ID inside one atomic per-account local blob; there is no single global timer/exercise slot. Multiple unfinished attempts can coexist in storage. This slice resumes the most recently updated unfinished attempt for this workout; it does not build a multi-workout selector.

## Reversible implementation assumptions

- Timer starts when an unpaused workout is opened, using a monotonic clock. It counts foreground workout time, not detected instrument activity. Explicit pause, help, background/inactive, Android focus loss and route exit stop accumulation. Closing help resumes only if the timer was not explicitly paused.
- Timer and metronome are independent starts. Timer resume does not automatically restart sound. Timer pause/help stop the metronome. Leaving/completing the route disposes playback. Existing four-bar spoken count-off and bluegrass BPM convention are unchanged; the new attempt defaults to 80 BPM, two main foot-tap pulses per measure with optional lighter in-between clicks.
- Current index, selections, selected string, example/help visibility, pause, BPM, subdivision setting and accumulated milliseconds persist after meaningful actions and at five-second checkpoints. Resume reads through the local write queue so an exit checkpoint is not overtaken by a fast reopen. Hard termination can lose time since the last successful checkpoint; no background wall-time catch-up is fabricated.
- Fresh repeats use unique IDs/seeds and reset time/controls. Both target note names differ from the immediately preceding completed attempt. The initial three and final two exercises keep their musical relationship; their order is never shuffled. Generator currently uses natural note names with at least two reachable positions, although discovery/audio supports chromatic pitches too.
- Played attempts/history remain local to the signed-in account on this device. The existing Supabase completion schema is quiz-oriented and lacks duration/materialized attempt fields. No fake score records are uploaded to fit that schema. UI explicitly says that played-workout cross-device sync is unavailable. Existing legacy cloud progress continues unchanged. The isolated design preview persists played practice locally, while legacy preview lesson data remains in memory.

## Verification

- TypeScript passes; all **49** tests pass (38 previous + 11 new).
- Ground-truth A locations: string 4/fret 7 A3, string 3/fret 2 A3, string 1/fret 7 A4. String 2/fret 7 is F#4. Fifth string physical fret 5 is G4, fret 7 is A4, and frets below 5 are rejected. Every enabled position has an octave-specific bundled sample.
- 500 deterministic generation seeds checked for valid, distinct, reachable pairs and fresh repeat notes. All five exercises advance with zero selections and no score gate. Time beyond 5:00 remains in progress.
- Per-attempt save/reopen preserves exercise 3, time, selections, help, pause and tempo; completed history is immutable. Multiple attempts and accounts remain separate; deletion erases only the specified account, and tombstones reject late writes after restart. A pending exit write is observed by another controller's resume read. Corrupt data and full storage are surfaced instead of replaced.
- All 20 MP3s pass source-hash/byte checks and independent ffmpeg-based fundamental-pitch estimation; measured offsets are within 8 cents (test tolerance 45 cents). Source commit and existing attribution remain pinned.
- Browser walkthrough in isolated fixture: first A attempt; help pauses time; explicit A3/A4 reference taps; 80→85 BPM; metronome count-off starts; Pause stops/disables it. Manual progression to exercise 3, selection of string 1/fret 7, example reveal, exit, full reload and resume restore index 3, 01:42, paused state, 85 BPM, selected string/position and example visibility. Exercises 4/5 transfer to E. At 05:49 and 06:18 the workout remains active with a subtle milestone. Manual completion records 06:18; Practice again starts exercise 1 at 00:00 with G. Prior 06:18 history remains and existing practice counters reflect it. These are UI/software checks, not observed physical banjo performance.
- iOS/Android production JS/asset exports pass; no new signed native binaries were built. Physical iPhone/Android checks for this flow remain pending. Prior device metronome confirmation does not substitute for this new flow's device QA.

## Run / review

From apps/mobile: `npm start` for the existing development client, or `npm run web -- --port 8093` for browser checks. Signed-in development app → Today → Find the Same Note. Existing in-progress lesson data does not block this independent played workout.

Browser fixture: http://127.0.0.1:8093/?design-preview . For isolated persisted QA, add `&practice-fixture=your-test-name` (development preview only). Follow the existing preview intro, then Start/Resume workout. Reload retains played practice; no account is created and no cloud writes occur.

Checks: `npm --prefix apps/mobile run typecheck`, `npm --prefix apps/mobile test`, `python3 scripts/verify-banjo-audio.py`. Export from apps/mobile: `npx expo export --platform ios --platform android --output-dir /tmp/banjobrain-played-verified`.

API behavior checked against current official Expo Audio documentation (https://docs.expo.dev/versions/latest/sdk/audio/) and React Native AppState documentation (https://reactnative.dev/docs/appstate), plus the installed SDK typings/platform implementation. Android-only blur/focus listeners are not registered on web.

## Still unresolved / release gates

1. Musical review and explicit approval of all five prompts, help wording and generator policy; promote the development-only entry only afterward.
2. Cross-device attempt/history/duration sync schema and conflict policy. Current storage is intentionally local; this remains necessary work before promising cloud recovery for played practice in a release.
3. Holistic hands-on phone usability/accessibility while holding a banjo and wearing picks: control placement/sizes, timer/metronome coupling, hands-free options, visibility, screen-awake/landscape. Current choices are reversible engineering defaults, not final UX decisions.
4. Real iOS and Android playback/lifecycle tests (interruptions, screen lock, background, route exit, reload, deletion and slow/full storage). Browser playback started and stopped, but speaker output/physical playing was not independently heard or graded here.

Additional interaction edge check: advancing directly from open help into the next exercise resumes the clock when the student had not explicitly paused it; an explicit pause remains preserved. Fixed that route within the existing active-clock controller and verified it in the browser. No automatic metronome restart is implied.

Captured review artifacts: docs/design/same-note-exercise.png, same-note-milestone.png, same-note-complete.png and same-note-playable-slice.png. They show an actual software walkthrough and factual timer values, not recorded physical playing assessment.
