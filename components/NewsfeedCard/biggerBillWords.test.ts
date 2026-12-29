import { biggerBillSays } from "../../functions/src/notifications/moves"
import common from "../../public/locales/en/common.json"

/** The email's sentences are written in the functions, which have no
 * translations, and the newsfeed's are translations. A reader gets both. */
it("says the same of a bigger bill in the email and the newsfeed", () => {
  const words: Record<string, string> = common.newsfeed.bigger_bill
  const biggerBill = "economic development bill"
  for (const change of ["confirmed", "died", "law", "inPart"] as const)
    for (const result of change === "law" || change === "inPart"
      ? (["same", "changed", "leftOut"] as const)
      : [null])
      expect(biggerBillSays({ change, result, biggerBill })).toBe(
        words[`${change}${result ? `_${result}` : ""}`].replace(
          "{{name}}",
          biggerBill
        )
      )
})
