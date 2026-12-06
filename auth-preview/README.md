# Dayframe account preview

This local account preview starts from the approved V2.5.10 landing page. It uses the Firebase Authentication and Firestore emulators with the demo project `demo-dayframe-dev`. Use fictional email addresses and disposable test passwords. The emulator does not send real mail. This package uses in-memory emulator data, so closing the preview clears its accounts and plans.

## Start the preview

Install Node.js 22 or later and Java 21, then run these commands from this folder:

```sh
npm ci --include=dev --include=optional
npm run preview
```

Wait for the install to finish successfully before starting the preview.

Open [the local preview](http://127.0.0.1:8780). Click **Start planning your day**, create a demo account, and follow the verification link printed in the preview terminal. A display name is optional and may match another account's. The preview password policy requires 12–128 characters, a capital letter, a number, and a supported symbol such as !, @, or #. Back in Dayframe, click **I verified my email**. In the standalone three-screen guide, choose one or more areas, then save a first task for one area. My Day opens after you save or skip. Sign out and sign back in to find the same task and areas in My Day.

Tasks, task completion, calendar events, and areas persist across reload and sign-out while the emulators are running. Daily Compass selections, weekly schedule entries, focus history, and planner preferences remain session-only. The preview does not import data stored by earlier local builds.

An idle workspace signs out after 30 minutes without interaction. Saved records reload at sign-in. Sign out before leaving a shared device. A running focus timer or an unsaved form does not extend the inactivity window.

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

The suite covers verified sign-up, workspace ownership, restricted and deleted accounts, input validation, and founder-only access. The local preview uses the same workspace rules as Hosting.

The local app server throttles browser calls to sign-in, signup, and recovery endpoints. These counters are in memory and reset at restart. The localhost Firebase emulators remain accessible for manual test links and test tooling. Before a live beta, configure enforcement in Firebase Auth and test abuse protection against the actual live sign-in routes.

## Publish the web beta with Firebase Hosting

The Hosting build uses the public Firebase Web SDK directly. The local emulator command stays `npm run preview`. Run these commands from `Dayframe\auth-preview`.

1. Keep the `firebase.web.local.json` file already saved on your PC. It contains the web configuration from Firebase Project Settings, including `apiKey`, `authDomain`, `appId`, and `projectId`. This file is gitignored, and only web configuration is embedded in the generated browser bundle.
2. In the `dayframe-dev` Firebase Console, enable Google and Email/Password sign-in and configure the Auth password policy in **Require** mode with the form's 12–128 character, uppercase letter, number, and symbol requirements. Review email enumeration protection and the default authorized Hosting domain.
3. Create or confirm the Firestore database. In its Rules tab, compare the active rules to `firestore.rules` in this directory. For a new database, or after reviewing any existing rules, use `npm run deploy:rules` to require verified sign-in and enforce workspace ownership. This command replaces the active Firestore rules.
4. Run `npm run hosting:login` to authorize the Firebase CLI and then `npm run deploy:hosting`. Open the Hosting URL printed by Firebase. This command deploys Hosting files only.

Visitors can create an account and start onboarding after verifying their email. Workspace access requires a verified email and an email-and-password sign-in. Existing workspaces still use their Firebase Authentication UID. Legacy disabled access records and deletion locks continue to restrict access. Switch to the updated account-cleanup script before deploying these rules, so any account deleted going forward keeps its access block. Test a fresh sign-up and cross-account isolation after deployment.

### Landing page analytics

Enable Google Analytics for `dayframe-dev` and copy its web stream's `G-…` Measurement ID into `firebase.web.local.json` as `measurementId`. Running `npm run deploy:hosting` includes the Google tag on the public landing page. A build without a Measurement ID leaves tracking off.

Open `https://dayframe.me/` after deployment and check **Reports → Realtime** in Google Analytics for `page_view` and `signup_click`. The latter measures clicks on the signup button. Firebase Authentication remains the source for completed registrations, and the existing founder dashboard continues to read its Firestore snapshot.

### Founder Google sign-in on the Firebase URL

**Continue with Google** appears on the deployed founder page at `/admin`. It redirects in the same tab and comes back to Dayframe, which avoids popup blockers. In Firebase Authentication, enable the Google provider and confirm the exact deployed host is an authorized domain. In the Google OAuth client configured for Firebase, confirm the redirect URI matches the host, for example `https://dayframe-dev.web.app/__/auth/handler`. Dayframe uses that same host for Firebase auth helpers. See [Firebase redirect guidance](https://firebase.google.com/docs/auth/web/redirect-best-practices).

If Firebase reports that an email already belongs to an account with another sign-in method, Dayframe directs the user to their existing email and password. The local emulator preview continues to use email and password.

### Enable the hosted founder dashboard for one account

1. In Firebase Authentication → Users, find your Google account. Copy the UID and email shown for that account.
2. In Firestore → Data, create the document `founderAccess/owner`. Add two **String** fields: `uid` with your exact Authentication UID, and `email` with the same Gmail address shown in Authentication. This single document controls founder access. It can only be managed by a trusted administrator using Firebase Console or equivalent administrative credentials.
3. Verify the checked-in rules against your active Firestore rules before publishing. Run `npm run deploy:rules` and `npm run deploy:hosting` from this directory to publish the founder check and page.
4. Open `https://dayframe-dev.web.app/admin` and choose **Continue with Google** with the same account. A different UID, a different email, or signing in with a password is denied. The founder check is separate from workspace sign-in.

The dashboard reads aggregate metrics from `founderOverview/summary` when a trusted process supplies them. Workspace users cannot read or write this document, and clients cannot change the owner assignment.

### Workspace settings and beta feedback

Deploy the Firestore rules before Hosting for this update. Settings saves display name, available hours, and the 12/24-hour display preference in the signed-in account. Older accounts start with the existing defaults. Browser reminders keep their device-specific setting. Accounts with an email-and-password sign-in method can send themselves a reset link in Settings.

Verified workspace users can submit feedback in Settings. The founder's hosted dashboard shows the latest 30 submissions. The form includes the account email only when the sender opts into a reply. The founder rule controls reading the inbox.

### Refresh founder metrics

From a trusted shell, authenticate with Application Default Credentials for a service account authorized on `dayframe-dev`. It needs Firebase Authentication user-list access and Firestore read/write access. For local use without downloading a key, authorize your Google account to impersonate that service account and run `gcloud auth application-default login --impersonate-service-account SERVICE_ACCOUNT_EMAIL`. Then run `npm run metrics:refresh` from this folder. Firebase CLI Hosting login is separate. Keep administrator credentials outside the repository and Hosting build.

For the analytics release, deploy the rules and the collection-group index before Hosting. To deploy the index, use `npx firebase deploy --only firestore:indexes --config firebase.hosting.json --project dayframe-dev` and wait for the index to finish building before refreshing.

The dashboard uses Lagos calendar days. User growth is reconstructed from the creation dates of currently registered accounts. Signed-in visits count distinct accounts that opened their workspace. Planner actions count priorities added, task completions, and finished work timers. Each account has at most one private activity record per day. It stores the first activity timestamp and counts only. It travels with workspace data during account deletion. Planner action counts are best-effort product analytics and can miss actions when a save to the analytics record cannot be made. They are separate from the task completions on record, which reflects the current saved task state.

Days before the first observed record show as unavailable for visits and actions. A range spanning those days displays totals for the recorded portion. Needs attention shows recent problem reports. Open inbox shows the latest 30 submissions.

Refresh when you want a new snapshot. Reloading the admin page reads the latest published snapshot without querying user records from the browser. This does not require a Cloud Functions deployment.

### Account deletion requests on Spark

A verified user opens **Settings → Privacy & data → Request account deletion** and confirms their current password. A verified user whose workspace access is disabled can also request deletion from the startup screen. Dayframe saves one request per account. The account remains available until cleanup begins.

Open **Deletion requests** in the founder dashboard and copy the account ID. The queue is private to the verified founder Google account. Only the oldest 30 pending requests appear at a time. Reload the dashboard after processing requests.

Run the cleanup tool from this directory using trusted Application Default Credentials with permissions to delete Firebase Authentication users and read, write, and delete Firestore data in `dayframe-dev`. Use a dedicated cleanup identity so the founder metrics process keeps its existing permissions. Hosting deployments and cleanup use separate credentials.

```text
node account-cleanup.cjs ACCOUNT_ID --live
```

The tool shows the account email. Enter it exactly to start cleanup. The tool locks the workspace, removes Firestore data and feedback, deletes the sign-in account, then removes the request from the queue. A minimal block tied to the old account ID remains so an already issued token cannot recreate deleted data. If cleanup stops after it starts, rerun the same command. The account stays locked and its request stays visible until cleanup finishes. Send the completion email only after the tool reports success. If a verified email has changed since the request was made, the tool stops for manual review.

For a local rehearsal, use `--emulator` from a shell connected to both Dayframe emulators. `npm test` covers request permissions and cleanup recovery. When releasing, apply Firestore rules before Hosting. This flow requires no Cloud Functions deployment.

### Dayframe Admin workspace

The existing founder identity record controls the seven admin routes. Hosted admin pages require the configured, verified Google identity. Check the refreshed aggregate against the existing founder metrics before publishing. The refresh script uses the collection-group indexes in `firestore.indexes.json`; the new health index needs to be ready before running the updated script on a hosted project.

`npm test` runs against the Auth and Firestore emulators. The optional Node admin runtime is `founder-runtime.cjs`. It uses Application Default Credentials for `DAYFRAME_ADMIN_PROJECT` and independently verifies the configured Google owner on each request. Hosted account actions, the review queue for server denials, and audit history require a same-origin route for `/api/admin/**` to that service. Set `DAYFRAME_ADMIN_API_ENABLED=1` when building Hosting only after the route is available. The existing static deployment does not provision a service or change billing.

Historical visits are distinct signed-in accounts. The refresh derives tracked planning activity and feature counts from recorded events. First-plan tracking requires a recorded add followed by a recorded planning action. The 24-hour view excludes accounts still in their first 24 hours from conversion percentages. Weekly retention uses complete WAT calendar weeks. Public landing-page browsers, referrers, country breakdowns, and authentication-provider error and rate-limit signals are unavailable until a provider is connected.


Admin uses a 15-minute inactivity limit. Deploy the updated Firestore rules and Hosting build together, and deploy the matching admin runtime if you use one. The rules and runtime both require an active session from the configured Google owner. A new admin sign-in replaces the previous session for that owner. After this update, existing admin tabs may need to sign in again.
