# BanjoBrain decisions log

Confirmed as of 2026-10-23:
- Name: BanjoBrain. Domains bought: banjobrain.com and banjobrain.app.
- Purpose: daily five-string banjo chord-theory/fretboard practice companion.
- Free initial launch to BOTH Apple App Store and Google Play, not merely PWA.
- Simple marketing landing page with app-store links.
- Sign-in for progress/history continuity; cross-device persistence is a promised user benefit.
- Modern, restrained Americana flat UI; only one extra-bold display headline per screen.
- Mascot: anthropomorphic anatomically coherent banjo thumb pick; face direction matches ordinary walking direction.
- No photography or heavy UI effects.
- Release must not depend on Jam, trading cards, guest tips, or payments.
- Lesson/music theory validity is separately reviewed before publishing.

## Architecture and delivery plan approved 2026-10-23

The user approved the proposed minimal v1 architecture and phased release plan. Implementation was authorized on 2026-10-23.

- One React Native + Expo + TypeScript mobile codebase, with EAS builds and submissions for iOS and Android.
- Supabase Auth and Postgres with tested row-level security; no separate general-purpose API server. Administrative credentials stay server-side; a small authenticated server function handles account deletion.
- Email/password sign-in with email verification and password reset. Configure production SMTP. Store sessions using platform-protected storage.
- Typed, versioned, independently reviewed lessons bundled with app releases; no CMS.
- Initial curriculum target: three micro-lessons and a small repeatable exercise bank for a useful five-minute workout. Exact topics, tuning, examples, counts, and instructional content require separate review and explicit approval before publication.
- Progress uses completed-session records with stable IDs, user ownership, content version, completion time, and summary results. Derive completion and best results from those records. Retries must not duplicate sessions, and concurrent device completions must survive.
- Local cache and pending-write queue support offline practice after successful sign-in. Unfinished exercises resume on the same device; completed practice and next-lesson progress synchronize across devices. Mid-question cross-device handoff is outside v1.
- Show understandable local-save, syncing, synced, and retryable-failure states. Isolate pending data by account; define sign-out handling before implementation.
- Minimal flow: Today, exercise, answer explanation, session summary/progress, and repeat or continue; introduction/sign-in and account/settings support that loop. No elaborate lesson map, achievements system, or scheduling algorithm.
- One repository for the app, lesson data/validators, database migrations, and a static landing page. Keep learning/progress logic separate from UI and networking.
- Static website includes screenshots, live store links when available, privacy, support, and an external account-deletion request route. No web practice app is required.
- Delivery phases: release foundations; one complete cross-platform vertical slice; small validated practice loop; device/store beta and website; submission and public release in both stores.
- Release gates include independent content approval, deterministic learning/progress and sync tests, access-control/deletion verification, accessibility checks, real iPhone/Android testing, reproducible builds, and working cross-device recovery.

## Still unresolved

Exact curriculum and content approval; app icon final art and asset licensing; detailed schema and sign-out behavior; domain hosting; operating budget and actual service purchases; developer-account readiness and applicable testing requirements; target audience and launch territories; privacy/retention details; trademark clearance. Analytics is not required for v1 and no provider is selected. Approval does not resolve store review acceptance of required sign-in or authorize publication of unvalidated content.

## Implementation authorized 2026-10-23

- Resend is the approved production email provider, connected through Supabase custom SMTP. Secrets remain server-side.
- User authorized implementation. Reference screenshots are conceptual visual references only, not approved instructional content.

## Clerk + Supabase approved 2026-10-26 (current architecture)

- Clerk replaces Supabase Auth for account creation, verification, recovery, sessions and sign-out. Use the user-selected Clerk application `app_3LEp8Y4gFNfIgvzsMNi5ywT93og`; do not create a replacement application.
- Retain Supabase Postgres and its managed Data API for progress. Use the supported Clerk third-party auth integration, fresh Clerk session tokens and ownership policies based on JWT subject. No separate general-purpose API server, Convex or standalone Neon backend.
- The user explicitly approved the auth migration. Existing remote accounts and data have not been inventoried; do not assume they are absent or automatically replace their IDs.
- Earlier Supabase Auth/SMTP choices are superseded for authentication. Resend remains the selected email provider where needed, but its role with Clerk must be verified/configured; no Clerk-to-Resend integration is assumed.
- Account deletion must remove both Clerk identity and Supabase progress through verified server-side coordination; the former `auth.users` cascade cannot provide this after migration.

Implementation status 2026-10-26: linked the existing BanjoBrain Clerk application after user-confirmed host login, retrieved development configuration, and migrated the local app to Clerk. Supabase migration and local policy regression checks are ready; remote issuer setup and any existing-user cutover remain pending.

Remote setup status 2026-10-26: Clerk development session role claim configured, Supabase project `lrtcwwxpitewiwoozwgj` linked, and both progress migrations applied after verifying there were no public tables or progress records. One existing Supabase Auth account was preserved. User approved the Supabase trust connection for `https://singular-tick-4907.clerk.accounts.dev`; the dashboard confirms it is enabled. Anonymous and forged-token API requests are denied. Real-user/device and cross-device verification remain outstanding.

## Development progress verification approved 2026-10-26

- User approved a development-only test session to verify saving, retries and cross-device recovery before lesson approval.
- Test sessions use a reserved lesson identifier, remain outside practice totals, and have no instructional content. Controls are guarded by `__DEV__` and absent from release builds.
- Phone verification reported by user: Clerk Google sign-in succeeded, session survived closing/reopening, and Supabase returned zero completed sessions. This establishes sign-in, persistence and reads on that phone, not cross-device writes.
- Local pending progress is retained on sign-out, isolated by Clerk account ID, and retried only when that account returns. Account deletion must later purge its local cache and cloud history.

Implementation status 2026-10-26: user reported successful development-session recovery on a second mobile device. This verifies real-device cloud writes/recovery for the same Clerk account. User authorized the next account-deletion implementation. A confirmation UI, verified server endpoint, durable cleanup queue, upload blocks and scheduled retries were implemented and deployed to development. No user account was deleted during implementation. Seven-day completed-job cleanup is an implementation retention setting requiring review in the release privacy policy, not a new user-approved legal policy.

User-reported device verification 2026-10-26: keyboard visibility adjustment works, and the user confirmed the account-deletion flow works. This records the reported result; independent checks of the deleted identity, cloud rows, scheduled-failure retries and other-device cached state were not reported.

## Starter content accepted with requested clarification — 2026-10-26

- User reviewed the illustrated three-lesson starter set and said it looks good: open G, C/D major barres, and G–C–D–G using strings 4–1 in standard open G, omitting string 5.
- User requested explaining the nut/barre connection. Added the nut as a fixed barre at conceptual fret zero, explicitly distinguished from making a fingered barre. The fifth string is excluded from that full-length-nut analogy.
- The reviewed artifacts have been updated; app integration and production-device diagram QA remain pending. No new voicing or fingering was added.

Approved diagram orientation 2026-10-26: user requested string 5 at the bottom, ascending through 4, 3, 2 to string 1 at the top. Use this tab-style orientation for horizontal fretboard diagrams; continue labeling any serialized fret-list order explicitly.

Implementation status 2026-10-26: after user acceptance of the revised diagram orientation, the reviewed starter set was integrated into the development app with practice prompts, immediate quiz explanations, score summaries, stable-ID cloud completion and same-device unfinished-workout resume. No additional lesson content was introduced. Native diagram/player device QA remains pending.

UX direction requested 2026-10-26: user confirmed lessons function but said they do not feel like a game and contain too much reading. Refocused the existing player on one diagram/task at a time, concise prompts, progress feedback, optional explanations and a tap-the-string root challenge. Approved musical facts, answer keys, scoring and persistence remain unchanged; phone UX validation is pending. No reward economy or expanded curriculum was added.

Audio requested 2026-10-26: user selected the banjo samples in `gleitz/midi-js-soundfonts/FluidR3_GM/banjo-mp3`. Added user-initiated chord and individual long-string playback using a pinned ten-file subset of the approved voicings' notes, plus in-app attribution. Fifth-string omission, musical content and quiz scoring remain unchanged. Expo Audio is used without recording or background-playback permissions. Device sound QA remains pending.

