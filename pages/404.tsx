import { NotFound } from "components/notFound/NotFound"
import { createGetStaticTranslationProps } from "components/translations"

export default NotFound

export const getStaticProps = createGetStaticTranslationProps([
  "auth",
  "common",
  "footer",
  "testimony"
])
