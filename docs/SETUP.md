# Development setup

## Current architecture

Expo/React Native + Clerk authentication + Supabase Postgres/Data API for progress. No separate API server. Do not enable a second Supabase Auth login flow. Resend remains the selected email provider where needed, but the former Supabase SMTP instructions are superseded: Clerk now owns authentication emails. Its production email configuration still needs verification.

## Mobile

Use Node 24 and npm. In `apps/mobile`, run `npm ci`. Supply these values in the ignored local environment file, using `.env.example` as the template:

- `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`: from the selected Clerk application.
- `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: from the intended Supabase project.

Only public configuration belongs in `EXPO_PUBLIC_` variables. Clerk secret keys, Supabase service-role keys, database passwords and Resend credentials must never enter the app bundle.

Run `npm run typecheck` and `npm test`. Start Metro with `npm start`. Sign-in uses Clerk hosted authentication (`useHostedAuth`), which supports Expo Go and native builds. Expo Go supplies a development callback; production requires registered iOS/Android identifiers and callback verification. Generate native builds with `npx expo run:ios` or `npx expo run:android` after selecting app identifiers and configuring platform tooling. Generated Expo icons are temporary scaffolding.

## Link the existing Clerk application

The selected application is `app_3LEp8Y4gFNfIgvzsMNi5ywT93og`. Do not create an accountless application or select another one.

1. The user runs `npx -y clerk@latest auth login` in their host terminal, as required by the supplied setup instructions.
2. Since Clerk is now installed locally, skip `init`. From `apps/mobile`, run `npx -y clerk@latest link --app app_3LEp8Y4gFNfIgvzsMNi5ywT93og`, then `npx -y clerk@latest env pull` for missing development keys. Preserve other environment configuration and never print existing environment files. Do not put any pulled secret key in client code.
3. Enable Clerk's Native API. Preserve the approved email/password strategy, email verification and recovery. Do not enable unapproved social providers. Register real iOS/Android identifiers before native/store testing.
4. Run `npx -y clerk@latest doctor`. Its generic recommendation for a secret key is not a reason to expose one in Expo.

CLI login and linking are complete for the selected application. Development keys were retrieved into the ignored `apps/mobile/.env.local` file. This change installed the SDK manually following the official Expo quickstart; it did not run `init` or create a Clerk application. Optional global Clerk agent skills were not installed.

## Connect Supabase to Clerk

1. In the selected Clerk application, enable the Supabase integration so session tokens include `role: authenticated`.
2. Add that Clerk instance as a Third-Party Auth integration in the intended Supabase project. Production and development issuers must be configured separately for their respective projects.
3. Apply the repository's SQL migrations in order. The second migration replaces UUID/auth.users ownership with Clerk subject IDs and uses `auth.jwt()->>'sub'` in RLS. No deprecated JWT template is needed.
4. Verify with two Clerk users and an unauthenticated client: each user can insert/read only their own records, anonymous access fails, updates/deletes fail, and expired/untrusted tokens fail.

Sources: https://clerk.com/docs/expo/getting-started/quickstart and https://supabase.com/docs/guides/auth/third-party/clerk

## Existing users and cutover

No remote user inventory or data changes have been performed. The Clerk migration intentionally aborts if completed sessions exist. Before deploying over existing accounts:

- Inventory Supabase users and progress; take a recoverable backup.
- Import users through Clerk's Backend API, preserving the Supabase UUID as `external_id`. Confirm supported password hashes before import; use an explicit reset plan if incompatible. Preserve verified identifiers and any OAuth account continuity if those exist.
- Prepare and review an explicit old UUID -> Clerk subject mapping. Do not infer identity ownership from client-supplied IDs or blindly match email strings.
- Coordinate rollout and session cutover: old Supabase sessions cannot authenticate the new app; users must sign in through Clerk. Avoid old/new clients writing against incompatible schemas simultaneously.
- Keep the old release/database backup recoverable until the new flow passes device and ownership tests. Do not apply the guarded migration to occupied data until a separate reviewed data migration is ready.

## Release boundaries

Account deletion must coordinate Clerk deletion and Supabase progress cleanup on the server, with verified requests and retry/reconciliation. Removing the old `auth.users` foreign key means deletion no longer cascades automatically. Do not expose a client-only deletion control that leaves cloud history behind. This remains a release blocker.

The starter lessons remain empty pending independent review and explicit approval. Practice, local persistence/upload queue, full deletion flow, landing page and store configuration remain unfinished. Auth SDK wiring and progress reads still require live configuration and native device QA.

## Verification

2026-10-23 baseline: typecheck, four progress logic tests, and iOS/Android JS exports passed. Exports are not native builds or device tests.

2026-10-26 migration:

- TypeScript and all four progress tests passed.
- Both iOS and Android JavaScript/Hermes exports passed with the Clerk plugins.
- Clerk doctor verified login, selected application access, link and development keys. Production instance setup and optional shell completion remain outstanding; doctor exits nonzero for its remaining warnings.
- Metro started on port 8089 and its status endpoint returned `packager-status:running`.
- `python3 supabase/tests/check_migrations.py` passed against a temporary local database using the local `postgres` role. It verifies fresh migrations, owner reads, account isolation, rejected cross-account inserts, denied updates/deletes, anonymous denial and the legacy-data cutover guard. Temporary database and temporary role changes are cleaned up. Its auth helpers emulate verified claims; it does not test token verification.
- Live Clerk sign-in, Supabase issuer integration and native-device UI remain unverified. No remote users, schemas or data were changed.

Dependency audit findings remain open. The original install reported five high-severity entries through Expo tooling; installing Clerk reported seven. Review compatible upstream fixes before release; no forced major downgrade or unverified override was applied.

## React renderer compatibility fix (2026-10-26)

Clerk installation allowed npm to resolve `react-dom` to 19.3.1 while Expo's React version remained 19.3.0. Loading `react-dom/server` reproduced the exact runtime mismatch. `react-dom` is now a direct dependency pinned to 19.3.0, matching React; the lockfile records the resolved pair. `src/react-versions.test.mts` loads the real renderer and renders a minimal element, so the mismatch is caught by `npm test` before bundling. Typecheck and all five tests pass after the fix. Metro was restarted with its cache cleared.

## Remote development setup progress (2026-10-26)

- Supabase CLI linked to the existing active BanjoBrain project `lrtcwwxpitewiwoozwgj`.
- Read-only preflight found one existing Supabase Auth account, no public tables and no progress records. The account was preserved; no users were imported, created or deleted.
- Clerk development session claims updated and read back as `role: authenticated`, with the existing default lifetime and clock skew preserved.
- Both repository migrations applied through `supabase db push` after a dry run. Remote verification confirms a text Clerk owner ID, RLS enabled, subject-based SELECT/INSERT policies, zero progress records, and both migration versions recorded.
- The original Supabase Auth account remains separate from Clerk identity; its continuity/import has not been resolved. There was no legacy progress to map.
- Supabase provider configuration and real-token/device verification are tracked in the current task report. Do not treat migration application alone as end-to-end authentication verification.

### Remote connection completed

The BanjoBrain Supabase dashboard now lists Clerk as **ENABLED** with issuer `https://singular-tick-4907.clerk.accounts.dev`. The user approved creating this trust connection at the save step. Local `supabase/config.toml` records the matching development domain; do not push its scaffold defaults over remote settings wholesale.

