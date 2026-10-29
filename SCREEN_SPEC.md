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

## Content override — 2026-10-28 curriculum reset

Keep the visual/nav conventions above; retire their earlier curriculum examples and focused workout sequence. Today and Learn expose only Lesson 1: note locations. Each of its two parts has twelve ordered prompts (A through G♯/A♭), a direct-tap sound-reference fretboard, optional target-position reveal, and Next/Previous navigation. Part 1 covers frets 0–7; Part 2 covers 8–12. Practice is the standalone reference board with those two range choices. Progress shows practised parts, with no other lesson/workout catalog. No separate string/fret buttons or selection readout panels. The fifth string participates only at valid physical fret positions from fret 5 onward.

## Latest Learn-only override — 2026-10-28
Replace four-root workout navigation with one Learn knowledge-base root and avatar Account. Categories lead to freely browsable content with consistent Back navigation. Fundamentals → first/second/third/fourth string: linked one-octave piano and fretboard, same pitch highlighted and both timbres sounded from either input. Fret 8–12 piano keys switch the board range; fifth is visible/muted. Find Your Notes: freely selectable chromatic notes, two ranges and optional locations; no sequence or finish requirement. Building Chords: major 1–3–5 explanation, G/C/D first, other natural-letter major roots, optional chord-tone locations and a transposition explanation. No Today, Practice, Progress, metronome, clock, check or completion screens in this experience. Keep flat visual branding and account deletion. Earlier flow contracts are historical.

## Scales before chords — user-approved 2026-10-28
The user confirmed that Understanding Scales comes before Building Chords. Current order: Fretboard Fundamentals → Find Your Notes → Understanding Scales → Building Chords. Introduce half/whole steps, the major-scale pattern W–W–H–W–W–W–H, and numbered scale degrees before deriving 1–3–5. The initial scale example is G major on string 3, open through fret 12, with linked piano/banjo exploration. Freely browsable, no completion gates; new prose remains draft for content review.

## Fundamentals leads with piano — user-approved 2026-10-28
The Fundamentals index is primarily a review of piano keys and an introduction to banjo strings. Lead with the piano comparison immediately: playable keyboard, white/black keys, adjacent E–F and B–C, then connect one fret to the next key and introduce open-G string starting pitches. The index keyboard starts at first-string D4 and sounds matching piano/banjo pitches together. Detailed fret-spacing mechanics are optional, after the string links. Preserve existing string subpages and flat visual conventions.

## One shared string comparison — user-approved 2026-10-28
Fundamentals is now one page, not a string index with separate subpages. Default string 1 (D4); tapping any long-string position selects that string, shifts the piano to its actual open pitch (D4/B3/G3/D3), and highlights/sounds the tapped pitch on both instruments. One shared fretboard, no next-string links or separate selector buttons. Fifth string remains visible/muted. Existing two fret ranges and piano-key review remain.

## Continuous fretboard trial — user-approved 2026-10-28
Fundamentals and Scales use one horizontally scrollable open–12 fretboard, replacing their 0–7 / 8–12 switches. Selecting a piano key brings its corresponding fret into view; visible selections do not recenter unnecessarily. Preserve proportional fret spacing, 5th-string notch/start at fret 5, and separate instrument audio. Flat fretboard styling now matches the keyboard: off-white neck, restrained fret wires/inlays, active-string tint and solid rust selected-note marker. Find Your Notes retains its deliberately separated two reference ranges.