Fretboard anatomy refinement requested 2026-10-26: user specified a neck notch extending from the nut through the fifth fret, where the neck widens for the short fifth string. Added the stepped outline to the existing horizontal diagram; string 5 remains at the bottom and starts at physical fret 5. The reference chart is used for anatomy only, not lesson notes or chord data.

## Visual direction selected — 2026-10-26

User selected the third displayed revised practice mockup (exec-33da70bb-5afd-4e58-80f3-ce9fae98243a.png) and authorized implementation. Preserve the original thumb-pick mascot, large friendly slab headline, prominent horizontal fretboard, circular note controls, short mascot guidance and rust primary action. Use solid colors without textures or gradients. The neck notch reaches physical fret 5, where string 5 starts; string 5 stays at the bottom and is marked omitted in these lessons. Generated fret numbers and musical marks are conceptual; implementation continues to use approved lesson data. Earlier notch feedback referred to design exploration, not a separate app change.

## Practice-first content organization — 2026-10-26

User confirmed the current visual implementation looks good and works on mobile, but described the content as incoherent. Primary product experience is daily banjo drills to build practical muscle memory and on-demand chord/key/scale fluency for jams. Secondary content is music theory for banjo players, complementing the drills for beginners and more experienced players seeking a refresher. This is approved product hierarchy, not approval of comprehensive v1 coverage or any new musical examples. Proposed navigation, drill sequence, curriculum and rollout are separated in docs/content/CONTENT-ARCHITECTURE.md. The attached D-shape ChatGPT screenshot is an organizational reference and remains unvalidated as lesson data.

Content drafting authorized 2026-10-26: user accepted the next step of rewriting one complete barre drill for review before changing navigation or the player flow. Draft is docs/content/DRILL-01-MAJOR-BARRE.md. This authorizes drafting, not approval of the proposed practice/recall/reflection sequence or new progress fields. It reuses only the previously approved C-at-5 and D-at-7 voicings.

Barre-drill content approved 2026-10-26: user accepted the drafted “Find C and D with one shape” practice round, including guided C/D playing, C–D–C repetition, hidden-diagram recall, D–C–D application, reflection and faster repeat entry with optional guidance. This is approved for implementation. Preserve the distinction between practice completion, self-reported confidence and quiz results. New progress storage fields/rollout remain implementation design rather than new assessed-playing claims.

Metronome requested 2026-10-26: user requested tempo-controlled practice timing with a spoken four-beat “1, 2, 3, 4” count-in from their supplied ElevenLabs recording. Prepared isolated normal/fast pitch-preserved WAV counts and 60/140 BPM audition tracks without modifying the Downloads original. Audio engine and development-build versus Expo Go choice remain undecided; user asked about Tone.js. Timing guidance does not imply microphone-based performance assessment. No metronome runtime is yet implemented.

## Development builds and native metronome approved — 2026-10-26

User approved moving from Expo Go to a BanjoBrain development build with React Native Audio API, keeping Expo and Fast Refresh. Both platforms requested, starting with iPhone. Configured app.banjobrain.mobile for iOS/Android and linked the Expo project @colynb/banjobrain (b1f39afa-9145-4f47-9b08-de89d4ba870b). iOS compiled and installed in the simulator and on the user's connected iPhone; user trusted the development profile and reported the app works on-device. Android EAS development build 44b6caef-0afb-4323-8c9c-c79e505fc853 finished; Android physical-device verification remains outstanding.

Added a foreground metronome to the current player's practice phase: 40–160 BPM in five-BPM steps, four separated spoken counts followed by continuous accented four-beat clicks. Sounds run on a native audio-clock buffer loop, with no per-beat JS timers; JS polling only updates the display. Tempo changes require Stop and a fresh count-in. Stops on navigation/unmount, backgrounding, interruption or headphone disconnection. Screen-awake request is limited to active mobile playback. No microphone assessment or new completion scores. New approved barre content flow is still a separate, unimplemented slice.

Count-off refinement approved 2026-10-26: user confirmed hearing metronome playback on the iPhone and requested the exact four-bar pattern `1 * * * | 2 * * * | 1 * 2 * | 3 * 4 *`. Implemented 16 quarter-note beats with spoken cues at zero-based offsets 0,4,8,10,12,14; stars are unspoken clicks. Clicks continue under spoken cues and through the following playing downbeat. Counter shows count-off bars 1–4. This supersedes the earlier single-bar spoken count-in; no universal convention beyond the requested pattern is claimed.

## Bluegrass tempo convention approved — 2026-10-26

User approved the recommendation after comparing with Strum Machine: BPM counts the main half-note foot-tap pulse, two pulses per standard measure. Four quarter-note slots occupy each measure. Optional quieter in-between clicks default on; turning them off preserves tempo and bar length. Display explicitly says “Bluegrass BPM · 2 foot taps per measure” with 1 & 2 & or 1 2. At 60 BPM the main pulse is once per second, subdivisions twice per second, and a measure lasts two seconds. Preserve the requested count-off in 16 quarter-note slots: voice times at 60 BPM are 0,2,4,5,6,7 seconds; playing starts at 8 seconds. This supersedes earlier quarter-note BPM timing documentation.

Voice trial requested 2026-10-26: user supplied the Nichalia Schwartz “Bright and Friendly” ElevenLabs recording and asked to try it instead of Hope. Split the new four-word recording with fresh boundaries and regenerated normal/fast pitch-preserved WAVs. The active metronome now uses this voice with unchanged bluegrass BPM, four-bar spoken pattern and click controls. Both Downloads originals remain unchanged; previous Hope source and manifest are retained for reverting. This is a voice trial, not a final release-voice selection. All 32 existing tests pass, including word fit throughout the supported tempo range.

Voice trial requested 2026-10-26: user supplied a new Hope “Professional, Clear and Natural” recording and asked to try it. This is now the active voice, with fresh per-word cuts and normal/fast pitch-preserved WAV variants. Count-off pattern, bluegrass BPM, click options and timing behavior are unchanged. Preserved Nichalia source/manifest alongside the earlier Hope source for reverting; all Downloads originals are unchanged. This remains a trial, not a final release-voice choice. All 32 tests pass, including word fit at every supported tempo.

Voice trial requested 2026-10-26: user supplied the “Music teacher” ElevenLabs recording. It is now the active voice; regenerated word clips and pitch-preserved faster variants with fresh boundaries. The preceding Hope Professional/Clear/Natural source and manifest are preserved separately for reverting. Both timing convention and count-off remain unchanged. All 32 tests pass, including word fit across supported tempos. Final voice selection remains unconfirmed.

## Mobile application navigation requested — 2026-10-26

User requested a cohesive mobile app experience with clear navigation, account settings, daily drills and Learning. Implemented fixed bottom tabs: Daily Drills (default), Learning and Account, using the existing approved visual style. Daily Drills presents one start/resume action and the existing progressive drill list. Learning presents three topics drawn from approved starter teaching, with related-drill links. Account owns profile identity, Progress & sync, sound credits, sign-out and account deletion. Development sync tools move into a collapsed development-only section of sync settings. Focused player hides tabs and has a pinned exit back to the originating section; Android hardware Back follows this structure. Existing progress/auth/deletion semantics and musical content are retained. No new practice-confidence schema or replacement barre flow is implemented by this navigation change.

Verification: browser walkthrough at a 390px app width covered tabs, topic → drill → topic, exit/resume at the saved practice step, full first-round completion, next-drill unlocking, account subpages and disabled account actions in the isolated preview. Fixed a web-only keyboard-helper error and selected-tab ARIA state. TypeScript, 32 existing tests and both platform JS/asset exports pass. Physical phone checks of the new navigation, Android Back and keyboard placement remain pending. Preview is explicitly labeled and uses in-memory data, not cloud/account actions.

## Updated handoff and pattern-first slice — 2026-10-27

User supplied the updated handoff and explicitly requested the smallest React Native/Expo MVP and one complete Today → Learn → Play → Check → Complete → Today slice. Approved design intent: four root tabs Today / Learn / Practice / Progress; avatar opens account/settings; no tabs in focused or secondary screens; flat cream/evergreen/navy/rust palette, one display headline and the existing thumb-pick mascot. Relationships and transfer support repeated daily practice; completion of a daily goal is distinct from unit mastery. This supersedes the previous three-tab shell. Read MESSAGING.md and SCREEN_SPEC.md for current direction; source archive docs are preserved in docs/handoff-2026-10-27/.

