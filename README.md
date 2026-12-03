# Sheets AI for n8n

Sheets AI adds a **Generate AI Response** operation to n8n. It sends one prompt per input item to Google Gemini and adds the generated text to the item as `AI Response`.

## Local setup

Run `npm ci`, `npm run lint`, and `npm run build`. Use `npm run dev` to load the node in a local n8n development instance. Create a **Sheets AI API** credential with a [Gemini API key](https://ai.google.dev/gemini-api/docs/api-key).

## Example workflow

1. Use **Google Sheets** to read rows from a test spreadsheet.
2. Use an **If** node to pass only rows whose response column is blank.
3. Add **Sheets AI**, select your credential, and map the prompt column to **Prompt**. Use a Gemini model ID available to your account.
4. Use **Google Sheets** to update the corresponding row by its original row number or unique ID. Map `AI Response` to your response column. If you configure the node to continue on error, route only items with `Status` equal to `Completed` to the update step.

Verify that a filled row stays unchanged and a second run skips the row that was just updated.

## Cloud release

1. Create a public GitHub repository and put its actual URL in `package.json` under `repository.url`. For example, from this project's directory run `npm pkg set repository.type=git repository.url=git+https://github.com/YOUR-OWNER/YOUR-REPO.git` with your real repository details.
2. Commit and push the source, lockfile, and `.github/workflows/publish.yml`. Keep API keys and local credentials out of Git.
3. Configure npm Trusted Publishing for `publish.yml`. If package settings are unavailable for the first release, use a granular npm publish token in the GitHub Actions secret named `NPM_TOKEN`. Check that the package name is available or owned by your account before releasing.
4. For the included version, use `git tag v0.1.0` and `git push origin v0.1.0`. A release tag must match the version in `package.json`. GitHub Actions runs lint and build, then publishes with provenance.
5. Confirm publication with `npm view n8n-nodes-sheets-ai version`. Submit the package for review in the [n8n Creator Portal](https://creators.n8n.io/nodes).
6. If approved, open the n8n Cloud node picker as an owner or admin, search for **Sheets AI**, and install it from **More from the community**.

n8n has a built-in Google Gemini node. Review its [community node verification guidelines](https://docs.n8n.io/connect/create-nodes/build-your-node/reference/verification-guidelines.md) before publishing. The current Sheets AI operation overlaps with Gemini text generation.
