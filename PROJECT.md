# BanjoBrain — Codex product handoff
Updated 2026-10-23. This consolidates the decisions in our planning conversation; it is not a verbatim transcript.

## Vision
BanjoBrain is a **daily five-string banjo practice companion** focused on practical fretboard fluency, moving chord shapes, major/minor/dominant-seventh chords, inversions, progressions, and later broader musicianship. It should be a five-minute daily workout rather than a conventional linear course. Target hypothesis: students who know tunes but struggle to understand what they're playing.

Positioning ideas: “Your daily workout for becoming a better banjo player” and “You've learned some songs. Now learn to understand what you're playing.” Neither is locked marketing copy.

## Primary mission: SHIP
**Publish a real free v1 app in the Apple App Store AND Google Play Store as soon as practical.** A PWA or landing page alone does not count as success. The user values the accomplishment and momentum of shipping. BanjoBrain must be independent of Banjo Allstar Jam, the Banjo All-Stars cards, monetization, and guest instructors, even if those projects never ship.

The user owns **banjobrain.com** and **banjobrain.app**. The .com should serve as a simple landing page with a clear value proposition, selected app screenshots, and store badges. Redirecting .app to .com was discussed but not finalized.

## Approved design direction
Modern, approachable learning-app design (Duolingo-like ease), restrained Americana colors (cream, deep green/navy, rust, mustard/olive). Flat, simple, high contrast and content-first. **No photography, glossy gradients, heavy shadows or excessively polished styling.** Reserve a very bold display typeface for **ONE primary headline per screen**; use restrained legible UI type elsewhere. Make fretboards, chord notation and exercises dominant during practice.

Screen concepts explored: home/today's drill, focused interactive fretboard lesson, self-test and immediate explanation, progress, lesson path, achievements. Concept illustrations are inspiration, **not accurate fretboard source assets**.

Mascot: anthropomorphic **banjo thumb pick**, not a guitar flatpick. Preserve believable physical anatomy: wraparound band with visible thumb opening, coherent blade and attachment/rivet, consistent silhouette. Simplify for small sizes. Mascot should be helpful and expressive but not repeated unnecessarily during focused practice. **Moving/walking mascot faces its direction of travel**; face, body and legs align unless intentionally looking back. Mascot further refinement must not block the release.

## Content hierarchy (user-confirmed 2026-10-26)

Primary: daily playing drills that build practical muscle memory and on-demand chord/key/scale fluency for jams. Secondary: music theory for banjo players, linked to the drills and useful to beginners and experienced players needing a refresher. Comprehensive coverage is a long-term goal, not the v1 content commitment. Proposed navigation, drill structure and curriculum work are documented in `docs/content/CONTENT-ARCHITECTURE.md`; those details remain proposals pending review. User reports the approved visual implementation works on mobile; content coherence is the next priority.

## Current mobile experience — 2026-10-27

The updated user handoff supersedes the earlier three-tab shell: **Today / Learn / Practice / Progress**, with account/settings behind the avatar. Today is one specific daily goal. Focused sessions follow **Learn → Play → Check → Complete → Today**, teaching a relationship and testing its application. Daily completion is separate from learning-unit completion. `MESSAGING.md` and `SCREEN_SPEC.md` contain current approved design intent; their example music and marketing wording are not automatically approved content.

The first new slice is a clearly labeled development-only placeholder lesson that applies one movement rule in two directions. It reuses existing diagram/audio primitives and local/cloud progress infrastructure. It cannot appear in the production lesson catalog until content review and approval. Earlier approved starter lessons and their history remain intact. See `docs/implementation/PATTERN-FIRST-SLICE.md` and `docs/design/PATTERN-SLICE-QA.md` for scope and verification.

## MVP scope
- iOS and Android app-store-ready applications.
- Entire first release free. No payment processing.
- **Sign-in required** for personalized learning, with a clear user rationale: preserve practice progress, access it across devices, resume after reinstall. A brief unauthenticated introductory experience may make the benefit clear; account access requirements should satisfy store rules.
- Small, carefully validated progressive starter curriculum; short exercises and immediate feedback.
- Accurate five-string fretboard visualizations, chord shapes, basic quick self-tests, explanations/answer keys.
- Minimal learning path / daily practice entry and resume behavior.
- Account-backed cloud progress saving and recovery, with secure account deletion and privacy policy.
- Minimal standalone marketing landing page.

