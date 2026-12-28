import { LegislatorClaimPage } from "components/legislatorClaim"
import { createPage } from "components/page"
import { createGetStaticTranslationProps } from "components/translations"

export default createPage({
  titleI18nKey: "titles.legislator_claim",
  Page: () => <LegislatorClaimPage />
})

export const getStaticProps = createGetStaticTranslationProps([
  "auth",
  "common",
  "footer",
  "legislatorClaim"
])
