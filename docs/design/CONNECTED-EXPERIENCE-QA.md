# Connected reference-led experience — 2026-10-27

User approved correcting the full experience against references/preferred-app-screen-map.png, including the missing introductory screens.

## Implemented

- Shared Introduction component: branded Get Started with flat landscape and existing mascot, Why BanjoBrain with three compact benefits, and clear account benefit/sign-in entry. Back and Android hardware Back step through the introduction. Actions sit in a fixed bottom area.
- Production signed-out entry uses Introduction and existing Clerk hosted authentication. Restored active sessions retain direct entry to Today. Failed/cancelled sign-in remains retryable on account entry.
- The development preview uses these same screens with explicitly simulated sign-in, then the same four-tab app. Reload starts at Get Started; preview changes no account or cloud data.
- Today has a compact personal header, one goal, three saved-state rows and one primary action. Redundant cross-navigation cards removed in favor of the four persistent tabs.
- Learn uses numbered concept cards and a practiced-activity summary from the existing three starter lessons. Unvalidated movement preview is labeled and separate.
- Practice uses compact, anatomically consistent miniature fretboards derived from existing voicings. All/Ready to play filters are functional; prerequisite rules retained.
- Progress offers Overview and History. Counts, distinct practice dates and practiced activities derive from actual completed records. No invented streaks, mastery percentages or unimplemented skill catalogs.
- Account uses a centered profile and consistent settings rows; existing sync, credits, sign-out and deletion paths retained. Destructive/account actions stay disabled in the fixture.
- Learn now has separate concept and fretboard-example pages with fixed actions and example → concept Back. The optional saved page field retains compatibility with older workouts. Play and Check retain tested answer/retry semantics. Complete uses flat navy, existing mascot and a concrete example-based capability statement, followed by saved return to Today.

## Verification

TypeScript and all 38 deterministic tests pass, including concept/example progression, rejected early answers and older saved-state compatibility. Browser walkthrough at 390×720 covered Get Started → Why → simulated account entry → Today, all four roots, Practice filtering, Account/back to originating Progress, concept → example → Back → example → Play → Check → Complete → Today with all three steps checked. Previous wrong-answer/retry, ownership and offline/cloud queue tests still pass. iOS and Android JS/asset exports pass; these are not new signed store binaries.

Screenshots: connected-splash.png, connected-why.png, connected-signin.png, connected-today.png, connected-learn.png, connected-practice.png, connected-progress.png, connected-account.png, connected-concept.png, connected-example.png, connected-play.png, connected-complete.png, connected-today-complete.png. Connected-overview.png is a contact sheet of actual browser captures.

## Pending

Physical-device safe areas, large text and screen-reader navigation, Android hardware Back and this flow's metronome lifecycle require phone checks. Real Clerk sign-in/cloud writes were retained but not re-exercised against live services in this turn; the fixture intentionally simulates account entry and stores progress only in memory. New instruction/exercise copy remains explicitly unvalidated and release-excluded. Reference art is inspiration, not a musical source; no new curriculum approval is implied. Exact visual sign-off, production assets/legal/auth checks and store/landing tasks remain release gates.