Exact lesson counts and final curriculum structure remain undecided. Architecture and providers were subsequently approved; see `DECISIONS.md`.

## Explicitly excluded from v1
Banjo Allstar Jam integration, creator dashboards, tiered memberships, subscriptions, payments, celebrity video tips, AI coaches, social networks, leaderboards, elaborate rewards systems, a complex content management platform or speculative architecture for future projects.

## Engineering direction (updated 2026-10-26)
React Native + Expo + TypeScript is approved for the shared iOS/Android codebase, with Clerk for authentication and Supabase Postgres/Data API for cloud progress. Clerk replaces the earlier Supabase Auth choice. Resend remains the selected email provider where needed, with its Clerk role still to be configured. Because sign-in and sync are requirements, the earlier idea of local-only progress/no backend is superseded. Prefer the smallest reliable auth/data backend. Versioned lessons bundled with the app are an option. Validate present-day package APIs and store submission requirements, particularly sign-in and account deletion. Focus on actual builds, testing and public release. User approved custom Expo development builds on 2026-10-26 to support React Native Audio API and a continuous metronome with a spoken four-beat count-in. Expo remains the framework; Expo Go is no longer the main test runtime. See `docs/builds/DEVELOPMENT.md` for the installed iPhone build and Android APK.

## Business strategy after v1
Free first release. Future subscription ~$5/month or $49/year was hypothesized using Strum Machine as a price anchor; this is **not agreed pricing**. Learn from student retention/engagement first. Goal is an ongoing practice companion, not a course that loses value after completion.

Future membership perk: eligible paid supporters of a teacher (e.g. Jim Pankey) on Banjo Allstar Jam might receive BanjoBrain Premium. No implementation now. Possible weekly guest tips with notable players (Alison Brown mentioned illustratively, **no partnership arranged**) coupled to practical exercises. Guest tips might become a marketing channel. None should impede first release.

## Name/legal status
BanjoBrain selected as brand; user purchased banjobrain.com and banjobrain.app. Existing banjo teaching brand “Brainjo” discussed. User views it as differentiated but **trademark clearance remains unresolved**; domain ownership is not clearance. Don't assert legal safety.

## Curriculum quality guardrail
Music theory and instructional content will be designed and validated through a **separate process later**. Prior drills and UI-generated fretboards are unverified, may contain errors, and MUST NOT be treated as authoritative instructional content. Standard five-string G tuning (gDGBD) was assumed in examples. Twelve earlier topic concepts, in order:
1. Movable F-shape major
2. D-shape major inversions
3. Barre-shape major inversions
4. F-shape minor
5. D-shape minor
6. Barre-shape minor
7. Barre dominant-seventh
8. F-shape dominant-seventh
9. D-shape dominant-seventh
10. Compact I–IV–V7 voice leading
11. Transposition of a chord-shape neighborhood
12. Relative minor and simple progression (G to Em)
Topics are placeholders only. Independently test note names, fret numbers, tuning, fingerings, diagrams and 5th-string construction before publication.

## What success means
A functioning app is approved and publicly downloadable from both stores, enables secure sign-in, offers a genuinely useful and correct short banjo workout, remembers progress across devices, and has a minimal linked landing page. Teacher/student feedback and repeat practice guide subsequent expansion.

**Decision rule: When choosing between extra ambition and shipping the useful app, prioritize shipping—without sacrificing music accuracy, security, accessibility or app-store compliance.**

## Connected onboarding and screen system — 2026-10-27

The preferred screen-map reference is now applied across the shared React Native experience, including branded Get Started, Why BanjoBrain, account entry, four roots, Account and focused session screens. Signed-out users follow the introduction into existing Clerk sign-in; active accounts go straight to Today. The design preview starts at Get Started on reload and clearly labels simulated account entry. The new placeholder Learn phase has distinct concept and fretboard-example pages. See docs/design/CONNECTED-EXPERIENCE-QA.md for implementation evidence and remaining checks.

## First played vertical slice — 2026-10-28

BANJOBRAIN_CODEX_HANDOFF.md now defines the active implementation target: **Find the Same Note**, with five manual-advance exercises played on a real banjo. Theory/help and fretboard reference audio support physical practice; on-screen answers do not gate it. Daily practice is distinct from long-term goals, and no mastery or acoustic accuracy is inferred. The existing navigation/design/auth remain in use.

