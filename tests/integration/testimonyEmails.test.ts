import { doc, getDoc, setDoc } from "firebase/firestore"
import { nanoid } from "nanoid"
import { firestore } from "../../components/firebase"
import { Timestamp } from "../../functions/src/firebase"
import {
  approveEmails,
  approveTestimonyEmails
} from "../../functions/src/testimonyEmails/approve"
import { PACING } from "../../functions/src/testimonyEmails/pacing"
import { planTestimonyEmails } from "../../functions/src/testimonyEmails/plan"
import {
  sendTestimonyEmails,
  sendWaitingEmails
} from "../../functions/src/testimonyEmails/send"
import {
  sendDueSummaries,
  sendHearingSummaries,
  summaryId
} from "../../functions/src/testimonyEmails/sendSummaries"
import { readPlanInput } from "../../functions/src/testimonyEmails/store"
import { Testimony } from "../../functions/src/testimony/types"
import { testAuth, testDb } from "../testUtils"
import { expectPermissionDenied, signInUser1, signInUser2 } from "./common"

const COURT = 194
const TEST_RECIPIENT = "test-inbox@example.com"
const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const NOW = Date.parse("2032-05-12T16:00:00Z")
const CLEAR =
  "Written testimony can be submitted via email at panel@example.gov."

const id = () => nanoid().replace(/[^a-zA-Z0-9]/g, "x")

/** A bill of its own for each test, with a hearing unless `notice` is null. */
const bill = async (
  notice: string | null = CLEAR,
  startsAt = NOW + 5 * DAY,
  others: string[] = []
) => {
  const billId = `H${Math.floor(Math.random() * 1e9)}`
  const hearingId = `hearing-${id()}`
  const starts = Timestamp.fromMillis(startsAt)
  if (notice !== null)
    await testDb.doc(`events/${hearingId}`).set({
      id: hearingId,
      type: "hearing",
      startsAt: starts,
      content: {
        Name: "Joint Committee on Tests",
        Status: "Confirmed",
        // What the Legislature's API gives of a notice.
        Description: "Tests and quizzes",
        HearingHost: { CommitteeCode: "J99", GeneralCourtNumber: COURT },
        HearingAgendas: [
          {
            DocumentsInAgenda: [billId, ...others].map(BillNumber => ({
              BillNumber,
              GeneralCourtNumber: COURT,
              Title: `An Act on ${BillNumber}`
            }))
          }
        ]
      },
      notice
    })
  await testDb.doc(`generalCourts/${COURT}/bills/${billId}`).set({
    id: billId,
    court: COURT,
    content: { Title: "An Act on tests" },
    currentCommittee: { id: "J99", name: "Joint Committee on Tests" },
    ...(notice !== null && {
      hearingIds: [hearingId],
      nextHearingAt: starts,
      nextHearingId: hearingId
    })
  })
  return { billId, hearingId }
}

const rep = `R${id()}`
const sen = `S${id()}`

const publish = async (
  billId: string,
  over: Record<string, unknown> = {},
  uid = id(),
  legislators: object = { representativeId: rep, senatorId: sen }
) => {
  const testimonyId = id()
  await testDb.doc(`users/${uid}/publishedTestimony/${testimonyId}`).set({
    id: testimonyId,
    authorUid: uid,
    authorDisplayName: "Ada Lovelace",
    fullName: "Ada Lovelace",
    authorRole: "user",
    billId,
    court: COURT,
    position: "endorse",
    content: "Please pass this.",
    version: 1,
    public: true,
    ballotQuestionId: null,
    conferenceId: null,
    ...legislators,
    publishedAt: Timestamp.fromMillis(NOW),
    updatedAt: Timestamp.fromMillis(NOW),
    ...over
  })
  return { uid, testimonyId, billId }
}
type Posted = Awaited<ReturnType<typeof publish>>

const pubRef = ({ uid, testimonyId }: Posted) =>
  testDb.doc(`users/${uid}/publishedTestimony/${testimonyId}`)

/** The emails the page shows this author now. */
const planned = async (p: Posted, now = NOW) => {
  const pub = Testimony.checkWithDefaults((await pubRef(p).get()).data())
  const input = await readPlanInput(pub, `${p.uid}@example.com`, now)
  return planTestimonyEmails(input!)
}

/** The author reads the emails there are and approves those of `kinds`. */
const approve = async (
  p: Posted,
  kinds: ("legislators" | "committee")[] = ["legislators", "committee"],
  now = NOW
) => {
  const plan = await planned(p, now)
  const approved = kinds.flatMap(kind => {
    const e = plan[kind]
    return e.ready ? [{ kind, letter: e.letter }] : []
  })
  await approveEmails(
    p.uid,
    `${p.uid}@example.com`,
    { court: COURT, billId: p.billId, approved },
    now
  )
}

