import { execFileSync } from "child_process"
import { writeFileSync } from "fs"
import { join } from "path"
import { DEBATES } from "../../functions/src/shared/amendments/debates"
import {
  AmendmentFile,
  InBill,
  listName,
  writeCameFrom,
  writeFacts
} from "../../functions/src/shared/amendments/facts"
import type { HistoryLine } from "../../functions/src/shared/amendments/history"
import {
  ListKey,
  listsShown
} from "../../functions/src/shared/amendments/lists"
import { readBills } from "../omnibus/readBills"
import { traceDebate } from "./debate"
import { readHistories } from "./histories"
import { ReadAmendment, readAmendments } from "./read"

/** By number, with letters first: "A", "2", "10", "428", "428.1". */
const inOrder = (a: ReadAmendment, b: ReadAmendment) =>
  Number(/^\d/.test(a.number)) - Number(/^\d/.test(b.number)) ||
  a.number.localeCompare(b.number, "en", { numeric: true })

/** Writes the short facts of a session's amendments for the site. */
export async function saveAmendments(court: number, folder: string) {
  const { bills, amendments, missing } = readAmendments(join(folder, "feed"))
  const histories = new Map<string, readonly HistoryLine[]>([
    ...(await readHistories(court, folder)),
    ...Array.from(
      bills.values(),
      ({ bill, history }) => [bill, history] as const
    )
  ])
  const whole = new Set(amendments.filter(({ whole }) => whole))
  const byList = new Map<string, { key: ListKey; own: ReadAmendment[] }>()
  for (const one of amendments) {
    const key = { bill: one.bill, branch: one.branch }
    const list = byList.get(listName(key)) ?? { key, own: [] }
    list.own.push(one)
    byList.set(listName(key), list)
  }
  const texts = new Map<string, string[]>()
  for (const { bill, printed } of whole)
    texts.set(bill, [...(texts.get(bill) ?? []), printed!])
  // A whole text that was itself amended is another version of the bill, with
  // amendments of its own. It is linked to, and is no row of a list.
  const filed = [...byList.values()].filter(({ own }) =>
    own.some(one => !whole.has(one))
  )
  // A list that is not all here would show the wrong counts, so it waits.
  const waits = new Set(missing.map(({ bill, branch }) => `${bill} ${branch}`))
  const first = listsShown(
    histories,
    filed.map(({ key }) => key),
    texts
  )
  const isVersion = (one: ReadAmendment) =>
    whole.has(one) &&
    (first.get(one.printed!)?.lists ?? []).some(
      ({ branch }) => branch === one.branch
    )
  const lists = [...byList.values()]
    .map(({ key, own }) => ({ key, own: own.filter(one => !isVersion(one)) }))
    .filter(({ key, own }) => own.length > 0 && !waits.has(listName(key)))
  const shown = listsShown(
    histories,
    lists.map(({ key }) => key),
    texts
  )
  const billTexts = new Map(
    (await readBills(folder, court)).map(({ id, text }) => [id, text])
  )
  const debates: AmendmentFile["debates"] = {}
  const inBill = new Map<ReadAmendment, InBill>()
  const report: string[] = []
  for (const debate of DEBATES[court] ?? []) {
    const { draft, passed, branch } = debate
    const list = listName({ bill: draft, branch })
    if (waits.has(list)) continue
    const traced = traceDebate(
      debate,
      bill => billTexts.get(bill) ?? "",
      amendments
    )
    const debated = traced.sections.filter(
      ({ how, by }) => how === "new" || how === "changed" || by.length > 0
    )
    if (!debate.onlyWording)
      debates[passed] = {
        list,
        sections: Object.fromEntries(
          debated.flatMap(({ section, how, by, member, parts }) => [
            [
              section.label,
              writeCameFrom({
                how: how === "new" ? "new" : "changed",
                by,
                member
              })
            ],
            ...Object.entries(parts).map(([name, part]) => [
              `${section.label}:${name}`,
              writeCameFrom({ ...part, member: null })
            ])
          ])
        )
      }
    for (const one of amendments)
      if (one.bill === draft && one.branch === branch) {
        const is = traced.inBill.get(one.number)
        if (is) inBill.set(one, is)
      }
    const count = (of: (one: (typeof debated)[number]) => unknown) =>
      debated.filter(of).length
    const wording = (is: InBill) =>
      [...traced.inBill.values()].filter(one => one === is).length
    report.push(
      `${passed}: ${traced.sections.length} sections; ${
        debated.length
      } added or changed in debate; ${count(
        ({ by }) => by.length === 1
      )} match one amendment, ${count(
        ({ by }) => by.length > 1
      )} several, ${count(
        ({ closest }) => closest
      )} are 50 to 79% the same, and ${count(
        ({ by, closest }) => by.length === 0 && !closest
      )} less; ${count(({ member }) => member)} match a member's. ${
        traced.inBill.size > 0
          ? `Of ${traced.inBill.size} listed, all of the wording of ${wording(
              "all"
            )} is there, a part of ${wording("part")}, and none of ${wording(
              "none"
            )}.`
          : ""
      }`
    )
  }
  const file: AmendmentFile = {
    collected: new Date().toISOString().slice(0, 10),
    lists: Object.fromEntries(
      lists
        .sort((a, b) =>
          a.key.bill.localeCompare(b.key.bill, "en", { numeric: true })
        )
        .map(({ key, own }) => [
          listName(key),
          own
            .sort(inOrder)
            .map(one => writeFacts({ ...one, inBill: inBill.get(one) ?? null }))
        ])
    ),
    shown: Object.fromEntries(
      Array.from(shown)
        .filter(
          ([bill, { lists, links }]) =>
            links.length > 0 || lists.some(list => list.bill !== bill)
        )
        .sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true }))
        .map(([bill, { lists, links }]) => [
          bill,
          { lists: lists.map(listName), links: links.map(listName) }
        ])
    ),
    debates
  }
  const path = join(__dirname, `../../components/amendments/${court}.json`)
  writeFileSync(path, JSON.stringify(file))
  execFileSync("npx", ["prettier", "--write", path])
  const count = (of: (one: ReadAmendment) => unknown) =>
    amendments.filter(of).length
  console.log(
    [
      ...report,
      `${lists.length} lists saved; ${waits.size} wait for the rest of theirs.`,
      `${amendments.length} amendments on ${bills.size} bills; ${missing.length} not collected yet.`,
      `${count(({ text }) => text)} have text, and ${count(
        ({ redraft }) => redraft
      )} were rewritten.`,
      `${whole.size} are a whole new text, ${
        [...whole].filter(isVersion).length
      } of them a version with amendments of its own.`,
      `The history has the outcome of ${count(
        ({ from }) => from === "history"
      )}, the feed of ${count(
        ({ from }) => from === "feed"
      )}, and neither of ${count(({ from }) => !from)}.`,
      `The two differ on ${
        amendments.filter(
          ({ from, feedSays, outcome }) =>
            from === "history" && feedSays?.toLowerCase() !== outcome
        ).length
      }.`
    ].join("\n")
  )
}