Read-only HTTP checks passed: anonymous progress requests and deliberately forged JWTs both receive HTTP 401. Re-run from the repository root with `node --env-file=apps/mobile/.env apps/mobile/scripts/check-progress-access.mjs` (adjust the env-file path if public configuration moves). No secrets are printed and no data is written.

Still required: real Clerk sign-in on devices, legitimate-token progress reads/writes, two-user isolation through the public API, restart/sign-out/recovery checks and cross-device progress. The database has no practice records yet. Migration application and forged-token denial do not establish successful legitimate access. Account creation is left to the user; no Clerk test users were silently created.

## Expo Go sign-in compatibility fix (2026-10-26)

The native `AuthView` was unavailable in Expo Go and displayed “unimplemented component.” Replaced it with Clerk hosted authentication using `expo-auth-session`, `expo-crypto`, and `expo-web-browser`; removed the native-components dependency/plugin and modal. The SDK handles PKCE, callback validation and session activation. Sign-in shows busy, cancellation and retryable error feedback. Clerk/Supabase identity and progress policies are unchanged. Typecheck, existing tests and both platform bundles are checked; actual phone sign-in/callback still requires user verification.

## Development progress save check (2026-10-26)

Reload Expo Go, then on Today find **Development sync check**. Select **Save one test session**. The app writes locally before contacting Supabase and should show **Synced**, with one test session and no added practice sessions. **Refresh / retry sync** reuses pending IDs rather than creating a new session. The test save button disables once any test session is present in that account's local/cloud history.

