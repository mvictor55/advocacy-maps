// Prints the part of a ticket the agent may see: everything above "Keep in this inbox".
// A ticket without that heading wasn't written by the site, so nothing is assumed about it.
import { pathToFileURL } from "node:url"

const PRIVATE = /^### Keep in this inbox\s*$/m

export function ticketText(title, body) {
  const at = body.search(PRIVATE)
  if (at < 0)
    throw new Error(
      'The ticket has no "Keep in this inbox" heading; not using it'
    )
  return `# ${title}\n\n${body.slice(0, at).trim()}\n`
}

if (import.meta.url === pathToFileURL(process.argv[1]).href)
  process.stdout.write(
    ticketText(
      process.env.TITLE ?? "",
      (process.env.BODY ?? "").replace(/\r/g, "")
    )
  )
