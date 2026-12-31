/**
 * The people a bill's title names. The Legislature lists the town a bill is
 * about and not the person, so MAPLE reads the name from the title, to keep
 * bills about two people apart (group.ts): "An Act establishing a sick leave
 * bank for John C. Murphy" and the same for "Monica C. Murphy" have the same
 * text but for the name.
 */

/** A person by first and last name, in lower case. Middle names and initials
 * are left out: "Edward J. Walsh" and "Edward Walsh" are one person. */
export type Person = `${string} ${string}`

/** Words that begin with a capital in a title and are in no person's name. A
 * run of capitals with one of them is an agency, a place or a law. */
const NO_NAME = new Set(
  // Bodies, offices and places.
  (
    "academy administration affairs agency appellate appeals association " +
    "authority bank bay board branch bridge brook building bureau campus " +
    "cape center centre church city civil club code college commission " +
    "commissioner commissioners committee common commonwealth community " +
    "company conservation cooperative corporation corps council county court " +
    "courthouse creek dams day department dept depot developmental district " +
    "division dukes east education employees executive falls farm federal " +
    "federation field fire force foundation fund general gardens group harbor " +
    "health heights heritage highway hill home hospital house housing human " +
    "institute insurance island islands lake land landing library maritime " +
    "marketplace massachusetts mbta medical memorial metropolitan mount " +
    "mountain municipal museum national network new north northern office " +
    "park parkway plan pond port program project public railroad region " +
    "regional registry reservation reservoir resources retirement river road " +
    "route school schools sea senate service services social society south " +
    "southern square state station street system teachers technical " +
    "technology town trail training transportation treasury trial trust " +
    "union united university upper valley village vocational war water west " +
    "western wharf woods works youth " +
    // Laws, and words of titles written with every word capitalized.
    "abuse accountability act acting acts alcoholic alliance amendment american and animal asset " +
    "appropriations artificial assistance authorizing beverage bill capital care " +
    "chapter children charter child clean climate communities compact constitution credit customs " +
    "data digital disability disease drug economic education electric electronic emergency " +
    "energy enforcement environmental equity family fair fiscal floor food free further " +
    "gas governor green illicit indigenous initiative intelligence interstate " +
    "judiciary justice's labor language law laws legislative line liquor local mass " +
    "mental month motor muslims native nurse nursing of patient pilot protection recovery relative " +
    "relief removing resolve resolutions rights safe safety save section " +
    "sections senator special spouses star storage student syndrome supplemental support tax text " +
    "the title to toxic uniform vehicles veteran veterans week yard year your"
  ).split(" ")
)

/** Places of two words or more that hold none of those, and streets,
 * holidays and peoples named after no one in particular. */
const NO_PERSON = new Set([
  "aquinnah wampanoag",
  "black lives",
  "blackstone valley",
  "martha vineyard",
  "merrimack valley",
  "oak bluffs",
  "south hadley",
  "shelburne falls",
  "special olympics"
])

/** What a person is called before the name. */
const BEFORE =
  /^(?:(?:lieutenant|deputy|sheriff|police|fire|chief|officer|detective|sergeant|captain|patrolman|firefighter|trooper|president|governor|senator|representative|honorable|hon|judge|justice|school|committeeman|dr|mr|mrs|ms|rev|reverend|sgt|lt|cpl|corporal|private|pfc|pvt|specialist|major|colonel|general|staff|army|marine|navy|retire|honoring|naming|designating|authorizing|allowing)\.?\s+)+/i

const AFTER = /^(?:jr|sr|ii|iii|iv|md|esq)$/i

const WORD = "[A-Z][\\p{L}'’]*(?:-[A-Z]?[\\p{L}'’]+)*\\.?"
const RUN = new RegExp(
  `(?<![\\p{L}'’-])${WORD}(?:\\s+(?:de|del|della|di|da|la|van|von|der)(?=\\s))*(?:,?\\s+${WORD}(?:\\s+(?:de|del|della|di|da|la|van|von|der)(?=\\s))*)+`,
  "gu"
)

const plain = (word: string) =>
  word.toLowerCase().replace(/’/g, "'").replace(/'s$/, "").replace(/[.,]/g, "")

/** The people named in a title, each once. */
export function peopleIn(title: string): Person[] {
  const text = title
    .trim()
    .replace(/^(?:an act|a resolve|resolves?)\b/i, "")
    // "William (Rob) Cargill"
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+/g, " ")
  const people = new Set<Person>()
  for (const [run] of text.matchAll(RUN)) {
    // "John Annear, Lawrence William Peters Jr., David Hansen"; but
    // "Floyd Dunnell, III".
    for (const part of run.split(/,\s+(?!(?:jr|sr|ii|iii|iv)\b)/i)) {
      const words = part
        .replace(BEFORE, "")
        .split(" ")
        .map(plain)
        .filter(word => word && !AFTER.test(word))
      const [first, last] = [words[0], words[words.length - 1]]
      if (
        words.length < 2 ||
        words.length > 5 ||
        first.length < 2 ||
        last.length < 2 ||
        words.some(word => NO_NAME.has(word)) ||
        NO_PERSON.has(words.join(" ")) ||
        // Letters that stand for something: "JBCC FD".
        /(?:^|\s)[A-Z]{2,}(?:\s|$)/.test(part.replace(/\b(?:II|III|IV)\b/, ""))
      )
        continue
      people.add(`${first} ${last}`)
    }
  }
  return [...people]
}

/** Whether two bills name two different people: each names somebody, and
 * nobody is in both. */
export const nameOthers = (a: readonly Person[], b: readonly Person[]) =>
  a.length > 0 && b.length > 0 && !a.some(person => b.includes(person))

/** What a bill about one public employee asks for, as its title says it. A
 * bill for everybody in a job, such as "death benefits to surviving spouses of
 * firefighters", is about no one person. */
const ONE_PERSON =
  /\bsick leave bank\b|\bcontinue (?:in )?(?:the |his |her |their )?(?:employment|service)\b|\bcontinued employment\b|\b(?:spouse|widow|widower|benefit) of an? (?:former |retired |certain |deceased )?(?:city|town|state|police|fire|court|employee|teacher|trooper|officer)|\ba certain (?:employee|employment contract|firefighter|police officer|teacher)\b|\bextend(?:ing)? the (?:police|fire) chief's\b/i

/** Whether a title reads like that of a bill about one person. */
export const readsAsOnePerson = (title: string) => ONE_PERSON.test(title)
