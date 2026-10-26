# BanjoBrain decisions log

Confirmed as of 2026-10-23:
- Name: BanjoBrain. Domains bought: banjobrain.com and banjobrain.app.
- Purpose: daily five-string banjo chord-theory/fretboard practice companion.
- Free initial launch to BOTH Apple App Store and Google Play, not merely PWA.
- Simple marketing landing page with app-store links.
- Sign-in for progress/history continuity; cross-device persistence is a promised user benefit.
- Modern, restrained Americana flat UI; only one extra-bold display headline per screen.
- Mascot: anthropomorphic anatomically coherent banjo thumb pick; face direction matches ordinary walking direction.
- No photography or heavy UI effects.
- Release must not depend on Jam, trading cards, guest tips, or payments.
- Lesson/music theory validity is separately reviewed before publishing.

## Architecture and delivery plan approved 2026-10-23

The user approved the proposed minimal v1 architecture and phased release plan. Implementation was authorized on 2026-10-23.

- One React Native + Expo + TypeScript mobile codebase, with EAS builds and submissions for iOS and Android.
- Supabase Auth and Postgres with tested row-level security; no separate general-purpose API server. Administrative credentials stay server-side; a small authenticated server function handles account deletion.
- Email/password sign-in with email verification and password reset. Configure production SMTP. Store sessions using platform-protected storage.
- Typed, versioned, independently reviewed lessons bundled with app releases; no CMS.
- Initial curriculum target: three micro-lessons and a small repeatable exercise bank for a useful five-minute workout. Exact topics, tuning, examples, counts, and instructional content require separate review and explicit approval before publication.
- Progress uses completed-session records with stable IDs, user ownership, content version, completion time, and summary results. Derive completion and best results from those records. Retries must not duplicate sessions, and concurrent device completions must survive.
- Local cache and pending-write queue support offline practice after successful sign-in. Unfinished exercises resume on the same device; completed practice and next-lesson progress synchronize across devices. Mid-question cross-device handoff is outside v1.
- Show understandable local-save, syncing, synced, and retryable-failure states. Isolate pending data by account; define sign-out handling before implementation.
- Minimal flow: Today, exercise, answer explanation, session summary/progress, and repeat or continue; introduction/sign-in and account/settings support that loop. No elaborate lesson map, achievements system, or scheduling algorithm.
- One repository for the app, lesson data/validators, database migrations, and a static landing page. Keep learning/progress logic separate from UI and networking.
- Static website includes screenshots, live store links when available, privacy, support, and an external account-deletion request route. No web practice app is required.
- Delivery phases: release foundations; one complete cross-platform vertical slice; small validated practice loop; device/store beta and website; submission and public release in both stores.
- Release gates include independent content approval, deterministic learning/progress and sync tests, access-control/deletion verification, accessibility checks, real iPhone/Android testing, reproducible builds, and working cross-device recovery.

## Still unresolved

Exact curriculum and content approval; app icon final art and asset licensing; detailed schema and sign-out behavior; domain hosting; operating budget and actual service purchases; developer-account readiness and applicable testing requirements; target audience and launch territories; privacy/retention details; trademark clearance. Analytics is not required for v1 and no provider is selected. Approval does not resolve store review acceptance of required sign-in or authorize publication of unvalidated content.

## Implementation authorized 2026-10-23

- Resend is the approved production email provider, connected through Supabase custom SMTP. Secrets remain server-side.
- User authorized implementation. Reference screenshots are conceptual visual references only, not approved instructional content.

## Clerk + Supabase approved 2026-10-26 (current architecture)

- Clerk replaces Supabase Auth for account creation, verification, recovery, sessions and sign-out. Use the user-selected Clerk application `app_3LEp8Y4gFNfIgvzsMNi5ywT93og`; do not create a replacement application.
- Retain Supabase Postgres and its managed Data API for progress. Use the supported Clerk third-party auth integration, fresh Clerk session tokens and ownership policies based on JWT subject. No separate general-purpose API server, Convex or standalone Neon backend.
- The user explicitly approved the auth migration. Existing remote accounts and data have not been inventoried; do not assume they are absent or automatically replace their IDs.
- Earlier Supabase Auth/SMTP choices are superseded for authentication. Resend remains the selected email provider where needed, but its role with Clerk must be verified/configured; no Clerk-to-Resend integration is assumed.
- Account deletion must remove both Clerk identity and Supabase progress through verified server-side coordination; the former `auth.users` cascade cannot provide this after migration.

Implementation status 2026-10-26: linked the existing BanjoBrain Clerk application after user-confirmed host login, retrieved development configuration, and migrated the local app to Clerk. Supabase migration and local policy regression checks are ready; remote issuer setup and any existing-user cutover remain pending.

Remote setup status 2026-10-26: Clerk development session role claim configured, Supabase project `lrtcwwxpitewiwoozwgj` linked, and both progress migrations applied after verifying there were no public tables or progress records. One existing Supabase Auth account was preserved. User approved the Supabase trust connection for `https://singular-tick-4907.clerk.accounts.dev`; the dashboard confirms it is enabled. Anonymous and forged-token API requests are denied. Real-user/device and cross-device verification remain outstanding.

## Development progress verification approved 2026-10-26

- User approved a development-only test session to verify saving, retries and cross-device recovery before lesson approval.
- Test sessions use a reserved lesson identifier, remain outside practice totals, and have no instructional content. Controls are guarded by `__DEV__` and absent from release builds.
- Phone verification reported by user: Clerk Google sign-in succeeded, session survived closing/reopening, and Supabase returned zero completed sessions. This establishes sign-in, persistence and reads on that phone, not cross-device writes.
- Local pending progress is retained on sign-out, isolated by Clerk account ID, and retried only when that account returns. Account deletion must later purge its local cache and cloud history.

Implementation status 2026-10-26: user reported successful development-session recovery on a second mobile device. This verifies real-device cloud writes/recovery for the same Clerk account. User authorized the next account-deletion implementation. A confirmation UI, verified server endpoint, durable cleanup queue, upload blocks and scheduled retries were implemented and deployed to development. No user account was deleted during implementation. Seven-day completed-job cleanup is an implementation retention setting requiring review in the release privacy policy, not a new user-approved legal policy.

User-reported device verification 2026-10-26: keyboard visibility adjustment works, and the user confirmed the account-deletion flow works. This records the reported result; independent checks of the deleted identity, cloud rows, scheduled-failure retries and other-device cached state were not reported.
