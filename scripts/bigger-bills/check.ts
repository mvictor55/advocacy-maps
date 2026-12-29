import { wordsOf } from "../../functions/src/shared/biggerBills/compare"
import { besides, lawsOf } from "../../functions/src/shared/biggerBills/common"
import {
  inFinal,
  pairOf,
  readSections
} from "../../functions/src/shared/biggerBills/match"
import type { BiggerBill } from "../../functions/src/shared/biggerBills/types"
import type { BillText } from "./index"

const squeeze = (text: string) => text.replace(/\s+/g, " ").trim()

const textOf = (bills: BillText[], id: string) =>
  bills.find(bill => bill.id === id)?.text ?? ""

/** A text's words alone: two bills can differ in a comma. */
const said = (text: string) => ` ${wordsOf(text).words.join(" ")} `

/** The sections of today's law the matches' smaller sections change. */
export const lawsToCheck = ({ matches }: BiggerBill, bills: BillText[]) =>
  Array.from(
    new Set(
      matches.flatMap(({ places }) =>
        places.flatMap(place =>
          readSections(textOf(bills, place.bill))
            .filter(({ number }) => number === place.section)
            .flatMap(section => lawsOf(section.places))
        )
      )
    )
  )

/** What the file says of a bigger bill that its texts do not: a section that
 * is not there, a passage that is not in both, a match the rule would not
 * make. */
export function checkBill(
  { matches, versions, final, issues }: BiggerBill,
  bills: BillText[],
  common: { has(run: string): boolean },
  laws: Record<string, string>
): string[] {
  const problems: string[] = []
  const read = new Map<string, ReturnType<typeof readSections>>()
  const sectionsOf = (id: string) => {
    let sections = read.get(id)
    if (!sections) {
      sections = readSections(textOf(bills, id))
      read.set(id, sections)
    }
    return sections
  }
  const numbers = matches.map(({ number }) => number)
  if (new Set(numbers).size < numbers.length)
    problems.push("Two matches have one number")
  for (const { number, places } of matches)
    for (const place of places) {
      const at = `${number}, ${place.bill} section ${place.section} and ${place.version} section ${place.bigSection}`
      const small = sectionsOf(place.bill).filter(
        ({ number }) => number === place.section
      )
      const big = sectionsOf(place.version).filter(
        ({ number }) => number === place.bigSection
      )
      if (small.length !== 1 || big.length !== 1) {
        problems.push(`${at}: ${small.length} and ${big.length} such sections`)
        continue
      }
      const pair = pairOf(
        small[0],
        big[0],
        besides(
          common,
          lawsOf(small[0].places).map(place => laws[place])
        )
      )
      if (place.added) {
        // A person asked for it, so what is alike is in the note.
        if (place.kind !== "similar" || !place.note)
          problems.push(`${at}: added by a person, so similar, with a note`)
      } else if (!pair) problems.push(`${at}: too little in common`)
      else if (pair.kind !== place.kind || pair.law !== place.law)
        problems.push(`${at}: should be ${pair.kind}, law ${pair.law}`)
      else if (pair.passage !== place.passage)
        problems.push(`${at}: a longer passage is shared`)
      if (!squeeze(big[0].body).includes(squeeze(place.passage)))
        problems.push(`${at}: the passage is not in the bigger bill`)
      if (!said(small[0].body).includes(said(place.passage)))
        problems.push(`${at}: the passage is not in the proposal's bill`)
      const last =
        final &&
        inFinal(big[0], { bill: final, sections: sectionsOf(final) }, common)
      if (JSON.stringify(last || null) !== JSON.stringify(place.final))
        problems.push(`${at}: in the final text it is ${JSON.stringify(last)}`)
    }
  const billOf = {
    House: versions.find(({ branch }) => branch === "House")?.bill,
    Senate: versions.find(({ branch }) => branch === "Senate")?.bill,
    final: final ?? undefined
  }
  for (const [issue, read] of Object.entries(issues))
    for (const change of read?.changes ?? [])
      for (const version of ["House", "Senate", "final"] as const)
        for (const section of change[version]?.sections ?? []) {
          const id = billOf[version]
          if (!id || !sectionsOf(id).some(({ number }) => number === section))
            problems.push(
              `${issue}, "${change.title}": ${version} has no section ${section}`
            )
        }
  return problems
}
