# Dayframe V2.5.10 · Landing page review

## Open the preview on Windows

1. Extract the ZIP. The launchers use Python 3.
2. Run **TRY_ONBOARDING_FRESH.cmd**. If the browser stays closed, open http://127.0.0.1:8770/. This port uses browser storage separate from the usual Dayframe address.
3. When the purple hero panel comes into view, the four tiles animate into place. Click or tap the logo to replay it. With a keyboard, tab to the logo and press Enter or Space. Reduced-motion mode shows the resting logo. The three illustrations below follow **Catch up on email** from choosing a priority to scheduling and focus.
4. Select **Start planning your day**, then **Preview onboarding** to enter the existing three-screen guide. Choose **Save & open My Day** on the third screen to see your first priority.

The account pages are local previews. This package does not collect credentials or connect to live Firebase sign-in.

## Open your existing local planner

Close the older server and run **START_DAYFRAME.cmd**. This opens http://127.0.0.1:8765/. In the same browser profile, choose **Sign in**, then **Open local planner**. If your older build used a different address, export a backup there before switching.

On macOS or Linux, run `python3 preview.py --fresh` from the extracted folder.
