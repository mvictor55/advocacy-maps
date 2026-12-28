import { isSameEmail, isStateHouseEmail } from "./stateHouseEmail"

describe("isStateHouseEmail", () => {
  it.each([
    "jane.doe@mahouse.gov",
    "Jane.Doe@MAsenate.gov",
    "  staff@mahouse.gov "
  ])("takes %s", email => expect(isStateHouseEmail(email)).toBe(true))

  it.each([
    "jane@gmail.com",
    "jane@state.ma.us",
    "jane@mahouse.gov.example.com",
    "jane@notmahouse.gov",
    "jane@mail.mahouse.gov",
    "jane@example.com@mahouse.gov",
    "@mahouse.gov",
    "mahouse.gov",
    "",
    null,
    undefined
  ])("refuses %s", email => expect(isStateHouseEmail(email)).toBe(false))
})

it("compares addresses without regard to case or space", () => {
  expect(isSameEmail("Jane.Doe@mahouse.gov ", "jane.doe@MAHOUSE.gov")).toBe(
    true
  )
  expect(isSameEmail("jane.doe@mahouse.gov", "j.doe@mahouse.gov")).toBe(false)
})
