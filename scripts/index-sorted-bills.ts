import { writeFileSync } from "fs"
import { join } from "path"
import { savedProposals } from "../functions/src/shared/proposals"
import {
  indexOf,
  listedCourts,
  readLists
} from "../functions/src/shared/sortedBills/lists"
import { issueNamesFile } from "./name-issues"

/** Writes what the site reads of the sorted bills from the lists people edit
 * (functions/src/shared/sortedBills/index.ts), and the MCP server's copy of the
 * issues' names. */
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
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
