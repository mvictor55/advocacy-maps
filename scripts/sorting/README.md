# Sorting a whole session by hand

How AI sorted the 2025–2026 session a second time, by each proposal's text and the
current law, and how to go on with it or do it again for another session. MAPLE's
own AI tool does the same for one new bill at a time (`llm/pick_sub_issues.py`).

1. `yarn plan-sorting 194` lists the proposals there are to sort.
2. `python3 scripts/sorting/batches.py 194 --issue housing` writes the batches of
   one issue. Leave out `--issue` for all of them. A bill that replaced others waits
   until those are sorted, so run this again after the first round.
3. An AI agent sorts each batch, one agent to a batch. Tell it:

   > Read `llm/sub_issue_guide.md` whole, then the batch. For each `=== BILL ===`,
   > pick its sub-issues by the guide, from the bill's text and the laws given with
   > it. Read each bill before you answer; don't go by its title, and don't write a
   > program that picks. Look at no other file. Write one JSON list, an entry for
   > each bill in order:
   > `{"bill": "H1508", "kind": null, "sub_issues": [{"id": 5419, "reason": "…", "unsure": false}]}`

4. The answers go in `194/picks/<batch>.json`, which is kept in the repository. A
   proposal with an answer there is not asked about again, so the work can stop at
   any point.

The site keeps the sub-issues it has until every proposal has an answer. Then they
all go into `functions/src/shared/sortedBills/194` at once. The program that checks
the answers and writes them there is still to be made.

`194/blind-test/` has the answers of two agents that had not seen the 40 proposals a
person checked. `docs/maple-3-round-10-report.md` compares them.
