# Dayframe account preview

This local account preview starts from the approved V2.5.10 landing page. It uses the Firebase Authentication and Firestore emulators with the demo project `demo-dayframe-dev`. Use fictional email addresses and disposable test passwords. The emulator does not send real mail. This package uses in-memory emulator data, so closing the preview clears its accounts and plans.

## Start the preview

Install Node.js 22 or later and Java 21, then run these commands from this folder:

```sh
npm ci --include=dev --include=optional
npm run preview
```

Wait for the install to finish successfully before starting the preview.

Open [the local preview](http://127.0.0.1:8780). Click **Start planning your day**, create a demo account, and follow the verification link printed in the preview terminal. A display name is optional and may match another account's. The preview password policy requires 12–128 characters, a capital letter, a number, and a supported symbol such as !, @, or #. Back in Dayframe, click **I verified my email**. In the standalone three-screen guide, choose one or more areas, then save a first priority for one area. My Day opens after you save or skip. Sign out and sign back in to find the same saved priority in My Day.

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