const idOf = (p: Posted, kind: string, version = 1) =>
  `testimony_${p.testimonyId}_v${version}_${kind}`
const read = async (path: string) => (await testDb.doc(path).get()).data()
const status = (p: Posted, kind: string, version = 1) =>
  read(`testimonyEmails/${idOf(p, kind, version)}`)
const mail = (p: Posted, kind: string, version = 1) =>
  read(`emails/${idOf(p, kind, version)}`)

/** Nothing one test leaves waiting reaches the next. */
const clear = async () => {
  const all = await testDb.collection("testimonyEmails").get()
  await Promise.all(all.docs.map(d => d.ref.delete()))
}

beforeAll(async () => {
  process.env.LETTER_TEST_RECIPIENT = TEST_RECIPIENT
  await Promise.all(
    [rep, sen].map(code =>
      testDb.doc(`generalCourts/${COURT}/members/${code}`).set({
        id: code,
        content: {
          Name: `Member ${code}`,
          District: `District ${code}`,
          EmailAddress: `${code}@example.gov`
        }
      })
    )
  )
})
beforeEach(clear)
afterAll(clear)

describe("approved testimony emails", () => {
  it("go out as two emails, to the test address, word for word as approved", async () => {
    const p = await publish((await bill()).billId)
    const plan = await planned(p)
    await approve(p)
    expect((await status(p, "committee"))!.status).toBe("waiting")
    expect(await mail(p, "committee")).toBeUndefined()

    await sendWaitingEmails(NOW)
    const own = `${p.uid}@example.com`
    const [toOffices, toCommittee] = [
      await mail(p, "legislators"),
      await mail(p, "committee")
    ]
    // Not the author's copy either, outside production.
    for (const sent of [toOffices, toCommittee])
      expect(sent).toMatchObject({ to: [TEST_RECIPIENT], cc: [], replyTo: own })
    expect((await status(p, "committee"))!.letter.cc).toBe(own)
    expect(toOffices!.message.subject).toContain(
      `would have gone to: ${rep}@example.gov, ${sen}@example.gov —`
    )
    expect(toOffices!.message.text).toContain("As your constituent")
    expect(toCommittee!.message.subject).toContain("panel@example.gov —")
    expect(toCommittee!.message.text).not.toMatch(/constituent/i)
    if (!plan.committee.ready) throw Error("not ready")
    for (const words of plan.committee.letter.paragraphs)
      expect(toCommittee!.message.text).toContain(words)

    expect(
      await read(`legislatorMail/${idOf(p, "legislators")}`)
    ).toMatchObject({
      kind: "testimony",
      to: "legislators",
      uid: p.uid,
      testimonyId: p.testimonyId,
      memberCodes: [rep, sen],
      version: 1,
      updated: false
    })
  })

  it("are never sent twice, whatever runs or is approved again", async () => {
    const p = await publish((await bill()).billId)
    await approve(p)
    expect(await sendWaitingEmails(NOW)).toHaveLength(2)
    const first = await mail(p, "legislators")
    // A run that stopped after handing it over, before saying so.
    await testDb
      .doc(`testimonyEmails/${idOf(p, "legislators")}`)
      .update({ status: "waiting" })
    await sendWaitingEmails(NOW + HOUR)
    await approve(p)
    expect(await sendWaitingEmails(NOW + 2 * HOUR)).toEqual([])
    expect((await mail(p, "legislators"))!.createdAt).toEqual(first!.createdAt)
    expect((await status(p, "legislators"))!.status).toBe("queued")
  })

  it("are said to be sent, or to have failed, as the mail service says", async () => {
    const p = await publish((await bill()).billId)
    await approve(p)
    await sendWaitingEmails(NOW)
    const state = (kind: string, state: string) =>
      testDb.doc(`emails/${idOf(p, kind)}`).update({ delivery: { state } })
    await state("legislators", "SUCCESS")
    await state("committee", "ERROR")
    await sendWaitingEmails(NOW + HOUR)
    expect((await status(p, "legislators"))!.status).toBe("sent")
    expect((await status(p, "committee"))!.status).toBe("failed")
  })

  it("are refused when they aren't what the author read", async () => {
    const p = await publish((await bill()).billId)
    const plan = await planned(p)
    if (!plan.legislators.ready) throw Error("not ready")
    const letter = { ...plan.legislators.letter, paragraphs: ["Anything else"] }
    await expect(
      approveEmails(
        p.uid,
        `${p.uid}@example.com`,
        {
          court: COURT,
          billId: p.billId,
          approved: [{ kind: "legislators", letter }]
        },
        NOW
      )
    ).rejects.toMatchObject({ details: { refusal: "changed" } })
    expect(await status(p, "legislators")).toBeUndefined()
  })

  it("go to the legislators alone with no notice, or one that isn't clear", async () => {
    for (const notice of [null, "Tests and quizzes"]) {
      const p = await publish((await bill(notice)).billId)
      await approve(p)
      expect((await status(p, "legislators"))!.status).toBe("waiting")
      expect(await status(p, "committee")).toBeUndefined()
    }
  })

  it("go to the committee alone with no saved legislators", async () => {
    const p = await publish((await bill()).billId, {}, id(), {})
    await approve(p)
    expect(await status(p, "legislators")).toBeUndefined()
    expect((await status(p, "committee"))!.status).toBe("waiting")
  })

  it("go only to those the author left on", async () => {
    const p = await publish((await bill()).billId)
    await approve(p, ["legislators"])
    expect(await status(p, "committee")).toBeUndefined()
  })

  it("aren't sent once the testimony is withdrawn", async () => {
    const p = await publish((await bill()).billId)
    await approve(p)
    await pubRef(p).delete()
    expect(await sendWaitingEmails(NOW)).toEqual([])
    expect(await mail(p, "legislators")).toBeUndefined()
    expect(await status(p, "committee")).toMatchObject({
      status: "notSent",
      reason: "withdrawn"
    })
  })

  it("send nothing for an edit until the author approves one, marked updated", async () => {
    const p = await publish((await bill()).billId)
    await approve(p)
    await sendWaitingEmails(NOW)
    await pubRef(p).update({ version: 2, content: "Please pass this soon." })
    expect(await sendWaitingEmails(NOW + HOUR)).toEqual([])

    await approve(p, ["legislators"], NOW + HOUR)
    await sendWaitingEmails(NOW + HOUR)
    expect((await mail(p, "legislators", 2))!.message.subject).toMatch(
      /An Act on tests \(updated\)$/
    )
    expect(await status(p, "committee", 2)).toBeUndefined()
  })

  it("aren't sent once the testimony is edited, and the next isn't an update", async () => {
    const p = await publish((await bill()).billId)
    await approve(p)
    await pubRef(p).update({ version: 2, content: "Please pass this soon." })
    // The author approves one of the two again before the job has run.
    await approve(p, ["legislators"])
    const notSent = { status: "notSent", reason: "edited" }
    expect(await status(p, "legislators")).toMatchObject(notSent)
    expect(await sendWaitingEmails(NOW)).toEqual([idOf(p, "legislators", 2)])
    expect(await mail(p, "legislators")).toBeUndefined()
    expect(await mail(p, "committee")).toBeUndefined()
    expect(await status(p, "committee")).toMatchObject(notSent)
    const { message } = (await mail(p, "legislators", 2))!
    expect(message.subject).toMatch(/An Act on tests$/)
    expect(message.text).toContain("Please pass this soon.")

    // Or edits, approves nothing, and the job runs.
    const q = await publish((await bill()).billId)
    await approve(q, ["committee"])
    await pubRef(q).update({ version: 2 })
    expect(await sendWaitingEmails(NOW)).toEqual([])
    expect(await status(q, "committee")).toMatchObject(notSent)
  })

  it("aren't sent outside production with no test address", async () => {
    const p = await publish((await bill()).billId)
    await approve(p)
    delete process.env.LETTER_TEST_RECIPIENT
    try {
      await sendWaitingEmails(NOW)
    } finally {
      process.env.LETTER_TEST_RECIPIENT = TEST_RECIPIENT
    }
    expect(await mail(p, "legislators")).toBeUndefined()
    expect(await status(p, "legislators")).toMatchObject({
      status: "notSent",
      reason: "noTestAddress"
    })
  })
})

