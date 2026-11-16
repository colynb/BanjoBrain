# Codex instructions — BanjoBrain

Read `PROJECT.md` before planning or implementing. Treat its “approved” vs “proposed” distinction as important. Record new user-approved decisions in `DECISIONS.md`.

## Top priority
Ship BanjoBrain **free v1 to both Apple App Store and Google Play** as an independent, useful banjo daily-practice app. Minimize scope. Don't make Banjo Allstar Jam, subscriptions or celebrity content dependencies. A PWA-only launch is insufficient.

## V1 expectations
Required user accounts with clear sign-in benefit and cloud-synced progress; a short, correctly validated five-string banjo learning/practice flow; basic quiz feedback; a small standalone landing page. Avoid features not required to ship. Keep user-visible progress and failures understandable.

## Design
Respect the approved flat, simple Americana-accented design. One bold display headline per screen; avoid photo imagery, glossy gradients, heavy shadows and competing visual flourishes. Fretboard content always comes first. Thumb-pick mascot must be anatomically coherent and face travel direction in normal walking poses. Don't spend implementation cycles endlessly redesigning it. Cards never use a thick or colored left-border accent unless the user explicitly asks for one.

## Lesson accuracy
All past AI-generated chord examples and concept-image fretboards are **unvalidated**. Do not copy them into shipped lesson data without independent note/fret/string/voicing checks and explicit content approval. Five-string banjo anatomy matters, including 5th string starting at 5th fret.

## Engineering
Verify library features and APIs against current official docs. React Native/Expo/TypeScript is a recommendation, not finalized. Favor simple architecture, accessibility, secure auth, privacy/account deletion compliance, typed lesson data, deterministic tests of learning/progress logic, real device testing and reproducible store builds. Don't invent backend or future integrations. Before building big features, give a compact implementation plan and clear success criteria.

## Additional 2026-10-27 guidance (updated user handoff)
Read `SCREEN_SPEC.md` and `MESSAGING.md` before UI/content work. Implement four root tabs: Today, Learn, Practice, Progress. Account/settings is avatar navigation, not a root tab. Hide tabs during focused lessons and secondary screens. Daily sessions follow Learn → Play → Check → Complete → Today and aim at applying a transferable pattern. Use one display headline per screen. Reference boards are visual inspiration only. New lesson content is explicitly placeholder until separately validated and approved; do not publish it. Retain the previously approved Clerk/Supabase/Expo architecture unless the user explicitly changes it; the archive's earlier provider-undecided statements do not undo decisions already implemented.

## Current curriculum override — 2026-10-28
The user's later curriculum reset supersedes the earlier five-exercise workout and Learn/Play/Check lesson outlines. Expose only Lesson 1: chromatic note locations, A → A♯/B♭ → B → C → C♯/D♭ → D → D♯/E♭ → E → F → F♯/G♭ → G → G♯/A♭. Part 1: frets 0–7. User confirmed Part 2: frets 8–12. Use all five strings where physically available, including the correctly modeled short fifth string. The fretboard itself handles sound hints through direct taps; no separate string/fret selectors or selected-position readout panels. Keep the established app shell and branding. Earlier catalogs are retired from the UI, not authority for new content; preserve old saved data unless the user explicitly requests erasure.

## Current Learn-only override — 2026-10-28 (later update)
The user subsequently replaced the lesson/workout model with a freely browsable Learn knowledge base. Expose Fretboard Fundamentals (four string-specific, bidirectional piano/banjo explorations), Find Your Notes (0–7 and 8–12 reference pages), and Building Chords (major triads, G/C/D first, then other natural-letter roots). No visible Today/workout/drill/exercise/progress/completion/metronome flows for now. Keep account access and established branding. The fifth string stays anatomically correct (starts at fret 5); since 2026-11-16 it is never muted (see DECISIONS.md). Do not teach scale degrees as fret counts: major triads are scale degrees 1–3–5, chromatic offsets 0/4/7. New content remains draft pending explicit musical approval. Old records are preserved.

## Scales before chords — user-approved 2026-10-28
The user confirmed that Understanding Scales comes before Building Chords. Current order: Fretboard Fundamentals → Find Your Notes → Understanding Scales → Building Chords. Introduce half/whole steps, the major-scale pattern W–W–H–W–W–W–H, and numbered scale degrees before deriving 1–3–5. The initial scale example is G major on string 3, open through fret 12, with linked piano/banjo exploration. Freely browsable, no completion gates; new prose remains draft for content review.
