import { digestCosignedEdits } from "./cosignedEditDigest"
import { CosignedEditNotificationFields } from "./types"

type Notice = CosignedEditNotificationFields["notification"]

const notice = (more: Partial<Notice> = {}): Notice => ({
  type: "cosignedEdit",
  header: "An Act to insure old roofs",
  billId: "H1",
  court: "194",
  subheader: "Ana Lee",
  authorUid: "ana",
  userRole: "user",
  testimonyId: "t1",
  version: 3,
  position: "endorse",
  signedVersion: 1,
  signedPosition: "endorse",
  carriesOver: true,
  timestamp: { toMillis: () => 0 } as FirebaseFirestore.Timestamp,
  delivered: false,
  ...more
})
const after = (millis: number) =>
  ({ toMillis: () => millis } as FirebaseFirestore.Timestamp)

describe("digestCosignedEdits", () => {
  it("reports testimony once, as its latest edit left it", () => {
    const { cosignedEdits, numMoreCosignedEdits } = digestCosignedEdits([
      notice({ version: 3, position: "oppose", carriesOver: false }),
      notice({ version: 2 })
    ])
    expect(cosignedEdits).toEqual([
      {
        testimonyId: "t1",
        authorName: "Ana Lee",
        billId: "H1",
        billCourt: "194",
        billName: "An Act to insure old roofs",
        signedVersion: 1,
        kept: false,
        changed: true,
        returned: false,
        was: "supported the bill",
        now: "opposes the bill"
      }
    ])
    expect(numMoreCosignedEdits).toBe(0)
  })

  it("tells a kept position from a change of sides and back", () => {
    expect(digestCosignedEdits([notice()]).cosignedEdits[0]).toMatchObject({
      kept: true,
      changed: false,
      returned: false
    })
    expect(
      digestCosignedEdits([notice({ carriesOver: false })]).cosignedEdits[0]
    ).toMatchObject({ kept: false, changed: false, returned: true })
  })

  it("shows the latest six, and counts the rest", () => {
    const many = Array.from({ length: 8 }, (_, i) =>
      notice({ testimonyId: `t${i}`, timestamp: after(i) })
    )
    const { cosignedEdits, numMoreCosignedEdits } = digestCosignedEdits(many)
    expect(cosignedEdits.map(e => e.testimonyId)).toEqual([
      "t7",
      "t6",
      "t5",
      "t4",
      "t3",
      "t2"
    ])
    expect(numMoreCosignedEdits).toBe(2)
  })
})