describe("co-signs", () => {
  const cosign = async (parent: Posted, content: string) =>
    publish(parent.billId, {
      cosignOfId: parent.testimonyId,
      cosignOfAuthorUid: parent.uid,
      cosignOfVersion: 1,
      fullName: "Ben Cosigner",
      content
    })

  it("go to the co-signer's own legislators with a note, and nowhere without", async () => {
    const p = await publish((await bill()).billId)
    const withNote = await cosign(p, "Me too, and here is why.")
    const without = await cosign(p, "")
    await approve(withNote)
    await approve(without)
    await sendWaitingEmails(NOW)
    const sent = await mail(withNote, "legislators")
    expect(sent!.message.text).toContain("Me too, and here is why.")
    expect(sent!.message.text).toContain("> Please pass this.")
    expect(await status(withNote, "committee")).toBeUndefined()
    expect(await status(without, "legislators")).toBeUndefined()
  })
})

describe("the summary for the committee", () => {
  /** 9 a.m. on Friday, for the hearing at noon on Monday, May 17. */
  const DUE = Date.parse("2032-05-14T13:00:00Z")
  const summary = (hearingId: string) => read(`emails/${summaryId(hearingId)}`)
  const cosigned = (by: Posted) => ({
    cosignOfId: by.testimonyId,
    cosignOfAuthorUid: by.uid,
    cosignOfVersion: 1
  })
  // Nothing one test's hearing leaves due reaches the next.
  beforeEach(async () => {
    const all = await testDb.collection("events").get()
    await Promise.all(
      all.docs
        .filter(d => d.data().content?.Name === "Joint Committee on Tests")
        .map(d => d.ref.delete())
    )
  })

  it("goes once, for the bills with testimony, by position", async () => {
    const other = `S${Math.floor(Math.random() * 1e9)}`
    const { billId, hearingId } = await bill(CLEAR, undefined, [
      other,
      `H${Math.floor(Math.random() * 1e9)}`
    ])
    const p = await publish(billId, { cosignCount: 2 })
    await publish(billId, { ...cosigned(p), fullName: "Ben Cosigner" })
    await publish(other, { position: "oppose", fullName: "Cy Opponent" })
    await publish(other, { conferenceId: "c1", fullName: "Di Conference" })

    expect(await sendDueSummaries(DUE - DAY)).toEqual([])
    expect(await sendDueSummaries(DUE)).toEqual([hearingId])
    expect(await sendDueSummaries(DUE + HOUR)).toEqual([])
    const { to, message } = (await summary(hearingId))!
    expect(to).toEqual([TEST_RECIPIENT])
    expect(message.subject).toContain("panel@example.gov —")
    expect(message.text.match(/^[HS]\.\d+: .*$/gm)).toEqual([
      `H.${billId.slice(1)}: An Act on ${billId}`,
      `S.${other.slice(1)}: An Act on ${other}`
    ])
    expect(message.text).toContain(
      `In support: 1 testimony, 2 co-signs\n- Ada Lovelace (2 co-signs): https://mapletestimony.org/testimony/${p.uid}/${COURT}/${billId}`
    )
    expect(message.text).toContain("Opposed: 1 testimony\n- Cy Opponent:")
    expect(message.text).not.toMatch(/Ben Cosigner|Di Conference/)
    expect(await read(`legislatorMail/${summaryId(hearingId)}`)).toMatchObject({
      kind: "hearingSummary",
      hearingId,
      bills: [
        { billId, testimony: 1, cosigns: 2 },
        { billId: other, testimony: 1, cosigns: 0 }
      ]
    })
  })

  it("counts testimony whose author emails nobody", async () => {
    const { billId, hearingId } = await bill()
    await publish(billId)
    expect(await sendDueSummaries(DUE)).toEqual([hearingId])
  })

  it("doesn't go with no testimony, an unclear notice or a canceled hearing", async () => {
    await bill()
    const unclear = await bill("Tests and quizzes")
    const canceled = await bill()
    await publish(unclear.billId)
    await publish(canceled.billId)
    await testDb
      .doc(`events/${canceled.hearingId}`)
      .update({ "content.Status": "Canceled" })
    expect(await sendDueSummaries(DUE)).toEqual([])
  })

  it("goes by the notice's deadline, and by the hearing as it stands", async () => {
    const early = await bill(
      `${CLEAR} The deadline to submit written testimony is May 14, 2032 at 5 PM.`
    )
    await publish(early.billId)
    expect(await sendDueSummaries(DUE)).toEqual([])
    expect(await sendDueSummaries(DUE - DAY)).toEqual([early.hearingId])

    const moved = await bill()
    await publish(moved.billId)
    await testDb
      .doc(`events/${moved.hearingId}`)
      .update({ startsAt: Timestamp.fromMillis(NOW + 6 * DAY) })
    expect(await sendDueSummaries(DUE)).toEqual([])
    expect(await sendDueSummaries(DUE + 3 * DAY)).toEqual([moved.hearingId])
  })

  it("isn't sent while the switch is off, on its own day or any", async () => {
    // A hearing for which it would be due now, on whichever day this runs.
    const soon = Array.from({ length: 6 }, (_, i) => Date.now() + i * DAY)
    const all = await Promise.all(soon.map(at => bill(CLEAR, at)))
    await Promise.all(all.map(b => publish(b.billId)))
    await sendHearingSummaries.run({} as any)
    for (const { hearingId } of all)
      expect(await summary(hearingId)).toBeUndefined()
  })
})

