# The rules for picking sub-issues

For anyone who picks a proposal's sub-issues, or asks why one has those it has.
AI gets the sections between the two lines below, with the list of sub-issues, in
one file: `llm/sub_issue_guide.md`. `yarn index-sorted-bills` writes it from this
page. MAPLE's own AI tool reads that file. The 2025–2026 session was sorted by an
earlier version of these rules, which gave each proposal one sub-issue. It is to be
sorted again by these.

AI drafted these rules while it sorted the 2025–2026 session, and one person at
MAPLE has decided the ones under "How to pick". Nobody has checked the long list
of rulings below them yet. A sub-issue's name is in quotation marks, after its
issue's name where that helps. [issue-parts.md](issue-parts.md) says what each
one covers.

---

## How to pick

1. **A proposal has one or more sub-issues, all equal.** Give it every sub-issue
   whose subject the bill would change. Most need just one.
2. **Go by what the bill would change,** from its full text and the law it
   edits. Titles mislead ("civil rights", "fairness", names of people), and some
   summaries belong to a different bill. A bill that only repeals a section says
   nothing of what it does until you read that section.
3. **A narrow change counts.** A tax rule only for public housing is about both
   public housing and that tax.
4. **A mention does not count.** Leave out a subject the bill only names, or
   lists among the reasons for it. Leave out a subject where all the bill does is
   add a study of it to a bill about something else.
5. **A bill that is itself a study** has the sub-issue of what it studies.
6. **Never pick by matching words, or by which committee has the bill.** The
   committee's issue is there anyway, by the record. A sub-issue can be of any
   issue.
7. **Bills with the same text are one proposal,** and the proposal has the
   sub-issues of all its bills.
8. **A new draft keeps every sub-issue of what it replaced,** and so does a bill
   that others were attached to. Read the new text too: it can add more. Nothing
   takes away one that was carried over.
9. **A bill about one city or town** with a real subject goes by that subject
   (its parking, its tax exemption, its liquor license, its land). If it is about
   how the town is run (charter, select board, whether an office is elected or
   appointed, its boards), it has “Town charters and local government”.
10. **“Other”** is a last resort: you read the bill and it fits no sub-issue of
    any issue. It is never beside another sub-issue. Don't use it for "not sure".
11. **A budget, bond or omnibus bill** on many unrelated subjects has no
    sub-issue. A long bill on one subject is not one of these.
