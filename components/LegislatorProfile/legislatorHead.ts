import type { TFunction } from "next-i18next"
import { sessionYears } from "../issues/session"
import type { HeadMeta } from "../PageHead"

/** The few facts of a legislator the page's head names. The page reads the
 * rest itself, in the browser. */
export type LegislatorNamed = {
  name: string
  /** "House" or "Senate". */
  branch: string
  district: string
  /** As the Legislature writes it: "Democrat", "Republican", "Unenrolled". */
  party: string
}

/** The Legislature's portrait of a member, which the page shows at its top. */
export const portraitOf = (memberCode: string) =>
  `https://malegislature.gov/Legislators/Profile/170/${memberCode}.jpg`

/** A party's name as the page's own label gives it (PartyLabel). */
const partyName = (party: string, t: TFunction) =>
  party === "Democrat"
    ? t("legislators:party.democratic")
    : party === "Republican"
    ? t("legislators:party.republican")
    : `${party} ${t("legislators:party.party")}`

/**
 * What a link to a legislator's page shows where it is pasted: the name for
 * a title, then office, party and district, and what the page holds. The
 * picture is the portrait the page shows. Nothing of its own where the
 * member could not be read: the site's general title and description stand.
 *
 * `t` is the page head's, which reads common.json; a key of another file the
 * page loads is written with the file's name, "legislators:".
 */
export const legislatorHead = (
  {
    court,
    memberCode,
    named
  }: { court: number; memberCode: string; named: LegislatorNamed | null },
  t: TFunction
): HeadMeta => {
  if (!named) return {}
  const said = {
    office: t(
      named.branch === "Senate"
        ? "legislators:stateSenator"
        : "legislators:stateRepresentative"
    ),
    name: named.name,
    district: named.district,
    session: sessionYears(court)
  }
  return {
    title: named.name,
    description: named.party
      ? t("head.legislator_description", {
          ...said,
          party: partyName(named.party, t)
        })
      : t("head.legislator_description_no_party", said),
    image: portraitOf(memberCode)
  }
}