describe("many emails to one office", () => {
  /** `n` people's emails, approved a millisecond apart. */
  const flood = (billId: string, n: number) =>
    Promise.all(
      Array.from({ length: n }, async (_, i) => {
        const p = await publish(billId, {}, id(), { representativeId: rep })
        await approve(p, ["legislators"], NOW + i)
        return p
      })
    )
  // They write a hundred documents and more, slow on a busy machine.
  jest.setTimeout(30_000)

  it("are spread out, oldest first, when no hearing is near", async () => {
    const { billId } = await bill()
    const all = await flood(billId, PACING.perOfficePerHour + 5)
    const ids = all.map(p => idOf(p, "legislators"))
    const first = await sendWaitingEmails(NOW + 1000)
    expect(first).toEqual(ids.slice(0, PACING.perOfficePerHour))
    expect(await sendWaitingEmails(NOW + HOUR / 2)).toEqual([])
    expect(await sendWaitingEmails(NOW + HOUR + 2000)).toEqual(
      ids.slice(PACING.perOfficePerHour)
    )
  })

  it("all go the day before a hearing", async () => {
    const { billId } = await bill(CLEAR, NOW + 20 * HOUR)
    const all = await flood(billId, PACING.perOfficePerHour + 5)
    expect(await sendWaitingEmails(NOW + 1000)).toHaveLength(all.length)
  })

  it("all go when a hearing is set for the next day after they were approved", async () => {
    const { billId } = await bill(null)
    const all = await flood(billId, PACING.perOfficePerHour + 5)
    await testDb
      .doc(`generalCourts/${COURT}/bills/${billId}`)
      .update({ nextHearingAt: Timestamp.fromMillis(NOW + 20 * HOUR) })
    expect(await sendWaitingEmails(NOW + 1000)).toHaveLength(all.length)
  })
})

