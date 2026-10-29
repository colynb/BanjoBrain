# Lesson 1: notes on the neck — 2026-10-28

This replaces the earlier workout handoff per the user's subsequent explicit curriculum reset. It is the only lesson exposed in the app.

## Confirmed content and interaction

Two parts: frets 0–7, then frets **8–12** (user's answer to the upper-range question). Each repeats exactly A, A♯/B♭, B, C, C♯/D♭, D, D♯/E♭, E, F, F♯/G♭, G, G♯/A♭. Students find and play each note on their real banjo on every string where it is available in the range. Some strings have no matching note for a prompt; the interface says this explicitly.

The fretboard itself provides optional reference sounds. Direct touch/click/keyboard-accessible targets are positioned on its strings/fret spaces. No separate string selector, fret picker, selected-string/fret panel or Hear-example button list remains. A tapped note labels itself on the board with note name and octave; it plays only after an explicit tap. Optional Show positions reveals all matching locations. Note/fret answers are not automatically shown on untouched cells. The fifth string begins at physical fret 5; its open pitch there is G4. Above fret 7 it continues through the displayed segment, rather than falsely restarting at fret 8.

Today and Learn show the single lesson's two parts. Practice is a standalone reference using the same direct-tap board. Progress contains only this lesson's practised parts. Account/auth/deletion and the four-tab visual/navigation conventions are retained. The old catalogs and workout routes are no longer reachable; existing records are retained rather than silently deleted.

## Implementation

- `neck-lesson.ts`: fixed chromatic sequence, sharp/flat labels, part ranges, derived note locations, versioned part attempts, manual progression and validation. A separate attempt records each practised part; completing Part 2 independently does not fabricate Part 1 completion.
- `NeckLesson.tsx`: focused note-by-note interface, optional reveal, Previous/Next, part completion, continue to Part 2 and repeat. No five-minute target, metronome panel or quiz flow is imposed on this fresh lesson.
- `NoteFretboard.tsx`: shared direct-tap reference. Native Pressable hit regions overlay the rendered instrument, so screen readers/keyboard users use those same positions rather than a second set of controls.
- `attempt-store.ts`: extract the existing tested serialized local store as a typed reusable store. Legacy PlayedStore remains a compatibility wrapper using its original namespace; new lesson attempts use `banjobrain.neck.v1.<userId>`. New lesson allows Previous navigation while retaining immutable completed records and independent parts.
- `use-neck-lesson.ts`: start/resume/repeat with a fresh serialized local read, per-account state, visible save errors and separate attempt IDs.
- `MobileExperience.tsx`: remove earlier catalog/quiz/workout routes; retain the app shell and account functions around the single new lesson and reference.
- `use-progress.ts`: existing account deletion also erases/tombstones the new namespace, blocking late writes.
- Pinned FluidR3 assets extended by five unmodified samples (A#4 through D5), covering all 25 pitches D3–D5 reached by both ranges. Existing attribution/license and manifest hashes retained.

Progress remains local on this device, isolated per signed-in account. Part note index, last tapped reference, reveal state and completed-part records persist. Old cloud/quiz records are neither reinterpreted as this lesson's progress nor deleted. Cloud sync for the new lesson remains unimplemented and is disclosed in onboarding/account/progress copy. Lesson UI is marked draft; no store publication or final content approval is implied.

## Verification

- TypeScript and **56 tests** pass: all 49 existing regressions plus seven new curriculum/storage tests.
- Exact order/ranges and five common enharmonic pairs checked. Both parts contain 12 prompts and every target has at least one location. Lower A has four positions including the fifth string; lower A♯/B♭ has just string 3/fret 3. Upper A has only string 2/fret 10. Upper D appears at string 1/fret 12 D5, string 4/fret 12 D4 and string 5/fret 12 D5.
- All sixty displayed string/fret positions across the two ranges derive from the single pitch model. No fifth-string positions below physical fret 5 are generated. Every position has an octave-correct bundled audio source.
- All 25 MP3s pass hash/byte checks and independent fundamental-pitch measurement. The verifier now samples at 16 kHz to avoid coarse-lag octave ambiguity on high notes; tolerance was not relaxed and MP3s were not pitch-shifted.
- Browser walkthrough at 390px width: only Lesson 1 visible; direct A3 tap, A→A♯/B♭; all remaining Part 1 prompts in correct order; lower A♯ reveal has one marker; fifth-string fret 6 identifies G♯/A♭4; complete Part 1 and continue to Part 2 starting at A; correct 8–12 range on all five strings; D reveal identifies three upper positions; tap fifth-string fret 12 D5; exit/resume preserves upper D and its hint; Previous returns to C♯/D♭ without changing part. No standalone string/fret controls appear.
- iOS/Android JS/asset export checked; this is not a newly signed store binary. Physical-device direct-tap target sizing, screen-reader behavior and playback/lifecycle checks remain pending, along with final musical/content review and cloud sync.

## Review

Development app → Today or Learn → Start Part 1 / Start Part 2. Reference: Practice tab. Browser: http://127.0.0.1:8093/?design-preview . Isolated QA can append `&practice-fixture=neck-lesson-qa`; it writes only isolated local preview data.

Tests: `npm --prefix apps/mobile run typecheck`; `npm --prefix apps/mobile test`; `python3 scripts/verify-banjo-audio.py`. Native bundle check: from apps/mobile, `npx expo export --platform ios --platform android --output-dir /tmp/banjobrain-chromatic-verified`.

Screenshots in docs/design: chromatic-part-one.png, chromatic-accidentals.png, chromatic-part-two.png, chromatic-upper-d.png. These are rendered app captures, not new design mockups or evidence of acoustic playing accuracy.

Final interaction checks also completed every remaining upper-neck prompt through G♯/A♭ and finished Part 2, verified both practised-part indicators, replayed Part 1 from A, and used the standalone reference's open second string to hear B3. Open-string targets are drawn on the instrument as hollow markers, with no separate buttons outside the board. Both old catalogs and the earlier workout entry are absent from the new shell.
