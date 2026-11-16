# Dayframe V1 — GitHub backup notes

This backup preserves the three original application files exactly as exported from ChatGPT Sites:

- `dist/app.js`
- `dist/index.html`
- `dist/styles.css`

The original `.openai/hosting.json` was deliberately **excluded** at the owner's request. Keep that file only in the local archive/checkout, not in the GitHub repository. The `.gitignore` and this note were added solely for backup hygiene.

**Important:** Keep all three application files together inside `dist/`. Do not move `index.html`, `styles.css` or `app.js` to the GitHub repository root. The HTML references the other files using their current relative paths.

Upload the **contents of this extracted ZIP** (`dist/`, `.gitignore`, and `V1_EXPORT_NOTES.md`) into the root of the private `raheemquham-prog/Dayframe` repository, leaving the existing `README.md` and `DAYFRAME_V1_CHECKPOINT.md` untouched.

This is the version recorded in the Sites Git repository at `ced14ff` (per the locally inspected Sites Git log). The ZIP is a code snapshot; it does not include the original six-commit Sites history, `.git` metadata, personal browser-local tasks, or credentials. Maintain the separate `.sites-checkout` folder privately if you want to preserve the six original commits.

The original export contains the deployed static assets under `dist/`, not an independently verified editable React/Vite project. No live-site change or redeployment is involved in this backup.
