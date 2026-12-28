#!/usr/bin/env node
// Layout audit: loads each route at phone, tablet and desktop widths and
// reports layout defects a person would see at a glance: text covered by
// another element, text squeezed to a word per line, content spilling out of
// its box or off the side of the screen, and pages that scroll sideways.
// It also records console errors, failed requests and pages stuck loading.
//
//   node layout-audit.mjs --base http://localhost:3000 --out ./audit-out \
//     [--routes routes.json] [--widths 375,768,1280]
//     [--channel chromium | --executable /path/to/chrome]
//
// Exit code 1 when any defect is found. A screenshot of every page at every
// width is written to --out, with report.json and report.md.

import { createRequire } from "node:module"
import fs from "node:fs"
import path from "node:path"

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .map((a, i, all) => (a.startsWith("--") ? [a.slice(2), all[i + 1]] : null))
    .filter(Boolean)
)
const base = (args.base ?? "http://localhost:3000").replace(/\/$/, "")
const outDir = path.resolve(args.out ?? "./audit-out")
const widths = (args.widths ?? "375,768,1280").split(",").map(Number)
const routes = args.routes
  ? JSON.parse(fs.readFileSync(args.routes, "utf8"))
  : ["/"]
// Playwright from the project the audit is run in (or --modules <dir>).
const require = createRequire(
  path.resolve(args.modules ?? process.cwd(), "package.json")
)
const { chromium } = require("@playwright/test")

fs.mkdirSync(outDir, { recursive: true })

