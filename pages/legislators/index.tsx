import { GetStaticProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"

import { flags } from "components/featureFlags"
import { LegislatorDirectory } from "components/LegislatorProfile"
import { createPage } from "components/page"

export default createPage({
  head: (_props, t) => ({
    title: t("legislators:directory.title"),
    description: t("legislators:directory.description")
  }),
  Page: () => <LegislatorDirectory />
})

export const getStaticProps: GetStaticProps = async ctx => {
  if (!flags().legislators) return { notFound: true }

  const locale = ctx.locale ?? ctx.defaultLocale ?? "en"

  return {
    props: {
      ...(await serverSideTranslations(locale, [
        "auth",
        "common",
        // The address lookup's wording.
        "editProfile",
        "footer",
        "getStarted",
        "learn",
        "legislators"
      ]))
    }
  }
}
