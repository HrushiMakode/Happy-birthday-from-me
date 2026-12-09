# Happy Birthday From Me

Minimalist, interactive birthday surprise website that turns personal photos and messages into living, gradient-tinted **ASCII art** — complete with timed photo reveal, **WebGL cloth pinch physics**, roaming **sprite-sheet animations** (dancing pandas & purple butterflies), falling hearts, poppable balloons, corner party poppers, confetti, and 10-second music clips.

**Live Demo:** https://birthday-surprise-itsme.web.app

---

## Highlights

- **ASCII Portrait -> Photo Reveal**: Converts photos on HTML5 Canvas into gradient-tinted ASCII typography and smoothly crossfades into the original memory after a configurable delay.
- **WebGL Cloth Physics**: Interactive 2D spring-damper mesh lets visitors grab, drag, and pinch the portrait like fabric (`src/viewer/cloth-mesh.js`).
- **Animated Overlays**: Roaming panda & purple butterfly sprite sheets leaving heart trails, falling hearts, floating balloons, corner party poppers, glitter/confetti bursts, and ordered 10-second music clips.
- **Free Client-Only Studio on `/`**: Anyone can click **Customize & Try Free** directly on the home page to customize text, upload photos locally (`localStorage`), tweak effects, and copy a shareable `#c=...` link — zero login required.
- **Protected Multi-Wish Config Studio (`/configs`)**: Google Sign-In allowlisted dashboard & editor backed by Cloud Firestore (`configs/{id}` + `configs/{id}/uploads/{uploadId}`).

## Routes

| Route | Purpose | Access |
| --- | --- | --- |
| `/` | Public showcase (**Surprise Your Loved Ones**) + **Customize & Try Free** browser studio (`localStorage` & `#c=...` share links) | Public |
| `/{id}` | Personalized wish viewer loading `configs/{id}` from Firestore (or built-in default folders) | Public |
| `/configs` | Saved configs dashboard (create random short ID or custom slug, copy link, open, delete) | Protected (Google Auth allowlist) |
| `/configs/{id}` | Full config editor (photo uploads, swap/reorder/clear, gradient palettes, rename ID, reset defaults) | Protected (Google Auth allowlist) |

## Tech Stack

- **Frontend**: Zero-build Vanilla HTML, CSS, native ES Modules, HTML5 Canvas 2D, WebGL
- **Backend / Hosting**: Firebase Hosting, Firebase Authentication (Google Sign-In), Cloud Firestore (Enterprise `birthday-db` in `asia-south1`)
- **Tooling & CI/CD**: Node.js scripts + GitHub Actions (PR preview channels & automatic `main` deployment)

## Project Structure

```text
├── index.html               # Public viewer entry (/, /{id})
├── config.js                # Default wish & root "/" showcase configuration
├── photos-manifest.js       # Auto-generated media manifest for user-data/
├── src/
│   ├── shared/              # Route parsing, config helpers & Firebase client
│   ├── viewer/              # Viewer app, ASCII renderer, cloth WebGL, music player & client studio
│   └── effects/             # Balloons, poppers, confetti, hearts & roaming sprites
├── configs/                 # Protected Config Studio (/configs, /configs/{id})
├── scripts/                 # Dev server, media manifest sync & CI checks
├── user-data/               # Starter photos, ordered music clips & sprite sheets
└── .github/workflows/       # PR preview & main deploy GitHub Actions
```

See [AGENT.md](AGENT.md) and each subfolder's `CONTEXT.md` for detailed module docs and invariants.

## Local Development

```bash
# 1. Start the local dev server (auto-syncs photos-manifest.js on startup)
node scripts/dev-server.mjs

# 2. Or manually refresh photos-manifest.js after adding files under user-data/
node scripts/sync-photos.mjs

# 3. Run syntax, JSON, route & config checks
node scripts/ci-check.mjs
```

Open `http://localhost:8000/` for the showcase + client studio, or `http://localhost:8000/configs` for the Firestore Config Studio.