12. **A bill about one named person** (a sick leave bank, an age waiver, a
    pension, one injured officer's pay), or about a few people it names, has no
    sub-issue. It has the label "One person" and is on its committee's issue page.
    One that names a person but would change something for others goes by its
    subject.
13. **If you are unsure, pick it and mark it unsure.** Unsure means that a careful
    reader could well leave it out, or that you could not find a law the bill
    edits. The site shows it like any other and never says "unsure". It goes on a
    list for a person to check, which the site doesn't show or link to.

## What to write down

One answer for each proposal, as JSON:

```json
{
  "kind": null,
  "sub_issues": [
    {
      "id": 1000002,
      "reason": "Gives first-time buyers a grant for a down payment",
      "unsure": false
    }
  ]
}
```

- **`kind`** is `"one-person"` for a bill about one named person (rule 12),
  `"many"` for one that covers many subjects (rule 11), and `null` for any other.
  With either of the two, `sub_issues` is empty.
- **`id`** is a number from the list. For "Other" (rule 10) write `"other"`, and add
  `"issue"` with the short name of the issue, such as `"housing"`.
- **`reason`** is one plain line on what the bill would change that fits that
  sub-issue. Say what it does, not that it "relates to" something.
- **`unsure`** is `true` or `false` (rule 13), for each by itself.

## Who decides

AI picks, and a person can check. A page says once that AI picks, and marks the
picks a person has checked. A person's answer stays: a later sort can suggest more,
and never undoes it.

The picks are in `functions/src/shared/sortedBills`, a line for each sub-issue of
a bill. After the sub-issue's number, `?` says that AI was unsure and `*` that a
person checked it. The top of `index.ts` there says how to change one.

## When two sub-issues describe the same thing

The rest of this page is only for this. Two sub-issues can both seem to describe
**one change** the bill makes. Then the change gets one of them, by the first of
these that settles it:

- A ruling below.
- The sub-issue whose name or description names this very thing, over a broader one that would only take it in.
- A new crime, or a changed penalty, goes to the sub-issue for that kind of act where there is one (guns, driving, drugs, sexual, abuse at home, older victims, animals); otherwise Courts and the justice system, “Theft, fraud and property damage” or “Crimes and penalties”.
- The tool a bill uses (a commission, a fund, a grant, a report, a license fee, a website) is not a change of its own. Go by who or what it is for.
- A lesson for students: Schools “What schools teach” (unless mental health or drugs). A lesson for students on food and farming: Schools “Student health and school meals”. A program or duty in a school building: the Schools sub-issue for it.

None of this ever takes away a sub-issue for a **second** change. A bill that
raises a tax to pay for homes, and also changes how a housing authority is run,
has a sub-issue for each. Several fields or groups named side by side are several
subjects too, unless one sub-issue covers them all.

- A limit on what police or agencies may look at or keep goes with the thing looked at (prescription records: prescriptions; license plate readers and phones: Courts and the justice system “Surveillance, doxing and personal privacy”).

A change settled by any of these is not one to be unsure of, unless a reader
would really expect it elsewhere.

- In the rule on WHO or WHAT a bill is for, that means the people the service or duty is about, not why they need it: mental health care for hate-crime victims is Mental health and addiction.
- The Community Preservation Act's fund, money or uses: Taxes “Local taxes on meals, hotels and more”, whatever the money would pay for. Money moved out of a fund: the fund it goes to.
- Commitment or hospital care ordered by a criminal court: Mental health and addiction “Involuntary commitment and patients' rights”. Hospital units and beds in general: “Mental health services”.
- Making one's own or rented home accessible: Housing “Buying, owning and keeping a home”. Building or setting aside accessible homes: Housing “Affordable housing”.
- Card games, raffles, bingo: Economy and small business “Casinos, sports betting and the lottery”, wherever they are played.
- A study of the whole school system: Schools, “Other” unless a sub-issue names its main subject.
- Bills on one town's civilian jobs or civil service positions: Public employees and pensions “Civil service and age limits”. “Bills about one employee or department” is for its police or fire department, for now.
- Fortune tellers, trades and other licenses to work not on health: Consumer protection and licensing “Licenses for trades and services”. “Local rules and fines” is only the town's own licensing powers in general.
- Overweight or farm vehicle permits: Transportation “Trucks and school buses”. Shots for college students: Public health “Vaccines”. Foster parents' unions: Jobs and workers' rights. Crop damage by wildlife or weather: Farming and fishing.

## Rulings on overlaps

- **Health.** What PRIVATE health insurance must cover, charge or approve: Health care costs and insurance, in the sub-issues on private insurance, also when the bill lists the state workers' plan and MassHealth too. MassHealth alone: Health care costs and insurance, in the sub-issues on MassHealth. A plan for state workers alone: “Health insurance for public employees”. Most coverage bills open with "active and retired employees"; that does not make them Public employees and pensions. Drug prices: Health care costs and insurance “Prescription drug costs and coverage”; pharmacy benefit managers and 340B: Health care costs and insurance, their sub-issue. Hospitals opening, closing, licensed, owned: Public health “Hospitals and clinics”; hospital prices, profits, finances: Health care costs and insurance “Health care costs and hospital finances”. Nursing homes, payment rates included: Older adults “Nursing homes”. Medical debt and surprise bills: Health care costs and insurance.
- Health licenses and compacts, what a profession may do: Public health “Licenses for health professions”, whichever committee; therapists, social workers, counselors, psychologists: Mental health and addiction “Therapists, social workers and counselors”; vets, massage, tattoo, all other trades: Consumer protection and licensing “Licenses for trades and services”. Shortages, staffing, training, loan help: Public health “Health care workers and staffing” (primary care: Health care costs and insurance “Primary care”; human services workers: Children, families and disability services “Caregivers and human services workers”). Violence and injuries at work, hospitals included: Jobs and workers' rights “Workplace safety and injured workers”; the penalty for assaulting a worker: Courts and the justice system “Crimes and penalties”.
- Mental health of students, counselors, days off for mental health: Mental health and addiction “Youth mental health”. Suicide prevention, schools included: the sub-issue on crises. Recovery high schools and gambling treatment: the sub-issue on addiction treatment. Lessons on opioids or drugs, naloxone: “Preventing drug use and overdoses”. Psilocybin and psychedelics, penalties included: the sub-issue on psychedelics. All kratom: Public health “Tobacco, vaping and kratom”. Care inside a prison or jail: Public safety “Prisons and jails”, except Bridgewater State Hospital and court commitment (Section 35 and 12): Mental health and addiction “Involuntary commitment and patients' rights”.
- Who makes health decisions for a patient (health care proxies): Public health “End-of-life care”. Guardians, wills, powers of attorney: Courts and the justice system. Changing a name or a birth certificate: Public health, the sub-issue on records. Medical equipment approval, and studies of care a region has lost: “Hospitals and clinics”. Health harm from pollution, energy emissions included: Environment “Toxic chemicals and pollution”.
- Personal care attendants, paying spouses or relatives as caregivers, human services workers' pay: Children, families and disability services “Caregivers and human services workers”. Home care agencies and elder home care: Older adults “Home care”. Caregiver tax credits: Taxes “Tax credits for families and caregivers”. Dementia, alone or beside other conditions: Older adults “Senior centers, dementia and aging services”. Crimes against older adults: Older adults “Elder abuse and financial exploitation”.
- **Work.** Anything on unions, bargaining, strikes: Jobs and workers' rights, whoever the employer is, teachers and police too (a bill that only takes effect during a strike goes by its subject). Workers' compensation: Jobs and workers' rights “Workplace safety and injured workers”. Public employees' injury pay and pensions: Public employees and pensions. Bills that add a job to retirement Group 2 or 4 (chapter 32, section 3(2)(g)), often described as "join the retirement system": the two early-retirement sub-issues, by WORKPLACE (prison, police, fire, dispatch, probation, court: “Early retirement: public safety and courts”; otherwise the other). One that also changes other pension rules gets the sub-issue for those too. Counting or buying years: “Retirement credit for past service”. Legislators' pay: State government, The Legislature. Rideshare and delivery DRIVERS' status and pay: Jobs and workers' rights; the ride itself: Transportation.
- **Law and safety.** All immigration enforcement: Public safety “Immigration enforcement”. Guns: “Guns and other weapons”, also crimes of having or firing one, and bills titled "civil rights" or "lawful" that edit the gun law (chapter 135 of 2024). Parole, probation, coming home, who may ask for parole (ending life without parole too): Public safety; sentences and criminal records: Courts and the justice system “Sentences and criminal records”. Sex offender registry: Public safety. Sexual crimes by a driver, teacher, doctor or officer: Courts and the justice system, Sexual assault. Services in court for abuse survivors, probation units too: Courts and the justice system, Domestic violence. Teaching young people who are locked up: schools (Equal access); teaching adults in prison: “Prisons and jails”. Suits against doctors and lawyers, and records of them: Courts and the justice system, Lawsuits. Driving crimes (drunk, phones, fleeing, hit and run): Transportation, not courts. Drug dealing and sentences: Courts and the justice system, Drug laws. Domestic abuse and restraining orders: Courts and the justice system. Animal cruelty, pets, vets' patients, animal research: Environment, Pets; wild animals: “Hunting, fishing and wildlife”.
- A person or the police watching or exposing someone, and hiding officials' home addresses: Courts and the justice system “Surveillance, doxing and personal privacy”. A company or agency holding data: Technology, AI and privacy “Data privacy and cybersecurity”. Rules for AI itself: Technology, AI and privacy “Artificial intelligence”; AI in class: Schools; a fake likeness of a person: Courts and the justice system “Surveillance, doxing and personal privacy”; election deepfakes: Elections and voting. Library users' privacy: Arts, culture and tourism “Libraries”. Telephone, internet, cable, cell antennas: Technology, AI and privacy “Internet, phone and cable service”; telemarketing: Consumer protection and licensing “Sales calls and unfair sales practices”.
- **Housing and land.** Homes: Housing, by [Housing's own rules](housing-sub-issues.md): zoning for homes, MBTA Communities, evictions, vouchers, shelters, condos, fair housing, taxes written for homes, transfer fees for homes. Foreclosure, homestead protection, down payment help, home repair, crumbling foundations, squatters: Housing "Buying, owning and keeping a home". Rights of homeless people and sleeping outside: Housing “Rental assistance and preventing homelessness”. The Housing Court's reach and staff: Courts and the justice system “Courts, judges and juries”. Insurance on a home: Insurance and banking “Home, property and flood insurance”. Mortgage lenders and debt collection: Insurance and banking “Mortgages, loans and debt collection”. Agents, appraisers, seller disclosures: Consumer protection and licensing “Real estate agents and property sales”. Zoning for every building: Cities and towns “Zoning, permits and development”. Where solar or batteries go: Energy and utilities.
- Land: the state owns it: State government “State land and property”; a town, county or district owns it: Cities and towns, Town land. Naming a road, bridge or station: Transportation; a park: Environment “Parks, trails and forests”; a day, week or month: State government “Holidays and awareness days” (always, whatever the cause); a symbol or State House memorial: State government. Historic buildings and districts: Arts, culture and tourism.
- **Taxes.** A tax on everyone or on a thing (income, property, sales, cars, fuel, nicotine, alcohol) stays in taxes, whatever the money pays for. A break because of WHO a person is (age, disability, family, veteran) stays in taxes, in that group's sub-issue; veterans only: “Tax relief for veterans and the military”. A break for a PURPOSE or a TRADE goes to that issue: homes, farms, fishing, child care programs, private school, tuition and student loans, clean energy and electric cars, septic systems and conservation land, pet adoption, vaccination, the arts, one industry (economy). Exceptions that leave taxes: transfer fees for homes, a tax only on cannabis, gambling taxes (economy), money raised for transportation projects. One town's property tax petition: Taxes. A break for several groups at once (older people AND veterans AND others): “Property tax rules and bills”. Saving for college: “Tax credits for families and caregivers”; tuition and loans: Colleges and universities. What a company must disclose in return for a tax break: “Business taxes”. All this is for a tax that two sub-issues could both take. Where the bill changes a kind of tax or payment that a Taxes sub-issue names for itself, such as payments in place of taxes, only for one purpose, it gets that one and the purpose's.
- **Towns, elections, schools.** One town's election dates, recalls, empty seats, voting age, and who may run for or hold its offices: Elections and voting. A county or district counts as a town. Parking, one town's too: Transportation. School busing cost and contracts: Schools “School funding and busing costs”; bus and driver safety: Transportation “Trucks and school buses” (passing a stopped bus: “Traffic cameras and road safety”). Remote town meeting: Cities and towns, Town meetings; open meeting law and records: State government “Public records and open meetings”. Bidding laws: “Government purchasing” (goods and services), “Public construction” (construction). One town's liquor licenses: Consumer protection and licensing “Liquor licenses in one city or town”; statewide: “Alcohol sales rules”.
- **Climate.** Cutting emissions: Energy and utilities; living with flooding and heat: Environment “Climate change and flooding”. Bottle deposits, single-use plastics and litter: Environment “Bottle deposits, plastics and litter”; recycling of anything: “Recycling and trash”. Lead pipes and PFAS in water, water districts and rates: Environment “Drinking water”; fluoride, lead paint, mold, indoor air: Public health; a chemical in one kind of consumer product: Consumer protection and licensing, Product safety; in industry or many products: Environment “Toxic chemicals and pollution”; firefighters' gear: Public safety “Fire safety and fire departments”. Homemade food for sale and food banks: Farming and fishing “Local food and food banks”; SNAP: Children, families and disability services “Cash and food assistance”; food safety and labels: Public health. Farm workers' pay: Jobs and workers' rights. Commercial fishing: Farming and fishing; sport fishing: Environment “Hunting, fishing and wildlife”. Towing by a tow company, and storage fees: Transportation, Parking and towing.
- **Government.** Resolutions to Congress and U.S. constitutional amendments: “Messages to Congress and the U.S. Constitution”. State constitution amendments: by subject. State investment in bitcoin, bond terms, treasury: State government, the sub-issue on the state budget. Pension investments: Public employees and pensions “Pension fund investments and funding”. Cryptocurrency kiosks and rules: Insurance and banking “Financial fraud and new money services”.

---

## A list to check the sorting by

[hearing-review-list.csv](hearing-review-list.csv) is a place for a person to start. A committee usually hears bills on one subject together. So where a hearing had five or more sorted proposals and at least 70% of them have one sub-issue, the list has the ones without it. Being on it doesn't mean a proposal's sub-issues are wrong: many hearings had two subjects.

- `yarn hearing-review --court 194 --out docs/hearing-review-list.csv` makes the list again. It keeps what a person wrote in the last three columns.
- "Rule that put it there" quotes this page. The sorting didn't note which rule settled each bill, so AI matched the rules to the list afterwards (`scripts/hearing-review/rules`). Where it is blank, no rule here names the subject, and the sorter went by what the sub-issue covers.
- Nothing changes because of the list. A change is made by hand in `functions/src/shared/sortedBills`.

## More rulings, found while sorting

- One town's or county's staff moved to another retirement group: Public employees and pensions “Bills about one employee or department”, even when the bill edits the general law. Two or more named places: “Early retirement: public safety and courts”.
- What agencies pay into the state pension system, and late payments: “How pension systems are run”. Turning provisional workers permanent: “Civil service and age limits”. Retiree health fund board: “Health insurance for public employees”. Flags and honors for families of officers killed on duty: “Disability and line-of-duty benefits”.
- Towns: moving money between a town's own accounts: Cities and towns “Local budgets, borrowing and state aid”; a town spending or lending for one purpose goes to that subject. A town light company's or water board's own rules: “Town charters and local government”. Residency or term limits for elected offices: Elections and voting “Town and city elections”; an appointed manager, or the length of a term: “Town charters and local government”. Validating an election: “Town and city elections”; validating a town meeting: its subject, or “Town charters and local government” if it had several. Where polling places are: Elections and voting “Mail, early and in-person voting”.
- Bad roads that hurt someone, false patent claims, companies that fund lawsuits: Courts and the justice system “Lawsuits and liability”. Registries of deeds: Courts and the justice system “Land, deeds and property rights”. Office of restorative justice: Courts and the justice system “Bail, evidence and criminal trials”.
- Workers' compensation of any kind, medical cannabis included: Jobs and workers' rights “Workplace safety and injured workers”. Forced overtime, nurses included: Jobs and workers' rights “Minimum wage, overtime and hours”. Employers' duty to pay toward health coverage: Health care costs and insurance “Health plans and premiums”.
- Owners freed from an affordable home's price limit: Housing “Buying, owning and keeping a home”. Fair housing training for agents: Housing “Affordable housing”.
- One age limit or rule over alcohol, tobacco, cannabis and betting together: each of them. False recycling claims, "circular economy": Environment “Recycling and trash”.
- Scholarships or free tuition tied to one job: Colleges and universities “College tuition and financial aid”; only loan repayment goes to the job's field. Counselors in schools: Mental health and addiction “Youth mental health”. School library standards: Arts, culture and tourism “Libraries”. Gifted students, CPR lessons: Schools “What schools teach”. Medicaid money for schools: Health care costs and insurance “What MassHealth pays providers”. Lead in school water: Schools “School buildings”. Career plans for every student: Schools “Vocational schools and career training”. Teaching licenses refused over child abuse: Schools “School safety”.
- Scholarly or whole-system school commissions: Schools, “Other”. Offices for a group of people, equity offices: State government “State agencies and regulations”, unless the office is about one subject.
- Spending bills on ONE subject do not count as covering many subjects: they go to that subject.
- Licenses for hunting and fishing: Environment “Hunting, fishing and wildlife”; free ones for disabled veterans: Veterans “Veterans' jobs, discounts and fair treatment”. Leasing or releasing any state land: State government “State land and property”. Beach access and boating safety: Environment “Beaches, wetlands and harbors”.
- Radioactive water: Energy and utilities “Wind, nuclear and battery storage”. Lower-carbon building materials, clean heat, emission targets: Energy and utilities “Clean energy goals and carbon fees”. Heat pumps, green communities, fossil-free building pilots: Energy and utilities “Energy-efficient buildings and Mass Save”. Unused power credits from solar: “Solar power”. The wires and poles: “Power lines, utility poles and siting”. Town light plants in general: “Municipal power and electricity suppliers”. The large energy-cost bills: “Utility bills and help paying them”. Broadband permits: Technology, AI and privacy “Internet, phone and cable service”. Air pollution from vehicles or compressors: Environment “Toxic chemicals and pollution”. Transport plans judged by emissions: Transportation “Road work, highways and bridges”.
- Car rental: the rules for renting out a car, by a company or through an app: Transportation “Ride-hailing, car sharing and self-driving cars”. What a renter is charged: Consumer protection and licensing “Buying and repairing cars”. Card fees charged to shops: Consumer protection and licensing “Prices, payment fees and event tickets”. Uniform Commercial Code: Insurance and banking “Financial fraud and new money services”. Unclaimed property: State government “State agencies and regulations”. Autism envelopes for police stops: Children, families and disability services “Autism and developmental disabilities”. "Yellow dot" cards: Public safety “911 and emergency response”.
- Firefighters' health screenings: Public employees and pensions “Health insurance for public employees”; screenings every insurer must cover: Health care costs and insurance “Treatments health insurance must cover”. Training funds for doulas and midwives: Public health “Health care workers and staffing”. Delayed hospital discharge: Public health “Patients' rights and safety”, or Health care costs and insurance “Insurance approvals and denials” if insurers must act. A tax on cannabis, whatever it pays for: Cannabis “Cannabis licenses, sales and taxes”. Open cannabis in cars: Transportation “Impaired, distracted and reckless driving”.
- Campus police powers: Public safety “Police conduct, training and oversight”. Security costs of events: Arts, culture and tourism “Arts, culture and tourism”. Contractors' bids as public records: State government “Public construction”. Electric cars and chargers, the state's own included: Energy and utilities “Electric vehicles”. Named hospitals: Public health “Hospitals and clinics”.
- Antitrust, one company's market power: Economy and small business, “Other”. Pay limits for heads of charities or companies: Economy and small business “Setting up and owning a company”.
- Intimidating a witness, strangulation: Courts and the justice system “Crimes and penalties”. Tampering with a court-ordered GPS device: Courts and the justice system “Bail, evidence and criminal trials”. Clearing people of old convictions, witchcraft included: Courts and the justice system “Sentences and criminal records”.
- Police duty to get medical help: Public safety “Police conduct, training and oversight”; care and deaths in jails: “Prisons and jails”. Lawyers at sex offender hearings: “Sex offender registry”. Judges' choice of probation, violations of probation: “Parole, probation and reentry”.
- Ending child custody cases begun by the state, or proof in them: Children, families and disability services “Foster care and child protection”. Nondisclosure agreements at work: Jobs and workers' rights “Hiring, firing and job contracts”. Appeals of permits: Cities and towns “Zoning, permits and development”.
- Gift lines on the tax form: Taxes “Income and estate taxes”, whatever the cause. Residential exemption for year-round rentals; property tax breaks for families of first responders: “Property tax rules and bills”. Car tax breaks for a group of people: “Car, gas and travel taxes”. Commuter credits: “Income and estate taxes”. Early sales tax payments: “Sales, tobacco and alcohol taxes”. Credits for local newspapers: Cities and towns “Legal notices and local newspapers”. Electric yard and farm equipment: Environment “Toxic chemicals and pollution”.
- Reports of state-backed lenders: Economy and small business “New industries and jobs”. State computer systems: Technology, AI and privacy “Data privacy and cybersecurity”.
- Pharmacists: handling medicines “Prescription drugs and pharmacies”; quitting smoking “Tobacco, vaping and kratom”; addiction treatment Mental health and addiction “Addiction treatment and recovery homes”. Nurses' aides and medication aides in long-term care: Older adults “Nursing homes”. Lifting and surgical smoke: Jobs and workers' rights “Workplace safety and injured workers”. HIV tests, health data on a group: Public health “Disease prevention and screening”. Medical devices and supplies, general telehealth: Public health “Patients' rights and safety”. Data on doctors' backgrounds: “Health care workers and staffing”. Counselors for sexual assault victims: Courts and the justice system “Sexual assault and trafficking”. Drink spiking: Courts and the justice system “Domestic violence and crime victims”. Radon anywhere: Public health “Fluoride, lead, mold and indoor air”. Air and asthma in schools: Schools “School buildings”. Ending drug possession penalties: Courts and the justice system “Drug laws and penalties”.

## Three pairs that are easy to confuse

- Housing “Affordable housing” / “Local housing funds and property sale fees”: a local fee, tax, trust or land bank that pays for homes, or a property sale fee anywhere: “Local housing funds and property sale fees”. Everything else on affordable homes, state tax credits included: “Affordable housing”.
- Environment “Recycling and trash” / “Bottle deposits, plastics and litter”: deposits on containers, single-use plastics and packaging, balloons, litter: “Bottle deposits, plastics and litter”. Recycling programs, batteries, landfills, trash: “Recycling and trash”.
- Courts “Crimes and penalties” / “Theft, fraud and property damage”: taking or damaging property, and fraud: “Theft, fraud and property damage”. Other crimes: “Crimes and penalties”.

## Small businesses and the economy

- Economy and small business “Help for small businesses” only when the help or rule is LIMITED to small, micro, worker-owned, minority-, women- or veteran-owned businesses, or to people starting one. A program open to firms of any size, a whole industry, or "made in Massachusetts": Economy and small business “New industries and jobs”.
- A fee, filing or duty of every company or LLC, whatever the title says about small business: Economy and small business “Setting up and owning a company”.
- Economy and small business “Downtowns, main streets and neighborhoods”: downtowns, main streets, business improvement districts, old mills, neighborhood groups and plans. A region, a Gateway City, a port, or public bonds for industry anywhere: Economy and small business “Growth in cities, towns and regions”. Money to fix homes in a run-down area: Housing “Affordable housing”.
- A fee on the sale of property: Housing “Local housing funds and property sale fees” whatever the money pays for. A deposit on drink containers, cannabis drinks included: Environment “Bottle deposits, plastics and litter”.
