# Codex instructions — BanjoBrain

Read `PROJECT.md` before planning or implementing. Treat its “approved” vs “proposed” distinction as important. Record new user-approved decisions in `DECISIONS.md`.

## Top priority
Ship BanjoBrain **free v1 to both Apple App Store and Google Play** as an independent, useful banjo daily-practice app. Minimize scope. Don't make Banjo Allstar Jam, subscriptions or celebrity content dependencies. A PWA-only launch is insufficient.

## V1 expectations
Required user accounts with clear sign-in benefit and cloud-synced progress; a short, correctly validated five-string banjo learning/practice flow; basic quiz feedback; a small standalone landing page. Avoid features not required to ship. Keep user-visible progress and failures understandable.

## Design
Respect the approved flat, simple Americana-accented design. One bold display headline per screen; avoid photo imagery, glossy gradients, heavy shadows and competing visual flourishes. Fretboard content always comes first. Thumb-pick mascot must be anatomically coherent and face travel direction in normal walking poses. Don't spend implementation cycles endlessly redesigning it.

## Lesson accuracy
All past AI-generated chord examples and concept-image fretboards are **unvalidated**. Do not copy them into shipped lesson data without independent note/fret/string/voicing checks and explicit content approval. Five-string banjo anatomy matters, including 5th string starting at 5th fret.

## Engineering
Verify library features and APIs against current official docs. React Native/Expo/TypeScript is a recommendation, not finalized. Favor simple architecture, accessibility, secure auth, privacy/account deletion compliance, typed lesson data, deterministic tests of learning/progress logic, real device testing and reproducible store builds. Don't invent backend or future integrations. Before building big features, give a compact implementation plan and clear success criteria.

## Additional 2026-10-27 guidance
Read `SCREEN_SPEC.md` and `MESSAGING.md` before UI/content work. Implement **four** main tabs: Today, Learn, Practice, Progress. Keep lesson sessions as a separate focus flow with tabs hidden. Every daily session should aim at a meaningful demonstrable skill through Learn → Play → Check; completion updates Today. No multiple display headlines. Treat image boards in `references/` as *visual inspiration only*. Prefer goal-based capability language over XP, memorization-first language, or elaborate gamification. Do not publish AI-generated fretboard diagrams/lesson examples without validation.
