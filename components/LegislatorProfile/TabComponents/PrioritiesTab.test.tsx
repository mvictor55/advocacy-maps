import "@testing-library/jest-dom"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { PrioritiesForm, PrioritiesView } from "./PrioritiesTab"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key} ${JSON.stringify(options)}` : key
  })
}))

// The tab reads the signed-in account; the view and the form don't.
jest.mock("components/auth", () => ({ useAuth: () => ({ user: null }) }))
jest.mock("../../db", () => ({ useProfile: () => ({}) }))

const three = [
  { icon: "housing", name: "Lower rents", text: "Build homes near transit." },
  { icon: "education", name: "", text: "Fund school buildings." },
  { icon: "", name: "Ferry service", text: "Run it year-round." }
]

describe("PrioritiesView", () => {
  it("tells a visitor the page is unclaimed", () => {
    render(
      <PrioritiesView
        words=""
        priorities={[]}
        viewer="unclaimed"
        title="Rep. Rowe"
      />
    )
    expect(
      screen.getByText('priorities.unclaimed {"title":"Rep. Rowe"}')
    ).toBeInTheDocument()
    expect(screen.getByText("priorities.unclaimedDetail")).toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("tells a visitor a claimed page has no priorities yet", () => {
    render(
      <PrioritiesView
        words=""
        priorities={[]}
        viewer="visitor"
        title="Rep. Rowe"
      />
    )
    expect(
      screen.getByText('priorities.empty {"title":"Rep. Rowe"}')
    ).toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("asks the legislator to add priorities, with a way to do it", () => {
    const onEdit = jest.fn()
    render(
      <PrioritiesView
        words=""
        priorities={[]}
        viewer="owner"
        title="Rep. Rowe"
        onEdit={onEdit}
      />
    )
    expect(screen.getByText("priorities.ownerEmptyTitle")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "priorities.add" }))
    expect(onEdit).toHaveBeenCalled()
  })

  it("shows the statement and each priority's name and text", () => {
    render(
      <PrioritiesView
        words="I work for the district."
        priorities={three}
        viewer="visitor"
        title="Rep. Rowe"
      />
    )
    expect(screen.getByText(/I work for the district\./)).toBeInTheDocument()
    expect(screen.getByText("Lower rents")).toBeInTheDocument()
    expect(screen.getByText("Build homes near transit.")).toBeInTheDocument()
    // No name given: the topic's name, not the stored key "education".
    expect(screen.getByText("bill.icon.education")).toBeInTheDocument()
    expect(screen.queryByText("education")).not.toBeInTheDocument()
    expect(screen.getByText("Ferry service")).toBeInTheDocument()
    expect(screen.getAllByRole("listitem")).toHaveLength(3)
    // Visitors get no edit button.
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("shows five priorities", () => {
    const five = [
      ...three,
      { icon: "energy", name: "Heating costs", text: "Cut them." },
      { icon: "labor", name: "Wages", text: "Raise them." }
    ]
    render(
      <PrioritiesView
        words=""
        priorities={five}
        viewer="visitor"
        title="Rep. Rowe"
      />
    )
    expect(screen.getAllByRole("listitem")).toHaveLength(5)
  })

  it("gives the legislator an edit button above their priorities", () => {
    const onEdit = jest.fn()
    render(
      <PrioritiesView
        words=""
        priorities={three}
        viewer="owner"
        title="Rep. Rowe"
        onEdit={onEdit}
      />
    )
    fireEvent.click(screen.getByRole("button", { name: "priorities.edit" }))
    expect(onEdit).toHaveBeenCalled()
  })
})

describe("PrioritiesForm", () => {
  const renderForm = (
    priorities = three,
    onSave = jest.fn().mockResolvedValue(undefined)
  ) => {
    render(
      <PrioritiesForm
        words="I work for the district."
        priorities={priorities}
        onSave={onSave}
        onCancel={jest.fn()}
      />
    )
    return onSave
  }

  it("starts with three priorities and grows to five, no further", () => {
    renderForm([])
    expect(screen.getAllByRole("group")).toHaveLength(3)

    const add = () =>
      fireEvent.click(
        screen.getByRole("button", { name: "priorities.form.addAnother" })
      )
    add()
    add()
    expect(screen.getAllByRole("group")).toHaveLength(5)
    expect(
      screen.queryByRole("button", { name: "priorities.form.addAnother" })
    ).not.toBeInTheDocument()
  })

  it("saves the statement and every priority in one go", async () => {
    const onSave = renderForm()
    const names = screen.getAllByLabelText("priorities.form.name")
    await userEvent.clear(names[1])
    await userEvent.type(names[1], "School buildings")
    fireEvent.click(
      screen.getByRole("button", { name: "priorities.form.save" })
    )

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    expect(onSave).toHaveBeenCalledWith("I work for the district.", [
      three[0],
      { ...three[1], name: "School buildings" },
      three[2]
    ])
  })

  it("asks for a name or a topic, and for text, before saving", async () => {
    const onSave = renderForm([])
    await userEvent.type(
      screen.getAllByLabelText("priorities.form.name")[0],
      "Ferry service"
    )
    await userEvent.type(
      screen.getAllByLabelText(/priorities\.form\.text/)[1],
      "Fund school buildings."
    )
    fireEvent.click(
      screen.getByRole("button", { name: "priorities.form.save" })
    )

    expect(
      await screen.findByText("priorities.form.textRequired")
    ).toBeInTheDocument()
    expect(screen.getByText("priorities.form.nameRequired")).toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
  })

  it("says so when the save fails", async () => {
    renderForm(three, jest.fn().mockRejectedValue(new Error("offline")))
    fireEvent.click(
      screen.getByRole("button", { name: "priorities.form.save" })
    )
    expect(
      await screen.findByText("priorities.form.failed")
    ).toBeInTheDocument()
  })

  it("files a priority under one of MAPLE's issues where issues are in use", async () => {
    const onSave = jest.fn().mockResolvedValue(undefined)
    render(
      <PrioritiesForm
        words=""
        priorities={[]}
        onSave={onSave}
        onCancel={jest.fn()}
        byIssue
      />
    )
    // The 29 issues, under the six homepage topics, in place of the topic tags.
    const pickers = screen.getAllByLabelText("priorities.form.issue")
    expect(pickers).toHaveLength(3)
    expect(screen.queryByLabelText("priorities.form.topic")).toBeNull()
    expect(pickers[0].querySelectorAll("optgroup").length).toBe(6)
    expect(pickers[0].querySelectorAll("optgroup option").length).toBe(29)

    await userEvent.selectOptions(pickers[0], "housing")
    await userEvent.type(
      screen.getAllByLabelText(/priorities\.form\.text/)[0],
      "Build homes near transit."
    )
    fireEvent.click(
      screen.getByRole("button", { name: "priorities.form.save" })
    )

    // An issue stands in for a name, as a topic tag does.
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    expect(onSave.mock.calls[0][1][0]).toMatchObject({
      issue: "housing",
      name: "",
      text: "Build homes near transit."
    })
  })
})

describe("a priority filed under an issue", () => {
  const filed = [
    { icon: "", issue: "housing", name: "", text: "Build homes." },
    {
      icon: "education",
      issue: "schools",
      name: "Our schools",
      text: "Fund them."
    },
    { icon: "energy", name: "", text: "Cut heating costs." }
  ]

  it("is named for the issue and links to the issue's page", () => {
    render(
      <PrioritiesView
        words=""
        priorities={filed}
        viewer="visitor"
        title="Rep. Rowe"
        issuesCourt={194}
      />
    )
    expect(screen.getByText("catalog.issues.housing")).toBeInTheDocument()
    expect(screen.getByText("Our schools")).toBeInTheDocument()
    const links = screen.getAllByRole("link")
    expect(links.map(a => a.getAttribute("href"))).toEqual([
      "/issues/194/housing",
      "/issues/194/schools"
    ])
    // A priority still on a topic tag keeps the tag's name and has no link.
    expect(screen.getByText("bill.icon.energy")).toBeInTheDocument()
  })

  it("is named but not linked where issues are not in use", () => {
    render(
      <PrioritiesView
        words=""
        priorities={filed}
        viewer="visitor"
        title="Rep. Rowe"
      />
    )
    expect(screen.getByText("catalog.issues.housing")).toBeInTheDocument()
    expect(screen.queryByRole("link")).toBeNull()
  })
})
