import { fullNotice } from "./fullNotice"

const page = (notice: string) =>
  `<html><dt class="col-xs-12">Event Description</dt>
   <dd class="col-xs-12 eventDescription">${notice}</dd><dd>Later</dd></html>`

it("reads the whole notice as text, a paragraph to a line", () => {
  expect(
    fullNotice(
      page(
        `Tests &amp; quizzes<br/><br/><p style="margin: 0px">Written&nbsp;testimony may be sent to <a href="mailto:x@example.gov">panel@example.gov</a>.</p><ul><li>&bull; Ren&eacute;e&#39;s &#x201C;list&rdquo;</li></ul>`
      )
    )
  ).toBe(
    "Tests & quizzes\nWritten testimony may be sent to panel@example.gov.\n• Renée's “list”"
  )
})

it("tells a page with no notice from one it can't read", () => {
  expect(fullNotice(page(""))).toBe("")
  expect(fullNotice("<html>Service unavailable</html>")).toBeUndefined()
})
