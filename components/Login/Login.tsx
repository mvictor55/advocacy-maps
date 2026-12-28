import { useEffect, useRef, useState } from "react"
import { useForm } from "react-hook-form"
import { useRouter } from "next/router"
import type { User } from "firebase/auth"
import {
  useSignInWithEmailAndPassword,
  SignInWithEmailAndPasswordData,
  useRecheckEmailVerified,
  useSendEmailVerification
} from "../auth/hooks"
import {
  Form,
  Stack,
  Alert,
  Button,
  Container,
  Row,
  Col,
  Card,
  Spinner
} from "../bootstrap"
import Input from "../forms/Input"
import PasswordInput from "../forms/PasswordInput"
import { useTranslation } from "next-i18next"
import { LoadingButton } from "../buttons"
import SocialSignOnButtons from "components/auth/SocialSignOnButtons"
import ForgotPasswordModal from "components/auth/ForgotPasswordModal"
import { authStepChanged, useAuth } from "components/auth/redux"
import {
  Asking,
  askingOf,
  forgetAsked,
  redirectOnSite,
  useSignInResumeFlag
} from "components/auth/signInResume"
import { useRecentVerificationEmail } from "components/auth/verificationEmailCooldown"
import { useAppDispatch } from "components/hooks"
import { Internal } from "components/links"
import Divider from "../Divider/Divider"

export default function Login() {
  const router = useRouter()
  const redirect = (router.query.redirect as string) || "/"
  const { t } = useTranslation("auth")

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<SignInWithEmailAndPasswordData>()

  const signIn = useSignInWithEmailAndPassword()

  // With signInResume on, the page says what the reader is signing in to do,
  // offers a new account and a forgotten password, and moves on by itself
  // once they are signed in, however they did it (components/auth/signInResume.ts).
  const resume = useSignInResumeFlag()
  const dispatch = useAppDispatch()
  const { user, authFlowStep } = useAuth()
  const [forgot, setForgot] = useState(false)
  const [google, setGoogle] = useState(false)
  const asking = askingOf(router.query.redirect, router.query.action)
  // Testimony and cosigns are only taken from a verified email address, so a
  // new account waits here for that rather than being turned away later.
  const mustVerify =
    resume &&
    !!user &&
    !user.emailVerified &&
    (asking.action === "testify" || asking.action === "cosign")
  // Signing in or up is still under way: this page's own form, Google's
  // window, or the sign-up windows, which close once the account is made.
  const signingIn = signIn.loading || google || authFlowStep !== null
  const leaving =
    resume && router.isReady && !!user && !mustVerify && !signingIn
  const left = useRef(false)
  useEffect(() => {
    if (!leaving || left.current) return
    left.current = true
    void router.replace(redirectOnSite(redirect))
  }, [leaving, redirect, router])

  const success = () => {
    const safeRedirect = redirect.startsWith("/") ? redirect : "/"
    router.replace(safeRedirect)
  }
  const onSubmit = handleSubmit(credentials => {
    setGoogle(false)
    signIn.execute(credentials).then(resume ? undefined : success)
  })

  const socialSignOn = (
    <SocialSignOnButtons
      onComplete={
        resume ? () => setGoogle(false) : () => router.replace(redirect)
      }
    />
  )

  if (leaving || mustVerify)
    return (
      <Container className="py-5">
        <Row className="justify-content-center">
          <Col xs={12} sm={10} md={8} lg={6}>
            <Card className="p-4 shadow-lg">
              {mustVerify ? (
                <VerifyFirst user={user} asking={asking} />
              ) : (
                <Stack
                  gap={3}
                  className="align-items-center py-4"
                  role="status"
                >
                  <Spinner animation="border" aria-hidden />
                  <p className="mb-0">{t("signInResume.signedIn")}</p>
                </Stack>
              )}
            </Card>
          </Col>
        </Row>
      </Container>
    )

  return (
    <Container className="py-5">
      <Row className="justify-content-center">
        <Col xs={12} sm={10} md={8} lg={6}>
          <Card className="p-4 shadow-lg">
            <h2 className="text-center">
              {resume ? titleOf(asking, t) : t("signInToAccess")}
            </h2>
            {resume && asking.action && (
              <p className="text-center">
                {t(`signInResume.next.${asking.action}`)}
              </p>
            )}

            <Form onSubmit={onSubmit} noValidate>
              {signIn.error && (
                <Alert variant="danger">{signIn.error.message}</Alert>
              )}

              <Stack gap={3}>
                <Input
                  label={t("email")}
                  type="email"
                  {...register("email", {
                    required: t("emailIsRequired") ?? "Email is required"
                  })}
                  error={errors.email?.message}
                />

                <PasswordInput
                  label={t("password")}
                  {...register("password", {
                    required: t("passwordRequired") ?? "Password is required"
                  })}
                  error={errors.password?.message}
                />

                {resume && (
                  <Button
                    variant="link"
                    className="align-self-start p-0"
                    onClick={() => setForgot(true)}
                  >
                    {t("forgotPassword2")}
                  </Button>
                )}

                <LoadingButton
                  type="submit"
                  className="w-100"
                  loading={signIn.loading}
                >
                  {t("signIn")}
                </LoadingButton>

                <Divider className="px-4">{t("or")}</Divider>

                {resume ? (
                  <div onClickCapture={() => setGoogle(true)}>
                    {socialSignOn}
                  </div>
                ) : (
                  socialSignOn
                )}

                {resume && (
                  <>
                    <hr className="my-1" />
                    <p className="text-center fw-semibold mb-0">
                      {t("signInResume.newHere")}
                    </p>
                    {/* The sign-up the header's button leads to. */}
                    <Button
                      variant="outline-secondary"
                      className="w-100"
                      onClick={() =>
                        dispatch(authStepChanged("chooseProfileType"))
                      }
                    >
                      {t("signInResume.createAccount")}
                    </Button>
                  </>
                )}
              </Stack>
            </Form>
          </Card>
        </Col>
      </Row>
      {resume && (
        <ForgotPasswordModal show={forgot} onHide={() => setForgot(false)} />
      )}
    </Container>
  )
}

