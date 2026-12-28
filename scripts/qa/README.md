# Layout audit

`layout-audit.mjs` loads each route in `routes.json` at phone, tablet and desktop widths and reports layout defects a visitor would see at a glance:

- text covered by another element
- text squeezed to about a word per line
- text spilling out of its box, or off the side of the screen
- a page that scrolls sideways
- controls overlapping each other
- broken images, a "Loading…" message that never clears, failed requests and console errors

It only reads pages. It does not sign in, fill in forms or submit anything, so it is safe to point at production.

```bash
# Against a site that is already running (local, a Vercel preview, dev or prod):
node scripts/qa/layout-audit.mjs --base https://maple-dev.vercel.app \
  --routes scripts/qa/routes.json --out audit-out --widths 375,768,1280
```

It writes a full-page screenshot of every route at every width to `--out`, with `report.md` and `report.json`, and exits with code 1 when it finds a defect. It uses the Playwright already in `devDependencies` and the installed Chrome (`--channel chromium` for Playwright's own).

The checks are heuristics: read a finding against its screenshot before filing it. A route can be a string, or `{ "path": ..., "waitFor": "text that shows the page has its data" }`.
