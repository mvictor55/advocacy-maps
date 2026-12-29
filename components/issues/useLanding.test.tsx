import { render } from "@testing-library/react"
import { useLanding } from "./useLanding"

function Page() {
  useLanding()
  return <div id="proposals" />
}

it("goes to the part the address names, for the first page opened and no other", () => {
  const scroll = jest.fn()
  Element.prototype.scrollIntoView = scroll
  window.location.hash = "#proposals"
  render(<Page />).unmount()
  expect(scroll).toHaveBeenCalledTimes(1)
  expect(scroll.mock.instances[0]).toHaveProperty("id", "proposals")
  render(<Page />)
  expect(scroll).toHaveBeenCalledTimes(1)
})