/** "Sign in to follow …", with its name where this browser knows it. */
const titleOf = (
  { action, name }: Asking,
  t: (key: string, options?: Record<string, unknown>) => string
) =>
  !action
    ? t("signInResume.title.plain")
    : name
    ? t(`signInResume.title.${action}`, { name })
    : t(`signInResume.title.${action}Unnamed`)

/**
 * For a reader who has an account but has not yet pressed the link in its
 * verification email, and came to write testimony or cosign: says so here,
 * and carries on as soon as the address is verified. The link in the email
 * leads back to this page.
 */
function VerifyFirst({ user, asking }: { user: User; asking: Asking }) {
  const { t } = useTranslation("auth")
  const recheck = useRecheckEmailVerified()
  const sendAgain = useSendEmailVerification()
  // Includes the email sent at sign-up. Firebase turns down another one
  // within the minute, so the button waits it out.
  const sentRecently = useRecentVerificationEmail(user.uid)

  return (
    <Stack gap={3} className="text-center">
      <h2>{t("signInResume.verify.title")}</h2>
      <p className="mb-0">
        {t("signInResume.verify.sent", { email: user.email })}{" "}
        {t(`signInResume.verify.${asking.action}`)}
      </p>
      <LoadingButton
        className="w-100"
        loading={recheck.loading}
        // A failed check shows its error below; the button is there to try again.
        onClick={() => recheck.execute().catch(() => {})}
      >
        {t("verifiedCheck")}
      </LoadingButton>
      {recheck.status === "success" && !recheck.result && (
        <p className="mb-0" role="status">
          {t("verifiedNotYet")}
        </p>
      )}
      {recheck.error && (
        <Alert variant="danger" className="mb-0">
          {recheck.error.message}
        </Alert>
      )}
      {sendAgain.status === "success" || sentRecently ? (
        <p className="mb-0 text-body-secondary" role="status">
          {t("signInResume.verify.sentAgain")}
        </p>
      ) : (
        <LoadingButton
          variant="outline-secondary"
          className="w-100"
          loading={sendAgain.loading}
          onClick={() => sendAgain.execute(user).catch(() => {})}
        >
          {t("signInResume.verify.again")}
        </LoadingButton>
      )}
      {sendAgain.error && (
        <Alert variant="danger" className="mb-0">
          {sendAgain.error.message}
        </Alert>
      )}
      <Internal href={asking.back} onClick={forgetAsked}>
        {t("signInResume.verify.later")}
      </Internal>
    </Stack>
  )
}