Existing approved Expo/TypeScript, Clerk, Supabase, deletion flow, local progress queue and native audio clock remain in use. The archive's provider-undecided wording does not supersede later approved integrations. No new dependency, backend migration, monetization or Jam integration is needed for this slice.

Implementation choices (not new curriculum approval): a development-only, explicitly marked placeholder movement-rule lesson, with reserved __preview_ ID; guided and independent application checks with retry feedback; stable session/result IDs and saved-step resume; two first-attempt answer results in the existing completion schema. Preview history is separate from validated curriculum totals and unlocks. Existing checked C/D diagram primitives are reused; new teaching and exercise copy remains unvalidated. Production catalog excludes this placeholder. Review and explicit music-content approval remain required before shipping the new lesson. Architecture, scope, release gates and acceptance are in docs/implementation/PATTERN-FIRST-SLICE.md.

## Preferred screen-map reference — 2026-10-27

User said the newly attached screen map is closer to the desired app. Preserved as references/preferred-app-screen-map.png. Treat this as a stronger visual/organizational reference, not pixel-level approval of every screen, new feature, music diagram or sample metric. Emphasize a personal Today screen with three explicit workout-step rows, structured Learn/Practice lists and meaningful completion. Keep solid fills, existing scope, accurate generated fretboards, placeholder labeling and actual progress evidence; do not introduce invented streaks, reminders, catalog units or mastery percentages from the image. First refinement applies the Today hierarchy to the existing slice.

## Connected reference-led experience approved for implementation — 2026-10-27

User clarified that an isolated Today refinement was insufficient and approved implementing the connected screen system: Splash/Get Started → Why BanjoBrain → account entry → Today; coherent Today/Learn/Practice/Progress roots; avatar account; consistent focused concept/example/Play/Check/Complete screens. This authorizes implementation of the preferred reference's composition, not its inaccurate musical art, fictional progress metrics, reminders or expanded curriculum.

Implemented shared Introduction screens in the signed-out app and isolated development preview. Real account entry calls the existing Clerk hosted sign-in; restored active sessions open Today. The development preview explicitly simulates sign-in and changes no account/cloud data. New sessions save separate concept/example pages within Learn; older saved pattern sessions remain compatible. Root cards, path summaries, Practice availability filter, history view and centered Account follow one flat visual system. Counts and practiced-path progress derive from actual records; no mastery or streak claims added. Completion uses a flat dark navy surface. Existing assets reused, with no new services or native dependencies. Visual sign-off and musical content review remain outstanding.

Count-in voice replacement approved 2026-10-28: user supplied the ElevenLabs Megan — Warm & Trusted Training recording. Replaced the active source and regenerated the four isolated normal/fast counts, preserving the existing count-off pattern and tempo behavior. Original Downloads file remains unchanged.

## First played workout handoff — 2026-10-28

User requested implementation of BANJOBRAIN_CODEX_HANDOFF.md, exclusively the first playable vertical slice. Approved direction: Find the Same Note; exactly five intentionally ordered real-banjo exercises; contextual help and reference sounds; manual progression with no quiz/correct-answer gates; count-up time with a nonblocking five-minute guide; resume and fresh repeat attempts. Today foregrounds daily practice rather than calling it a daily goal. All workouts are accessible without prerequisite/difficulty/score penalties, and completion records practice rather than mastery. Keep the established shell, Clerk and visual design. This supersedes the earlier pattern quiz as the development Today entry, without discarding existing records.

Implementation choices are documented in docs/implementation/FIND-SAME-NOTE.md: separate definition/attempts, tested pitch source, independent timer and metronome starts, help/timer pause stopping sound, per-account local attempts keyed by ID, immutable completion history, and natural-note repeat variants. No cloud duration schema or false quiz scores introduced. New played-workout history is local only; sync design and hardware-in-hand UX remain unresolved. The handoff explicitly describes content as a proposal to validate, so musical review/release approval remains pending and the entry is development-only. No app-wide redesign or other workout expansion authorized by this slice.

## Curriculum reset: note locations only — 2026-10-28 (later update)

User explicitly scrapped the previous lesson/workout outlines and requested a fresh first lesson about finding every chromatic note on the banjo neck. This supersedes BANJOBRAIN_CODEX_HANDOFF.md's five-exercise workout contract, the starter chord catalog and the pattern quiz direction for the visible product.

Approved sequence, repeated in each part: A, A♯/B♭, B, C, C♯/D♭, D, D♯/E♭, E, F, F♯/G♭, G, G♯/A♭. Part 1 is open through fret 7. User explicitly chose frets **8–12** for Part 2. Include every string where the note is physically available, respecting the fifth string's start at fret 5; do not imply every note exists on every string within these limited ranges. Both sharp/flat spellings are shown for the common enharmonic pairs.

Approved interaction: the fretboard itself is the sound reference. Tap directly on a string/fret position to hear it. Remove the separate string-select buttons, fret buttons, selected-string/fret readouts and separate example-audio buttons. Optional position reveal remains a hint; examples are not permanently shown. Manual next/previous note actions do not grade physical playing.

The app now exposes only this Lesson 1 and its two parts. Today/Learn enter it; Practice is the standalone direct-tap fretboard reference; Progress records its practised parts. Auth, Account/deletion and established visual/navigation conventions remain. Earlier code/data are retained for compatibility, not presented as other lessons or workouts. New lesson data is versioned separately, saved locally per account/part/attempt; final lesson review, phone QA and new-lesson cloud sync remain pending. See docs/implementation/NOTE-LOCATIONS-LESSON.md.

## Learn knowledge base replaces active workouts — 2026-10-28 (latest)
**User-approved direction:** focus exclusively on freely browsable Learn content, with no workout/drill/practice-exercise/completion model. Categories: Fretboard Fundamentals; Find Your Notes (0–7, 8–12); Building Chords. Each long string has a piano comparison starting at its exact open-G pitch (D4, B3, G3, D3), covering fret 0–12. Either instrument highlights and sounds the corresponding piano and banjo pitch. Fifth string remains drawn with correct physical start, muted for these basics. Chords prioritize discovering notes over named shapes, G/C/D first and other natural-letter major roots afterward. No metronome.
**Implementation choices:** single Learn root with hierarchical Back navigation and avatar Account; no redundant inactive tabs. One-octave piano fits across the screen; tapping a piano key mapped to fret 8–12 selects the upper board range, with manual range choices retained. Show/hide reveals locations without grading. No new storage writes or cloud schema changes. Legacy saved attempts remain preserved. Piano samples are unmodified FluidR3_GM files from the same pinned source/license as banjo samples.
**Accuracy correction / release boundary:** 1–3–5 are major-scale degrees, not the third/fifth chromatic frets. Major triads use 0/4/7 semitones; A major is A–C♯–E. Natural roots may require sharp chord tones. This correction is tested and sourced; the prose/content is still draft pending user/content approval. Shape-recognition praise is a future possibility, not implemented; no acoustic listening or shape detection is claimed. Native device audio/usability review remains.

## Scales before chords — user-approved 2026-10-28
The user confirmed that Understanding Scales comes before Building Chords. Current order: Fretboard Fundamentals → Find Your Notes → Understanding Scales → Building Chords. Introduce half/whole steps, the major-scale pattern W–W–H–W–W–W–H, and numbered scale degrees before deriving 1–3–5. The initial scale example is G major on string 3, open through fret 12, with linked piano/banjo exploration. Freely browsable, no completion gates; new prose remains draft for content review.

## Fundamentals leads with piano — user-approved 2026-10-28
The Fundamentals index is primarily a review of piano keys and an introduction to banjo strings. Lead with the piano comparison immediately: playable keyboard, white/black keys, adjacent E–F and B–C, then connect one fret to the next key and introduce open-G string starting pitches. The index keyboard starts at first-string D4 and sounds matching piano/banjo pitches together. Detailed fret-spacing mechanics are optional, after the string links. Preserve existing string subpages and flat visual conventions.