describe("the switch and the author's address", () => {
  const ask = async (emailVerified: boolean) => {
    const p = await publish((await bill()).billId)
    const email = `${p.uid}@example.com`.toLowerCase()
    await testAuth.createUser({ uid: p.uid, email, emailVerified })
    const pub = Testimony.checkWithDefaults((await pubRef(p).get()).data())
    const input = await readPlanInput(pub, email, Date.now())
    const { legislators } = planTestimonyEmails(input!)
    if (!legislators.ready) throw Error("not ready")
    const request = {
      auth: { uid: p.uid, token: { email_verified: emailVerified } },
      data: {
        court: COURT,
        billId: p.billId,
        approved: [{ kind: "legislators", letter: legislators.letter }]
      }
    }
    return {
      p,
      approve: () => approveTestimonyEmails.run(request as any)
    }
  }
  afterEach(() => {
    delete process.env.TESTIMONY_EMAILS
  })

  it("off, take and send nothing", async () => {
    const { p, approve: asked } = await ask(true)
    await expect(asked()).rejects.toMatchObject({
      details: { refusal: "off" }
    })
    expect(await status(p, "legislators")).toBeUndefined()

    await approve(p)
    await sendTestimonyEmails.run({} as any)
    expect((await status(p, "legislators"))!.status).toBe("waiting")
    expect(await mail(p, "legislators")).toBeUndefined()
  })

  it("on, take a verified author's and no other", async () => {
    process.env.TESTIMONY_EMAILS = "on"
    const verified = await ask(true)
    await verified.approve()
    expect((await status(verified.p, "legislators"))!.status).toBe("waiting")

    const other = await ask(false)
    await expect(other.approve()).rejects.toMatchObject({
      code: "permission-denied"
    })
    expect(await status(other.p, "legislators")).toBeUndefined()
  })
})

describe("who can read them", () => {
  it("is the author alone, and nobody can write them", async () => {
    const author = await signInUser1()
    const p = await publish((await bill()).billId, {}, author.uid)
    await approve(p)
    const ref = doc(firestore, "testimonyEmails", idOf(p, "legislators"))
    expect((await getDoc(ref)).data()?.status).toBe("waiting")
    await expectPermissionDenied(setDoc(ref, { status: "sent" }))
    await signInUser2()
    await expectPermissionDenied(getDoc(ref))
  })
})