The development app now has this independent played-workout route, an active count-up clock, the existing audio-clock metronome, contextual examples, persisted per-attempt state and immutable local completion duration/date. Fresh repeats vary valid note/position parameters. This supersedes the earlier quiz-based development Today prototype. Played-practice cloud sync, content approval and physical hands-on usability/device QA are still open; no release readiness is implied. See docs/implementation/FIND-SAME-NOTE.md for the implementation report, test evidence and assumptions.

## Current product content: fresh Lesson 1 — 2026-10-28 (supersedes earlier outlines)

The user subsequently scrapped all previous lessons/workouts and defined one new first lesson: locating the twelve chromatic note names across every available string. Each part steps from A through G♯/A♭, showing the common sharp/flat aliases. Part 1 covers open through fret 7; user confirmed Part 2 should cover frets 8–12. The app now exposes only this lesson, its practised-part progress, and a standalone reference board. No five-exercise workout contract or chord/quiz catalog applies to this new lesson.

Sound hints are direct fretboard taps. Separate string/fret selectors and selected-position panels are removed. All coordinates and pitches derive from the tested standard-tuning model, including the short fifth string. Existing account/navigation/design remain; old saved data is retained separately. New lesson progress is local per account, and content remains a draft pending final review. See docs/implementation/NOTE-LOCATIONS-LESSON.md.

## Current direction: Learn knowledge base — 2026-10-28 (latest)
The user scaled back the active product experience to Learn only. This supersedes previous visible workouts, completion gates, daily goals and progress pages. Three accessible categories: Fretboard Fundamentals, Find Your Notes, Building Chords. Fundamentals explains fret spacing and connects each long open-G string to a playable piano starting at that string's exact pitch. Piano and banjo sound together on either input; frets 0–7 and 8–12 cover one octave. Fifth string stays visible but muted in fundamentals. Note reference retains the prior two ranges without completion. Chords introduce major-scale degrees 1–3–5, starting G/C/D then all natural-letter roots; shape names are optional descriptions, never prerequisites. No changes to auth/back-end architecture, no deletion of legacy records, and no new progress tracking. Free native-store goals remain, but release scope/progress requirements must be reconciled after this exploratory content direction is approved. See docs/implementation/LEARN-KNOWLEDGE-BASE.md.

## Scales before chords — user-approved 2026-10-28
The user confirmed that Understanding Scales comes before Building Chords. Current order: Fretboard Fundamentals → Find Your Notes → Understanding Scales → Building Chords. Introduce half/whole steps, the major-scale pattern W–W–H–W–W–W–H, and numbered scale degrees before deriving 1–3–5. The initial scale example is G major on string 3, open through fret 12, with linked piano/banjo exploration. Freely browsable, no completion gates; new prose remains draft for content review.

## Fundamentals leads with piano — user-approved 2026-10-28
The Fundamentals index is primarily a review of piano keys and an introduction to banjo strings. Lead with the piano comparison immediately: playable keyboard, white/black keys, adjacent E–F and B–C, then connect one fret to the next key and introduce open-G string starting pitches. The index keyboard starts at first-string D4 and sounds matching piano/banjo pitches together. Detailed fret-spacing mechanics are optional, after the string links. Preserve existing string subpages and flat visual conventions.

## One shared string comparison — user-approved 2026-10-28
Fundamentals is now one page, not a string index with separate subpages. Default string 1 (D4); tapping any long-string position selects that string, shifts the piano to its actual open pitch (D4/B3/G3/D3), and highlights/sounds the tapped pitch on both instruments. One shared fretboard, no next-string links or separate selector buttons. Fifth string remains visible/muted. Existing two fret ranges and piano-key review remain.

## Separate instrument sounds — user-approved 2026-10-28
Piano taps play only piano; fretboard taps play only banjo. Highlight/position synchronization and string-dependent keyboard range stay linked. This supersedes paired simultaneous audio. Applies to Fundamentals and Scales; numbered scale-note buttons use piano. LearningSound mounts one player for the requested instrument.

## Continuous fretboard trial — user-approved 2026-10-28
Fundamentals and Scales use one horizontally scrollable open–12 fretboard, replacing their 0–7 / 8–12 switches. Selecting a piano key brings its corresponding fret into view; visible selections do not recenter unnecessarily. Preserve proportional fret spacing, 5th-string notch/start at fret 5, and separate instrument audio. Flat fretboard styling now matches the keyboard: off-white neck, restrained fret wires/inlays, active-string tint and solid rust selected-note marker. Find Your Notes retains its deliberately separated two reference ranges.
