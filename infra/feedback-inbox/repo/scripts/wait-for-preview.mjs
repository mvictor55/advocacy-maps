// Waits for Vercel to build the pushed commit, then prints "url=<the preview's address>".
import { execFileSync } from "node:child_process"
import { pathToFileURL } from "node:url"

/** The preview's address once built, null while it isn't. Throws if the build failed. */
export function previewUrl(statuses) {
  const latest = statuses[0]
  if (!latest) return null
  if (["failure", "error"].includes(latest.state))
    throw new Error("The sketch didn't build")
  if (latest.state !== "success") return null
  const url = new URL(latest.environment_url)
  if (url.protocol !== "https:" || !url.hostname.endsWith(".vercel.app"))
    throw new Error(`Unexpected preview address: ${url.hostname}`)
  return url.origin
}

const api = path =>
  JSON.parse(execFileSync("gh", ["api", path], { encoding: "utf8" }))

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { SKETCH_REPO, COMMIT } = process.env
  const until = Date.now() + 20 * 60_000
  let url = null
  while (!url && Date.now() < until) {
    await new Promise(r => setTimeout(r, 15_000))
    const [deployment] = api(`repos/${SKETCH_REPO}/deployments?sha=${COMMIT}`)
    if (deployment)
      url = previewUrl(
        api(`repos/${SKETCH_REPO}/deployments/${deployment.id}/statuses`)
      )
  }
  if (!url) throw new Error("No preview after 20 minutes")
  console.log(`url=${url}`)
}
