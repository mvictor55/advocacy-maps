import { MemberContent } from "components/db"

/** "Rep." or "Sen.", for the lines that name the legislator. */
export function honorific(member: Pick<MemberContent, "Branch">): string {
  return member.Branch === "Senate" ? "Sen." : "Rep."
}

export function lastName(name: string): string {
  return name.trim().split(/\s+/).slice(-1)[0] ?? name
}

/** "Rep. Lastname", as the page refers to the legislator in a sentence. */
export function shortTitle(member: Pick<MemberContent, "Branch" | "Name">) {
  return `${honorific(member)} ${lastName(member.Name)}`
}
