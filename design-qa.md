# Practice visual QA — 2026-10-26

final result: passed

Scope: responsive implementation of the user-selected third revised practice design. This is browser visual/component QA, not native-device or store-build certification.

## Evidence

- Source visual: `/Users/personal/.codex/generated_images/01a16ae3-e306-7f82-a6e0-1673b40f19b9/exec-33da70bb-5afd-4e58-80f3-ce9fae98243a.png` (853 × 1844).
- Implementation: `docs/design/practice-v3.png` (542 × 774 browser screenshot, CSS viewport 542 × 774, density 1).
- Development harness: `http://127.0.0.1:8093/?design-preview`. Same LessonPlayer/Fretboard components as the authenticated app, initial open-G learn state; in-memory progress only, no auth or cloud writes.
- Full comparison: `docs/design/comparison-v3.png`. Source normalized to 390 × 844; implementation's centered 390px app column cropped from x=76 to 466, retaining its actual 774px viewport height. The 70px viewport-height difference is explicit; this is a responsive comparison, not a claim of identical screen geometry.
- Focused anatomy comparison: `docs/design/fretboard-comparison-v3.png`. Opened alongside the full comparison to inspect string ordering, labels and fifth-fret shoulder.

## Comparison history

1. Initial rendered comparison: headline lacked the source's emphasis; diagram left too much width to pitch labels. Continue extended below the short viewport. P2, blocked pending fixes.
2. Enlarged the display headline, widened the neck, moved sounding-note labels beside string numbers, reduced spacing, and adjusted mascot sizing. Added a dedicated sans font to SVG labels. Re-captured and opened full and focused comparisons. Continue is fully visible in the 774px viewport. No actionable P0/P1/P2 visual findings remain in this state.

## Required fidelity surfaces

- Typography: bundled Caprasimo supplies the rounded heavy display headline; system sans handles other UI, explicit sans handles diagram labels. One display headline, no truncation in the reviewed initial screen. Longer quiz questions wrap and scroll naturally.
- Layout: source order retained: compact practice header/progress, headline, short task, diagram, note controls, sound control, mascot hint, Why?, Continue. Smaller mascot and progress on a separate row prioritize readable musical content on a shorter viewport. This is an intentional content-first adaptation.
- Colors: solid cream, navy, forest, rust, pale tan and soft blue; no page/diagram textures, gradients or shadows. Correct/incorrect states retain text labels as well as color.
- Asset: transparent generated pointing thumb-pick mascot, coherent opening/band/blade/rivet and boots, placed with contain sizing. No clipped extremities. Header reuses the same asset at small size. Illustration has slight tonal variation; no textured backgrounds.
- Copy/music: approved lesson data drives pitches/voicings. Mockup's spurious fifth-string dots were omitted, fifth clearly marked omitted, physical fifth-fret boundary used for the notch, eight labeled fret spaces retained from the working diagram. No generated musical data was copied.

## Interaction and runtime checks

- Tested Why? expand/collapse, single-note and chord controls, learn → practice → all three quiz questions → summary → reset in the development harness.
- Root challenge selection via numbered string control produces correct feedback; choices disable after answering.
- Early SVG web responder/accessible prop warnings were corrected with platform-specific event/accessible props. No new console errors after the final reload.
- TypeScript and 27 logic tests pass. Final iOS/Android Expo exports pass, with bundled font, mascot and audio samples. These exports are not native store builds.

## Follow-up polish / residual QA

- Native phone visual review remains necessary, including large accessibility text and the keyboard/account flows previously tested before this visual pass.
- Compare the compact reused header mascot with a dedicated portrait only if user feedback calls for it; further mascot work should not block release.
- Recheck Today and account screens on physical devices; this comparison targets the selected practice mockup.
