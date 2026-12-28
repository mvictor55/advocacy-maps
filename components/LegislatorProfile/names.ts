import { MemberContent } from "components/db"

/** "Rep." or "Sen.", for the lines that name the legislator. */
export function honorific(member: Pick<MemberContent, "Branch">): string {
  return member.Branch === "Senate" ? "Sen." : "Rep."
}

/** What can follow a surname: "Jr.", "III". */
const SUFFIX = /^(jr|sr|ii|iii|iv)\.?$/i

/** The surname: the last word of the name, before a "Jr." or "III". */
export function lastName(name: string): string {
  const words = name.replace(/,/g, " ").trim().split(/\s+/)
  while (words.length > 1 && SUFFIX.test(words[words.length - 1])) words.pop()
  return words[words.length - 1] || name
}

/** "Rep. Lastname", as the page refers to the legislator in a sentence. */
export function shortTitle(member: Pick<MemberContent, "Branch" | "Name">) {
  return `${honorific(member)} ${lastName(member.Name)}`
}
