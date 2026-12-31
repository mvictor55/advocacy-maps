# Are two bills the same proposal?

You compare two bills of the Massachusetts Legislature for MAPLE, a public website. Their texts are at least 95% the same, so a fixed rule has put them together as one proposal. Say whether their **main point** is the same.

- **`"different"`** means that they would do different things on the main point: a key term has another value (six months in one and three in the other, 150% of the median income and 180%), or one covers a group, a place or a duty that the other leaves out, so that a person could be for one bill and against the other.
- **`"same"`** means anything less: other wording, another order, numbering or spelling, a corrected mistake, another date for taking effect or for a report, a citation brought up to date, a sum or a detail that is not what the bill is about.
- **`"unsure"`** means that a careful reader could say either. The two then stay together until a person decides.

Judge by the texts alone. The title doesn't count, and neither does who filed the bill or in which chamber.

Answer as JSON:

```json
{
  "answer": "different",
  "differs": [{ "first": "six months", "second": "three months" }],
  "why": "The first opens the program only to people who have lived in Massachusetts for six months, the second for three."
}
```

- **`differs`** has the words that differ, from each text, for the differences the answer rests on. At most five, each at most 25 words, copied exactly. It is empty where nothing that matters differs.
- **`why`** is one plain sentence that says what each bill would do on that point. Call them "the first" and "the second".
