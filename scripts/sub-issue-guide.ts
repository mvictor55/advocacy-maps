import { readFileSync } from "fs"
import { join } from "path"
import { ISSUES } from "../functions/src/shared/issues"
import covers from "../functions/src/shared/subIssueCovers"
import { subIssuesOf } from "../functions/src/shared/subIssues"
import words from "../public/locales/en/issues.json"

/** The sections of docs/sorting-rules.md that are for whoever picks, between
 * its two lines, without the one on who decides. */
const rules = () => {
  const page = readFileSync(join(__dirname, "../docs/sorting-rules.md"), "utf8")
  const [, picking] = page.split(/^---$/m)
  return picking
    .split(/^(?=## )/m)
    .filter(section => !section.startsWith("## Who decides"))
    .join("")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .trim()
}

/** The text of llm/sub_issue_guide.md: how to pick a proposal's sub-issues, and
 * every sub-issue with what it covers. The AI that reads new bills gets it whole
 * (llm/pick_sub_issues.py), and so does an AI that sorts a session by hand. */
export const subIssueGuide =
  () => `<!-- Made by \`yarn index-sorted-bills\` from docs/sorting-rules.md and the list of sub-issues. Don't edit it. -->

# Picking the sub-issues of a bill

You sort bills of the Massachusetts Legislature for MAPLE, a public website. You get a bill's title, its full text and the current text of each law it would change. Pick its sub-issues from the list at the end, by these rules.

${rules()}

## The sub-issues

Under each issue, with its short name: the number of each sub-issue, its name, and what it covers.

${ISSUES.map(
  ({ key }) =>
    `### ${words.catalog.issues[key]} (${key})\n\n${subIssuesOf(key)
      // One whose bills have nothing but their form in common is on its way out.
      .filter(({ apart }) => !apart)
      .map(({ id, name }) => `- ${id} ${name}: ${covers[id]}`)
      .join("\n")}`
).join("\n\n")}
`
