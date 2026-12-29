import { emailsToSend, PACING, WaitingEmail } from "./pacing"

const HOUR = 60 * 60 * 1000
const NOW = 1_000 * HOUR
const LIMIT = PACING.perOfficePerHour

const waiting = (n: number, over: Partial<WaitingEmail> = {}): WaitingEmail[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `e${String(i).padStart(4, "0")}`,
    offices: ["rep@example.gov"],
    approvedAt: NOW - (n - i) * 1000,
    ...over
  }))
const none = new Map<string, number>()

describe("how fast emails go out", () => {
  it("sends at once while an office has room", () => {
    expect(emailsToSend(waiting(3), none, NOW)).toEqual([
      "e0000",
      "e0001",
      "e0002"
    ])
  })

  it("sends an office its limit an hour, oldest first", () => {
    const ids = emailsToSend(waiting(100).reverse(), none, NOW)
    expect(ids).toHaveLength(LIMIT)
    expect(ids[0]).toBe("e0000")
    expect(ids[LIMIT - 1]).toBe(`e00${LIMIT - 1}`)
  })

  it("counts what the office was sent in the last hour", () => {
    const sent = new Map([["rep@example.gov", LIMIT - 2]])
    expect(emailsToSend(waiting(9), sent, NOW)).toHaveLength(2)
  })

  it("knows an office however its address is typed", () => {
    const sent = new Map([["rep@example.gov", LIMIT]])
    expect(
      emailsToSend(waiting(1, { offices: ["Rep@Example.gov"] }), sent, NOW)
    ).toEqual([])
  })

  it("keeps an email for two offices until both have room, and nothing newer goes past it", () => {
    const [a, b, c] = waiting(3)
    const sent = new Map([["rep@example.gov", LIMIT]])
    expect(
      emailsToSend(
        [
          { ...a, offices: ["rep@example.gov", "sen@example.gov"] },
          { ...b, offices: ["sen@example.gov"] },
          { ...c, offices: ["other@example.gov"] }
        ],
        sent,
        NOW
      )
    ).toEqual([c.id])
  })

  it("sends every email a hearing the next day needs, above the limit and first", () => {
    const flood = waiting(500, { neededBy: NOW + 20 * HOUR })
    const old = { ...waiting(1)[0], id: "old", approvedAt: 0 }
    const ids = emailsToSend([old, ...flood], none, NOW)
    expect(ids).toHaveLength(500)
    expect(ids).not.toContain("old")
  })

  it("sends what is needed soonest first", () => {
    const [a, b] = waiting(2)
    expect(
      emailsToSend(
        [
          { ...a, neededBy: NOW + 5 * HOUR },
          { ...b, neededBy: NOW + HOUR }
        ],
        none,
        NOW
      )
    ).toEqual([b.id, a.id])
  })

  it("is not hurried by a hearing days away or one that is over", () => {
    const sent = new Map([["rep@example.gov", LIMIT]])
    for (const neededBy of [NOW + 72 * HOUR, NOW - HOUR])
      expect(emailsToSend(waiting(1, { neededBy }), sent, NOW)).toEqual([])
  })

  it("lets an office's own choice win", () => {
    expect(
      emailsToSend(waiting(50), none, NOW, () => ({ perHour: 5 }))
    ).toHaveLength(5)
  })
})
