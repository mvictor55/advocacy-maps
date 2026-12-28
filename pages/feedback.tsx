import { GetStaticProps } from "next"
import { flags } from "components/featureFlags"
import { FeedbackPage } from "components/feedback/FeedbackPage"
import { createPage } from "components/page"
import { createGetStaticTranslationProps } from "components/translations"

export default createPage({
  titleI18nKey: "titles.feedback",
  Page: () => <FeedbackPage />
})

const translations = createGetStaticTranslationProps([
  "auth",
  "common",
  "footer"
])

export const getStaticProps: GetStaticProps = async context =>
  flags().siteFeedback ? translations(context) : { notFound: true }
