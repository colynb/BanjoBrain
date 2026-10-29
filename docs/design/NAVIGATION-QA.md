# Navigation verification — 2026-10-26

Scope: existing approved styling applied to the user-requested mobile shell. This is functional browser and layout QA; native-device sign-in/deletion and gesture checks are not simulated by the fixture.

## Evidence

- `shell-drills.png`, `shell-learning.png`, `shell-account.png`: final 1280×720 browser screenshots with a centered 390px app viewport.
- `app-navigation.png`: crops of the three 390×720 app columns, displayed together for layout inspection. Original screenshots retained.
- Final source: MobileExperience.tsx, App.tsx and DesignPreview.tsx.
- Preview URL: http://127.0.0.1:8093/?design-preview. Isolated in-memory fixture; no cloud, sign-out or deletion mutations.

## Verified

- Tabs remain fixed outside scrolling content. Section header remains reachable.
- Daily Drills supplies one primary start/resume action and clear locked/completed/current states.
- Learning topics open independently of drill locks. Related practice respects prerequisites and directs an existing unfinished round to resume.
- A drill opened from Learning returns to its topic. A resumed drill from Daily Drills returns to Daily Drills.
- Exiting during practice and resuming retains the practice phase. Player has no browsing tabs; pinned exit stays reachable.
- Completed first drill returned with feedback, updated history count, and selected/unlocked C/D as the next drill.
- Account sync and sound-credit subpages open and return. Credits open expanded. Preview deletion screen has no destructive control; real account component retained in the authenticated app.
- Tab selected state is explicitly exposed as aria-selected on web and accessibilityState on native.
- Web keyboard helper initially called a native-only TextInput API. Fixed with a platform guard; subsequent navigation produced no additional matching console errors. Native helper retains focused-input scrolling with measured header/safe-area offset.
- TypeScript, 32 tests and iOS/Android JS/asset exports pass.

## Remaining device checks

- Android hardware Back is wired but not physically exercised in this pass.
- Recheck keyboard and text fields on the real deletion screen; no account was deleted during this pass.
- Check larger accessibility text and tab labels on both phones.
- New playing-first barre content flow remains a separate approved implementation task; existing lessons/quiz completion semantics were reused here.
