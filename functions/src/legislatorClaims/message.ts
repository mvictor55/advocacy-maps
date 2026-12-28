import type { LegislatorEmail } from "../legislatorMail/types"

export const LINK_DAYS = 7
const HELP_EMAIL = "info@mapletestimony.org"
const DEFAULT_FROM = "notifications@mapletestimony.org"

const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")

/** One line, so a name typed at sign-up can't add lines of its own. */
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim()

const paragraph = (s: string) => `<p>${escapeHtml(s)}</p>`

const linkParagraph = (url: string) =>
  `<p><a href="${escapeHtml(url)}">${escapeHtml(url)}</a></p>`

/** What both emails share. Tracking would rewrite the links, and the claim
 * link is only for the office it was sent to. */
const envelope = () => ({
  from: `"MAPLE" <${process.env.CLAIM_FROM ?? DEFAULT_FROM}>`,
  replyTo: HELP_EMAIL,
  headers: {
    "X-SMTPAPI": JSON.stringify({
      category: ["legislator-claims"],
      filters: {
        opentrack: { settings: { enable: 0 } },
        clicktrack: { settings: { enable: 0 } }
      }
    })
  }
})

/** The email that asks a legislator's office whether an account may manage
 * the legislator's page. */
export function buildClaimEmail({
  legislator,
  requesterName,
  requesterEmail,
  url
}: {
  legislator: string
  requesterName: string
  requesterEmail: string
  url: string
}): LegislatorEmail {
  const who = `${oneLine(requesterName)} (${oneLine(requesterEmail)})`
  const before = [
    `Dear ${oneLine(legislator)},`,
    `${who} signed up for MAPLE, the Massachusetts Platform for Legislative Engagement, and asked to manage your page there. That means adding to your page and posting testimony in your name.`,
    "Is that right? Open this link to say yes or no:"
  ]
  const after = [
    `The link works for ${LINK_DAYS} days. If you don't answer, nothing changes.`,
    `Questions? Write to ${HELP_EMAIL}.`
  ]
  return {
    ...envelope(),
    message: {
      subject: "Should this person manage your MAPLE page?",
      text: [...before, url, ...after].join("\n\n"),
      html: [
        ...before.map(paragraph),
        linkParagraph(url),
        ...after.map(paragraph)
      ].join("\n")
    }
  }
}

/** The email that tells the person who asked what the office answered. */
export function buildAnswerEmail({
  legislator,
  requesterName,
  approved,
  url
}: {
  legislator: string
  requesterName: string
  approved: boolean
  url: string
}): LegislatorEmail {
  const name = oneLine(legislator)
  const before = [
    `Dear ${oneLine(requesterName)},`,
    approved
      ? `${name}'s office approved your request. You can now manage ${name}'s page on MAPLE:`
      : `${name}'s office turned down your request to manage ${name}'s page on MAPLE. Your account is still open, as an ordinary private one:`
  ]
  const after = `Questions? Write to ${HELP_EMAIL}.`
  return {
    ...envelope(),
    message: {
      subject: approved
        ? `You can now manage ${name}'s MAPLE page`
        : `Your request to manage ${name}'s MAPLE page`,
      text: [...before, url, after].join("\n\n"),
      html: [
        ...before.map(paragraph),
        linkParagraph(url),
        paragraph(after)
      ].join("\n")
    }
  }
}
