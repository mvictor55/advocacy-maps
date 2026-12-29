import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { flags } from "components/featureFlags"
import { MyOfficePage } from "components/myOffice/MyOfficePage"
import {
  officeHref,
  officePlace,
  OfficePlace,
  OfficeTab,
  officeTabs
} from "components/myOffice/places"
import { createPage } from "components/page"

type Props = { place: OfficePlace; tabs: OfficeTab[]; about: string | null }

/** /my-office: tools for a legislator's approved account (docs/my-office.md). */
export default createPage<Props>({
  titleI18nKey: "navigation.myOffice",
  Page: props => <MyOfficePage {...props} />
})

export const getServerSideProps: GetServerSideProps<Props> = async ({
  locale,
  params,
  query
}) => {
  const tabs = officeTabs(flags())
  if (!flags().myOffice || tabs.length === 0) return { notFound: true }
  const segments = [params?.place ?? []].flat()
  if (segments.length === 0)
    return { redirect: { destination: officeHref(tabs[0]), permanent: false } }
  const place = officePlace(segments)
  if (!place || !tabs.includes(place.tab)) return { notFound: true }
  const about = String(query.about ?? "")
  return {
    props: {
      place,
      tabs,
      // The bill a follow-up question is about.
      about: /^[HS]D?\d+$/.test(about) ? about : null,
      ...(await serverSideTranslations(locale ?? "en", [
        "auth",
        "billStatus",
        "brief",
        "chat",
        "common",
        "footer",
        "myOffice"
      ]))
    }
  }
}
