import { writeFileSync } from "fs"
import { join } from "path"
import {
  indexOf,
  listedCourts,
  readLists
} from "../functions/src/shared/sortedBills/lists"

/** Writes what the site reads of the sorted bills from the lists people edit
 * (functions/src/shared/sortedBills/index.ts). */
for (const court of listedCourts()) {
  const bills = readLists(court)
  for (const [name, text] of Object.entries(indexOf(bills)))
    writeFileSync(
      join(
        __dirname,
        `../functions/src/shared/sortedBills/${court}/${name}.ts`
      ),
      text
    )
  console.log(`Session ${court}: ${bills.length} bills`)
}
