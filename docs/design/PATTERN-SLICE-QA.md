# Pattern-first mobile slice — 2026-10-27

## Implemented

Today / Learn / Practice / Progress, with account behind avatar. Tabs are hidden in focused sessions, reference-topic details and account screens. Exit returns to the originating destination; saved completion returns to Today. Existing sign-in, deletion, approved starter activities and progress ownership are retained.

A development-only placeholder teaches a movement relationship using existing C5/D7 primitives, asks for guided upward transfer, then independent downward transfer. Both require a checked correct answer; wrong choices receive explanations and can be corrected. Completion describes this example and records first-attempt in-app answers, never listening/playing accuracy. The placeholder is labeled on Today, Learn, Practice, every focused screen and its Progress history. Its reserved ID does not affect approved-curriculum totals or unlocks. Release catalog excludes it.

## Verified

- TypeScript passes; 37 deterministic tests pass, including existing 32 regressions.
- New tests cover transition guards, wrong-answer/retry evidence, account/version mismatch, stable completion, saved-state restoration, release catalog gating, local-calendar daily goal versus all-time history, diagram transformation consistency, and offline completion/upload/second-device recovery through the existing store with a simulated remote.
- Browser UI walkthrough using isolated in-memory preview at 390px app width: complete loop; wrong guided and independent answers block progression; corrected feedback; no tabs in focus; fixed bottom action; exit from Play returns to Learn; selected answer survives resume; completion from Learn returns to Today with three ticks; Progress shows zero validated rounds and separate preview history; preview completion does not unlock starter activity 2; avatar/account Back returns to originating Progress tab.
- Tightened exercise spacing and sound controls so the board, three answer choices and fixed Check action fit together in the 390×720 fixture. Longer teaching content and metronome remain scrollable. Selected-radio state explicitly exposed on web and native.
- Both iOS and Android production JavaScript/assets export successfully. No new native dependency or database migration.

Screenshots: pattern-today.png, pattern-play.png, pattern-check.png, pattern-complete.png, pattern-today-complete.png. These are browser previews of the shared RN components, not physical-device captures.

## Still required

Physical iPhone/Android QA of this changed flow, safe areas, Android hardware Back, large text/screen reader and metronome stop behavior during transitions. Live Clerk/Supabase end-to-end exercise of the new completion type has not been repeated this turn; cloud behavior is reused and tested with a simulated remote. Preview URL itself intentionally has in-memory storage and resets on reload; signed-in app uses the existing durable per-account store. No new store binaries were built or submitted.

Musical instruction/check wording remains placeholder. Independent musical review and explicit approval are release blockers. Promotion must replace/reversion the placeholder ID and handle any unfinished development previews intentionally; do not reinterpret preview history as validated mastery. Remaining production auth, legal/privacy/assets and store/landing-page gates are listed in docs/implementation/PATTERN-FIRST-SLICE.md. Existing legacy starter activities retain their old player as a compatibility path; this slice replaces the daily preview journey, not the entire curriculum.

## Preferred-reference Today refinement

2026-10-27: replaced the large blue hero with a compact personal greeting, goal statement and three numbered Learn/Play/Check rows, matching the user's stronger screen-map preference. Rows derive completed/current/upcoming status from the existing saved session and actual daily completion. The primary action remains visible at 390×720. Browser verified Start → Learn → Play → Exit returns to Today with Learn checked and Play next; TypeScript passes. No new musical data, streak metrics or account features were added. Screenshot: preferred-today-mobile.png. Other reference-screen refinements remain future design work.
