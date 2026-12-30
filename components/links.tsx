import Link from "next/link"
import { AnchorHTMLAttributes, forwardRef, PropsWithChildren } from "react"
import { BillTopic, CurrentCommittee } from "../functions/src/bills/types"
import { Testimony } from "components/db/testimony"
import { mayHavePage } from "./committees/pages"
import { Bill, MemberContent } from "./db"
import { useFlags } from "./featureFlags"
import { formatBillId } from "./formatting"
import { billsDefaultIndex } from "./search/bills/useBillSort"
import { TFunction } from "next-i18next"

type LinkProps = PropsWithChildren<
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string
    /** Leave the scroll where it is on navigating, for a page that lands
     * itself. */
    scroll?: boolean
    /** Change only the address, for a page that reads it itself. */
    shallow?: boolean
  }
>

export const Internal = forwardRef<HTMLAnchorElement, LinkProps>(
  ({ href, children, className, scroll, shallow, ...rest }: LinkProps, ref) => {
    return (
      <Link href={href} scroll={scroll} shallow={shallow} legacyBehavior>
        <a ref={ref} className={className} {...rest}>
          {children}
        </a>
      </Link>
    )
  }
)
Internal.displayName = "Internal"

export function External({
  href,
  children,
  className,
  plain,
  as: C = "a"
}: LinkProps & {
  plain?: boolean
  as?: React.FC<React.PropsWithChildren<unknown>> | "a"
}) {
  return (
    <C href={href} target="_blank" rel="noreferrer" className={className}>
      {children}{" "}
      {
        !plain
        /*
         Icon removed from current Figma
         */
        // && <FontAwesomeIcon icon={faExternalLinkAlt} />
      }
    </C>
  )
}

export const Wrap: React.FC<React.PropsWithChildren<{ href: string }>> = ({
  href,
  children
}) => (
  <Link href={href} passHref legacyBehavior>
    {children}
  </Link>
)

/**
 * Returns the full URL for the given path in the site.
 *
 * @example
 *
 * siteUrl('bills/192/H1000') === "https://digital-testimony-dev.web.app/bills/192/H1000"
 */
export function siteUrl(path?: string) {
  const base = typeof location === "undefined" ? "" : location.origin
  return path ? new URL(path, base).href : base
}

export const maple = {
  home: () => "/",
  billSearch: () => `/bills`,
  ballotQuestionSearch: () => `/ballotQuestions`,
  ballotQuestion: ({ id }: { id: string }) => `/ballotQuestions/${id}`,
  bill: ({ court, id }: { court: number; id: string }) =>
    `/bills/${court}/${id}`,
  legislator: ({ court, memberCode }: { court: number; memberCode: string }) =>
    `/legislators/${court}/${memberCode}`,
  committees: () => `/committees`,
  committee: ({ court, code }: { court: number; code: string }) =>
    `/committees/${court}/${code}`,
  conferences: () => `/conferences`,
  conferenceExplorer: () => `/conferences/explorer`,
  conferenceTutorial: () => `/conferences/tutorial`,
  guidedSignUp: () => `/get-started`,
  /** With `cosign`, the page opens that input's cosign panel. */
  conference: ({
    court,
    id,
    cosign
  }: {
    court: number
    id: string
    cosign?: string
  }) =>
    `/conferences/${court}/${id}${
      cosign ? `?${new URLSearchParams({ cosign }).toString()}` : ""
    }`,
  /** A law's page: chapter `chapter` of the Acts of `year`. */
  law: ({
    court,
    year,
    chapter
  }: {
    court: number
    year: number
    chapter: number
  }) => `/laws/${court}/${year}-${chapter}`,
  /** Every law of a session, narrowed to an issue's where one is given. */
  laws: ({ court, issue }: { court: number; issue?: string }) =>
    `/wrapped/${court}${issue ? `?issue=${issue}#laws` : ""}`,
  hearing: ({ eventId }: { eventId: number }) => `/hearing/${eventId}`,
  testimony: ({
    publishedId,
    version
  }: {
    publishedId: string
    /** An earlier version of it. */
    version?: number | null
  }) => `/testimony/${publishedId}${version ? `/${version}` : ""}`,
  userTestimony: ({
    authorUid,
    billId,
    court,
    ballotQuestionId
  }: {
    authorUid: string
    billId: string
    court: number
    ballotQuestionId?: string
  }) =>
    `/testimony/${authorUid}/${court}/${billId}${
      ballotQuestionId
        ? `?${new URLSearchParams({ ballotQuestionId }).toString()}`
        : ""
    }`
}

export function billSiteURL(billNumber: string, court: number) {
  return maple.bill({ court: court, id: billNumber })
}

/** Not all bills have pdf's, only those without document text */
export function billPdfUrl(court: number, id: string) {
  return `https://malegislature.gov/Bills/${court}/${id}.pdf`
}

export function externalBillLink(bill: Bill) {
  const url = `https://malegislature.gov/Bills/${bill.court}/${bill.id}`
  return <External href={url}>{formatBillId(bill.id)}</External>
}

