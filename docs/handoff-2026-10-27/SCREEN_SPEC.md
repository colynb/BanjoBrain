# BanjoBrain MVP — Screen and navigation specification

Updated 2026-10-27. Design intent approved; final UI and exercise content are **not** signed off pixel-for-pixel. Use `references/latest-pattern-first-screen-map.png` as the latest overall style/story reference, and `references/goal-driven-screen-flow.png` for supporting flow ideas. Both are AI-generated illustrative boards, **not** accurate fretboard diagrams or functional UI specifications.

## Information architecture
Four bottom tabs, consistently displayed only on root destinations:

| Root tab | User question | Main responsibilities |
|---|---|---|
| Today | What can I accomplish today? | One clear achievable daily goal; next step; completed steps and progress; resume workout |
| Learn | What can I understand next? | Structured learning path, concepts, prerequisites, next recommended lesson |
| Practice | What should I work on? | Repeat unlocked activities and explore known patterns across keys/positions |
| Progress | What can I actually do now? | Skills demonstrated, learning milestones, daily consistency |

Avatar/Settings is secondary navigation, **not a fifth tab**. It handles account, sign-out, and account deletion. No bottom bar during onboarding or focused lessons.

## First-launch sequence
1. Welcome/splash — BanjoBrain promise and a prominent start button.
2. Value introduction — understand how music works rather than memorize fingering charts; a few transferable rules can unlock numerous positions.
3. Account screen — explain that sign-in saves personalized progress across devices; Apple / Google / email are possible options, subject to implementation and platform policies.
4. Today — student sees one next action.

Keep onboarding very short. Do not implement a full feature carousel unless evidence supports it.

## End-to-end daily workout journey
1. **Today** — state goal and its benefit; one CTA `Continue workout`, 3-step tracker (`Learn`, `Play`, `Check`) and learning path context.
2. **Concept** — teach a small generalizable rule with accessible explanation; one headline.
3. **Fretboard example** — visually demonstrate *why* the pattern holds on a validated five-string banjo model; show root/interval/note relationships, not simply finger dots.
4. **Guided practice** — student *constructs* or transforms a voicing by applying the rule to a new key or fretboard location; include hints and an explicit Check action. Do not pretend to evaluate acoustic playing if there is no listening feature.
5. **Self-test** — independently apply the same rule, with explanatory feedback. Avoid trivia built only on recall of a fixed chord chart.
6. **Completion** — acknowledge a concrete new capability, not merely XP or a streak.
7. **Return to Today** — completed goal state plus next suggested action. Completing a daily workout is distinct from finishing a learning unit.

One possible *illustrative* lesson sequence is major triads: derive 1–3–5 from a major scale, locate G–B–D, construct a voicing elsewhere, then reason about moving patterns. **No generated fret positions or music facts are production approved without validation.**

## Screen inventory
### Root tabs
- Today dashboard
- Learn path
- Practice library
- Progress / skill achievements
### Dedicated flows and secondary screens
- Splash/welcome
- Concise value proposition
- Sign-in/sign-up
- Concept intro
- Fretboard example
- Guided exercise
- Knowledge check
- Lesson completion
- Account/settings, privacy and account deletion

## Navigation contract
- Root screens always show *the same* four tabs in the same order and style.
- Focused lesson screens replace tabs with a back affordance, step progress, and a consistent bottom action area.
- Return to the origin tab, retaining scroll/selection when sensible.
- Do not show unnecessary `Skip` actions; if a step is optional, define how skipping affects completion.
- One prominent primary CTA per screen. Use consistent verbal labels and UI behavior.

## Visual hierarchy
- One bold decorative/display headline per screen **maximum**. Secondary titles, chord names, instructions, options, and CTAs are a restrained UI typeface.
- Cream base, forest/evergreen, navy/slate blue, muted rust, and mustard accents. Flat fills and borders; no photography, glossy gradients, heavy shadows, or excessive background ornament.
- Simplified anatomically coherent thumb-pick mascot. Prefer it in onboarding, teaching explanations, and celebrations; avoid repetition in focused exercises. Face/gaze direction aligns with travel direction when walking.
- Fretboards and theory exercises must be clear, accessible, and generated from verified note/string/fret data—not transcribed from concept artwork.

## Content voice
- Practical bluegrass banjo music theory: rules and patterns the student can use on the instrument.
- Goal statements about ability: `Build a major chord in two places` rather than `Learn four diagrams`.
- Progress statements about mastery: `You can find the notes of a major triad` rather than purely `+10 XP`.
- Motivating but adult-respectful: upbeat and approachable without babyish gamification.

## Acceptance criteria for a coherent clickable MVP flow
- User can tell which tab they are on when browsing roots.
- User can identify today's specific goal and next step in under a glance.
- User can complete a concept→guided practice→check flow with understandable success/failure feedback.
- Returning from completion updates the Today goal state and cloud progress.
- Guided exercises test application of a musical relationship, not memorization of one diagram.
- App works without celebrity content, Jam, payment, or complex social elements.
