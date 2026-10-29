# Smallest viable BanjoBrain implementation — 2026-10-27

## Confirmed

Free independent iOS and Android store apps, required accounts and completed-progress sync, a small reviewed curriculum, a minimal landing page, flat solid Americana palette, one display headline per screen, coherent thumb-pick mascot. Latest handoff supersedes the three-tab/memory-first direction: Today / Learn / Practice / Progress; account from avatar; goal-driven Learn → Play → Check → Complete → Today; understanding and transfer before repetition. Board images contain no approved lesson data.

Already approved and implemented: Expo/React Native/TypeScript development clients, Clerk, Supabase Postgres/Data API with subject-based RLS, local per-account progress queue and coordinated deletion. Keep these. The handoff's older technology-undecided text is historical, not a request to rebuild auth/backend.

## Smallest architecture / screen map

- Existing Expo app and state-based routes for four root destinations and a separate focused session. Avatar opens existing account/settings. No new navigation, CMS or state-management service.
- Today: one capability goal, Learn/Play/Check status, start/resume, and goal-completed state. Today's completion uses the device's local calendar date; learning history remains all-time.
- Learn: one available preview lesson and existing approved reference topics; no imaginary locked catalog.
- Practice: replay available activities. Progress: actual completed-session history and in-app check evidence, separating preview activity and physical playing claims.
- One typed, bundled placeholder lesson demonstrates a movement rule using existing checked C/D diagram primitives. New teaching/check wording remains unvalidated. Banner on every focused screen and the Today goal; development builds only. Release catalog excludes the placeholder until validation/approval.
- Pure session transitions preserve selected answers, retries, completion timestamp and stable session ID. Existing finished/unfinished records retain their original versions. New flow uses existing stored workout shape with an optional pattern-state extension; no database migration.
- Existing owned completed-session records store two application-check results. Placeholder lesson ID has a reserved prefix and never counts as validated curriculum, mastery or real lesson unlocks. Existing offline queue, immutable-ID retries and cross-device history are reused.
- Existing generated fretboard, note samples, audio-clock metronome and mascot. No concept-image musical diagrams or extra mascot design cycle.
- Static landing page/privacy/support/store metadata remain separate release tasks, outside this one vertical slice.

## Proposed slice content / acceptance

Goal: apply one major-chord movement rule to a different root. Learn shows the relationship and an example. Play asks for a transformed fret position, gives a hint and explicit Check. Check asks for reverse application independently. Incorrect answers explain and retry; neither phase can be skipped into success. Complete describes what the in-app answers demonstrated and disclaims listening/playing assessment. Save returns to Today and marks the current daily goal complete, independently of unit mastery.

Success: complete all six destinations; explicit placeholder labels; no tabs during focus; pinned main action; saved-step resume; wrong-answer correction; local save before upload; Today updates after a saved completion; reload/cloud recovery can derive the same history; no false skill/unit claims. Test transition/order/owner/version guards and preview-vs-real progress; retain existing progress/deletion tests; inspect browser and native bundles. Physical phone and live cross-device checks remain explicit when not performed.

## Release blockers / tradeoffs

Placeholder instructional content must be independently reviewed and approved before publication. Production auth/provider settings, legal/privacy/asset review, final icons, store registration/testing, real-device accessibility and public landing/store links remain release gates. State-based navigation keeps this small, with explicit Back behavior; a navigation library can wait until deeper routes warrant one. Mid-session handoff stays same-device; only completions sync. No microphone assessment, subscriptions, Jam, rewards economy or new backend.

## Implementation result

Built the six-destination loop in the existing Expo app, with four root tabs, secondary avatar settings, a separate focused PatternPlayer, bundled typed preview content and pure state transitions. No dependencies, backend services or database migrations added. Existing starter activities retain their compatible player and completion history. See docs/design/PATTERN-SLICE-QA.md for test evidence and remaining device/live-provider checks. The production catalog intentionally retains existing reviewed starter content while the new pattern lesson awaits approval.
