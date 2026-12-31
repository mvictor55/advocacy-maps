import { readFileSync } from "fs"
import { join } from "path"
import { IssueKey, IssueTopic, issuesOn } from "../functions/src/shared/issues"
import { savedProposals } from "../functions/src/shared/proposals"
import { MANY, OTHER_PART, PERSON } from "../functions/src/shared/sortedBills"
import { readLists } from "../functions/src/shared/sortedBills/lists"
import covers from "../functions/src/shared/subIssueCovers"
import { PRIOR_COURT, subIssuesOf } from "../functions/src/shared/subIssues"
import homepage from "../public/locales/en/homepage.json"
import words from "../public/locales/en/issues.json"

export const SUB_ISSUES_PAGE = join(__dirname, "../docs/issue-parts.md")

const TOPICS: IssueTopic[] = [
  "housing",
  "health",
  "education",
  "climate",
  "democracy",
  "work"
]
const START = "<!-- Made by `yarn index-sorted-bills`. Don't edit below. -->"

const counted = (count: number, what: string) =>
  `${count.toLocaleString("en")} ${what}${count === 1 ? "" : "s"}`

/** A table as Prettier writes it. */
function table(head: string[], rows: string[][]) {
  const widths = head.map((_, i) =>
    Math.max(...[head, ...rows].map(row => row[i].length))
  )
  const last = head.length - 1
  const line = (cells: string[]) =>
    `| ${cells
      .map((cell, i) =>
        i === last ? cell.padStart(widths[i]) : cell.padEnd(widths[i])
      )
      .join(" | ")} |`
  const rule = `| ${widths
    .map((width, i) =>
      i === last ? `${"-".repeat(width - 1)}:` : "-".repeat(width)
    )
    .join(" | ")} |`
  return [line(head), rule, ...rows.map(line)].join("\n")
}

/** docs/issue-parts.md with its list of sub-issues made again: under each issue
 * the name of each, what it covers, and how many proposals of the last sorted
 * session have it. */
export async function subIssuesPage() {
  const { together } = await savedProposals(PRIOR_COURT)
  const leadOf = (id: string) => together.get(id)?.[0] ?? id
  const proposalsOf = new Map<string, Set<string>>()
  const add = (key: string, id: string) =>
    proposalsOf.set(key, (proposalsOf.get(key) ?? new Set()).add(leadOf(id)))
  for (const { id, place, kind } of readLists(PRIOR_COURT))
    if (kind) add(kind, id)
    else if (place)
      add(
        place.part === OTHER_PART ? `${place.issue} other` : `${place.part}`,
        id
      )
  const count = (key: string | number) => proposalsOf.get(`${key}`)?.size ?? 0

  const issues = TOPICS.map(topic => {
    return `### ${homepage.topics[topic]}\n\n${issuesOn(topic)
      .map(({ key }) => {
        const own = subIssuesOf(key)
        const all = new Set(
          own.flatMap(({ id }) => [...(proposalsOf.get(`${id}`) ?? [])])
        )
        const other = count(`${key} other`)
        const file =
          key === "housing" ? "housing-bills.md" : `issue-bills/${key}.md`
        return [
          `#### [${words.catalog.issues[key as IssueKey]}](${file})`,
          `${counted(all.size, "proposal")} with ${counted(
            own.length,
            "sub-issue"
          )}.${
            other
              ? ` ${counted(other, "more proposal")} ${
                  other === 1 ? "fits" : "fit"
                } none of them.`
              : ""
          }`,
          table(
            ["Sub-issue", "What it covers", "Proposals"],
            own.map(({ id, name, apart }) => [
              apart ? `${name} †` : name,
              covers[id],
              `${count(id)}`
            ])
          )
        ].join("\n\n")
      })
      .join("\n\n")}`
  })
  const [before] = readFileSync(SUB_ISSUES_PAGE, "utf8").split(START)
  return `${before}${START}

${issues.join("\n\n")}

† Not a subject, so nobody can follow it as a whole. Its bills can be followed one by one.

## Proposals with no sub-issue

- ${counted(
    count(MANY),
    "budget, bond or omnibus proposal"
  )} that cover many subjects. They are on their
  own page and in [this list](issue-bills/many-subjects.md).
- ${counted(count(PERSON), "proposal")} about one named person.
`
}
