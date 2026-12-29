import { readdirSync, readFileSync } from "fs"
import * as yaml from "js-yaml"
import { join } from "path"
import { BALLOT_RESULTS, withResult } from "./ballotResults"

const FILES = join(__dirname, "../../../ballotQuestions")

const files = (year: string) =>
  readdirSync(join(FILES, year)).map(
    name =>
      yaml.load(readFileSync(join(FILES, year, name), "utf8")) as {
        id: string
        ballotStatus: string
        ballotQuestionNumber: number | null
      }
  )

describe("the results of the ballot questions", () => {
  it("are the ones in the questions' files, for every question of 2026", () => {
    expect(
      Object.fromEntries(
        files("2026").map(({ id, ballotStatus, ballotQuestionNumber }) => [
          id,
          { ballotStatus, ballotQuestionNumber }
        ])
      )
    ).toEqual(BALLOT_RESULTS)
  })

  it("are read where the database still expects the question", () => {
    const behind = {
      id: "25-03",
      electionYear: 2026,
      ballotStatus: "expectedOnBallot" as const,
      ballotQuestionNumber: null
    }
    expect(withResult(behind)).toEqual({
      ...behind,
      ballotStatus: "rejected",
      ballotQuestionNumber: 7
    })
    // What the database says of a question that is over stands.
    const settled = { ...behind, ballotStatus: "accepted" as const }
    expect(withResult(settled)).toBe(settled)
    // And a question of a later election is still to come.
    const later = { ...behind, id: "27-01", electionYear: 2028 }
    expect(withResult(later)).toEqual(later)
  })
})