/** A committee's page on the legislature's site: as it is now, or as it was
 * in a session that is named. */
export function committeeURL(CommitteeCode: string, court?: number) {
  return `https://malegislature.gov/Committees/Detail/${CommitteeCode}${
    court ? `/${court}` : ""
  }`
}

/**
 * A committee's name as a link: to MAPLE's own page for it where those pages
 * are on (the `committeePages` flag) and the committee can have one
 * (committees/pages.ts), and otherwise to its page on the legislature's
 * site, as before. Pass `known={false}` for a committee the page knows has
 * no bills, and so no page here.
 */
export function CommitteeLink({
  court,
  code,
  known = true,
  children
}: PropsWithChildren<{ court: number; code: string; known?: boolean }>) {
  const { committeePages } = useFlags()
  return committeePages && known && mayHavePage(court, code) ? (
    <Internal href={maple.committee({ court, code })}>{children}</Internal>
  ) : (
    <External href={committeeURL(code)}>{children}</External>
  )
}

export function committeeLink(
  currentCommitteeContent: CurrentCommittee | undefined,
  t: TFunction
) {
  if (currentCommitteeContent === undefined) {
    return <p>{t("notInCommittee")}</p>
  }

  const { id, name } = currentCommitteeContent
  return <External href={committeeURL(id)}>{name}</External>
}

/** A member's page on the legislature's site, from their member code. */
export const legislatureMemberUrl = (memberCode: string) =>
  `https://malegislature.gov/Legislators/Profile/${memberCode}`

export function memberURL(member: MemberContent) {
  return legislatureMemberUrl(member.MemberCode)
}

/**
 * A legislator's name as a link: to MAPLE's own page for them where those
 * pages are on (the `legislators` flag) and MAPLE has the member in that
 * session's list, and otherwise to their page on the legislature's site.
 * MAPLE's page answers "not found" for a member it does not have, so pass
 * `known={false}` for a code that was not found in the session's list.
 */
export function LegislatorLink({
  court,
  memberCode,
  known = true,
  children
}: PropsWithChildren<{
  court: number
  memberCode: string
  known?: boolean
}>) {
  const { legislators } = useFlags()
  return legislators && known ? (
    <Internal href={maple.legislator({ court, memberCode })}>
      {children}
    </Internal>
  ) : (
    <External href={legislatureMemberUrl(memberCode)}>{children}</External>
  )
}

export function memberLink(member: MemberContent) {
  return (
    <LegislatorLink
      court={member.GeneralCourtNumber}
      memberCode={member.MemberCode}
    >
      {member.Name}
    </LegislatorLink>
  )
}

export const twitterShareLink = (publication: Testimony, t: TFunction) => {
  const link = siteUrl(maple.testimony({ publishedId: publication.id })),
    billNumber = formatBillId(publication.billId),
    tweet = encodeURIComponent(t("link.tweetContent", { billNumber, link })),
    tweetUrl = `https://twitter.com/intent/tweet?text=${tweet}`

  return tweetUrl
}

const billRefinementKey = (attribute: string) =>
  `${billsDefaultIndex}[refinementList][${attribute}][0]`

export const billSearchByPrimarySponsor = (
  court: number,
  member: MemberContent
) => {
  const params = {
    [billRefinementKey("primarySponsor")]: member.Name,
    [billRefinementKey("court")]: String(court)
  }

  return `${maple.billSearch()}?${new URLSearchParams(params).toString()}`
}

export const billSearchByTopicLink = (court: number, topic: BillTopic) => {
  // Routed uiState is keyed by the page's index name.
  const params = {
    [`${billsDefaultIndex}[multiselectHierarchicalMenu][topics.lvl1][0]`]: `${topic.category} > ${topic.topic}`,
    [`${billsDefaultIndex}[refinementList][court][0]`]: `${court}`
  }
  return `${maple.billSearch()}?${new URLSearchParams(params).toString()}`
}

export const billSearchByTopicLinkAndSponsorType = (
  court: number,
  topic: BillTopic,
  member: MemberContent,
  sponsorType: string
) => {
  const sponsorParameters = (sponsorType: string) => {
    let sponsorFilter
    if (sponsorType === "all") {
      sponsorFilter = {
        [billRefinementKey("primarySponsor")]: member.Name,
        [billRefinementKey("cosponsors")]: member.Name
      }
    } else {
      sponsorFilter = { [billRefinementKey(`${sponsorType}`)]: member.Name }
    }
    return sponsorFilter
  }

  const sponsorConverted = sponsorParameters(sponsorType)

  const params = {
    ...sponsorConverted,
    [billRefinementKey("court")]: String(court),
    [`${billsDefaultIndex}[multiselectHierarchicalMenu][topics.lvl1][0]`]: `${topic.category} > ${topic.topic}`
  }

  console.log(`${maple.billSearch()}?${new URLSearchParams(params).toString()}`)

  return `${maple.billSearch()}?${new URLSearchParams(params).toString()}`
}
