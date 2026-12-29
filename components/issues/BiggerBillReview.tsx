import { useTranslation } from "next-i18next"
import styled from "styled-components"
import {
  Card,
  DottedInternal,
  Eyebrow,
  PageColumn,
  Title
} from "../conference/styles"
import { formatBillId } from "../formatting"
import { maple } from "../links"
import { BillLinks, Checked, CheckTag, Columns } from "./BiggerBills"
import { foldMark } from "./foldMark"
import { Line, Section, SectionTitle } from "./IssueDetails"
import type { Piece, ReviewPageProps, ReviewPlace } from "./loadBiggerBill"
import { shortTitle } from "./shortTitle"
import { Trail } from "./Trail"

const Match = styled.li`
  padding: 1.25rem 0;
  border-top: 1px solid var(--maple-surface-border);

  > h3 {
    margin: 0 0 0.375rem;
    font-size: 1.125rem;
    font-weight: 700;
    line-height: 1.35;
    color: var(--maple-text-strong);
  }
`

const Plain = styled.ol`
  list-style: none;
  margin: 1rem 0 0;
  padding: 0;
`

const Pair = styled.details`
  margin-top: 0.75rem;
  border-top: 1px dashed var(--maple-surface-border);

  > summary {
    ${foldMark}
    min-height: 2.75rem;
    padding: 0.625rem 0;
    font-size: 0.9375rem;
    font-weight: 600;
    cursor: pointer;
  }
  mark {
    padding: 0;
    color: var(--maple-text-strong);
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 2px;
    background: var(--maple-color-blue-subtle-bg);
  }
`

/** A bill's text, at a height that keeps the pair on one screen. */
const Text = styled.p`
  max-height: 32rem;
  overflow-y: auto;
  white-space: pre-line;
`

const Marked = ({ pieces }: { pieces: Piece[] }) => (
  <Text tabIndex={0}>
    {pieces.map(({ text, same }, i) =>
      same ? <mark key={i}>{text}</mark> : text
    )}
  </Text>
)

const letterOf = (i: number) => String.fromCharCode("a".charCodeAt(0) + i)

function Place({
  number,
  letter,
  court,
  of: { place, branch, asBill, inBigger }
}: {
  number: number
  letter: string
  court: number
  of: ReviewPlace
}) {
  const { t } = useTranslation("issues")
  const bill = formatBillId(place.bill)
  const { section, bigSection: big } = place
  const chamber = t(`bigger.chamber.${branch}`)
  return (
    <Pair open>
      <summary>
        {t(section ? "bigger.review.pair" : "bigger.review.pair_whole", {
          letter: `${number}${letter}`,
          bill,
          section,
          branch: chamber,
          big
        })}{" "}
        · {t(`bigger.review.kind.${place.kind}`)}
      </summary>
      <Columns>
        <div>
          <h4>
            <DottedInternal href={maple.bill({ court, id: place.bill })}>
              {t(
                section
                  ? "bigger.review.text_of"
                  : "bigger.review.text_of_whole",
                { bill, section }
              )}
            </DottedInternal>
          </h4>
          <Marked pieces={asBill} />
        </div>
        <div>
          <h4>
            <DottedInternal href={maple.bill({ court, id: place.version })}>
              {t("bigger.review.text_of", {
                bill: formatBillId(place.version),
                section: big
              })}
            </DottedInternal>
          </h4>
          <Marked pieces={inBigger} />
        </div>
      </Columns>
    </Pair>
  )
}

/**
 * Every match on file, numbered, with both texts side by side, for a person
 * to say which hold. Only the development site has the page. It saves
 * nothing: the answers are written into the file of matches by hand
 * (docs/bigger-bills.md).
 */
export function BiggerBillReview({ court, bills }: ReviewPageProps) {
  const { t } = useTranslation("issues")
  return (
    <PageColumn>
      <Trail court={court} topic={null} />
      <Card as="header">
        <Eyebrow>{t("bigger.review.eyebrow")}</Eyebrow>
        <Title>{t("bigger.review.title")}</Title>
        <Line>{t("bigger.review.lead")}</Line>
        <Line>{t("bigger.review.marks")}</Line>
      </Card>
      {bills.map(({ bill, matches, lookedAt }) => (
        <Section
          key={bill.key}
          id={bill.key}
          aria-labelledby={`${bill.key}-title`}
          className="mt-4"
        >
          <SectionTitle id={`${bill.key}-title`}>
            {t("bigger.review.bill", { name: bill.name })}
          </SectionTitle>
          <Line>
            {t("bigger.review.counts", {
              matches: matches.length,
              places: matches.reduce((sum, m) => sum + m.places.length, 0)
            })}
          </Line>
          <BillLinks bill={bill} />
          <Plain>
            {matches.map(match => (
              <Match key={match.number} id={`match-${match.number}`}>
                <h3>
                  {t("bigger.review.heading", {
                    number: match.number,
                    title: `${formatBillId(match.proposal)}, ${shortTitle(
                      match.title
                    )}`
                  })}
                </h3>
                <Checked
                  confirmed={match.places.every(
                    ({ place }) => place.checked?.holds
                  )}
                />
                <Columns>
                  <div>
                    <h4>{t("bigger.as_bill")}</h4>
                    <p>{match.asBill}</p>
                  </div>
                  {(["House", "Senate", "final"] as const).map(
                    version =>
                      match.inBigger[version] && (
                        <div key={version}>
                          <h4>{t(`bigger.in_${version.toLowerCase()}`)}</h4>
                          <p>{match.inBigger[version]}</p>
                        </div>
                      )
                  )}
                </Columns>
                <Line>
                  <CheckTag>{t("bigger.ai_label")}</CheckTag> {t("bigger.ai")}
                </Line>
                {match.places.map((place, i) => (
                  <Place
                    key={i}
                    number={match.number}
                    letter={match.places.length > 1 ? letterOf(i) : ""}
                    court={court}
                    of={place}
                  />
                ))}
              </Match>
            ))}
          </Plain>
          {lookedAt.length > 0 && (
            <>
              <h3 className="h5 mt-4">{t("bigger.review.looked")}</h3>
              <Plain>
                {lookedAt.map(pair => (
                  <Match key={pair.number}>
                    <h3>
                      {t("bigger.review.looked_pair", {
                        number: pair.number,
                        bill: formatBillId(pair.proposal),
                        branch: t(`bigger.chamber.${pair.branch}`),
                        big: pair.bigSection,
                        title: shortTitle(pair.title)
                      })}
                    </h3>
                    <Line>{pair.why}</Line>
                  </Match>
                ))}
              </Plain>
            </>
          )}
        </Section>
      ))}
    </PageColumn>
  )
}
