import type { TFunction } from "next-i18next"
import { SITE_PICTURE } from "../common"
import type { HeadMeta } from "../PageHead"
import { sessionYears } from "../issues/session"

/**
 * What a link to a committee's page shows where it is pasted: its name, the
 * session and what it does. MAPLE's logo is the picture, as a committee has
 * none of its own.
 *
 * `t` is the page head's, which reads common.json; a key of another file the
 * page loads is written with the file's name, "committeeWork:".
 */
export const committeeHead = (
  {
    court,
    code,
    name,
    description
  }: { court: number; code: string; name: string; description: string },
  t: TFunction
): HeadMeta => ({
  title: name,
  description: t("head.committee_description", {
    name,
    session: sessionYears(court),
    // The Legislature's own words for a committee MAPLE has none for.
    what: t(`committeeWork:${code}`, { defaultValue: description })
  }),
  image: SITE_PICTURE
})

export const committeesHead = (t: TFunction): HeadMeta => ({
  title: t("committees:list.title"),
  description: t("committees:list.description"),
  image: SITE_PICTURE
})
