import * as fs from "fs"
import * as path from "path"
import {
  billChangeAlertsEnabled,
  billIssuesEnabled,
  issueUpdatesEnabled,
  transcriptSegmentsEnabled
} from "./environment"

// The value each project is deployed with (functions/.env.<project>).
const deployedWith = (project: string, name: string) => {
  const file = path.join(__dirname, "..", `.env.${project}`)
  const line = fs
    .readFileSync(file, "utf8")
    .split("\n")
    .find(l => l.startsWith(`${name}=`))
  return line?.slice(`${name}=`.length).trim()
}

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

  it("is set for each project that is deployed", () => {
    // Production stays off until launch: docs/issue-pages.md says how to
    // turn it on, and this line changes with it.
    expect(deployedWith("digital-testimony-prod", "ISSUE_UPDATES")).toBe("off")
    expect(deployedWith("digital-testimony-dev", "ISSUE_UPDATES")).toBe("on")
  })
})

describe("billChangeAlertsEnabled", () => {
  const original = process.env.BILL_CHANGE_ALERTS
  afterEach(() => {
    if (original === undefined) delete process.env.BILL_CHANGE_ALERTS
    else process.env.BILL_CHANGE_ALERTS = original
  })

  it("is off unless the project says on", () => {
    delete process.env.BILL_CHANGE_ALERTS
    expect(billChangeAlertsEnabled()).toBe(false)
    for (const value of ["", "off", "true", "1", "ON", " on"]) {
      process.env.BILL_CHANGE_ALERTS = value
      expect(billChangeAlertsEnabled()).toBe(false)
    }
    process.env.BILL_CHANGE_ALERTS = "on"
    expect(billChangeAlertsEnabled()).toBe(true)
  })

  it("is set for each project that is deployed", () => {
    // Production stays off until launch: the notifications README says how
    // to turn it on, and this line changes with it.
    expect(deployedWith("digital-testimony-prod", "BILL_CHANGE_ALERTS")).toBe(
      "off"
    )
    expect(deployedWith("digital-testimony-dev", "BILL_CHANGE_ALERTS")).toBe(
      "on"
    )
    expect(deployedWith("demo-dtp", "BILL_CHANGE_ALERTS")).toBe("on")
  })
})

describe("transcriptSegmentsEnabled", () => {
  const original = process.env.TRANSCRIPT_SEGMENTS
  afterEach(() => {
    if (original === undefined) delete process.env.TRANSCRIPT_SEGMENTS
    else process.env.TRANSCRIPT_SEGMENTS = original
  })

  it("is off unless the project says on", () => {
    delete process.env.TRANSCRIPT_SEGMENTS
    expect(transcriptSegmentsEnabled()).toBe(false)
    for (const value of ["", "off", "true", "ON"]) {
      process.env.TRANSCRIPT_SEGMENTS = value
      expect(transcriptSegmentsEnabled()).toBe(false)
    }
    process.env.TRANSCRIPT_SEGMENTS = "on"
    expect(transcriptSegmentsEnabled()).toBe(true)
  })

  it("is off for production and on for development", () => {
    const name = "TRANSCRIPT_SEGMENTS"
    expect(deployedWith("digital-testimony-prod", name)).toBe("off")
    expect(deployedWith("digital-testimony-dev", name)).toBe("on")
  })
})

describe("billIssuesEnabled", () => {
  const original = process.env.BILL_ISSUES
  afterEach(() => {
    if (original === undefined) delete process.env.BILL_ISSUES
    else process.env.BILL_ISSUES = original
  })

  it("is off unless the project says on", () => {
    delete process.env.BILL_ISSUES
    expect(billIssuesEnabled()).toBe(false)
    for (const value of ["", "off", "true", "ON"]) {
      process.env.BILL_ISSUES = value
      expect(billIssuesEnabled()).toBe(false)
    }
    process.env.BILL_ISSUES = "on"
    expect(billIssuesEnabled()).toBe(true)
  })

  it("is off for production, and on for development and the emulators", () => {
    expect(deployedWith("digital-testimony-prod", "BILL_ISSUES")).toBe("off")
    expect(deployedWith("digital-testimony-dev", "BILL_ISSUES")).toBe("on")
    expect(deployedWith("demo-dtp", "BILL_ISSUES")).toBe("on")
  })
})
