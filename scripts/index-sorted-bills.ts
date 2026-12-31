import { writeFileSync } from "fs"
import { join } from "path"
import { savedProposals } from "../functions/src/shared/proposals"
import {
  indexOf,
  listedCourts,
  readLists
} from "../functions/src/shared/sortedBills/lists"
import { issueNamesFile } from "./name-issues"
import { subIssueGuide } from "./sub-issue-guide"
import { SUB_ISSUES_PAGE, subIssuesPage } from "./sub-issue-tables"

/** Writes what the site reads of the sorted bills from the lists people edit
 * (functions/src/shared/sortedBills/index.ts), the MCP server's copy of the
 * issues' names, the guide AI picks sub-issues by, and the list of sub-issues
 * in docs/issue-parts.md. */
async function main() {
  for (const court of listedCourts()) {
    const lines = readLists(court)
    const { together } = await savedProposals(court)
    const index = indexOf(lines, id => together.get(id) ?? [id])
    for (const [name, text] of Object.entries(index))
      writeFileSync(
        join(
          __dirname,
          `../functions/src/shared/sortedBills/${court}/${name}.ts`
        ),
        text
      )
    const bills = new Set(lines.map(({ id }) => id))
    console.log(`Session ${court}: ${bills.size} bills`)
  }
  writeFileSync(
    join(__dirname, "../mcp-server/issueNames.ts"),
    issueNamesFile()
  )
  writeFileSync(join(__dirname, "../llm/sub_issue_guide.md"), subIssueGuide())
  writeFileSync(SUB_ISSUES_PAGE, await subIssuesPage())
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
