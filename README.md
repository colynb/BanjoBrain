# BanjoBrain — Codex handoff

BanjoBrain is a daily five-string banjo practice companion. The immediate objective is a **small, free, finished app published in the Apple App Store and Google Play**, supported by a one-page site at banjobrain.com.

Read [`PROJECT.md`](PROJECT.md) for product details and decisions, [`AGENTS.md`](AGENTS.md) for Codex-specific instructions and [`DECISIONS.md`](DECISIONS.md) for an ongoing decisions log.

## First task for Codex

> Read AGENTS.md and PROJECT.md. Do not write implementation code yet. Propose the smallest credible v1 architecture and phased plan for shipping a free iOS and Android BanjoBrain app with account sign-in, cloud-synced progress, a small validated lesson set, and a simple landing page. Distinguish confirmed decisions from proposals, identify release blockers, explain tradeoffs, and do not add subscriptions, guest tips or Banjo Allstar Jam integration.

**Note:** Old conceptual lesson examples and generated UI fretboards are not verified source material. Accuracy and curriculum authoring are a separate workstream.

## Implementation

The initial Expo app is in `apps/mobile`. See [development setup](docs/SETUP.md) for configuration, verification commands, and current boundaries. No approved lesson content or production backend configuration is included yet.
