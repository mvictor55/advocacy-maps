// node --test scripts/
import assert from "node:assert/strict"
import test from "node:test"
import { check } from "./check-sketch.mjs"
import { summary } from "./run-summary.mjs"
import { ticketText } from "./ticket-text.mjs"
import { previewUrl } from "./wait-for-preview.mjs"

const file = (path, over = {}) => ({
  path,
  mode: "100644",
  added: 1,
  lines: ["+const a = 1"],
  ...over
})
const problems = (...files) => check(files).problems

test("a front-end change passes", () => {
  assert.deepEqual(
    check([
      file("components/bill/Summary.tsx"),
      file("pages/bills/index.tsx"),
      file("public/locales/en/common.json"),
      file("styles/globals.css")
    ]),
    { problems: [], notes: [] }
  )
})

test("anything else is refused", () => {
  for (const path of [
    "package.json",
    ".github/workflows/x.yml",
    "firestore.rules",
    "functions/src/index.ts",
    "next.config.js",
    "pages/api/users/x.ts",
    "pages/api/x.tsx",
    "pages/_app.tsx",
    "components/layout.tsx",
    "components/auth/hooks.ts",
    "components/feedback/SketchBanner.tsx",
    "components/../functions/src/index.ts",
    "public/logo.svg"
  ])
    assert.equal(problems(file(path)).length, 1, path)
})

test("links to other files, programs, keys and huge changes are refused", () => {
  const ok = "components/a.tsx"
  assert.equal(problems(file(ok, { mode: "120000" })).length, 1)
  assert.equal(problems(file(ok, { mode: "100755" })).length, 1)
  assert.equal(problems(file(ok, { lines: ["+'sk-ant-abc'"] })).length, 1)
  assert.equal(problems(file(ok, { added: 3001 })).length, 1)
  assert.equal(
    problems(
      ...Array.from({ length: 41 }, (_, i) => file(`components/a${i}.tsx`))
    ).length,
    1
  )
})

test("other websites and raw HTML are pointed out", () => {
  const { notes, problems } = check([
    file("components/a.tsx", {
      lines: [
        '+<img src="https://tracker.example.net/x.png" />',
        '+<a href="//evil.example.org">',
        '+<a href="https://malegislature.gov/Bills">',
        "+<div dangerouslySetInnerHTML={x} />"
      ]
    })
  ])
  assert.deepEqual(problems, [])
  assert.equal(notes.length, 3)
})

test("the agent never sees the person's email or chat", () => {
  const text = ticketText(
    "[Bug] Follow",
    "It broke\n\n### Keep in this inbox\n\nReply to: `pat@example.com`"
  )
  assert.equal(text, "# [Bug] Follow\n\nIt broke\n")
  assert.throws(() => ticketText("x", "pat@example.com"))
})

test("a run that stopped early has no summary", () => {
  assert.throws(() => summary({ is_error: true, result: "x" }))
  assert.match(
    summary({ is_error: false, result: "Hi @pat", total_cost_usd: 0.5 }),
    /^> Hi @\u2060pat[^]*\$0\.50/
  )
})

test("only a finished Vercel preview is given out", () => {
  const status = (state, environment_url = "https://a.vercel.app/x") => [
    { state, environment_url }
  ]
  assert.equal(previewUrl([]), null)
  assert.equal(previewUrl(status("pending")), null)
  assert.equal(previewUrl(status("success")), "https://a.vercel.app")
  assert.throws(() => previewUrl(status("failure")))
  assert.throws(() => previewUrl(status("success", "https://evil.test")))
})
