# `.github/` — CI/CD Workflows

Automates verification and Firebase deployments via GitHub Actions for `birthday-surprise-itsme`.

## Workflows

- `workflows/firebase-hosting-pull-request.yml` — On PRs targeting `main`: regenerates `photos-manifest.js` (`node scripts/sync-photos.mjs`), runs `node scripts/ci-check.mjs`, and (for same-repo PRs) deploys a 7-day Firebase Hosting preview channel via `FirebaseExtended/action-hosting-deploy@v0`.
- `workflows/firebase-hosting-merge.yml` — On pushes to `main` (or manual `workflow_dispatch`): regenerates `photos-manifest.js` (`node scripts/sync-photos.mjs`), runs `node scripts/ci-check.mjs`, deploys `firestore.rules` + `firestore.indexes.json` via `google-github-actions/auth@v2` + `firebase-tools`, and deploys Hosting to the `live` channel.

## Required GitHub Repository Secret

- `FIREBASE_SERVICE_ACCOUNT_BIRTHDAY_SURPRISE_ITSME`: JSON key for a Google Cloud / Firebase service account on `birthday-surprise-itsme` with permissions to deploy Firebase Hosting, Firestore Rules, and Firestore Indexes (e.g. `Firebase Hosting Admin` + `Cloud Datastore Index Admin` + `Firebase Rules Admin`).