## One shared string comparison — user-approved 2026-10-28
Fundamentals is now one page, not a string index with separate subpages. Default string 1 (D4); tapping any long-string position selects that string, shifts the piano to its actual open pitch (D4/B3/G3/D3), and highlights/sounds the tapped pitch on both instruments. One shared fretboard, no next-string links or separate selector buttons. Fifth string remains visible/muted. Existing two fret ranges and piano-key review remain.

## Separate instrument sounds — user-approved 2026-10-28
Piano taps play only piano; fretboard taps play only banjo. Highlight/position synchronization and string-dependent keyboard range stay linked. This supersedes paired simultaneous audio. Applies to Fundamentals and Scales; numbered scale-note buttons use piano. LearningSound mounts one player for the requested instrument.

## Explain degree numbering — 2026-10-28
User feedback: the lesson does not explain why B is 3 and D is 5. Scale and chord pages now explicitly count from the root, show all seven scale notes with numbered positions, then select 1/3/5. Explain that these are positions within the chosen major scale, not permanent numbers for letters or chromatic fret counts.

## Reinforce the major-scale pattern — 2026-10-28
User requested stronger reinforcement of whole–whole–half–whole–whole–whole–half. Show a repeated seven-step visual pattern with fret distances, tappable named G-major transitions, and contextual from/to-fret explanations beside the instruments. Explicitly identify B–C and F♯–G as the half steps; connect E–F♯ to preserving the recipe. No timing, quizzes or completion requirements.

## Continuous fretboard trial — user-approved 2026-10-28
Fundamentals and Scales use one horizontally scrollable open–12 fretboard, replacing their 0–7 / 8–12 switches. Selecting a piano key brings its corresponding fret into view; visible selections do not recenter unnecessarily. Preserve proportional fret spacing, 5th-string notch/start at fret 5, and separate instrument audio. Flat fretboard styling now matches the keyboard: off-white neck, restrained fret wires/inlays, active-string tint and solid rust selected-note marker. Find Your Notes retains its deliberately separated two reference ranges.

## Full-neck fretboards in the redesign prototype — user-approved 2026-10-28
In the more app-like Learn prototype (`docs/design/prototypes/engaging-learn/`), every fretboard is one horizontally scrollable open–22 neck, now including Find Your Notes. This supersedes "Find Your Notes retains its deliberately separated two reference ranges" (0–7 / 8–12). Inlays at 3, 5, 7, 10, 12 (double), 15, 17, 19, 22; proportional fret spacing; 5th string still starts at fret 5. Recorded samples stop at D5, so the prototype plays notes above fret 12 by speeding up the octave-below sample; real recordings up to about C6 are needed before shipping this in the app. The G-major scale example stays one octave (open–12). Not yet ported to the React Native app.

## User-owned banjo recordings — approved 2026-10-29
User confirmed replacing current banjo note sounds with their own 21 supplied natural-note MP3s (C3–B5). Piano remains separate. Implementation derives missing accidentals and C6 by one-semitone resampling of the nearest owned recording; all natural originals are unchanged. Shared native assets and the engaging-learn full-neck prototype use the replacement set. This is audio replacement approval, not curriculum publication approval.

