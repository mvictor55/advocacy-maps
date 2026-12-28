import * as fs from "fs"
import * as path from "path"
import { issueUpdatesEnabled } from "./environment"

describe("issueUpdatesEnabled", () => {
  const original = process.env.ISSUE_UPDATES
  afterEach(() => {
    if (original === undefined) delete process.env.ISSUE_UPDATES
    else process.env.ISSUE_UPDATES = original
  })

  it("is off unless the project says on", () => {
    delete process.env.ISSUE_UPDATES
    expect(issueUpdatesEnabled()).toBe(false)
    for (const value of ["", "off", "true", "1", "ON", " on"]) {
      process.env.ISSUE_UPDATES = value
      expect(issueUpdatesEnabled()).toBe(false)
    }
    process.env.ISSUE_UPDATES = "on"
    expect(issueUpdatesEnabled()).toBe(true)
  })

  // The value each project is deployed with (functions/.env.<project>).
  const deployedWith = (project: string) => {
    const file = path.join(__dirname, "..", `.env.${project}`)
    const line = fs
      .readFileSync(file, "utf8")
      .split("\n")
      .find(l => l.startsWith("ISSUE_UPDATES="))
    return line?.slice("ISSUE_UPDATES=".length).trim()
  }

  it("is set for each project that is deployed", () => {
    // Production stays off until launch: docs/issue-pages.md says how to
    // turn it on, and this line changes with it.
    expect(deployedWith("digital-testimony-prod")).toBe("off")
    expect(deployedWith("digital-testimony-dev")).toBe("on")
  })
})
