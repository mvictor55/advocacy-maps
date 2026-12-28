// The agent's closing summary, from Claude Code's JSON output, as a Markdown quote. Fails if the
// run ended in an error.
import { readFileSync } from "node:fs"
import { pathToFileURL } from "node:url"

export function summary(run) {
  if (run.is_error || typeof run.result !== "string")
    throw new Error(`The agent stopped early: ${run.subtype ?? "unknown"}`)
  const cost =
    typeof run.total_cost_usd === "number"
      ? `\n\n_About $${run.total_cost_usd.toFixed(2)} of AI use._`
      : ""
  return (
    run.result
      .slice(0, 2000)
      .replace(/</g, "&lt;")
      .replace(/@(?=\w)/g, "@\u2060")
      .split("\n")
      .map(line => `> ${line}`)
      .join("\n") + cost
  )
}

if (import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(summary(JSON.parse(readFileSync(process.argv[2], "utf8"))))