For offline verification, load/sync first, disable connectivity, save the test if none exists, and close/reopen the app. The record should remain local. Reconnect, then retry or foreground the app; sync also retries every 30 seconds while the signed-in screen is mounted. Same-account sign-in on a second device followed by refresh should retrieve the test result. Do not treat this as verified until observed on real devices.

Each account has a separate AsyncStorage document containing cached sessions and pending IDs. No tokens are stored in this cache. Sign-out retains the document for that account's recovery; a different signed-in account uses a different key. Per-account serialized operations prevent overlapping saves/controllers from overwriting a pending completion. Upload uses `ON CONFLICT DO NOTHING` and verifies the returned owner's stored result before clearing its pending ID. The cloud table remains immutable to clients.

Verification completed: TypeScript, all 14 tests, local SQL policy checks including duplicate inserts, and iOS/Android JS/Hermes exports pass. Tests cover disk failure/corruption, lost acknowledgements, offline restart, separate account queues, concurrent saves, simulated second-device recovery and actual Supabase query-builder semantics with controlled HTTP responses. Live uploads/cross-device recovery still need the phone test. Existing dependency-audit findings remain open.

## Account deletion (development deployment, 2026-10-26)

Account > Delete account presents an irreversible-deletion explanation and requires typing `DELETE`. Submitting erases this device's cached progress and pending queue, retains only a local deletion/upload-block marker, and sends a Clerk bearer token with explicit confirmation. The endpoint derives identity from verified claims; the expected-user field only guards against account switching and cannot select a different account.

The Edge Function verifies RS256 signature against the configured Clerk issuer's JWKS, token expiry/required claims and the live Clerk session's active status/owner. It rejects missing confirmation and identity mismatches. The Supabase legacy gateway JWT check is disabled for these two functions only; authentication is performed by the function. The worker uses a separate server-only secret.

Server sequence: persist a private deletion request (blocking further progress reads/inserts), purge progress, delete the Clerk user, purge again and mark complete. A database advisory lock coordinates upload insertion with request registration. A five-minute pg_cron/pg_net worker retries pending operations; no client session is needed after registration. Progress cleanup and Clerk 404 responses are idempotent. Pending jobs are never expired automatically. Completed job identifiers remain as upload-blocking tombstones for seven days, then the worker removes them. This exceeds the currently configured 60-second Clerk token lifetime. Privacy/backup retention wording still needs approval before release; do not lengthen token lifetimes beyond this blocking window.

`node --env-file=apps/mobile/.env --env-file=apps/mobile/.env.local scripts/deploy-account-deletion.mjs` deploys this development setup. It requires existing backend credentials, writes a restricted temporary secrets file, deletes that file afterward, stores the retry credential in Supabase Vault, and never prints credential values. It does not request deletion of any account. It targets the selected development project and rejects a production Clerk secret. Do not run `supabase config push` with scaffold defaults.

Verified: both Edge Functions type-check; six handler/coordinator tests pass; mobile typecheck and sixteen tests pass; local SQL tests confirm stale-token progress blocks and prevent arbitrary client queueing. Deployment smoke checks deny anonymous and invalid-token deletion, verify an empty worker run and an active retry schedule. The existing cloud test record and original Supabase Auth account remain untouched. Real destructive end-to-end testing is intentionally pending a disposable Clerk account and explicit user action.

Remaining release work: test deletion on a disposable account including another signed-in device, interrupted responses and server retries; provide the external deletion-request website required for Google Play; approve privacy/retention/support wording. Other devices cannot have offline files remotely wiped; deleted Clerk sessions prevent online access, and the app must not expose old-account data after sign-out. Previously preserved legacy Supabase Auth identities have not been mapped to Clerk and must be reviewed before release, not deleted by guessing email matches.

## Keyboard visibility adjustment (2026-10-26)

