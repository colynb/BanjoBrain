# BanjoBrain development builds

Updated 2026-10-26.

## Installed / built

- iOS bundle and Android package: `app.banjobrain.mobile`.
- Expo project: https://expo.dev/accounts/colynb/projects/banjobrain
- EAS project ID: `b1f39afa-9145-4f47-9b08-de89d4ba870b`.
- iOS simulator and physical iPhone build compiled locally with Xcode. User reported successful launch after trusting the Apple development profile. No App Store submission.
- Android development APK build: https://expo.dev/accounts/colynb/projects/banjobrain/builds/44b6caef-0afb-4323-8c9c-c79e505fc853
- APK: https://expo.dev/artifacts/eas/huKRi_k6hYoVtda85NXLa49U4GV788ILFdLvQc-6CpQ.apk
- Android SDK is not installed locally; Android build ran on EAS and completed. Its signing credentials were generated/managed by EAS. Physical Android playback is not yet verified.

## Daily development

From `apps/mobile`, `npm start -- --port 8094` starts Metro for the custom development client. The current normal server is port 8094. Keep the Mac and phones reachable on the same network. Install the Android APK on the Android device, open BanjoBrain, and connect to this development server through the development-client launcher/QR code.

`npm run ios:device` builds/installs on a connected iPhone. `npm run ios` uses the local iOS toolchain; `npm run android` needs the Android SDK. Most TypeScript/content/style edits use Fast Refresh. Native module/configuration changes require rebuilding.

EAS profiles are in `apps/mobile/eas.json`: development, development-simulator, preview and production. The development profile contains only public Clerk/Supabase app configuration, not server secrets. `.easignore` excludes local .env files, native generated folders, dependencies and original voice recording. Production identity/provider configuration and store signing/review are not complete merely because these profiles exist.

The generated ios/android directories remain ignored. Reproduce them with Expo prebuild. The audio plugin disables background playback, foreground services and FFmpeg; the runtime uses local PCM WAV counts and generated PCM clicks. No microphone permission is requested. Expo Go can still open compatible app UI via `npm run start:go`, but the native metronome requires this development build.

## Metronome

Available on the existing player’s physical-practice step, after Continue from its introduction. Start plays a four-beat voice count-in once, then continuous clicks, with beat one accented. Tempo: 40–160 BPM, five-BPM controls, default 60. Stop before changing tempo; restarting supplies a fresh count-in.

Four isolated WAVs and four pitch-preserving fast variants are in assets/audio/metronome. The normal words fit at up to 90 BPM; faster variants fit the fastest supported beat. The original recording is unchanged in Downloads. Source processing and hashes are documented alongside the files.

All four words and the continuous four-beat PCM loop are scheduled ahead on one audio clock. A JS timer only reads that clock to display the current beat; it never triggers a click. Stop closes the audio context and cancels pending work. App backgrounding, leaving practice, phone/audio interruption and old-route disconnection stop playback. No automatic playing/timing grading exists.

The development-only visual harness is `http://127.0.0.1:8093/?design-preview`. A simulator-only Metro server on port 8095 was used with EXPO_PUBLIC_DESIGN_PREVIEW=1 for account-free component QA. That flag is not in EAS configuration. Production (__DEV__ false) cannot enter the harness through this flag.

## Verification / remaining checks

- TypeScript passed; 30 automated tests passed, including word-fit at every supported integer BPM, sample-grid alignment, invalid-tempo rejection and exact four-count-to-click handoff math.
- Native iOS build compiled/signed/installed. User reported launch on iPhone; count-in/click playback feedback requested separately.
- Android EAS native build completed; install/device verification pending.
- Browser component Start/Stop, 60/140 BPM selection, beat display and continuous playback tested after fixing Metro lazy-module loading with deferred synchronous require.
- Final iOS/Android JS/asset exports passed. Exports alone are not native-store validation.
- Still check audibility/word boundaries and sustained timing on both phones, interruptions/headphones, screen awake and real large-text layout. Browser visual checks cannot certify hardware latency; Bluetooth adds output latency.
- The approved playing-first barre drill and practice-vs-quiz progress migration are not implemented by the metronome work.

## Four-bar count-off refinement — 2026-10-26

User confirmed hearing playback on iPhone, then requested `1 * * * | 2 * * * | 1 * 2 * | 3 * 4 *`. This supersedes the single-bar count-in described above. Six voice cues use existing clips at beat offsets 0,4,8,10,12,14. A click sounds on every beat, including spoken beats; the same continuous audio loop crosses into playing at beat offset 16 without a playback transition. The UI shows count-off bar 1/4 through 4/4. Tempo remains quarter-note BPM; each star is one unspoken beat. Stop/restart repeats the full four-bar count-off. This is TypeScript-only; no native rebuild required. 31 tests and TypeScript pass, including exact cue positions across the supported tempo range and the bar-four-to-playing display boundary.

## Bluegrass BPM convention — 2026-10-26 (supersedes timing above)

BPM now means half-note foot taps, two per measure, matching Strum Machine’s documented standard-time default (https://strummachine.com/help/standard-time). Each measure contains four quarter-note slots. A quieter optional click falls between the two main pulses; it defaults on. At 60 BPM, main clicks occur at 0 and 1 seconds, lighter subdivisions at 0.5 and 1.5 seconds, and the next measure begins at 2 seconds. Disabling subdivisions changes only click density, never pulse/bar/count-off timing. The requested 16-slot count-off lasts four measures / eight main pulses: 8 seconds at 60 BPM. Spoken times are 0,2,4,5,6,7 seconds and playing begins at 8 seconds. The UI shows 1 & 2 & with subdivisions or 1 2 without them, and explicitly labels foot-tap BPM. Tempo and subdivision changes require stopping. No native rebuild is required. TypeScript and 32 tests pass; hardware listening check of the changed convention remains for the user.
