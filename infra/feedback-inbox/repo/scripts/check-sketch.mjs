// Checks the files a sketch changed, staged in the current folder. Fails if it touched anything
// outside the website's front end; prints what a teammate should look at before sharing it.
import { execFileSync } from "node:child_process"
import { pathToFileURL } from "node:url"

const MAX_FILES = 40
const MAX_ADDED = 3000

const ALLOWED = [
  /^components\/.+\.(ts|tsx|css)$/,
  /^pages\/.+\.tsx$/,
  /^styles\/[\w.-]+\.(css|scss)$/,
  /^public\/locales\/.+\.json$/
]
const NEVER = [
  /(^|\/)\.\.?(\/|$)/,
  /^pages\/api\//,
  /^pages\/_/,
  /^pages\/admin\./,
  // The banner that says it is a sketch, sign-in, and the way to the database.
  /^components\/(feedback|auth|server-api|moderation)\//,
  /^components\/(layout|page|providers|firebase|store)\./
]

// Addresses MAPLE's code already points to.
const KNOWN_HOSTS =
  /(^|\.)(mapletestimony\.org|malegislature\.gov|mass\.gov|github\.com|w3\.org)$/

/** @param {{path: string, mode: string, added: number, lines: string[]}[]} files */
export function check(files) {
  const problems = []
  const notes = new Set()
  if (files.length > MAX_FILES)
    problems.push(`${files.length} files changed; the most is ${MAX_FILES}`)
  const added = files.reduce((n, f) => n + f.added, 0)
  if (added > MAX_ADDED)
    problems.push(`${added} lines added; the most is ${MAX_ADDED}`)
  for (const { path, mode, lines } of files) {
    if (!ALLOWED.some(r => r.test(path)) || NEVER.some(r => r.test(path)))
      problems.push(`it changed ${path}`)
    // 000000 is a deleted file. Not a link to another file, and not a program.
    if (!["100644", "000000"].includes(mode))
      problems.push(`${path} is not an ordinary file`)
    for (const line of lines) {
      if (/sk-ant-|ghp_|github_pat_|BEGIN [A-Z ]*PRIVATE KEY/.test(line))
        problems.push(`${path} looks like it contains a key`)
      if (
        /dangerouslySetInnerHTML|<script|<iframe|\beval\(|new Function\(/i.test(
          line
        )
      )
        notes.add(`\`${path}\` puts raw HTML or a script on the page.`)
      if (/process\.env/.test(line)) notes.add(`\`${path}\` reads a setting.`)
      for (const [, host] of line.matchAll(
        /(?:https?:|["'`(])\/\/([\w.-]+\.[a-z]{2,})/gi
      ))
        if (!KNOWN_HOSTS.test(host.toLowerCase()))
          notes.add(`\`${path}\` points to another website: \`${host}\`.`)
    }
  }
  return { problems: [...new Set(problems)], notes: [...notes].slice(0, 20) }
}

const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })

function staged() {
  // ":oldmode newmode oldsha newsha status\0path\0", so no name can be misread.
  const raw = git("diff", "--cached", "--raw", "--no-renames", "-z").split("\0")
  const files = []
  for (let i = 0; i + 1 < raw.length; i += 2) {
    const path = raw[i + 1]
    const lines = git(
      "diff",
      "--cached",
      "--no-renames",
      "--",
      `:(literal)${path}`
    )
      .split("\n")
      .filter(l => l.startsWith("+") && !l.startsWith("+++"))
    files.push({ path, mode: raw[i].split(" ")[1], added: lines.length, lines })
  }
  return files
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = staged()
  const { problems, notes } = check(files)
  if (!files.length) problems.push("nothing changed")
  if (problems.length) {
    for (const p of problems) console.error(`::error::Not published: ${p}`)
    process.exit(1)
  }
  console.log(
    `**Files changed:** ${files.map(f => `\`${f.path}\``).join(", ")}`
  )
  if (notes.length)
    console.log(
      `\n**Look at these first**\n${notes.map(n => `- ${n}`).join("\n")}`
    )
}
