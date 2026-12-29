import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { useRouter } from "next/router"
import { requireAuth } from "components/auth/service"
import { ChatPage } from "components/chat/ChatPage"
import { flags } from "components/featureFlags"
import { createPage } from "components/page"

/** /chat/new and /chat/[threadId], for signed-in users. */
function ThreadPage() {
  const { threadId } = useRouter().query
  return <ChatPage threadId={String(threadId)} />
}

export default createPage({
  titleI18nKey: "navigation.askMaple",
  Page: requireAuth(ThreadPage)
})

export const getServerSideProps: GetServerSideProps = async ({ locale }) => {
  if (!flags().askMaple) return { notFound: true }
  return {
    props: await serverSideTranslations(locale ?? "en", [
      "auth",
      "chat",
      "common",
      "footer"
    ])
  }
}