## Guided lessons with tap coaching — user-approved 2026-10-29
In the redesign prototype (`docs/design/prototypes/engaging-learn/`), chapters become short guided lessons: a cover (why it matters, what you'll be able to do, step list), one-screen steps with a single instruction, the instruments, and Back/Continue, then a recap. Fretboard Fundamentals is the pilot (5 steps); other chapters follow once the pattern is approved. The home screen frames the four chapters as a path toward one goal: play any chord, anywhere on the neck.
This deliberately relaxes two earlier rules. (1) "No checks/grading": steps now respond to taps with coaching such as "That's F♯. G is one fret higher" — no scores, pass/fail, or stored results. (2) "No completion screens": each lesson ends with a recap of key ideas and a bridge to the next chapter — no badges or mastery claims. Continue always works and any step can be opened directly, so nothing is gated. Lesson wording remains draft pending musical review.
**2026-10-29 follow-up (user-approved):** the guided lesson pattern now covers all four chapters (5 steps each). The story runs: what frets do → find any note → line notes up into a major scale (W–W–H–W–W–W–H, numbered 1–7) → take 1, 3 and 5 to build a major chord. Earlier free-play pages remain as "Explore on your own", linked from each lesson's recap.

## Tune by ear — user preference 2026-10-29
Tuning guidance should encourage matching each string to the app's reference sounds by ear, not recommend a clip-on tuner, because listening is the skill the lessons build. The home screen's "Tune your banjo first" panel (prototype) explains open G, plays each string's reference note, and gives an ear tip (listen for the slow "wah-wah" beating until it fades).

## Chords are built, not memorized — user preference 2026-10-29
Building Chords teaches students to use their note-finding skills to choose one chord tone (1, 3 or 5) per long string and press them together, wherever is comfortable for their hand. There is no required shape: common chord-book shapes are presented as positions other players found comfortable, not rules. Coaching may suggest a closer note when a chord spans a big stretch, but never requires it. Applied in the prototype's Building Chords lesson (pick 1-3-5 from the scale, then build G twice, C and D).
**2026-10-29 refinement (user):** a fourth chord note is optional. Three strings holding 1, 3 and 5 is a complete major chord; a fourth string doubles one of them, and unfretted strings should be muted so they don't ring open. Shape wording should not suggest "anything goes": players choose voicings for their sound in the music and how they fit the hand, which is why common shapes are so widespread.

## Curriculum path: Notes → Chords → Progressions — user-approved 2026-10-29
The learning path after the current four chapters, worked out with the user:
- **Part 1, Know your instrument:** Fretboard Fundamentals, Find Your Notes (existing).
- **Part 2, How chords are built:** Understanding Scales and Building Chords (existing), then **Minor Chords** (1–♭3–5, measured from the chord's own root, e.g. Em, Am, Bm), then **Chords From the Scale** (stack every other note on each step of G major to find the family I ii iii IV V vi vii°; diminished appears here as the one unsettled chord, not as its own chapter).
- **Part 3, Making Progressions:** home and away (I, IV, V) → the pull back home (V, V7) → the minor relatives (ii, iii, vi) → **build your own** (a progression builder: arrange chords from the family, hear them looped, play them on the banjo) → **move it anywhere** (start the same numbers on a new 1).

Keys: the idea of home is taught early as "the 1" of the scale, but the word "key" is deliberately held back until "move it anywhere", where students need it to move a progression they made. Key as a performance choice (singers, capo, transposing) belongs there too. Songs remain out of scope; progressions are the target. Inversions/voicings up the neck were discussed but not yet placed. All new lesson content remains draft pending musical approval.

## Name it after they discover it — user-approved 2026-10-29
Music jargon is introduced only after the student has already done the thing it names. Picky then gives the word in a "There's a word for that" card ("You heard the cool kids use that word, and now you know what it means"). First use: Building Chords step 3 ("Find another G") names the banjo shape the student built (F shape, D shape or barre). Apply the same pattern to future jargon (e.g. key, I–IV–V, voicing).

## Chapter 5: Minor Chords — user-approved plan 2026-10-29
Built in the redesign prototype as a guided lesson using the same builder as Building Chords. Steps: (1) lower the 3 of a fretted G chord with the root on the 1st string (3rd string fret 4, 2nd fret 3, 1st fret 5; 4th muted) to B♭ and compare G major/G minor, then Picky names it "minor: 1, ♭3, 5"; (2) E minor; (3) A minor; (4) B minor, noting Em, Am and Bm only use notes of G major (a lead-in to Chords From the Scale); (5) a Picky-guided "your turn": build D major anywhere, change it to D minor, build D major somewhere else on the neck (the first chord stays faded), then flip that one too. Every chord-building step (Building Chords and Minor Chords) now uses a "Play your chord" button instead of the per-string "Your chord" slots; the fretboard dots carry the 1/3/5 labels. The ♭3 is always measured from the chord's own root. Notes are spelled by scale letter (B♭ in G minor, A♭ in F minor), and a major-3 tap in a minor step coaches one fret lower. The chord Explore page gains a Major/Minor switch and opens in minor from this chapter. Lesson prose and chord content remain draft pending musical review.

## Graduation cap marks things already learned — user-approved 2026-10-30
When a screen reminds the student of something from an earlier chapter (the "Use what you know" toolkit, "from the last chapter" labels), the label carries a small graduation-cap icon. Use it only for review of earlier material, not for new ideas.

## Chord shapes card: shape-first naming — user-approved 2026-10-30
Banjo chords are named by shape and fret ("D shape at the 7th fret"), not by inversion. After the student builds a second G in Building Chords, an informational card (not a Picky quote) titled "Chord shapes" names the shape they built and where it sits, with a link to a sheet showing the three movable major shapes and how G climbs the neck (open → F shape at 5 → D shape at 9 → barre at 12). Shapes are identified by chord degree per string (4,3,2,1): F shape 1-3-5-1, D shape 3-5-1-3, barre 5-1-3-5, within a 4-fret span; leaving out the 4th string doesn't change the shape name. No shape is named otherwise. Root position / first / second inversion appear only as an optional "theory-book note" in the sheet, because those names follow the lowest-sounding note and can flip when a string is left out even though the hand hasn't moved. Builder steps no longer show a lowest-note/inversion line; the Building Chords recap card is "Three shapes up the neck" instead of "Inversions". Wording stays draft pending musical review.

## No thick left-border accents on cards — user rule 2026-10-30
Cards and containers never use a thicker or colored left border as an accent (a common AI-design tic). Use a uniform border, background tint or icon instead, unless the user explicitly asks for a left accent.

## "What you know" is a button, not an inline panel — user-approved 2026-10-30
Chord-building steps show a full-width Play button with a plain text row below it (graduation cap, "Apply what you've learned", right chevron) instead of the inline toolkit panel. It opens a sheet listing earlier ideas relevant to the step (open strings, 1 fret = 1 key, E–F/B–C, the major-scale pattern, the chord's 1-3-5, and for minor steps the lowered 3), each tagged with the chapter it came from. Goal: less competing information on lesson screens.

## One size for card icon badges — user rule 2026-10-30
Round icon badges inside cards (coach check/tap, info "i", banjo icon in "Now on your banjo") all use one size, the `--badge` token (32px). New card icons use the same token.

## Task cards only where the target isn't shown — user-approved 2026-10-30
When a lesson step asks the student to find notes without a visible target (the fret isn't marked until they ask for a Hint), the instructions show as a carousel of cards above the fretboard ("Note 2 of 3 · Find F · on the 4th string"). The current card is centered, finished cards turn green and the next slides in, and the feedback box gives only feedback and the insight. Steps that already mark the next tap with a pulsing circle don't get cards; their feedback box gives the instruction. Currently used on Fretboard Fundamentals step 5 and Find Your Notes step 5 ("Your turn" steps). Card counters never say "Step", so they don't compete with the lesson's own step counter.

## Building Chords: build-any-chord "Your turn" — user-approved 2026-10-30
Building Chords has six steps: Pick 1-3-5, Build a G chord, Find another G, Build a C chord, Build a D chord, then "Your turn: build any chord". D is a regular build step like C. In "Your turn" there is no chord picker: the student taps any notes (one per string, at least three strings) and the app names the result ("Hey, you just built the A major chord!"). Recognition covers all 12 major and minor triads, spelled conventionally (B♭, E♭, A♭, D♭ major; C♯, F♯, G♯, D♯ minor). Only once a triad is recognized does the app know the root, so only then are the dots labeled 1, 3 (or ♭3) and 5. Minor chords count and get a teaser for the next chapter. Anything else (sus, 7th, clusters) is "not a major or minor chord, so I can't name it yet" — never "not a chord", since sus and 7th chords are real chords.

## Chapter 6: Seventh Chords (D7) — user-approved plan 2026-10-30
A new chapter after Minor Chords, so "Chords From the Scale" becomes chapter 7. It teaches the ♭7 the same way minor teaches the ♭3: D major's 7th note is C♯, and D7 uses C, one fret lower. Steps:
1. Hear D (0-2-3-4) vs the full D7 (0-2-1-4) by moving the doubled D to C. This step is for listening only, because 0-2-1-4 is a stretch.
2. Build the beginner D7, 0-2-1-0 (D A C D). It leaves out the F♯ (the 3) because the 1st string at fret 4 is an uncomfortable stretch. User confirmed teachers use this shape, not the stretch one.
3. C (2-0-1-2) to D7. The 2nd-string finger on fret 1 stays put, and only one new finger goes down. This is why teachers swap D7 in for D.
4. Full D7 up the neck: barre at 7 (A D F♯ A) plus the pinky three frets up on either outer string (1st string fret 10 gives A D F♯ C; 4th string fret 10 gives C D F♯ A). In a barre, the 4th and 1st strings both hold the 5, and three frets above the 5 is the ♭7. The 3rd-string root never moves (C7 at 5/8, G7 at 12/15). The banjo card also offers 0-5-7-7 (D C F♯ A), a full D7 that uses the open 4th string. Voicing rule: the ♭7 may replace a doubled 1 or 5, never the only root; the 5 is the safest note to drop. For example, 7-5-7-7 has no D left (A C F♯ A, the notes of F♯dim).
5. Your turn: G, C, D7, G. The D7 to G pull is described concretely as the 2nd string dropping from C to B.
All shapes were checked against the pitch model. Lesson prose stays draft pending musical review.

## Chapter 7: Chords From the Scale — user-approved plan 2026-10-30
The seven chords of G major are built from the scale by starting on any note, calling it 1 and taking notes 1, 3 and 5 (every other note; the earlier "skip one, take one" wording was dropped as unclear) and computed from it (not hand-entered). Shapes put the root on the 3rd string, the 3 on the 2nd and the 5 on the 1st, so they climb the neck: G 0-0-0, Am 2-1-2, Bm 4-3-4, C 5-5-5, D 7-7-7, Em 9-8-9, F♯dim 11-10-10. Quality is shown by fret gaps: 4 then 3 is major, 3 then 4 is minor, 3 then 3 is diminished. Steps:
1. Build chords from the scale: the step opens with G already built (G B D lit and numbered 1, 3, 5 in the scale strip, and shown on the fretboard). Tapping any other note builds that note's chord at once. The strip is fixed (G A B C D E F♯, letters only, no numbers and no rotation). Only the selected note is outlined (the standard selection style), and a colored line underneath spells out the chord ("Notes 1, 3 and 5: A C E"). Step 5 uses the same strip, adding "♭7: C". Earlier rotating, numbered and octave versions were dropped as confusing. The app also strums it and spells out the pattern ("Start on A, skip B, take C, skip D, take E"). The strip has 7 notes and teaches only stacking, while the fretboard teaches position: each chord always sits at its fixed spot on the ladder (G open, Am 2, Bm 4, C 5, D 7, Em 9, F♯dim 11). When G is selected, the fretboard shows both G shapes (open and the full barre at fret 12), with "Play open G" and "Play G at fret 12" buttons. An earlier version with an octave button and chords that kept climbing up the neck was dropped as confusing. Step 1 is exploratory: Continue is always ready, and the banjo card doesn't scroll the page.
2. Sort major and minor; F♯ stays "the odd one".
3. Where minor comes from: a W/H strip shows the steps inside each chord's 1-to-3 gap. G major has only two half steps, B–C and F♯–G. A 1-to-3 gap that crosses one shrinks to 3 frets, which makes the chord minor (Am crosses B–C, Bm crosses B–C, Em crosses F♯–G). F♯ crosses one half step in each of its two gaps. The step is done once Am, Bm and Em have all been tapped.
4. Two small gaps: compare F♯ A C with F♯ minor (F♯ A C♯) by moving the top note up a fret. C♯ isn't in G major, so F♯ gets the squeezed chord, which is only then named diminished (1, ♭3, ♭5).
5. D7 is in the scale: stack one more note on D to get C, making D7. A "No D" button then removes the root, leaving F♯ A C, the chord from step 4. So F♯dim is D7 without its root, and this payoff appears once, at the end. (Revised 2026-10-30 so steps 4 and 5 no longer both conclude "it's D7".)
6. Your turn: pick any three chords and play them as a loop, with a Play loop button.
Roman numerals are held for Part 3 (Making Progressions). While a chapter is the last one, its recap hides the "Where this leads" box. The "build any chord" step also recognizes diminished triads. Lesson prose stays draft pending musical review.

## Chord positions and neck areas in Chords From the Scale — user-approved 2026-10-30
Every chord in the scale is offered in all its close shapes on the top three strings from the nut through fret 12, calculated from the pitch model and labeled by frets (G: 0-0-0, 4-3-5, 7-8-9, 12-12-12). Step 1 shows a Frets row for the selected chord. The chosen shape is shown in full color and the chord's other positions faintly. Step 6 (make a loop) adds a Neck area switch: Usual, Near the nut, Middle, High. Each moves every chord to its shape nearest that area. Near the nut, all seven fit within frets 0–4 (G 0-0-0, Am 2-1-2, Bm 4-3-4, C 0-1-2, D 2-3-4, Em 0-0-2, F♯dim 2-1-4). Per-chord picks override the area. The finished loop reports its fret range and nudges toward Near the nut. Why: most teaching shows only the climbing "usual" positions, which hides that the scale's chords can be played in one spot. This replaces the earlier open-G / G-at-12 buttons.

## Boom-chick backing track in "make a loop" — user-approved 2026-10-30
Step 6 of Chords From the Scale replaces "Play loop" with "Play backing", which plays until Stop. Each chord gets one bar of bluegrass boom-chick: bass root on beat 1, a short damped strum of the chord in its selected position on beat 2, bass 5 on beat 3 (on G that is the D, the open 4th string) and the strum again on beat 4. Bass notes sit in the D3–C♯4 range. Tempo choices are Slow 80, Medium 100 and Fast 120 BPM. Notes are scheduled on the Web Audio clock for steady timing. The fretboard and chord chips follow each bar. Changing tempo, neck area or a position restarts the track with the new settings. The track stops when the student leaves the step.

## Make-a-loop chip picking — user-approved 2026-10-30
In step 6 of Chords From the Scale, the chord chips themselves are the loop; there are no separate 1-2-3 slots. Tapping a chip picks it, shown with a dark outline, and picked chords play in the order tapped. Once three are picked, the other chips dim and are disabled. Tapping a picked chip un-picks it and re-enables the rest. While the backing track plays, the chord currently sounding gets a red ring.

## Lesson clarity review — user-approved 2026-10-31
A review of all seven chapters found that "1, 3, 5" meant two different things. The fixes:
- **One meaning of 1, 3, 5.** Chord tones are always counted from the chord's own root, as in Building Chords and Minor Chords (A minor is 1, ♭3, 5). Chords From the Scale no longer says "call it 1". It builds chords by taking "every other note" of G major, with the notes listed under the strip as plain names. D7 is labeled 1, 3, 5, ♭7, with a note that D major's own 7th is C♯.
- **Each chord's own scale.** Every chord-building step shows that root's major scale above the board, with 1, 3 and 5 lit. Minor steps also show the 3 dropping one fret (G♯ → G).
- **Counting line.** In Chords From the Scale, the W/H recipe bar is replaced by a chromatic counting line that runs from the chord's first note to its last. Notes outside G major are faded, and brackets mark the two gaps. A big gap is 4 frets and a small gap is 3: big then small is major, small then big is minor. The small first gap is tied back to the lowered 3 from Minor Chords. Step 3 rings the scale's tight pairs (B–C, F♯–G), which explain the minor chords.
- **Smaller fixes:**
  - Fretboard Fundamentals avoids ♯ names and "letter neighbors" before Find Your Notes introduces them, and defines "octave".
  - "Build any chord" shows note names, not ♭ labels, for minor and diminished results.
  - The beginner D7 explains why the 3 can go.
  - The loop step no longer says any three chords will fit.
  - The Apply sheet credits E–F/B–C to Fretboard Fundamentals.

## E minor step builds E major first — user-approved 2026-10-31
Minor Chords step 2 is now "Turn E major into E minor". The student builds E major anywhere on the neck, guided by Picky with the E major scale strip shown. Then they make the one change, lowering G♯ to G, to get E minor. This repeats the major-to-minor relationship from step 1 (G → G minor), now with a chord the student built themselves. It reuses the guided flip from step 5 in a one-round form. Step 5 still flips D twice, in two places on the neck.
Extended 2026-10-31: E major and E minor compare buttons appear, as in step 1. After the flip, the student finds every common E major up the neck:
- F shape 2-1-0-2
- D shape 6-4-5-6
- Barre 9-9-9-9
- F shape 14-13-12-14

All four were checked against the pitch model. Their first E major counts if it matches one. Found spots stay faded on the board, and a chip row ("E major up the neck") tracks progress; tapping a found chip replays that chord. Chords that are valid but outside the four shapes get a nudge rather than credit. After each E major is found, the student flips it to E minor (drop the 3 one fret) before moving to the next spot. The mascot prompts "Now make it E minor". Progress shows in a **Positions** row placed between the scale strip and the fretboard. It has numbered dashed slots, one per position (four for E). The next open slot is selected automatically. A slot turns green, showing its frets, once both chords are built there. Slots fill in the order the student finishes positions, not in neck order, so any order works. Tapping a green slot brings that position's major and minor back onto the board for the E major / E minor buttons. The "Play your chord" button and the old "E major up the neck" chips are removed. The four positions stay fixed between the nut and fret 14, with no octave repeats: a shape played 12 frets higher (D shape at 16-18, barre at 21) doesn't count. The coach explains that it repeats an earlier position and points the student back below fret 14. The opening line says "E major has 4 possible positions to choose from, between the nut and fret 14." The first chord's spot counts as done, since its flip already happened. The step completes when all four spots have both chords. The headline is "E major, E minor, and up the neck".

## A minor step matches E minor — user-approved 2026-10-31
Minor Chords step 3 is now "A major, A minor, and up the neck", the same guided walkthrough as the E step. The student builds A major, flips it to A minor (C♯ → C), then finds and flips all four A major positions between the nut and fret 14:
- barre 2-2-2-2
- F shape 7-6-5-7
- D shape 11-9-10-11
- barre 14-14-14-14

All four were checked against the pitch model. The scale strip, Positions slots, compare buttons, celebration toasts and octave-repeat message work as in the E step. The banjo card keeps the old practice of switching between A minor and E minor.

## B minor step matches E and A — user-approved 2026-10-31
Minor Chords step 4 is now "B major, B minor, and up the neck", the same guided walkthrough as the E and A steps (B major → B minor, D♯ → D). B major has four positions between the nut and fret 13, checked against the pitch model:
- open-string shape 4-4-0-1 (F♯ B B D♯)
- barre 4-4-4-4
- F shape 9-8-7-9
- D shape 13-11-12-13

The open-string shape was added after the user's own first chord (4-x-0-1) didn't fill a slot. Open-string voicings count as positions, as E's 2-1-0-2 already did. The closing message keeps the bridge to the next chapter: E minor, A minor and B minor only use notes from the G major scale. The banjo card keeps the G–Em–Am–Bm run-through.

All three walkthroughs: if the student's first major isn't one of the positions, the message after the flip says so ("That chord isn't one of the four positions, so slot 1 is still open"), so an empty slot is never unexplained.

## Minor Chords Explore is a free-play major-to-minor page — user-approved 2026-10-31
The Minor Chords recap's "Explore on your own" now opens a new page, "Any major, then its minor". It replaces the shared root/quality/shape picker, which was too complicated. The page:
- **Starts blank.** There is no scale strip and no 1-3-5 labels; dots show note names.
- **Step one:** the student builds any major chord, any root, anywhere on the neck including upper octaves, one note per string on at least three strings. The app recognizes and names it, with a celebration toast and a strum.
- **Step two:** the student turns it into that chord's minor by moving one note. Building a different major in the meantime switches the target.
- **When done:** "[Root] major" and "[Root] minor" buttons compare the two, and the board follows. The next tap on the neck starts a new chord. A "Minors you've made" line keeps a running list.

Copy says "its minor" (the parallel minor, lowering the 3), not "relative minor", which in music theory means a different chord (e.g. A minor for C major). Building Chords' Explore page was later simplified the same way (see below).

## Building Chords Explore is a free-play chord builder — user-approved 2026-11-01
The root picker, major/minor switch, shape list and 1-3-5 scale strip are gone. The page starts as a blank board ("Any major chord, anywhere"):
- **Build:** the student taps one note per string, on at least three of the four long strings, anywhere on the neck. Notes stay editable: tap again to lift, or Start over.
- **Recognize:** when the notes form a major chord, the app names it with a celebration toast and a strum, and the coach names the banjo shape (F shape, D shape or barre shape) and where it sits. Open G counts as the barre shape, with the nut as the barre. Chords that match no common shape are still praised as correct.
- **Other chords:** a minor or diminished chord is named, with a nudge to look for a major chord.
- **Running list:** "Chords you've made" lists each chord and shape once.

## Seventh Chords step 1 absorbs the beginner D7 — user-approved 2026-11-01
This replaces steps 1 and 2 of the Chapter 6 plan above. The chapter now has four steps: Add the ♭7, C to D7, Full D7 up the neck, Your turn.
- **Hear D vs D7:** step 1 still moves the doubled D down to C.
- **Hear where it pulls:** after the change, "C → D → G" and "C → D7 → G" buttons compare plain D with D7. Copy names the move "resolving": the C note in D7 steps down to B. The C chord first sets up G as home.
- **The 3 is optional:** after the first change to D7, the coach says the 3 is optional. The student can tap the F♯ (1st string, fret 4) any time to turn it off and on. With it off, the 1st string rings open D, so the chord becomes the beginner D7 (0-2-1-0).
- **Why players prefer it:** copy says many players hear the beginner D7 resolve more cleanly. Both outer strings stay on D, and only C→B and A→G move. It also avoids the fret 1 + fret 4 stretch.
- **Banjo card:** it now has the student play the two-finger D7 and follow it with G.
- **Old step 2:** the separate "D7 teachers start with" step is removed as redundant.
- **Framing (2026-11-01):** D7 is not presented as a teacher's shortcut for D. Copy says D and D7 both work before G, D7 adds the pull, and from C it's one finger away. "Beginner D7" became "two-finger D7", "most teachers start with" became "most players use", step 2's headline is "C to D7 is one finger", and the chapter subtitle is "What D7 adds, and why it leads to G".

## Students build every chord a step proposes — user-approved 2026-11-01
General rule for lesson steps: when a step asks the student to play a set of chords, the student builds each one on the fretboard, note by note. Playback buttons don't replace building, because the repetition is the point.
- **Seventh Chords step 4 ("Your turn: G, C, D7, G"):** the student builds all four chords in order, one note per string on at least three long strings (a fourth is optional), in any position on the neck. A valid chord strums but doesn't advance on its own: a "Next chord ›" button ("Finish" on the last) moves on, so a fourth string can still be added. The board doesn't snap back to the nut, and replaying a chip scrolls to where that chord was built.
  - Any correct voicing counts. D7 must include its D and its C; the F♯ and A are optional.
  - Wrong notes get named. Faint dots show the chord just built. Hint shows the suggested shape (G open, C 2-0-1-2, D7 0-2-1-0).
  - Finished chords become replay chips, and "Play all four" plays the progression back.

## Chapter navigation returns to the chapter overview — 2026-11-01
Inside a chapter's steps (and on its completion page), the header back arrow now goes to that chapter's overview page. Back from the overview goes to Learn. Tapping the chapter title above the step bars also opens the overview. Previously the back arrow skipped straight to Learn, so the overview was hard to get back to.

## Understanding Scales opens with "What's a scale?" — 2026-11-01
A new first step, before half and whole steps, lets the student hear what a scale is.
- **Two buttons:** "All 12 notes" plays every fret on the 3rd string, open to 12 (G to G). "G major scale" plays only frets 0, 2, 4, 5, 7, 9, 11 and 12.
- **Board:** during the scale, the notes it keeps show as labeled dots and the skipped frets fade.
- **Coach:** after both, it says the scale keeps 7 of the 12 notes, which gives the do-re-mi sound, and that the pattern of small and big steps comes next.
- **Gate:** Continue unlocks after both runs are heard.
- **Chapter:** outcomes and recap gain "what a scale is". The later "Hear it" step was removed as redundant, so the chapter stays at 5 steps.
- **Scale names sheet (2026-11-01):** after both runs on "What's a scale?", an info card appears: "Major is one type of scale…". Its link, "Scale names, and what bluegrass uses", opens a draft sheet with three parts:
  - A table of scale types: major, minor, major and minor pentatonic, blues, Mixolydian, Dorian, chromatic.
  - Modes, explained as major-scale notes started elsewhere (D Mixolydian from G major).
  - What bluegrass leans on, and why: G/C/D major keys, major pentatonic, Mixolydian twang ("Old Joe Clark"), blue notes (B♭→B on the 3rd string), minor/Dorian ("Shady Grove"), and its old-time/British Isles, gospel and blues roots.
  The content is pending musical review.

## Instruction card sits above the fretboard — user-approved 2026-11-01
On every lesson step, the coach/instruction card now sits above the fretboard. It goes below any widget above the board, such as the scale strip or Positions slots. Playback buttons and the banjo card stay below the board.

This is a deliberate exception to "fretboard content always comes first". On busy steps, such as the minor chord steps with the scale strip and Positions slots, the user accepted that the fretboard starts lower on the screen.

## Understanding Scales "Your turn" builds D major on the 4th string — 2026-11-01
This replaces "build A major" from 3rd string fret 2. The student builds D major from the open 4th string with W–W–H–W–W–W–H. The intro refers back to Fretboard Fundamentals ("each string starts on a different piano key").

The done message points out that the frets match G major on the 3rd string (0, 2, 4, 5, 7, 9, 11, 12). Only the string's starting note changes. The piano starts on D.

## Understanding Scales Explore: roots on top, open-string scales — 2026-11-01
- **Layout:** the "Start on" root picker now sits above the fretboard.
- **Strings:** D major is laid out on the 4th string and B major on the 2nd, the open strings that start on those notes. G stays on the 3rd string. C starts at fret 1 on the 2nd string, and E at fret 2 on the 1st string (user preferences). A and F still climb the 3rd string from G.
- **Coach:** it names the string, and for open-string roots adds "which starts on [root]".
- **Subtitle:** "Pick a starting note, then build the scale with the recipe: W–W–H–W–W–W–H."
- **Help sheet:** updated to match.
- **Build mode (2026-11-01):** the Explore page is now "Build any major scale".
  - **Building:** after picking a root, only the root shows. The student taps each next note on that string. The coach names the next step ("a whole step up, two frets" or "a half step up, one fret"), and the recipe bar fills in, with "?" for notes not yet placed.
  - **Wrong taps:** a wrong fret on the right string names the note and repeats the needed step. A tap on another string points back to the scale's string.
  - **Finishing:** the scale gets a celebration toast, then plays. After that, every note, the piano and "Play [root] major" work as before. The Play button stays disabled until the scale is built.
  - **Layout:** the coach card sits above the fretboard here too.

## Explore pages are reachable from the chapter overview — 2026-11-01
Each chapter overview with an Explore page now has a "Free play" section under the step list. It holds "Explore on your own", the same link as on the finish page. That covers Find Your Notes, Understanding Scales, Building Chords and Minor Chords. Back from Explore returns to the overview. The Scales Explore subtitle is now "Pick a starting note and build any major scale".
- **Steady instruction card (2026-11-01):** the card always reserves two lines of height. Within a step, or an Explore visit, it never shrinks back after growing, so changing messages don't make the fretboard jump up and down. The height resets on the next step.
- **Banjo card (2026-11-01):** each finished scale on the Scales Explore page shows a "Get out your banjo!" card with that scale's string and frets, plus the tuning link. The page scrolls to show it, as lesson steps do.

## Seventh Chords Explore: "Any major, then its 7" — 2026-11-01
A new free-play page for Chapter 6, built like the Minor Chords Explore page. It's linked from the chapter overview and finish page.
- **Build a major:** the student builds any major chord, anywhere on the neck. It's named with a toast.
- **Add the ♭7:** the student adds its ♭7 (e.g. C for D). Any mix of 1, 3, 5 and ♭7 counts, as long as the root and the ♭7 are there, so the 3 is optional as in the two-finger D7. Wrong notes are named, along with the chord's notes. Removing the root gets a nudge.
- **Compare and resolve:**
  - Buttons: "[X]" and "[X]7", plus a 4–5–1 progression button, "[IV] → [X]7 → [Y]" (C → D7 → G, A → B7 → E). It plays the 4 chord (a whole step below the root), then the 7 chord, then its resolution a 5th below. The 4 and landing chords are generated near the student's 7 chord: each is the closest complete voicing (all three chord notes, small stretch) from each string's nearest chord notes. From the open D7, that gives the familiar 2-0-1-2 C.
  - In the resolution, each string moves to the nearest note of the target chord, and the ♭7 visibly drops one fret.
  - A "Sevenths you've made" list keeps a running tally. The next board tap starts a new chord.
- **Help sheet:** a draft sheet explains the page.

## Blackberry Blossom card in Seventh Chords — user-approved 2026-11-01
The Seventh Chords index page has a "Common songs using 7th chords" section, between the step list and Free play. Its first entry, "Blackberry Blossom: B7 leading to Em, in the key of G", opens a draft sheet. (It was first an info card at the end of step 4. The user moved it so it isn't hidden.) Other chapters can add a songs section the same way.
- **Play buttons:** "Em → B → Em" and "Em → B7 → Em", played in rhythm at 100 BPM as Blackberry Blossom's phrase: 3 bars of Em (boom-chick), 1 bar of B or B7 as a forward-reverse roll, then 2 bars of Em. The roll is the standard 3-2-1-5-1-2-3-1 with the open 5th string (G) as a drone. The user chose this over a 4th-string substitute, accepting the G against B's D♯. The backing engine now supports roll bars (8 eighth notes). Playback stops if the sheet is closed. While it plays, the chord name that's sounding is highlighted in rust in the tapped button's label (Em, then B7, then Em), and the highlight clears at the end.
- **Explanation:** the tune's second part leans into E minor. B7 adds A, which drops to G, on top of B's D♯, which rises to E. It's a 7 chord resolving somewhere other than home (a secondary dominant), though the sheet doesn't use that term.
- **Banjo voicings** (strings 4→1, checked against the pitch model): Em 5-4-5-5 (G B E G), B 4-4-4-4 (F♯ B D♯ F♯), B7 4-4-4-7 (F♯ B D♯ A), the barre plus pinky from step 3 on the 1st string. It was first 7-4-4-4, but the roll skips the 4th string, so B and B7 sounded identical.
- **Background:** the user prefers B7 there in their own playing. Blackberry Blossom is a traditional tune, so it's free to use.

## Play buttons pulse while playing — 2026-11-01
Any button with the play icon gets a rust border and a soft pulsing ring from the moment it's tapped until its sound finishes. This covers lessons, Explore pages and sheets. The pulse continues through multi-chord sequences like C → D7 → G and stops about 1.3 s after the last note. Reduced-motion users get a static rust border instead of the pulse.

## Playback styles on chord free-play pages — 2026-11-01
The chord Explore pages (Building Chords, Minor Chords, Seventh Chords) have a "Play as" chip row: Strum, Forward roll, Backward roll, Forward-reverse, Foggy Mountain.
- **Scope:** every chord those pages play follows the chosen style, including recognition strums, compare buttons and the 4–5–1 progression. Sequences wait for each roll to finish. Picking a chip replays the current chord in that style, and the choice carries across pages.
- **Rolls:** one bar of eighth notes. Draft string patterns, pending musical review: forward 3-2-1-5-2-1-5-1, backward 1-2-3-1-2-5-1-2, forward-reverse 3-2-1-5-1-2-3-1, Foggy Mountain 2-1-5-1-3-1-5-1.
- **5th string:** always open G.
- **Missing strings:** a string the chord doesn't use rings open if its note is in the chord, otherwise it borrows the nearest used string's note.
- **Not included:** the note and scale Explore pages play single notes, so they don't get the picker.

## "See the scale" from any chord built in free play — 2026-11-01
On the Building Chords, Minor Chords and Seventh Chords Explore pages, a "See the [root] major scale ›" link appears once a chord is recognized. It opens a sheet with three parts:
- **The scale:** the root's major scale, for any root, spelled by letter (F G A B♭ C D E). The chord's 1, 3 and 5 are lit.
- **Minor and 7 chords:** a minor chord explains its ♭3 (e.g. "C♯ → C"), and a 7 chord its ♭7, each with a ♭ badge on that note.
- **Playing it:** a "Play [root] major" button, plus "On your banjo", which places the scale on the long string where the root sits lowest (F: 4th string from fret 3).
Minor chords show the major scale with the lowered 3, matching how the lessons teach minor, not a separate minor scale. The sheet is a draft pending review.
- **Chord sequences (2026-11-01):** multi-chord playback gives each chord one bar (1.36 s, eight roll notes at 170 ms) with no gap between chords. That covers the Explore 4–5–1 and the lesson's C → D → G, C → D7 → G and "Play all four". In Strum style, each chord in a sequence is a down strum, then an up strum half a bar later. Single chords still get one strum.

## Native app replaces the prototype; real sign-in — user-approved 2026-11-02
The user asked for the app to run end to end on their device "like a real app": splash, sign in / sign up, no demo screens. Choices made by the user:
- **Full native port** of the engaging-learn prototype into the Expo app (not a WebView). All seven chapters, their Explore pages and info sheets now live in `apps/mobile/src/learn/`. Lesson logic was ported line by line; wording and examples stay DRAFT pending musical review.
- **Sign-in methods: email + password, Google and Apple.** Native screens use Clerk Core 3 custom flows (email code on sign-up, email code on a new device, password reset by emailed code). Apple uses native Sign in with Apple on iPhone and Clerk SSO on Android; Google uses Clerk SSO. Apple is offered whenever Google is, as App Store review requires.
Implementation notes: launch is the native splash (mascot on cream) then the prototype's "Tuning up to open G" screen, which preloads the open-string sounds. Signed-out users see the welcome (Get started / I already have an account). Account shows the real name/email, Sign out and the existing verified Delete account flow. Each chapter's step is remembered on the device per account (`banjobrain:learn:v1:<userId>`); it is a place marker, not a score, and is not synced to the cloud yet. The design-preview harness and the retired Learn library/workout screens were removed from the app; older saved records and their logic/tests are kept. Audio now runs on react-native-audio-api for every note, strum and backing track.

## Bolder, game-like visual style — user-approved 2026-11-05
The user asked for a more modern, inviting look in the spirit of Duolingo and Simply Guitar: bolder color, solid backgrounds, more game-like. Splash and chapter-complete screens are full-bleed solid color, and every other screen ties in. Still flat: no gradients, photos or soft shadows.
- Splash: solid mustard. Welcome: solid forest with a large bobbing mascot. Sign-in pages: forest header band, form on cream.
- Home: forest header block; "Jump back in" card in that chapter's own color; chunky path cards.
- Chapters keep their own color: lesson, Explore and cover headers use it; the chapter-complete screen fills the screen with it ("Nice pickin'!", hopping mascot, step/idea/minute stats, recap, next chapter). This reverses the earlier "no completion flows" note for chapter completion only; nothing is scored.
- Only tappable things (buttons, tappable cards and rows) are chunky: solid face on a darker flat bottom edge that sinks when pressed. Information cards stay flat. No thick or colored left borders. The chapter-complete list is titled "Chapter recap".
- Fretboard content in steps stays on cream and comes first. Account uses a navy header block.

## 5th string always sounds — user-approved 2026-11-16
The 5th string is no longer muted anywhere. This supersedes "fifth string stays visible but muted" in fundamentals and beginner chord pages (2026-10-28), which had spread to every chapter except Find Your Notes. The app now uses the 5th string as a real string (break player, open-G drone in rolls), so it is drawn solid on every fretboard and a tap on it always plays its note. Lessons that work on the long strings (Fundamentals, Scales, Chords, Minor, 7th, Chords From the Scale) don't count a 5th-string tap toward the step; they play it and say it's the short 5th string, tuned to high G. Chord builders in Explore do the same and note that chords there use the four long strings. Content stays as before: chords are built on strings 1–4 and the scale example stays on the 3rd string. The 5th string still starts at fret 5, with its peg drawn there. Coach lines are draft content.
