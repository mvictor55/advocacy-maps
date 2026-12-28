import { useTranslation } from "next-i18next"
import { PageColumn } from "components/shared/PageColumn"
import { FooterStatehouse } from "components/shared/FooterStatehouse"
import styled from "styled-components"
import { createPage } from "components/page"
import { BillSearch } from "components/search"
import { createGetStaticTranslationProps } from "components/translations"
import { flags } from "components/featureFlags"

export default createPage({
  titleI18nKey: "navigation.browseBills",
  Page: () => {
    const { t } = useTranslation("search")

    return (
      <ArtColumn $width="xwide" className="mt-3">
        <h1>{t("browse_bills")}</h1>
        {/* The statehouse on the footer's edge, at the left. */}
        <FooterStatehouse />
        <BillSearch />
      </ArtColumn>
    )
  }
})

/* Positioned, as it has been since the page carried art placed against it. */
const ArtColumn = styled(PageColumn)`
  position: relative;
`

export const getStaticProps = createGetStaticTranslationProps([
  "auth",
  "search",
  "common",
  "footer",
  "testimony",
  // The names of the issues and their topics, for the filter by issue. Loaded
  // where the issue pages are on too, so that the filter can be tried there
  // from the address before its own flag is on.
  ...(flags().issueFilter || flags().issuePages ? ["issues", "homepage"] : [])
])