/** Runs in the page. Returns the defects found in the rendered layout. */
function findDefects() {
  const vw = document.documentElement.clientWidth
  const defects = []
  const seen = new Set()
  const describe = el => {
    const id = el.id ? `#${el.id}` : ""
    const cls =
      typeof el.className === "string" && el.className.trim()
        ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".")
        : ""
    return `${el.tagName.toLowerCase()}${id}${cls}`
  }
  const snippet = s => s.replace(/\s+/g, " ").trim().slice(0, 70)
  const add = (kind, el, detail, text) => {
    const key = `${kind}|${describe(el)}|${snippet(text ?? "")}`
    if (seen.has(key)) return
    seen.add(key)
    const r = el.getBoundingClientRect()
    defects.push({
      kind,
      element: describe(el),
      text: snippet(text ?? el.textContent ?? ""),
      detail,
      at: { x: Math.round(r.left), y: Math.round(r.top + window.scrollY) }
    })
  }
  const visible = el => {
    // Not drawn at all: inside a closed <details>, say, whose contents still
    // report a size.
    if (el.checkVisibility && !el.checkVisibility()) return false
    const s = getComputedStyle(el)
    if (s.display === "none" || s.visibility === "hidden") return false
    if (Number(s.opacity) === 0) return false
    const r = el.getBoundingClientRect()
    return r.width > 0 || r.height > 0
  }
  // Inside something that scrolls or clips sideways on purpose (a table in a
  // scrolling box, a carousel), or hidden for screen readers only.
  const inScroller = el => {
    for (let p = el; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p)
      if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) return true
      if (s.position === "fixed") return true
      if (s.clip !== "auto" || s.clipPath !== "none") return true
    }
    return false
  }

  // 1. The page scrolls sideways.
  const sw = document.documentElement.scrollWidth
  if (sw > vw + 1)
    add(
      "page-scrolls-sideways",
      document.documentElement,
      `page is ${sw}px wide in a ${vw}px window`,
      ""
    )

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const textParents = new Map()
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.nodeValue.trim()) continue
    const el = n.parentElement
    if (!el || !visible(el)) continue
    if (el.closest("script,style,noscript,svg,option,[aria-hidden='true']"))
      continue
    if (!textParents.has(el)) textParents.set(el, [])
    textParents.get(el).push(n)
  }

  for (const [el, nodes] of textParents) {
    if (inScroller(el)) continue
    const range = document.createRange()
    const lines = []
    let words = 0
    for (const n of nodes) {
      range.selectNodeContents(n)
      words += n.nodeValue.trim().split(/\s+/).length
      for (const r of range.getClientRects())
        if (r.width > 1 && r.height > 1) lines.push(r)
    }
    if (!lines.length) continue
    const text = nodes.map(n => n.nodeValue).join(" ")

    // 2. Text off the side of the screen.
    const right = Math.max(...lines.map(r => r.right))
    const left = Math.min(...lines.map(r => r.left))
    if (right > vw + 2 || left < -2)
      add(
        "text-off-screen",
        el,
        `text runs from ${Math.round(left)}px to ${Math.round(
          right
        )}px in a ${vw}px window`,
        text
      )

    // 3. Text squeezed to about a word per line.
    const rows = new Set(lines.map(r => Math.round(r.top))).size
    if (words >= 5 && rows >= 4 && words / rows <= 1.5)
      add(
        "text-squeezed",
        el,
        `${words} words over ${rows} lines, ${Math.round(
          el.getBoundingClientRect().width
        )}px wide`,
        text
      )

    // 4. Text spilling out of its own block.
    const block = el.closest("p,h1,h2,h3,h4,h5,h6,li,td,th,div,label,button,a")
    if (block) {
      const b = block.getBoundingClientRect()
      const s = getComputedStyle(block)
      if (
        s.display !== "inline" &&
        s.display !== "contents" &&
        b.width > 0 &&
        right > b.right + 4 &&
        s.overflowX === "visible"
      )
        add(
          "text-spills-out-of-box",
          block,
          `text ends ${Math.round(right - b.right)}px past its ${Math.round(
            b.width
          )}px box`,
          text
        )
    }

    // 5. Text covered by an unrelated element.
    for (const r of lines) {
      const x = r.left + r.width / 2
      const y = r.top + r.height / 2
      if (x < 0 || x > vw || y < 0 || y > window.innerHeight) continue
      const top = document.elementFromPoint(x, y)
      if (!top || top === el || el.contains(top) || top.contains(el)) continue
      // A floating label over its own field, a styled checkbox, an icon in a
      // button: related by a shared label or control.
      const group = n =>
        n.closest("label,button,a,.form-floating,.form-check,[role='button']")
      if (group(top) && group(top) === group(el)) continue
      if (getComputedStyle(top).pointerEvents === "none") continue
      add("text-covered", el, `covered by ${describe(top)}`, text)
      break
    }
  }

  // 6. Controls overlapping each other.
  const controls = [
    ...document.querySelectorAll("input,select,textarea,button,a[href]")
  ].filter(c => visible(c) && !inScroller(c))
  for (let i = 0; i < controls.length; i++) {
    const a = controls[i].getBoundingClientRect()
    if (a.width < 4 || a.height < 4) continue
    for (let j = i + 1; j < controls.length; j++) {
      if (
        controls[i].contains(controls[j]) ||
        controls[j].contains(controls[i])
      )
        continue
      const b = controls[j].getBoundingClientRect()
      if (b.width < 4 || b.height < 4) continue
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left)
      const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
      if (w > 6 && h > 6) {
        // Positioned over its field on purpose (a clear button in a search
        // box).
        const pa = controls[i].parentElement
        if (pa && pa === controls[j].parentElement) continue
        add(
          "controls-overlap",
          controls[i],
          `overlaps ${describe(controls[j])} by ${Math.round(w)}×${Math.round(
            h
          )}px`,
          controls[i].textContent || controls[i].getAttribute("aria-label")
        )
      }
    }
  }

  // 7. Images that failed to load.
  for (const img of document.images)
    if (img.complete && img.naturalWidth === 0 && img.currentSrc)
      add("broken-image", img, img.currentSrc, img.alt)

  return defects
}

