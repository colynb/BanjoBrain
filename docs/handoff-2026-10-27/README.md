# BanjoBrain — updated Codex handoff (2026-10-27)

**Goal:** Ship a small, free five-string bluegrass-banjo music-theory daily practice app to BOTH Apple App Store and Google Play, with a minimal site on **banjobrain.com** and no dependency on Banjo Allstar Jam.

## Source-of-truth reading order
1. `AGENTS.md` — implementation guardrails for Codex.
2. `PROJECT.md` — business/product background and MVP scope.
3. `DECISIONS.md` — confirmed decisions and undecided questions.
4. `MESSAGING.md` — approved educational principle and proposed positioning copy.
5. `SCREEN_SPEC.md` — up-to-date IA, screens, journey, and acceptance criteria.
6. `references/` — visual reference images (NOT valid lesson data).

## First Codex prompt (copy/paste)

> Read AGENTS.md, PROJECT.md, DECISIONS.md, MESSAGING.md, and SCREEN_SPEC.md. Inspect the references folder. We are launching BanjoBrain free in the iOS and Android app stores before any other related product. Do not implement unrelated integrations, monetization, or AI functionality. First map the MVP screens and navigation, then propose the smallest Expo/React Native architecture with sign-in and cloud-synced progress. Explicitly separate confirmed product decisions from proposals. Before coding, identify validation points and then build a thin vertical slice from Today → concept → exercise → check → completion → Today, using placeholder teaching content only where clearly labeled unvalidated. Preserve the approved flat Americana theme and one-display-headline rule.

## Important caveats
- Musical data and image-generated fretboards must be validated separately before publishing.
- The previous twelve chat drills are not approved production curriculum.
- The images in references/ are **illustrations**, not precise interaction specifications.
- Trademark clearance for BanjoBrain remains unresolved; the user owns banjobrain.com and banjobrain.app.
