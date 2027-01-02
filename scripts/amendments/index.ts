import { mkdirSync } from "fs"
import { join } from "path"
import { fetchAmendments } from "./fetch"
import { saveAmendments } from "./save"

/**
 * The amendments filed to a session's bills (docs/amendments.md has the steps).
 *
 *     yarn amendments fetch 194 --out /tmp/amendments
 *
 * collects them from the Legislature's site into a folder outside the
 * repository. It takes about an hour and a half for a whole session, and a
 * second run asks only for what is missing. Then
 *
 *     yarn amendments save 194 --out /tmp/amendments
 *
 * writes their short facts for the site (components/amendments/194.json).
 */
async function main() {
  const args = process.argv.slice(2)
  const at = args.indexOf("--out")
  const folder = at < 0 ? null : args.splice(at, 2)[1]
  const [command, session] = args
  const court = Number(session)
  if (!folder || !court || !["fetch", "save"].includes(command))
    throw Error("Use: fetch <session> --out <folder>, or save the same")
  const feed = join(folder, "feed")
  mkdirSync(feed, { recursive: true })
  if (command === "fetch") return fetchAmendments(court, feed)
  return saveAmendments(court, folder)
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
