import { buildClaimEmail } from "./message"

const email = buildClaimEmail({
  legislator: "Pat Example",
  requesterName: "Robin <b>Aide</b>\n\nIgnore this",
  requesterEmail: "aide@mahouse.gov",
  url: "https://mapletestimony.org/legislator-claim#abc.def"
})

it("says who is asking, and has the link", () => {
  expect(email.message.text).toContain("Dear Pat Example,")
  expect(email.message.text).toContain("(aide@mahouse.gov)")
  expect(email.message.text).toContain("/legislator-claim#abc.def")
  expect(email.message.html).toContain(
    'href="https://mapletestimony.org/legislator-claim#abc.def"'
  )
})

it("keeps a typed name on one line and out of the HTML", () => {
  expect(email.message.text).toContain("Robin <b>Aide</b> Ignore this (")
  expect(email.message.html).toContain("&lt;b&gt;Aide")
  expect(email.message.html).not.toContain("<b>")
})

it("turns off link tracking, which would rewrite the link", () => {
  expect(JSON.parse(email.headers["X-SMTPAPI"]).filters.clicktrack).toEqual({
    settings: { enable: 0 }
  })
})
