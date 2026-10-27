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