const slug = route =>
  route.replace(/^\//, "").replace(/[^a-zA-Z0-9]+/g, "-") || "home"

// The installed Chrome, Playwright's own (--channel chromium), or a Chrome
// at a path (--executable /path/to/chrome) where neither is installed.
const browser = await chromium.launch({
  ...(args.executable
    ? { executablePath: args.executable }
    : { channel: args.channel ?? "chrome" }),
  args: ["--no-sandbox"]
})
const results = []
for (const route of routes) {
  const url = typeof route === "string" ? route : route.path
  const waitFor = typeof route === "string" ? null : route.waitFor
  for (const width of widths) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      deviceScaleFactor: 1,
      isMobile: width < 600,
      hasTouch: width < 600
    })
    const page = await context.newPage()
    const consoleErrors = []
    const failedRequests = []
    page.on("console", m => {
      if (m.type() === "error") consoleErrors.push(m.text().slice(0, 300))
    })
    page.on("pageerror", e => consoleErrors.push(String(e).slice(0, 300)))
    page.on("response", r => {
      if (r.status() >= 400 && r.url().startsWith(base))
        failedRequests.push(`${r.status()} ${r.url()}`)
    })
    const entry = {
      route: url,
      width,
      defects: [],
      consoleErrors,
      failedRequests
    }
    try {
      const res = await page.goto(base + url, {
        waitUntil: "domcontentloaded",
        timeout: 90000
      })
      entry.status = res?.status()
      if (waitFor)
        await page
          .getByText(waitFor, { exact: false })
          .first()
          .waitFor({ timeout: 45000 })
          .catch(() =>
            entry.defects.push({
              kind: "expected-text-missing",
              text: waitFor,
              detail: "did not appear within 45s"
            })
          )
      await page
        .waitForLoadState("networkidle", { timeout: 20000 })
        .catch(() => {})
      await page.evaluate(() => document.fonts?.ready)
      // The whole page in the window, so nothing sits under a scrolled header
      // and every point can be hit-tested.
      const height = await page.evaluate(() =>
        Math.min(document.documentElement.scrollHeight, 12000)
      )
      await page.setViewportSize({ width, height: Math.max(height, 900) })
      await page.waitForTimeout(400)
      entry.defects.push(...(await page.evaluate(findDefects)))
      const stuck = await page
        .getByText(/^Loading\b.*…$/)
        .count()
        .catch(() => 0)
      if (stuck)
        entry.defects.push({
          kind: "stuck-loading",
          detail: "a Loading… message is still showing",
          text: ""
        })
      entry.screenshot = `${slug(url)}-${width}.png`
      await page.screenshot({
        path: path.join(outDir, entry.screenshot),
        fullPage: true
      })
    } catch (e) {
      entry.defects.push({
        kind: "page-failed",
        detail: String(e).slice(0, 300),
        text: ""
      })
    }
    results.push(entry)
    await context.close()
    const n = entry.defects.length
    console.log(
      `${n ? "✗" : "✓"} ${url} @ ${width}px${n ? ` — ${n} defect(s)` : ""}`
    )
  }
}
await browser.close()

fs.writeFileSync(
  path.join(outDir, "report.json"),
  JSON.stringify(results, null, 2)
)
const md = [`# Layout audit — ${base}`, ""]
for (const r of results) {
  if (!r.defects.length && !r.consoleErrors.length && !r.failedRequests.length)
    continue
  md.push(`## ${r.route} at ${r.width}px`, "")
  for (const d of r.defects)
    md.push(
      `- **${d.kind}** ${d.element ?? ""} — ${d.detail}${
        d.text ? ` — “${d.text}”` : ""
      }`
    )
  for (const e of [...new Set(r.consoleErrors)].slice(0, 5))
    md.push(`- console error: ${e}`)
  for (const f of [...new Set(r.failedRequests)].slice(0, 5))
    md.push(`- failed request: ${f}`)
  md.push("")
}
const total = results.reduce((n, r) => n + r.defects.length, 0)
md.push(`${total} layout defect(s) across ${results.length} page loads.`)
fs.writeFileSync(path.join(outDir, "report.md"), md.join("\n"))
console.log(
  `\n${total} layout defect(s). Report: ${path.join(outDir, "report.md")}`
)
process.exit(total ? 1 : 0)
