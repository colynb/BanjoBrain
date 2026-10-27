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
