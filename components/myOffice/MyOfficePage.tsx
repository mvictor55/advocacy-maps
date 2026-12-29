import { useTranslation } from "next-i18next"
import Link from "next/link"
import styled from "styled-components"
import { useAuth } from "components/auth"
import { Button, Container, Spinner } from "components/bootstrap"
import { ChatPage } from "components/chat/ChatPage"
import { useMember } from "components/db"
import { useFlags } from "components/featureFlags"
import { formatBillId } from "components/formatting"
import { shortTitle } from "components/LegislatorProfile/names"
import { currentGeneralCourt } from "functions/src/shared"
import { PastBills } from "./PastBills"
import { pastSession } from "./readPastBills"
import { officeHref, OfficePlace, OfficeTab } from "./places"
import { Research } from "./Research"
import { useOffice } from "./useOffice"

const Head = styled.header`
  h1 {
    margin: 0;
    font-size: clamp(1.5rem, 4vw, 2rem);
    font-weight: 700;
    color: var(--maple-text-strong);
  }

  p {
    margin: 0.25rem 0 0;
    color: var(--maple-text-body);
  }
`

/* Links rather than buttons, since each tab has an address. In one row that
   scrolls sideways where a phone has no room for it. */
const Tabs = styled.nav`
  display: flex;
  gap: 0.25rem;
  margin: 1rem 0 0;
  border-bottom: 1px solid var(--maple-surface-border, #dee2e6);
  overflow-x: auto;

  a {
    display: flex;
    align-items: center;
    flex: none;
    min-height: 2.75rem;
    padding: 0 1rem;
    border-bottom: 3px solid transparent;
    color: var(--maple-text-body);
    text-decoration: none;
  }

  a:hover {
    color: var(--maple-brand-primary);
  }

  a:focus-visible {
    outline: 3px solid var(--maple-brand-primary);
    outline-offset: -3px;
  }

  a[aria-current] {
    border-color: var(--maple-brand-primary);
    color: var(--maple-brand-primary);
    font-weight: 700;
  }
`

const Note = styled.p`
  margin: 0.75rem 0;
  font-size: 0.9rem;
  color: var(--maple-text-body);
`

/* The chat fills what is left of the window. A border sets it apart from the
   page around it. */
const Chat = styled.div`
  border: 1px solid var(--maple-surface-border, #dee2e6);
  border-radius: 0.5rem;
  overflow: hidden;
`

const Card = styled.section`
  max-width: 40rem;
  padding: 1.25rem;
  background: var(--maple-surface-base, #fff);
  border: 1px solid var(--maple-surface-border, #dee2e6);
  border-radius: 0.5rem;

  h1 {
    font-size: 1.75rem;
    font-weight: 700;
    color: var(--maple-text-strong);
  }

  h2 {
    margin-top: 1.25rem;
    font-size: 1.125rem;
    font-weight: 700;
  }
`

/** For anyone but an approved account: what this page is, and how to claim one. */
function ClosedOffice({ signedIn }: { signedIn: boolean }) {
  const { t } = useTranslation("myOffice")
  const { claims } = useAuth()
  const { legislators } = useFlags()
  const pending = signedIn && claims?.role === "pendingLegislator"
  return (
    <Card>
      <h1>{t("closed.title")}</h1>
      <p>{t("closed.who")}</p>
      {pending ? (
        <p className="mb-0">{t("closed.pending")}</p>
      ) : (
        <>
          <h2>{t("closed.howTitle")}</h2>
          {signedIn && <p>{t("closed.otherAccount")}</p>}
          <ol>
            {(t("closed.how", { returnObjects: true }) as string[]).map(
              step => (
                <li key={step}>{step}</li>
              )
            )}
          </ol>
          {legislators && (
            <Link href="/legislators" className="btn btn-primary">
              {t("closed.find")}
            </Link>
          )}
          {!signedIn && (
            <p className="mt-3 mb-0">
              {t("closed.already")}{" "}
              <Link
                href={`/login?redirect=${encodeURIComponent(officeHref())}`}
              >
                {t("closed.logIn")}
              </Link>
            </p>
          )}
        </>
      )}
    </Card>
  )
}

/** My office: tools for a legislator's approved account, one to a tab. */
export function MyOfficePage({
  place,
  tabs,
  about
}: {
  place: OfficePlace
  tabs: OfficeTab[]
  /** The bill a follow-up question is about. */
  about: string | null
}) {
  const { t } = useTranslation("myOffice")
  const { office, retry } = useOffice()
  const memberCode = office.state === "open" ? office.memberCode : undefined
  const { member, loading } = useMember(currentGeneralCourt, memberCode)
  const past = pastSession()
  const { member: then, loading: loadingThen } = useMember(past, memberCode)
  // The same code can be another person's in another session.
  const filedThen =
    then && member && then.Name === member.Name ? then.SponsoredBills : []

  if (office.state === "signedOut" || office.state === "closed")
    return (
      <Container className="my-4">
        <ClosedOffice signedIn={office.state === "closed"} />
      </Container>
    )
  if (
    office.state === "failed" ||
    (office.state === "open" && !member && !loading)
  )
    return (
      <Container className="my-4">
        <Card role="alert">
          <p>{t("failed")}</p>
          <Button onClick={retry}>{t("retry")}</Button>
        </Card>
      </Container>
    )
  if (!member)
    return (
      <Container className="my-5 text-center" role="status">
        <Spinner animation="border" />
        <span className="visually-hidden">{t("loading")}</span>
      </Container>
    )

  // Nobody is shown an empty list of past bills, unless they open its address.
  const shown = tabs.filter(
    tab =>
      tab !== "past-bills" || filedThen.length > 0 || place.tab === "past-bills"
  )
  return (
    <Container className="my-4">
      <Head>
        <h1>{t("title", { title: shortTitle(member) })}</h1>
        <p>
          {t("onlyYou")}{" "}
          <Link href={`/legislators/${currentGeneralCourt}/${memberCode}`}>
            {t("publicPage")}
          </Link>
        </p>
      </Head>
      <Tabs aria-label={t("tabsLabel")}>
        {shown.map(tab => (
          <Link
            key={tab}
            href={officeHref(tab)}
            aria-current={tab === place.tab ? "page" : undefined}
          >
            {t(`tabs.${tab}`)}
          </Link>
        ))}
      </Tabs>
      {place.tab === "research" ? (
        <Research
          bill={place.bill}
          filed={member.SponsoredBills}
          askMaple={tabs.includes("ask-maple")}
        />
      ) : place.tab === "past-bills" ? (
        <PastBills
          court={past}
          filed={filedThen}
          loading={loadingThen}
          briefs={tabs.includes("research")}
        />
      ) : (
        <>
          <Note>{t("ask.note")}</Note>
          <Chat>
            <ChatPage
              threadId={place.thread}
              base={officeHref("ask-maple")}
              draft={
                about
                  ? t("ask.about", { bill: formatBillId(about) })
                  : undefined
              }
            />
          </Chat>
        </>
      )}
    </Container>
  )
}
