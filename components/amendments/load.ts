import {
  AmendmentFile,
  Branch,
  CameFrom,
  isConsolidated,
  listName,
  readCameFrom,
  readFacts,
  readListName
} from "../../functions/src/shared/amendments"
import { flags } from "../featureFlags"
import { lastName } from "./groups"

/**
 * The amendments filed to a session's bills, for the pages. Server only: the
 * file is not sent to the browser, only the list a reader opens
 * (pages/api/amendments). docs/amendments.md says where it comes from.
 */
const FILES: Record<number, () => Promise<{ default: AmendmentFile }>> = {
  194: () => import("./194.json") as Promise<{ default: AmendmentFile }>
}

const readFile = async (court: number): Promise<AmendmentFile | null> =>
  flags().amendments ? (await FILES[court]?.())?.default ?? null : null

/** A list of amendments, as a bill's page names it. */
export type AmendmentList = { bill: string; branch: Branch; count: number }

/** What a bill's page has of amendments. */
export type BillAmendments = {
  /** Its own, or those filed to another number it had in that chamber. */
  lists: AmendmentList[]
  /** Those of another text of it. */
  links: AmendmentList[]
}

/** The lists a bill's page shows and links to; null where there are none. */
export async function loadBillAmendments(
  court: number,
  bill: string
): Promise<BillAmendments | null> {
  const file = await readFile(court)
  if (!file) return null
  const { lists, links } = file.shown[bill] ?? {
    lists: (["House", "Senate"] as const)
      .map(branch => listName({ bill, branch }))
      .filter(name => file.lists[name]),
    links: []
  }
  const named = (name: string) => ({
    ...readListName(name),
    count: file.lists[name]?.length ?? 0
  })
  return lists.length + links.length > 0
    ? { lists: lists.map(named), links: links.map(named) }
    : null
}

/** One list, a line for each amendment (facts.ts); null where there is none. */
export const loadAmendmentList = async (
  court: number,
  key: { bill: string; branch: Branch }
): Promise<string[] | null> =>
  (await readFile(court))?.lists[listName(key)] ?? null

/** An amendment, as a page that isn't its bill's names it. */
export type NamedAmendment = {
  number: string
  title: string
  /** Its sponsor's last name; null for a consolidated amendment, which the
   * committee moves, and where the sponsor is no member. */
  by: string | null
  isConsolidated: boolean
}

/** Where some of a proposal's sections came from, in a version that passed. */
export type Origin = Pick<CameFrom, "how"> & {
  /** Its sections there, by the bill's own numbers. */
  sections: string[]
  by: NamedAmendment[]
  /** The members' amendments that closely match them too, which the
   * consolidated one lists. */
  members: NamedAmendment[]
}
/** By the bill's number. One whose sections weren't traced is absent. */
export type Origins = Record<string, Origin[]>

/** Which amendments added some sections of a version that passed, or that they
 * were in the committee's draft; null where that wasn't worked out. */
async function loadOrigin(
  court: number,
  bill: string,
  sections: readonly string[]
): Promise<Origin[] | null> {
  const file = await readFile(court)
  const debate = file?.debates[bill]
  if (!file || !debate) return null
  const rows = new Map(
    file.lists[debate.list].map(line => {
      const one = readFacts(line)
      return [one.number, one] as const
    })
  )
  const named = (numbers: Iterable<string>): NamedAmendment[] =>
    Array.from(numbers).flatMap(number => {
      const one = rows.get(number)
      return one
        ? [
            {
              number,
              title: one.title,
              by:
                !one.sponsor || /committee|governor/i.test(one.sponsor)
                  ? null
                  : lastName(one.sponsor),
              isConsolidated: isConsolidated(one)
            }
          ]
        : []
    })
  type Found = CameFrom & { sections: Set<string>; members: Set<string> }
  const found = new Map<string, Found>()
  for (const label of sections) {
    const section = label.split(":")[0]
    const from = readCameFrom(
      debate.sections[label] ?? debate.sections[section]
    )
    const key = `${from.how} ${from.by.join()}`
    const same = found.get(key) ?? {
      ...from,
      sections: new Set<string>(),
      members: new Set<string>()
    }
    found.set(key, same)
    same.sections.add(section)
    if (from.member) same.members.add(from.member)
  }
  return Array.from(found.values(), ({ how, by, sections, members }) => ({
    how,
    sections: [...sections],
    by: named(by),
    members: named(members)
  }))
}

/** The same for each version of a bill, by its number. */
export async function loadOrigins(
  court: number,
  texts: Readonly<Record<string, readonly string[]>>
): Promise<Origins> {
  const found = await Promise.all(
    Object.entries(texts).map(
      async ([bill, sections]) =>
        [bill, await loadOrigin(court, bill, sections)] as const
    )
  )
  return Object.fromEntries(
    found.flatMap(([bill, origin]) => (origin ? [[bill, origin]] : []))
  )
}
