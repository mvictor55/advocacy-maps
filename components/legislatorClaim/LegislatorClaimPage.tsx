import { Alert, Button, Container, Spinner } from "components/bootstrap"
import { LoadingButton } from "components/buttons"
import { Internal } from "components/links"
import { Trans, useTranslation } from "next-i18next"
import { ReactNode, useCallback, useEffect, useState } from "react"
import styled from "styled-components"
import {
  answerLegislatorClaimLink,
  ClaimLink,
  errorCode,
  readLegislatorClaimLink
} from "./api"
import { HelpLink } from "./HelpLink"

const Card = styled.div`
  max-width: 40rem;
  margin: 3rem auto;
  padding: 2rem;
  background-color: white;
  border: 1px var(--maple-card-outline, #b8c0c9) solid;
  border-radius: 5px;
  overflow-wrap: anywhere;

  h1 {
    font-size: 1.5rem;
    font-weight: 700;
  }

  @media (max-width: 575.98px) {
    margin: 1.5rem auto;
    padding: 1.25rem;
  }
`

type State = ClaimLink["state"] | "loading" | "invalid" | "failed" | "taken"

/** Where the link in the claim email leads: asks the legislator's office
 * whether an account may manage the legislator's page. Needs no sign-in, since
 * the link itself shows who is answering. */
export const LegislatorClaimPage = () => {
  const { t } = useTranslation("legislatorClaim")
  // undefined until the address has been read, "" if it held no link.
  const [token, setToken] = useState<string>()
  const [link, setLink] = useState<ClaimLink>()
  const [state, setState] = useState<State>("loading")
  const [answering, setAnswering] = useState<"yes" | "no">()
  const [answerFailed, setAnswerFailed] = useState(false)

  useEffect(() => {
    const fromAddress = window.location.hash.slice(1)
    setToken(previous => previous || fromAddress)
    // Out of the address bar, before analytics records the address, and so it
    // isn't copied along with it.
    if (fromAddress) {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname
      )
    }
  }, [])

  const read = useCallback(async () => {
    if (token === undefined) return
    if (!token) return setState("invalid")
    setState("loading")
    try {
      const { data } = await readLegislatorClaimLink({ token })
      setLink(data)
      setState(data.state)
    } catch (err) {
      const code = errorCode(err)
      setState(
        code === "functions/not-found" || code === "functions/invalid-argument"
          ? "invalid"
          : "failed"
      )
    }
  }, [token])

  useEffect(() => {
    void read()
  }, [read])

  const answer = async (approve: boolean) => {
    if (!token) return
    setAnswering(approve ? "yes" : "no")
    setAnswerFailed(false)
    try {
      const { data } = await answerLegislatorClaimLink({ token, approve })
      setState(data.state)
    } catch (err) {
      if (errorCode(err) === "functions/deadline-exceeded") setState("expired")
      else setAnswerFailed(true)
    } finally {
      setAnswering(undefined)
    }
  }

  const values = {
    legislator: link?.legislator,
    name: link?.requesterName,
    email: link?.requesterEmail
  }
  const help = { help: <HelpLink /> }

  const seePage = link && (
    <Internal href={`/legislators/${link.court}/${link.memberId}`}>
      {t("page.seePage")}
    </Internal>
  )

  let body: ReactNode
  switch (state) {
    case "loading":
      body = <Spinner animation="border" className="d-block mx-auto" />
      break
    case "invalid":
      body = <p>{t("page.invalid")}</p>
      break
    case "failed":
      body = (
        <>
          <p>{t("page.error")}</p>
          <Button onClick={read}>{t("page.tryAgain")}</Button>
        </>
      )
      break
    case "open":
      body = (
        <>
          <p className="fw-bold">{t("page.question", values)}</p>
          <p>{t("page.who", values)}</p>
          <p>
            {t("page.means", values)} {seePage}
          </p>
          {answerFailed && <Alert variant="danger">{t("page.error")}</Alert>}
          <div className="d-flex flex-wrap gap-2">
            <LoadingButton
              loading={answering === "yes"}
              disabled={Boolean(answering)}
              onClick={() => answer(true)}
            >
              {t("page.yes")}
            </LoadingButton>
            <LoadingButton
              variant="outline-secondary"
              loading={answering === "no"}
              disabled={Boolean(answering)}
              onClick={() => answer(false)}
            >
              {t("page.no")}
            </LoadingButton>
          </div>
        </>
      )
      break
    case "taken":
      body = (
        <p>
          <Trans t={t} i18nKey="page.taken" values={values} components={help} />
        </p>
      )
      break
    default:
      body = (
        <p>
          {t(`page.${state}`, values)} {state === "approved" && seePage}
        </p>
      )
  }

  return (
    <Container>
      <Card>
        <h1>{t("page.title")}</h1>
        <div role="status">{body}</div>
        {state !== "taken" && state !== "loading" && (
          <p className="mt-4 mb-0 text-muted">
            <Trans t={t} i18nKey="page.help" components={help} />
          </p>
        )}
      </Card>
    </Container>
  )
}