The authenticated screen now wraps its scroll area in React Native KeyboardAvoidingView (iOS padding / Android height), accounts for the top safe area, and scrolls the focused input above the keyboard with extra space for its primary action. Scrolling can dismiss the keyboard; taps on controls remain usable. The deletion field's Done key dismisses/blurs without submitting deletion. TypeScript and both platform exports were checked; visibility must still be confirmed on a phone. Hosted Clerk/browser fields are controlled by Clerk and the system browser, outside this native screen layout.

### User device verification update (2026-10-26)

The user confirmed keyboard visibility and account deletion work on their phone. No destructive agent test was performed. Separate verification of the Clerk identity/cloud-row outcome, interrupted-deletion retry, and behavior on the other previously signed-in device remains to be documented before release.

## Proposed starter content review (2026-10-26)

The three-lesson draft, source evidence and independently calculated checks live in `docs/curriculum/`. Run `python3 scripts/review-starter-curriculum.py` to validate pitches/answer keys and regenerate the illustrated HTML review. This is review material only: `apps/mobile/src/lessons.ts` remains empty. Explicit content approval and knowledgeable-player review are still required before integrating the exact lesson version. No older concept-image chord examples were reused.

## Approved starter lessons integrated (2026-10-26)

Today now offers the approved three-workout set, in sequence, with repeats after completion. Each workout presents the approved fretboard(s) and teaching text, an ungraded playing prompt, three single-attempt knowledge questions with immediate explanations, then a score summary. Quiz scores do not assess physical playing or claim mastery.

The review generator validates the approved source and writes `apps/mobile/src/content/starter-v1.json`; the app catalogs that bundled version with approval metadata. No instructional examples beyond the approved source are added. Native SVG diagrams use string 1 at top and string 5 at bottom, the fifth-string start at physical fret 5, third-string root markers, and four-long-string barres. The nut/fixed-barre clarification is included.

Workout phases and answers are persisted in the account's existing local progress document before the UI advances. Completion uses a stable session ID/time and atomically clears the unfinished workout while queueing its result. Same-device resume survives sign-out/restart; unfinished work is intentionally not synchronized across devices. Cloud completion unlocks the next lesson on other devices. Deletion clears the unfinished workout along with cached history and pending uploads.

Verification: curriculum validator, TypeScript, 22 mobile tests and both platform bundles passed. Tests use the actual bundled lesson questions for scoring, prevent skipped/changed answers, enforce account/content-version checks, and verify atomic resume/completion without duplication. The new native SVG/player screens still require actual iOS/Android visual, accessibility and interaction QA.

Phone check: reload Expo Go, start lesson 1, inspect diagram orientation and fifth-string geometry, progress through practice/quiz, close/reopen midway and choose Resume, then finish. Confirm the summary score, Today completion, sync status, lesson 2 unlock and same-account completion on another device. Do not infer that the app is grading microphone input or timing; it does neither.

## Shorter interactive lesson presentation (2026-10-26)

The player now defaults to a single diagram, a short prompt and one action. C/D/G diagram tabs replace stacked diagrams. Full approved teaching/fingering text remains under an expandable Why/playing-details control. Quiz prompts act as the single headline, choices use large tiles, and progress is shown across the round. The G-root question accepts fretboard-string taps or large numbered string buttons; both submit the original approved choice index to the same scoring model. Incorrect answers explain immediately; correct answers offer the explanation on demand. Completed results and same-device resume behavior are unchanged. Device layout, touch and accessibility QA still need user confirmation.

## Banjo note playback (2026-10-26)

Fretboards play a single long-string note when tapped, or the four sounding notes together with Hear chord. Numbered string buttons provide the same action with larger accessible touch targets. On the root-note quiz, a string tap also submits the existing answer; sound success/failure never changes scoring. The omitted fifth string has no playback target. No microphone, recording or background-playback permissions are enabled.

Ten unmodified MP3s (168,282 bytes) are bundled from the user-selected `gleitz/midi-js-soundfonts`, `FluidR3_GM/banjo-mp3`, pinned to commit `044fab8e1456bfafc5776e86dfd6bb8697149aef`. The source README identifies FluidR3 as CC BY 3.0 US; its separate MIT repository notice is also included. Account > Sound credits exposes attribution, source/license links, change notice and repository license. Provenance, hashes and source snapshots live alongside the assets. F#4 explicitly maps to the Gb4 file (same equal-tempered pitch), retaining the correct F# spelling for D major.

