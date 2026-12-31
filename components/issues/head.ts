import type { TFunction } from "next-i18next"
import { SITE_PICTURE } from "../common"
import { formatBillId } from "../formatting"
import type { HeadMeta } from "../PageHead"
import type { ProposalPageProps } from "./loadProposal"
import { sessionOver, sessionYears } from "./session"
import { statusWords } from "./standing"

/**
 * What a link to one of the issue pages shows where it is pasted: a text
 * message, a post. Each has a line of its own in place of the site's general
 * one, and MAPLE's logo for a picture, as none of them has one of its own.
 *
 * `t` is the page head's, which reads common.json; a key of another file the
 * page loads is written with the file's name, "issues:" or "billStatus:".
 */

/** An issue of the catalog: its name, what it covers and the session. */
export const catalogIssueHead = (
  { court, issueKey }: { court: number; issueKey: string },
  t: TFunction
): HeadMeta => {
  const name = t(`issues:catalog.issues.${issueKey}`)
  return {
    title: name,
    description: t("head.issue_description", {
      name,
      session: sessionYears(court),
      covers: t(`issues:catalog.hints.${issueKey}`)
    }),
    image: SITE_PICTURE
  }
}

/** An issue written by hand, whose description is a sentence of its own. */
export const writtenIssueHead = (
  issue: { court: number; name: string; description: string },
  t: TFunction
): HeadMeta => ({
  title: issue.name,
  description: t("head.issue_description_written", {
    name: issue.name,
    session: sessionYears(issue.court),
    covers: issue.description
  }),
  image: SITE_PICTURE
})

/** A sub-issue, or a hearing as an issue's page lists it. A hearing a
 * committee named as its issue is named is not said to be part of itself. */
export const subIssueHead = (
  { court, name, issue }: { court: number; name: string; issue: string },
  t: TFunction
): HeadMeta => ({
  title: name,
  description:
    name.trim().toLowerCase() === issue.trim().toLowerCase()
      ? t("head.sub_issue_description_same", {
          name,
          session: sessionYears(court)
        })
      : t("head.sub_issue_description", {
          name,
          issue,
          session: sessionYears(court)
        }),
  image: SITE_PICTURE
})

/** A proposal: its name, where it stands now and the bill that says so.
 * `name` is the page's title (ProposalPage's proposalTitle). */
export const proposalHead = (
  name: string,
  { court, now: { fate } }: Pick<ProposalPageProps, "court" | "now">,
  t: TFunction
): HeadMeta => ({
  title: name,
  description: t("head.proposal_description", {
    name,
    session: sessionYears(court),
    status: t(statusWords(fate.stage, fate.end, sessionOver(court))),
    bill: formatBillId(fate.id)
  }),
  image: SITE_PICTURE
})
