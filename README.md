# Happy-birthday-from-me

Minimalist interactive birthday surprise website rendered as animated gradient ASCII portraits with timed original-photo reveal, WebGL cloth pinch physics, roaming sprite-sheet animations, falling hearts, balloons, party poppers, confetti, and 10-second music clips — backed by Firebase Hosting & Cloud Firestore.

## Routes

- `/` & `/{id}` — Public birthday surprise wish viewer.
- `/configs` & `/configs/{id}` — Protected Config Studio (Google Sign-In allowlist) to create, upload photos, customize effects, rename IDs, and manage saved configs.

## Local Development

```bash
# Refresh media manifest (after adding media to user-data/)
node scripts/sync-photos.mjs

# Start local server on http://localhost:8000
node scripts/dev-server.mjs
```

See [AGENT.md](AGENT.md) for architecture details and Firestore/Hosting workflows.