`python3 scripts/fetch-banjo-samples.py` restores missing/changed files from the pinned manifest; `python3 scripts/verify-banjo-audio.py` verifies hashes, FFmpeg decoding and measured fundamental pitches. All ten estimates are within eight cents of their intended pitches. This is a sample check, not device-audio QA or a tuner feature.

Expo Audio handles player lifecycle. Each chord has four separate voices, including repeated chord tones. Changing the chord remounts voices to prevent playing stale samples; replay seeks to zero, chord playback uses reduced per-voice gain, delayed requests are cancelled on chord/background changes, and players are released when the screen unmounts. Playback is user-initiated, not a sample-accurate metronome. Local bundled assets work offline in installed native builds; Expo Go needs Metro to fetch development assets initially.

TypeScript, all 27 mobile tests and both platform exports pass. Actual iOS/Android playback quality, device volume/silent-switch behavior, rapid replay and sound interruption remain for phone verification. Reload Expo Go after the dependency change and try Hear chord plus individual string buttons on G, C and D.

## Selected visual implementation — 2026-10-26

Implemented the third selected revised practice mockup in the existing Expo app: bundled Caprasimo display font (OFL notice in assets/fonts), transparent pointing mascot, solid app surfaces, segmented progress, circular note controls, outlined sound action and short mascot guidance. Today uses the same palette/type/buttons. The code-rendered fretboard keeps approved pitches and an exact physical-fret-5 neck shoulder; generated image musical marks are not source data. New dependencies: expo-font and Ionicons; react-native-web supports a development-only visual harness at `http://127.0.0.1:8093/?design-preview`. This harness has no account/cloud writes and is guarded by `__DEV__` plus web platform. Normal mobile sign-in remains required.

Browser visual comparison, full lesson interaction, TypeScript, 27 tests and both platform Expo exports passed. See design-qa.md and docs/design for evidence and responsive deviations. Physical-device visual/accessibility validation and native store builds remain outstanding. Mascot generated with the built-in Image Gen tool from the approved concept/reference; project asset assets/mascot-guide.png. Asset prompt: isolate the pointing full-body thumb-pick guide with coherent wraparound opening, blade/rivet, navy arms, gloves and rust boots, transparent background, flat cream/navy/rust/tan palette, no UI or text.

## Custom development clients and metronome — 2026-10-26

User approved moving to custom Expo development builds, both platforms starting with iPhone. Added expo-dev-client, React Native Audio API, Expo Asset and KeepAwake, stable app identifiers and EAS profiles. iOS compiled and installed locally on simulator and physical iPhone; user reported launch after trusting the developer profile. Android development APK finished on EAS (build 44b6caef-0afb-4323-8c9c-c79e505fc853). Full install links and verification boundaries are in docs/builds/DEVELOPMENT.md.

Metronome uses four independently scheduled, split voice samples then a native-looped four-beat PCM click buffer, with no per-beat JS scheduling. 40–160 BPM in five-BPM increments; foreground only; stop/restart for tempo changes. Thirty tests and final exports pass. Device count-in/timing feedback and Android install verification remain outstanding at this entry. This slice does not implement the separately approved new barre practice flow or alter quiz/progress semantics.

## Mobile shell — 2026-10-26

Signed-in UI now uses MobileExperience.tsx: pinned section header, keyboard-aware scrolling content and fixed Daily Drills / Learning / Account tabs. Player hides tabs while retaining a pinned exit; its return destination is the originating Daily Drills page or Learning topic. Android hardware Back exits details/player before returning to Daily Drills. Leaving a player preserves the saved workout through the existing progress controller and unmounts audio. Account deletion retains the existing verified endpoint and typed confirmation. No new backend fields or musical examples were introduced.

The design-preview URL now previews the entire shell with in-memory progress. Account mutations are disabled; header/status identify preview mode. Its controller has the same interface as the live useProgress controller. A complete preview round returned to Daily Drills with saved feedback and unlocked the next lesson. Production sign-in is still required; fixture entry remains guarded by __DEV__.

Browser screenshots: docs/design/app-navigation.png and shell-{drills,learning,account}.png. Native recheck is still required for Android hardware Back, safe-area positioning, large text and keyboard visibility on the account-deletion page. TypeScript and 32 tests pass; iOS/Android exports are in /tmp/banjobrain-app-shell-final. These are JS/asset checks rather than new native store builds. Reload the installed development app; no native rebuild is needed for this slice.
