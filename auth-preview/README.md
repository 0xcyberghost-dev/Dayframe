# Dayframe account preview

This local account preview starts from the approved V2.5.10 landing page. It uses the Firebase Authentication and Firestore emulators with the demo project `demo-dayframe-dev`. Use fictional email addresses and disposable test passwords. The emulator does not send real mail. This package uses in-memory emulator data, so closing the preview clears its accounts and plans.

## Start the preview

Install Node.js 22 or later and Java 21, then run these commands from this folder:

```sh
npm ci --include=dev --include=optional
npm run preview
```

Wait for the install to finish successfully before starting the preview.

Open [the local preview](http://127.0.0.1:8780). Click **Start planning your day**, create a demo account, and follow the verification link printed in the preview terminal. A display name is optional and may match another account's. The preview password policy requires 12–128 characters, a capital letter, a number, and a supported symbol such as !, @, or #. Back in Dayframe, click **I verified my email**. Complete the three-screen guide, sign out, and sign back in to find the same priority in My Day.

The first saved onboarding priority persists across sign-out and sign-in while the emulators are running. Other planner changes are session-only in this slice. The preview keeps its workspace in memory and does not read or migrate the planner stored by earlier local builds.

## Review founder access

Create and verify a separate demo account. With the preview still running, open another terminal in this folder. On Windows PowerShell, run:

```powershell
$env:FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099'
$env:FIRESTORE_EMULATOR_HOST = '127.0.0.1:8084'
node provision-founder.cjs founder@example.test
```

Use the email you verified. Sign out to clear the previous token, open [the founder overview](http://127.0.0.1:8780/admin), and sign in as the founder. The server checks the token, verified account, and current founder permission before serving the sample charts. Regular accounts receive an access-denied message. This preview includes the aggregate chart view with fictional data. The separate feedback inbox and real telemetry are future integration work.

## Checks

```sh
npm test
```

The suite exercises workspace ownership, verified email, invite revocation, input validation, trusted enrollment, and founder-only authorization. The local preview grants membership to verified emulator users. Live beta provisioning and deployment require a separate configuration and review.

The local app server throttles browser calls to sign-in, signup, and recovery endpoints. These counters are in memory and reset at restart. The localhost Firebase emulators remain accessible for manual test links and test tooling. Before a live beta, configure enforcement in Firebase Auth and test abuse protection against the actual live sign-in routes.

## Save the dayframe-dev web configuration

From `Dayframe\auth-preview` in PowerShell:

```powershell
if (-not (Test-Path firebase.web.local.json)) { Copy-Item firebase.web.example.json firebase.web.local.json }
notepad firebase.web.local.json
npm run firebase:check
```

Copy the values from **Firebase Console → dayframe-dev → Project settings → Your apps → Web app → SDK setup and configuration → Config**. Keep the local file as JSON with double-quoted keys. Copy the values inside the Firebase config object. Leave out the surrounding JavaScript, SDK imports, and analytics initialization. The file is gitignored. Keep Admin credentials and private keys out of it. The check validates file structure locally and never contacts Firebase.

### Connect to the cloud development project

The regular `npm run preview` still uses the emulators. The separate `npm run preview:cloud` command reads the local web config and binds the dev preview to localhost port 8781. Before running it:

- In `dayframe-dev`, enable Firebase Authentication with Email/Password, configure the password policy in Require mode, and review enumeration protection. For this preview, match 12–128 characters with an uppercase letter, numeric digit, and non-alphanumeric character. The emulator proxy's throttling stays local. Live limits and abuse protection belong to Firebase Auth and must be validated before launch.
- Create the Firestore database and review and apply this preview's `firestore.rules` to the development project. Cloud mode only admits a verified account with a pre-provisioned `betaMembers/{uid}` document containing `enabled: true`. Verified cloud accounts cannot provision their own membership.
- Configure Google Application Default Credentials (ADC) outside the repo for the server, using an appropriate identity for this project. Firebase documents additional OAuth setup if using local gcloud end-user credentials for Authentication. On Google Cloud, use the runtime's managed identity. See [Firebase Admin SDK setup](https://firebase.google.com/docs/admin/setup).

Once configured, run `npm run preview:cloud` and open [the cloud dev preview](http://127.0.0.1:8781). Create a test account and verify its real email. In the Firebase console, use its Authentication UID to create the beta membership document, then retry opening My Day. This preview syncs the first onboarding priority. Additional planner edits remain session-only.
