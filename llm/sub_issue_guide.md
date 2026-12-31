<!-- Made by `yarn index-sorted-bills` from docs/sorting-rules.md and the list of sub-issues. Don't edit it. -->

# Picking the sub-issues of a bill

You sort bills of the Massachusetts Legislature for MAPLE, a public website. You get a bill's title, its full text and the current text of each law it would change. Pick its sub-issues from the list at the end, by these rules.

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
- **Housing and land.** Homes: Housing, by Housing's own rules: zoning for homes, MBTA Communities, evictions, vouchers, shelters, condos, fair housing, taxes written for homes, transfer fees for homes. Foreclosure, homestead protection, down payment help, home repair, crumbling foundations, squatters: Housing "Buying, owning and keeping a home". Rights of homeless people and sleeping outside: Housing “Rental assistance and preventing homelessness”. The Housing Court's reach and staff: Courts and the justice system “Courts, judges and juries”. Insurance on a home: Insurance and banking “Home, property and flood insurance”. Mortgage lenders and debt collection: Insurance and banking “Mortgages, loans and debt collection”. Agents, appraisers, seller disclosures: Consumer protection and licensing “Real estate agents and property sales”. Zoning for every building: Cities and towns “Zoning, permits and development”. Where solar or batteries go: Energy and utilities.
- Land: the state owns it: State government “State land and property”; a town, county or district owns it: Cities and towns, Town land. Naming a road, bridge or station: Transportation; a park: Environment “Parks, trails and forests”; a day, week or month: State government “Holidays and awareness days” (always, whatever the cause); a symbol or State House memorial: State government. Historic buildings and districts: Arts, culture and tourism.
- **Taxes.** A tax on everyone or on a thing (income, property, sales, cars, fuel, nicotine, alcohol) stays in taxes, whatever the money pays for. A break because of WHO a person is (age, disability, family, veteran) stays in taxes, in that group's sub-issue; veterans only: “Tax relief for veterans and the military”. A break for a PURPOSE or a TRADE goes to that issue: homes, farms, fishing, child care programs, private school, tuition and student loans, clean energy and electric cars, septic systems and conservation land, pet adoption, vaccination, the arts, one industry (economy). Exceptions that leave taxes: transfer fees for homes, a tax only on cannabis, gambling taxes (economy), money raised for transportation projects. One town's property tax petition: Taxes. A break for several groups at once (older people AND veterans AND others): “Property tax rules and bills”. Saving for college: “Tax credits for families and caregivers”; tuition and loans: Colleges and universities. What a company must disclose in return for a tax break: “Business taxes”. All this is for a tax that two sub-issues could both take. Where the bill changes a kind of tax or payment that a Taxes sub-issue names for itself, such as payments in place of taxes, only for one purpose, it gets that one and the purpose's.
- **Towns, elections, schools.** One town's election dates, recalls, empty seats, voting age, and who may run for or hold its offices: Elections and voting. A county or district counts as a town. Parking, one town's too: Transportation. School busing cost and contracts: Schools “School funding and busing costs”; bus and driver safety: Transportation “Trucks and school buses” (passing a stopped bus: “Traffic cameras and road safety”). Remote town meeting: Cities and towns, Town meetings; open meeting law and records: State government “Public records and open meetings”. Bidding laws: “Government purchasing” (goods and services), “Public construction” (construction). One town's liquor licenses: Consumer protection and licensing “Liquor licenses in one city or town”; statewide: “Alcohol sales rules”.
- **Climate.** Cutting emissions: Energy and utilities; living with flooding and heat: Environment “Climate change and flooding”. Bottle deposits, single-use plastics and litter: Environment “Bottle deposits, plastics and litter”; recycling of anything: “Recycling and trash”. Lead pipes and PFAS in water, water districts and rates: Environment “Drinking water”; fluoride, lead paint, mold, indoor air: Public health; a chemical in one kind of consumer product: Consumer protection and licensing, Product safety; in industry or many products: Environment “Toxic chemicals and pollution”; firefighters' gear: Public safety “Fire safety and fire departments”. Homemade food for sale and food banks: Farming and fishing “Local food and food banks”; SNAP: Children, families and disability services “Cash and food assistance”; food safety and labels: Public health. Farm workers' pay: Jobs and workers' rights. Commercial fishing: Farming and fishing; sport fishing: Environment “Hunting, fishing and wildlife”. Towing by a tow company, and storage fees: Transportation, Parking and towing.
- **Government.** Resolutions to Congress and U.S. constitutional amendments: “Messages to Congress and the U.S. Constitution”. State constitution amendments: by subject. State investment in bitcoin, bond terms, treasury: State government, the sub-issue on the state budget. Pension investments: Public employees and pensions “Pension fund investments and funding”. Cryptocurrency kiosks and rules: Insurance and banking “Financial fraud and new money services”.

## The sub-issues

Under each issue, with its short name: the number of each sub-issue, its name, and what it covers.

### Housing (housing)

- 5474 Rent, landlords and tenants: The rules between a landlord and a tenant: rent limits, fees, evictions, the right to a lawyer, a tenant's right to buy, conditions such as heat and window guards, pets in rentals, and broker fees.
- 5304 Rental assistance and preventing homelessness: Money and services that keep people housed: rental vouchers, emergency rent help (RAFT), help leaving or avoiding shelter (HomeBASE), supportive housing, help with utility bills, and tax breaks for renters.
- 5419 Emergency shelter: The state's shelter system: who qualifies, security, where shelters go, and what they cost.
- 1000001 Public housing: State and local housing authorities, waiting lists and the common application for them (CHAMP), and the rights of residents.
- 5197 Condos and manufactured homes: The rights of condo owners and of residents of mobile home parks, their associations and elections, who runs them, and how they are taxed.
- 5367 Zoning and building more homes: What may be built, where, and how it is approved: Chapters 40B and 40R, accessory apartments, tiny houses that can be moved, the MBTA Communities law, permits, and goals for new homes.
- 5240 Affordable housing: Creating and keeping homes people can afford: tax credits for builders, limits that keep a home affordable, fair housing, co-ops, homesharing, homes for people with disabilities, and seasonal communities.
- 1000076 Local housing funds and property sale fees: The fees, surcharges and taxes a city or town may charge to pay for homes, such as one on property sales or empty homes, and the local housing trusts and land banks that spend the money.
- 1000002 Buying, owning and keeping a home: First-time buyers and help with a down payment, help with home repairs such as crumbling foundations, foreclosure, homestead protection, and removing people who occupy a home without permission.

### Transportation (transportation)

- 5345 Buses, trains and ferries: The MBTA, commuter rail, regional buses, The Ride and ferries: fares, new lines and stations, electric trains, safety, parking at stations, and who runs them; also freight railroads.
- 5195 Traffic cameras and road safety: Cameras that catch speeding and red-light running, and everyday rules of the road: speed limits, right of way, crossing guards, seat belts and child seats, clearing snow off cars, moving over for emergency vehicles, and warning lights.
- 1000003 Impaired, distracted and reckless driving: Driving drunk or on drugs, using a phone or video screen at the wheel, fleeing the police, hit and runs, and driving with a suspended license: the tests, penalties and prevention.
- 5270 Driver's licenses and IDs: Getting, renewing or regaining a license or state ID, driver's education, teen drivers, suspensions over unpaid fines, licenses on a phone, driving records, and service at the Registry of Motor Vehicles.
- 5174 Vehicle registration and inspection: Titles and registration, trucks' fees included, passing a car on after a death, yearly inspections, and what a vehicle must have to be on the road: headlights, mufflers, glass, imported and antique cars.
- 5400 License plates: Special plates for veterans, first responders and causes, what plates cost, vanity and low-number plates, plate design, and covers that hide a plate.
- 5226 Walking, biking and e-bikes: Safety and rules for people walking and cycling, and for electric bikes, scooters and mopeds: crosswalks, sidewalks, helmets, bike programs and trails.
- 1000004 Motorcycles and off-road vehicles: Motorcycle permits, training, helmets and lane rules, and the use of dirt bikes, all-terrain vehicles, snowmobiles and golf carts.
- 1000005 Parking and towing: Parking fines and permits, parking for people with disabilities, parking enforcement by camera, and what may be charged to tow or store a vehicle.
- 1000006 Ride-hailing, car sharing and self-driving cars: Uber, Lyft, delivery apps, renting out a car, and vehicles that drive themselves: safety, fees, data and customer service.
- 5294 Trucks and school buses: Weights, equipment and safety rules for trucks, farm vehicles, school buses and coaches, and the licensing, training and supply of their drivers.
- 5407 Tolls and transportation funding: Where the money comes from and how it is shared: tolls and discounts, charges by the mile, local transportation taxes, and Chapter 90 road money for cities and towns.
- 5454 Road work, highways and bridges: Building and repairing roads and bridges, how projects are run, land for highways, private and unpaved roads, highway noise, stormwater, litter, billboards and long-range plans.
- 1000007 Naming roads and bridges: Naming a road, bridge, station or intersection for a person or event, and historic routes and markers.
- 1000008 Drones and airports: Where and how drones may fly, airport noise, and rules for airlines.

### Arts, culture and tourism (arts)

- 5295 Libraries: Public and school libraries: which books and digital materials they can offer, readers' privacy, librarians, and money and support for local libraries.
- 5430 Arts, culture and tourism: Support for artists, cultural centers and councils, space for creative work, public art, the state's poet and choreographer, film, and money to promote tourism.
- 1000009 History and historic places: Protecting historic buildings, records and Native American heritage, museums of history, and the state and local commissions that look after them.

### Public health (public-health)

- 5211 Vaccines: Vaccine requirements for schools, jobs and entry to buildings, medical and religious exemptions, how vaccination rates are reported, how the state buys vaccines, and tax breaks for being vaccinated.
- 5268 Abortion and reproductive care: Who may provide an abortion, when and where, public money for it, protections for patients and providers, and what pregnancy resource centers may say.
- 5111 End-of-life care: Medical aid in dying, care for people with terminal illnesses, and health care proxies: who decides when a patient cannot.
- 1000010 Pregnancy, newborns and women's health: Care during pregnancy and after birth, tests and safe sleep for newborns, menopause, endometriosis, and menstrual products.
- 5288 Tobacco, vaping and kratom: Who may buy tobacco, vaping and nicotine products, the flavor ban, where people may smoke, help quitting, and sales of kratom, cough medicine and diet pills.
- 5390 Hospitals and clinics: Opening, closing, licensing and running hospitals, clinics, surgery centers, medical spas and laboratories, including who may own them and state approval of new equipment.
- 5236 Health care workers and staffing: Shortages of nurses, doctors and aides, limits on patients per nurse, training, and help repaying loans.
- 5357 Licenses for health professions: Who needs a license to provide health care, what each profession may do, continuing education, and agreements to accept other states' licenses.
- 1000011 Patients' rights and safety: What patients can expect in care: medical records, informed consent, privacy, interpreters, a support person, accessible offices, safe discharge, and preventing errors and infections.
- 1000012 Prescription drugs and pharmacies: How medicines are prescribed, filled, given, tracked, donated and disposed of, access to pharmacies, and drug companies' gifts to prescribers.
- 5221 Disease prevention and screening: Awareness, testing, research and planning for illnesses such as cancer, diabetes, Lyme disease and HIV, organ donation, dental and other school health checks, and local boards of health.
- 5239 Ambulances, defibrillators and emergency care: Ambulance services and the paramedics who staff them, defibrillators and first aid supplies in public places, CPR, sudden cardiac arrest, and emergency allergy treatment.
- 1000013 Fluoride, lead, mold and indoor air: Health hazards in water, buildings and nearby technology: fluoride in water, lead, mold, radon, indoor air, and radiation from wireless devices.
- 1000014 Food safety and labeling: What may be in food, what labels, menus and delivery apps must say, inspection of food trucks and kitchens, and healthier food in public places.
- 1000015 Funerals and burial: Funeral homes, burial, cremation and newer alternatives to them, unclaimed remains, cemeteries, the medical examiner and autopsies, and who may arrange a funeral.
- 1000016 Birth, marriage and death records: What birth, marriage and death certificates say, how they are corrected, who may see them, and changing a name.

### Health care costs and insurance (health-costs)

- 1000017 Medical bills and debt: What patients are billed and what happens when they can't pay: surprise bills, ambulance bills, prices told in advance, hospital financial assistance, the Health Safety Net, and medical debt collection.
- 5146 Health plans and premiums: What health plans cost and how they are sold and overseen: premiums and rate reviews, deductibles, limited networks of doctors, proof of coverage, notice of changes, insurers' finances, the Health Connector, Medicare supplements, and plans for small businesses.
- 5402 Treatments health insurance must cover: Requirements that health plans pay for a treatment, test, device or kind of care, such as cancer screenings, hearing aids, autism services and prosthetics, and how the state reviews such requirements.
- 5283 Insurance approvals and denials: When a health plan must agree before it pays for care: prior authorization, how fast insurers answer, referrals, denied claims and outside reviews.
- 5213 Prescription drug costs and coverage: What patients pay for medicines and which ones their plan covers: copay limits, coupons and rebates, insulin and epinephrine, being switched to another drug, and what drug makers charge.
- 1000069 Pharmacy benefit managers and drug discounts: The companies that run drug benefits for insurers (pharmacy benefit managers), what they pay pharmacies, which pharmacies are in a plan, and the federal drug discount program for hospitals and clinics known as 340B.
- 5352 Mental health and addiction coverage: What health plans must cover for mental health and addiction, for how long, at what cost to the patient, and which kinds of counselors they must pay.
- 1000071 Pregnancy and fertility coverage: What health plans must cover for pregnancy, birth, infertility, abortion and gynecological care, including doulas, midwives and breast pumps.
- 1000072 Dental insurance: What dental plans cover, how they treat patients and dentists, and how their rates and networks are overseen.
- 1000070 How insurers pay doctors and clinics: Contracts and payment rates between health insurers and those who give care: equal pay for different professions, telehealth, community health centers, interpreters, and copays patients leave unpaid.
- 5264 Care that MassHealth covers: The treatments and services MassHealth members can get, and how they get them: dental care, home nursing for children, autism services, genetic testing and referrals.
- 5265 Who qualifies for MassHealth: Who can get MassHealth or help with Medicare costs, and what they may keep: income and asset limits, coverage for children and immigrants, spending allowances in nursing homes, and claims on a member's estate.
- 5267 What MassHealth pays providers: The rates and extra payments MassHealth gives hospitals, clinics, home health and day programs, pharmacies and schools for treating its members.
- 5193 Health care costs and hospital finances: How the state tracks and limits health care spending: the yearly cost growth target, caps on what providers charge, hospital profits, borrowing and financial reports, private equity owners, and the agencies that watch the market.
- 5162 Primary care: More primary care and easier access to it: spending targets, training and loan help for doctors and nurses in primary care and at community health centers, and paying a doctor directly by monthly fee.
- 5210 Single-payer and public health plans: Replacing private health insurance with one state-run plan for everyone, or adding a state-run plan that people could choose.

### Mental health and addiction (mental-health)

- 5466 Mental health services: The mental health care the state plans, runs and pays for: hospital beds, treatment units, clinics, research, and commissions on how well the system works.
- 5261 Youth mental health: Mental health care for children and teenagers, including counselors, lessons, check-ups and excused absences at school, and the effects of social media.
- 1000018 Mental health crises and suicide prevention: Help in a mental health emergency: crisis teams, short-stay centers run by people who have been through it, transport, the 988 line, and preventing suicide.
- 1000019 Addiction treatment and recovery homes: Treatment for alcohol, drug and gambling addiction, sober homes and their residents, recovery high schools, and support for parents in recovery.
- 5328 Preventing drug use and overdoses: Naloxone (Narcan) and who carries it, sites and services that reduce the harm of drug use, tracking overdoses, teaching about opioids, and spending opioid settlement money.
- 5401 Involuntary commitment and patients' rights: When a person can be held or treated against their will, for mental illness or addiction, and the rights of patients in hospitals and in Bridgewater State Hospital.
- 5319 Therapists, social workers and counselors: Licensing, training, pay and supply of mental health workers, including behavior analysts and music therapists, and agreements to accept other states' licenses.
- 1000020 Psychedelics: Psilocybin and other psychedelics: trials and treatment, studies, licensing, and penalties for possession.

### Older adults (older-adults)

- 5154 Home care: Care that lets older people stay in their own homes: who qualifies, licensing of home care agencies, their workers, and coming home from the hospital.
- 5355 Nursing homes: Care, staffing, privacy, safety and residents' rights in nursing homes and rest homes, who manages them, and what MassHealth pays them.
- 1000021 Assisted living and retirement communities: Rules, fees, inspections and residents' rights in assisted living, including memory care units, and entrance fees at retirement communities.
- 5186 Elder abuse and financial exploitation: Reporting and preventing abuse, neglect and scams that target older adults, penalties for them, visits from family, and lessons on managing money.
- 5120 Senior centers, dementia and aging services: Councils on aging and senior centers, meals and volunteers, support for people with dementia, and state offices and commissions for older adults.

### Veterans (veterans)

- 5233 Veterans' benefits and local offices: Monthly help for veterans in need under the state's Chapter 115 law, what counts as income, burial costs, town and city veterans' offices and their funding, applying for benefits, and protection from benefits fraud.
- 5444 Payments to disabled veterans and survivors: The yearly payment (annuity) to severely disabled veterans, parents and spouses of those who died in service, who qualifies and how much, and one-time bonuses for serving.
- 5316 Veterans' health care and housing: Medical and dental care, mental health and suicide prevention, exposure to Agent Orange and burn pits, service dogs, rides to care, research, and help paying rent.
- 5354 National Guard and military families: The National Guard and Reserves: who commands them, when they may be sent to fight, recruiting, pay and protection when called to serve, death and injury benefits, and schooling and safety for military families.
- 1000022 Veterans' jobs, discounts and fair treatment: Hiring and job protection for veterans, turning military training into a license, protection from discrimination, and free or cheaper parking, parks, transit, hunting and fishing.
- 5394 Honoring veterans, and who counts: The legal meaning of "veteran" and "Gold Star family", and ways of honoring service: memorials, medals, flags, headstones and museums.

### Schools (schools)

- 5486 Special education: Teaching, services and rights for students with disabilities: who pays, disputes between parents and districts, private placements, classroom cameras, sports for students with disabilities, and the move to adult services at 22.
- 5335 Child care and preschool: Care and teaching before first grade: universal preschool, full-day kindergarten, the age to start, what child care costs, help for providers and family child care homes, and health and safety rules for child care programs.
- 5189 School funding and busing costs: State aid to school districts, help for rural and regional districts, joining districts together, the cost of state rules, and who pays for getting students to school and what bus companies may charge.
- 5362 What schools teach: The subjects and lessons taught: history and cultures, civics, health and sex education, money skills, climate, science, arts, languages, computer science, media literacy, CPR and advanced classes, and parents' say in them.
- 1000023 Testing and graduation: Statewide tests such as MCAS, what students must do to earn a high school diploma, how schools are rated, and what happens to schools with low results.
- 1000024 Phones, AI and student data: Cell phones in class, artificial intelligence, internet and wireless service, electronic textbooks, and the privacy of students' and teachers' information.
- 5299 Student health and school meals: Students' physical health during the school day: nurses and medicine for allergies, seizures, asthma and diabetes, period products, sunscreen, school lunches, and learning about food and farming.
- 5220 School safety: Keeping schools safe from violence and abuse: police officers in schools, panic alarms, emergency plans and drills, telling parents about police calls, gun storage information, background checks on staff, and preventing sexual abuse.
- 5263 Discipline, bullying and attendance: Suspension and expulsion, physical punishment, dress and hair rules, bullying, absences and excused days, dropping out, the age students may leave school, and what time school starts.
- 5396 Charter schools and school choice: Charter, innovation and virtual schools, homeschooling, going to public school in another district, using public money or tax breaks for private school, and how charter schools are paid for, approved and overseen.
- 1000025 Vocational schools and career training: Vocational, technical and agricultural high schools: who gets in, new programs and job credentials for students, plus career programs in other high schools and data on where graduates work.
- 5429 Teachers and school staff: Becoming and staying a teacher: licenses, training, pay, layoffs, substitute and student teachers, classroom supplies, a more diverse workforce, and how administrators treat staff.
- 5168 School buildings: Building, repairing and equipping schools: the state's School Building Authority, air quality, classroom temperature, drinking water, energy use, carbon monoxide alarms and swimming pools.
- 1000026 Equal access and integration in schools: Fair access to school for every student: the METCO program and school segregation, discrimination, English learners and interpreters, team names and mascots, and schooling for students who are pregnant, parents or locked up.
- 5141 School sports, recess and after-school programs: School and youth sports, including who may play on which team, injuries, fees and coaches, as well as recess, student clubs and after-school programs.
- 5459 School boards, parents and students' voice: Who makes decisions about schools: school committees and their training, student members and their votes, parent councils and parents' rights, and the state education board and department.

### Colleges and universities (colleges)

- 5289 College tuition and financial aid: What students pay and the help they get: free public college, tuition freezes, waivers for seniors, foster children and others, who gets in-state rates, scholarships, work-study, cheaper textbooks and tax breaks for tuition.
- 1000027 Student loans and debt: Paying back money borrowed for college: loan forgiveness, help from employers, tax breaks for repayment, advice about borrowing, and colleges holding back transcripts over unpaid bills.
- 5148 Admissions and college credit: Getting into college and earning credit: entrance tests, preferences for relatives of graduates, AP and early college courses, access for students with disabilities, support for colleges that serve many Hispanic students, and facts given before choosing a major.
- 1000028 Campus life, health and safety: Students' wellbeing at college: sexual misconduct, hunger, housing for students in recovery, overdose and vaccine rules, study abroad, campus police, hostile treatment, student records and college athletes' rights.
- 5183 College buildings, staff and finances: How colleges are run and paid for: campus construction and repairs, private gifts and endowments, naming buildings, the University of Massachusetts board, part-time teachers, and conflicts of interest.

### Children, families and disability services (families)

- 5271 Foster care and child protection: Children who are abused, neglected or in state care: the Department of Children and Families, foster parents, keeping relatives together, adoption from foster care, the Child Advocate, centers that help abused children, and young adults leaving care.
- 5353 Cash and food assistance: Help with money and food for people with low incomes: cash benefits, SNAP, diapers and period products, funeral costs, who qualifies, benefit cards, proof of identity or legal status, and local assistance offices.
- 5377 Disability rights and accessibility: Access and fair treatment for people with any disability: buildings, restaurants, captions, service animals, jobs, making one's own decisions with support, respectful wording in the laws, and protection from abuse.
- 5214 Autism and developmental disabilities: Services for people with autism, intellectual or developmental disabilities, or brain injuries: who qualifies, the Department of Developmental Services, training for doctors and police, care in group programs, and the use of electric shock.
- 5432 Caregivers and human services workers: People who look after others at home or in programs: personal care attendants, paying spouses and relatives as caregivers, human services workers' pay, training and student loans, and state rates for the agencies that employ them.
- 1000029 Services for children and parents: Help for families in general: state offices and commissions for children and youth, grandparents raising grandchildren, support for pregnant and new parents, children's health standards, help for teenagers on their own, diaper changing tables, and safety at camps and in the water.

### Energy and utilities (energy)

- 5202 Utility bills and help paying them: What people pay for electricity and gas: rate increases, delivery charges, what utilities may charge customers for, fuel and cooling assistance, discounts, shutoffs and service quality.
- 5379 Energy-efficient buildings and Mass Save: Using less energy and cleaner heat in homes, schools and other buildings: Mass Save, heat pumps, home energy ratings, building energy codes, all-electric buildings, and efficient lights and appliances.
- 5411 Solar power: Solar panels on homes, public buildings and land: where they may go, how they are taxed, payment for the power they make, buyers' protection, and access for people with low incomes.
- 5175 Electric vehicles: Electric cars, trucks and school buses: sales deadlines, rebates and taxes, charging stations, and government vehicles.
- 5467 Natural gas and heating fuels: Gas pipes and leaks, limits on new gas lines, safety for workers and neighbors, replacing gas with underground heating networks, and rules for heating oil and propane.
- 5318 Wind, nuclear and battery storage: Offshore wind and its cables on land, studies of nuclear power and safety at old plants, and where large batteries that store electricity may go.
- 5420 Power lines, utility poles and siting: The electric grid and what is built for it: doubled-up utility poles, wires and digging, smart meters, and how the state decides where power plants and lines go.
- 5218 Municipal power and electricity suppliers: Town-owned light companies, towns and groups that buy electricity together, public ownership of utilities, and the rules for companies that compete to supply power.
- 5445 Clean energy goals and carbon fees: Statewide steps to cut greenhouse gases: fees on carbon, cleaner fuel standards, how much power must be renewable and what counts, including burning wood, and money and jobs for clean energy.

### Environment (environment)

- 5190 Drinking water: Whether tap water is safe and there is enough of it: testing, private wells, lead and PFAS in water, drought, how much may be drawn from rivers and reservoirs, local water districts, water bills, and money for water pipes.
- 1000030 Sewers, septic systems and water pollution: Keeping waste out of rivers, bays and groundwater: sewer systems and their rates, sewage overflows, septic rules (Title 5), stormwater, and limits on lawn fertilizer.
- 5145 Recycling and trash: What happens to things people throw away: recycling programs, mattresses, batteries, electronics and solar panels, landfills and other trash sites, and trash collection.
- 1000077 Bottle deposits, plastics and litter: Deposits on bottles and cans, limits on single-use plastics, foam, bags and packaging, small liquor bottles, balloons and other litter.
- 5225 Toxic chemicals and pollution: Harmful substances in the air, the ground and everyday surfaces, and the neighborhoods that bear most of the burden (environmental justice): cleaning up contaminated land, chemicals in industry, air quality, artificial turf, and noise and fumes from equipment.
- 5442 Pesticides and pollinators: Rules on chemicals that kill pests and weeds, including rat poison, glyphosate and insecticides that harm bees; a town's right to ban them; mosquito control; and habitat for bees and other pollinators.
- 5344 Climate change and flooding: Preparing for a hotter, wetter climate and paying for it: flood protection, buying out homes that flood, stronger buildings, charging fossil fuel companies for damage, and storing carbon in land and forests.
- 1000031 Beaches, wetlands and harbors: Protecting and using the coast, wetlands, rivers and harbors: erosion, dredging, wetland permits, boating facilities, public access to the shore, port areas, and offshore drilling.
- 5302 Parks, trails and forests: State parks, reservations and forests, their fees and funds, trails and outdoor recreation, trees, open space, invasive species, and the naming of parks.
- 5301 Hunting, fishing and wildlife: Hunting and trapping seasons and methods, fishing for sport, licenses and their fees, the state's wildlife agency and its funds, and protecting wild and endangered animals.
- 1000032 Pets and animal welfare: How animals in people's care are treated: cruelty and its penalties, dog rules, breeders, pet shops and shelters, animals used in research or product testing, fur, and burial of pets.

### Farming and fishing (farming)

- 5348 Farms and farmland: Keeping farms in business and land in farming: city farms, farm taxes, selling or protecting farmland, soil, crop damage, visits to farms, fairness for new farmers, and help with climate change and contamination.
- 5155 Local food and food banks: Getting food to people who need it and local food to more buyers: food pantries, donated food, community fridges, matching money for fresh produce, homemade food for sale, and state food planning.
- 1000033 Commercial fishing and seafood: Lobstermen and other commercial fishermen, shellfish and fish farming: permits, closed areas, gear, taxes, help with lost income, and the state offices in charge.

### Elections and voting (elections)

- 5322 Voter registration, ID and eligibility: Who may vote in state elections and how they sign up: Election Day and automatic registration, voter lists and the yearly town census, showing ID, voting with a felony conviction, and 17-year-olds in primaries.
- 1000034 Mail, early and in-person voting: How people cast a ballot: mail and absentee ballots, early voting and who pays for it, ballot languages, secrecy, and polling places that people with disabilities can use.
- 1000035 Primaries, parties and candidates: How candidates reach the ballot: the date of the state primary, all-party primaries, party committees and endorsements, residency, what the ballot says about a candidate, and what happens if one dies.
- 5426 Campaign finance: Money in politics: limits on giving, public funding, reports, political ads and calls, spending by corporations and foreign owners, and what campaign money may be used for.
- 5224 How elections are run and protected: Counting, checking and guarding the vote: ballot design, audits, drop boxes, election workers' safety, registrars, voting districts, the federal census, emergencies, false election information, and how presidential electors are chosen.
- 5451 Ranked choice voting: Letting voters rank candidates in order, statewide or in one city or town.
- 5151 Who can vote in local elections: Letting 16- and 17-year-olds, or residents who aren't citizens, vote in city and town elections, statewide or in one place.
- 1000036 Recalling local officials: How voters in a city, town or school district can remove an elected official before the term ends.
- 1000037 Town and city elections: Holding local elections: dates, preliminary elections, filling an empty seat, who may run for or hold local office, and confirming results after a mistake in the notice.

### Courts and the justice system (courts)

- 5143 Divorce, custody and child support: Family law: divorce, alimony, custody and visits, child support, grandparents' rights, adoption and marriage.
- 1000038 Domestic violence and crime victims: Help and protection for people harmed by crime: protective and harassment orders, services for survivors of abuse, victims' rights in court, and money for victims of violent crime.
- 5227 Sexual assault and trafficking: Sexual crimes and their victims: evidence kits, time limits for charges and lawsuits, sexual abuse of children, human trafficking, the sex trade, and sexual images made or shared without consent.
- 5153 Crimes and penalties: Crimes that no other part covers: assaults on workers, officers and officials, threats and false reports, homicide, harm to children, panhandling, and repeal of old laws.
- 1000078 Theft, fraud and property damage: Shoplifting and organized retail theft, stolen cars, check, gift card and identity fraud, phishing, and damage to property and graves.
- 1000039 Drug laws and penalties: Which drugs are illegal and the penalties for having, making or selling them, including fentanyl, deaths caused by drugs, and minimum sentences for drug crimes.
- 5358 Bail, evidence and criminal trials: How a criminal case proceeds: arrest, bail, release with a tracking device, taking property linked to crime, evidence, witnesses, grand juries, and whether a person is fit to stand trial.
- 5201 Sentences and criminal records: What follows a conviction: life sentences, the death penalty, minimum sentences in general, sealing or erasing criminal records, and payment to people wrongly convicted.
- 5216 Juvenile justice: Minors accused of crimes: the age at which someone is tried as an adult, questioning by police, bail, programs that avoid court, fees and fines, and the juvenile courts.
- 5494 Civil rights and hate crimes: Protection from discrimination outside work, hate crimes, lawsuits over violated rights, including by police, and studies of reparations for slavery.
- 5281 Surveillance, doxing and personal privacy: Watching, tracking or exposing a person: wiretaps, facial recognition, searches, drones over property, hidden trackers, hiding or posting someone's home address, and using a person's image or voice without consent.
- 5434 Land, deeds and property rights: Owning land and buildings of any kind: titles and deeds, property shared by heirs, liens, boundaries, and the taking of private land by government.
- 1000040 Wills, estates and guardians: Decisions made for someone who has died or can't manage their own affairs: estates, trusts, online accounts, powers of attorney, guardians and conservators.
- 1000041 Lawsuits and liability: Who can sue, for how much and how long: injuries and wrongful death, charities' and public agencies' liability, suits meant to silence speech, defamation, journalists' sources, and the rules of civil cases.
- 5229 Courts, judges and juries: Running the courts: judges, clerks and their pay, courthouses and their names, which court hears which cases, jury duty, court fees, serving court papers, legal help for people who can't afford a lawyer, and rules for lawyers.

### Public safety (public-safety)

- 5440 Guns and other weapons: Who may own, carry, buy and sell guns and ammunition: licenses, banned models, registration, red flag orders, lost or stolen guns, penalties for gun crimes, preventing gun violence, and weapons such as stun guns and pepper spray.
- 5378 Police conduct, training and oversight: How police are trained, certified and held to account: the POST Commission, use of force, equipment, drones, body cameras, records of misconduct, traffic stops, campus and special officers, and constables.
- 1000042 Support for police and first responders: Recruiting and keeping police and other first responders, and looking after them: counseling, leave after a serious incident, memorials, and care for police dogs.
- 5471 Immigration enforcement: When police, jails, courts and other public agencies may or must work with federal immigration authorities such as ICE, including requests to hold people.
- 5243 Prisons and jails: Life and care inside prisons and jails: health care, addiction treatment, visits and calls, education, work release, fees, solitary confinement, sheriffs, new prison buildings, and independent oversight.
- 1000043 Parole, probation and reentry: How and when people leave prison and are supervised afterward: the parole board, medical parole, who may ask for parole, probation, community corrections, and help returning home such as ID cards.
- 1000044 Solving crimes and finding missing people: Investigations and public alerts: the state DNA database, the crime lab and its oversight board, evidence storage, unsolved homicides, missing people, and Purple and Blue Alerts.
- 1000045 Sex offender registry: Who must register as a sex offender, how risk levels are set, who can see the information, and where registered people may live or work.
- 5205 Fire safety and fire departments: Preventing and fighting fires: fireworks, sprinklers, smoke, gas and carbon monoxide alarms, hot work, battery storage in buildings, hydrants, firefighter training, staffing, gear and technical rescue.
- 1000046 Building and equipment safety: Safety rules for buildings and machines: the building and plumbing codes, elevators, cranes and other hoisting, amusement rides, race tracks, snow on roofs, door locks, and paying for new police and fire stations.
- 5383 Emergency and disaster preparedness: Getting ready for storms, outbreaks and other disasters: state and local emergency management agencies, stockpiles, the governor's emergency powers, planning for older adults and hospitals, places to cool off in a heat wave, and active shooter response.
- 1000057 911 and emergency response: Calling for help and what arrives: 911 fees and privacy, regional dispatch centers, disability notes for 911, and the warning lights and rescue gear on police, fire and town vehicles.

### State government (state-government)

- 5246 Public records and open meetings: What the public can see: records requests, including the Legislature's and governor's records, how long records are kept, and rules for open, remote and closed meetings of public boards.
- 5456 Ethics, lobbying and audits: Keeping officials honest: conflicts of interest, financial disclosure, lobbyists, public pay lists, and the powers of the state auditor and inspector general.
- 1000047 The Legislature: How the House and Senate work: legislators' pay, committee rules and hearings, research and budget staff, harassment complaints, and residents' right to petition.
- 5307 State agencies and regulations: How state government is set up and serves people: the governor, the lieutenant governor and the Governor's Council, new offices and cabinet posts, how regulations are made and posted, plain language, translation, help for new immigrants, and access for people who are deaf or blind.
- 5441 State boards and commissions: Who serves on state boards and how seats are filled, and permanent commissions that speak for a group, such as women or transgender people.
- 1000048 State budget, borrowing and grants: How the state plans, borrows and shares out money: budget rules, bond terms, treasury operations, and grants to nonprofits and communities.
- 5286 Government purchasing: How the state, cities and towns buy goods and services: bidding rules (Chapter 30B), buying local, hiring private companies for public work, contracts for diverse businesses, and selling surplus supplies.
- 5176 Public construction: Bidding, contracts, payment, materials and inspections for public buildings, roads and other projects, including a fair share of work for minority- and women-owned firms.
- 5128 State land and property: Selling, leasing, swapping or changing the rules on particular pieces of state land, buildings and rights of way, and what to do with empty state property.
- 5208 Holidays and awareness days: New state holidays, days, weeks and months set aside for a cause or person, and whether to keep changing the clocks.
- 1000049 State symbols and memorials: The state flag, official symbols such as a state fish or song, and memorials, portraits and names at the State House.
- 5469 Messages to Congress and the U.S. Constitution: Resolutions that ask Congress or the president to act, votes on amending the U.S. Constitution, and calls for a constitutional convention.

### Cities and towns (local-government)

- 5291 Zoning, permits and development: How zoning works for buildings and land of every kind: variances, special permits, subdivisions, votes to change zoning, the exemption for schools and nonprofits (the Dover Amendment), where group homes open and notice to neighbors, planning boards, plans for large institutions and developers' fees to a town.
- 1000050 Town land and buildings: Selling, leasing, swapping or changing the use of land and buildings that a city, town, county or local district owns, including conservation land, parks, old schools and easements.
- 5238 Local budgets, borrowing and state aid: How cities and towns pay their bills: state aid, costs the state puts on them without paying (unfunded mandates), bonds, reserve and special funds, fees for public improvements, unpaid charges, and help paying for town buildings.
- 1000051 Legal notices and local newspapers: How a city or town must publish official notices, in print newspapers, on news websites or on its own website, including one town's request to publish online only.
- 1000052 Town meetings and local boards: Rules for how all cities and towns govern themselves: joining a town meeting remotely, postponing meetings, training for board members, forms of city government, when terms start, and towns or counties working together.
- 1000053 Local rules and fines: The everyday rules a city or town enforces and what breaking them costs: noise, snow on sidewalks, nuisance properties, local business licenses, face coverings, and the largest fines a town may set.
- 5152 Town charters and local government: How a city, town, county or local district is run: its charter, the size of its select board, whether an office is elected or appointed, and its boards and their members.

### Public employees and pensions (public-employees)

- 5376 Pension amounts and cost-of-living raises: How large a public pension is: yearly cost-of-living raises, how a pension is calculated, what counts as pay, employees' own contributions, extra allowances for veterans, early retirement offers, and what a surviving spouse or other beneficiary receives.
- 5404 Early retirement: public safety and courts: Which jobs in police, fire, emergency dispatch, campus and port police, sheriffs, prisons, youth detention, probation and the courts are placed in the state's retirement groups 2 and 4, whose members can retire at a younger age.
- 1000054 Early retirement: other public jobs: Which other public jobs, such as social workers, caregivers, highway crews, water system workers, building inspectors and skilled trades, are placed in the state's retirement groups 2 and 4, whose members can retire at a younger age.
- 5364 Retirement credit for past service: Counting or buying years toward a public pension for earlier work or time away: military service, teaching in other states or private schools, call firefighting, national service, parental leave, and work during COVID-19.
- 5192 Disability and line-of-duty benefits: Pay and pensions for public employees hurt, made ill or killed because of their work, benefits for their families, and which illnesses, such as cancer, heart disease and PTSD, are assumed to come from the job.
- 5206 Health insurance for public employees: Health, dental and vision coverage for state and local employees and retirees: the Group Insurance Commission, what it covers, what members pay, Medicare, and coverage for spouses and partners.
- 5285 Pension fund investments and funding: Where public pension money is invested, including bills to sell holdings in fossil fuels, firearms or certain countries, who sits on the state investment board, and how pension debts are paid off.
- 5248 How pension systems are run: Retirement boards and their members, the state commission that oversees them, appeals, late payments, losing a pension after a crime, which agencies' and schools' workers may join a public pension system, and savings plans such as the SMART Plan.
- 1000055 Working after retirement: How many hours public retirees may work and how much they may earn in a public job while drawing a pension, including retired teachers, police officers and firefighters.
- 5371 Civil service and age limits: The state's civil service system: exams, hiring preferences, leaving the system, who hears appeals, how far away officers may live, and the oldest age to be hired as, or keep working as, a police officer or firefighter.
- 1000056 Pay and leave for public employees: Pay, sick leave, vacation, bilingual pay, police detail pay and job protections for people who work for the state, a city or a town.

### Jobs and workers' rights (jobs)

- 1000058 Minimum wage, overtime and hours: The least a worker must be paid and for how long: the minimum wage, including for home care, airport, farm and city workers, overtime, Sunday and hazard pay, tips, the four-day week, and child labor.
- 1000059 Paid leave and time off: Paid family and medical leave, sick time, earned time off, meal and rest breaks, and time off for a birth, a death, voting, a court date, organ donation or escaping abuse, including who is covered and protection for people who take it.
- 5443 Wage theft and paychecks: Making sure workers get the pay they earned: penalties and lawsuits over unpaid wages, who is responsible when a contractor doesn't pay, how and when paychecks and pay cards work, and final pay.
- 5468 Unemployment insurance: Unemployment benefits: who qualifies, how much they receive, overpayments, fraud, the online system, the state department that runs it, and employers' costs.
- 5228 Workplace safety and injured workers: Preventing injuries at work, such as from heat, cold, construction, warehouse quotas and violence, and workers' compensation for people who are hurt, made ill or killed on the job.
- 1000060 Unions and collective bargaining: Joining a union, union dues, contract talks, arbitration, strikes and the state board that settles disputes, for private and public employees, including teachers, police and legislative staff.
- 5161 Hiring, firing and job contracts: The terms of getting, keeping and leaving a job: noncompete and nondisclosure agreements, credit and immigration checks, references, personnel records, layoff notices, wrongful firing, and which state's law covers remote workers.
- 1000061 Discrimination, harassment and bullying at work: Protection from unfair treatment at work: discrimination, sexual harassment, bullying, required training and policies, and hiring bias against unemployed people or people who legally use cannabis.
- 1000062 Independent contractors and app-based work: Who counts as an employee and who is an independent contractor, and the pay, benefits and rights of delivery drivers and others who work through an app or a staffing company.
- 1000063 Prevailing wage on public projects: The wage rates the state sets for construction and other work paid for by government, which jobs and projects they apply to, and how they are enforced.
- 5385 Job training and apprenticeships: Programs that prepare people for work: apprenticeships, including on public projects, training funds, English and reading classes for adults, help for people who have trouble keeping a job, and reports on which workers employers need.

### Taxes (taxes)

- 5306 Property tax rules and bills: How property is valued and taxed: limits on yearly increases, exemptions for residents, small businesses or several groups at once, rates for homes and businesses, appeals, late interest, and how towns send and collect the bills.
- 5234 Tax relief for older and disabled people: Lower or delayed taxes because of age or disability: property tax exemptions based on income, deferrals, volunteer work-off programs, the senior circuit breaker credit, taxes on pensions, and credits for hearing aids and similar needs.
- 5244 Tax relief for veterans and the military: Tax breaks for people who serve or served, and their surviving spouses: property tax exemptions for disabled veterans, car taxes, military pay, work-off programs, and meals at veterans' clubs.
- 5479 Income and estate taxes: What people pay on wages, tips, investments and what they leave when they die: rates, personal exemptions, deductions open to anyone, the surtax on high incomes, and gifts made on the tax form.
- 5369 Tax credits for families and caregivers: Tax breaks for raising children or looking after relatives: the child and family credit, the earned income credit, child care costs, adoption, saving for college, school fees, baby supplies, and care for an aging parent.
- 5427 Car, gas and travel taxes: Taxes on vehicles and fuel: the yearly car excise tax, gas and jet fuel taxes, and sales tax on cars, trucks and planes.
- 5393 Sales, tobacco and alcohol taxes: The sales tax rate, what is exempt, how shops collect it, and taxes on particular products and services: nicotine, alcohol, sugary drinks, guns, phones, deliveries and online advertising.
- 5389 Business taxes: What companies pay: corporate income and minimum taxes, taxes on inventory, offshore profits and high executive pay, public tax reports, and credits any kind of business can use, such as for research or hiring.
- 1000064 Local taxes on meals, hotels and more: Taxes and surcharges a city or town may choose to add: restaurant meals, hotel rooms, short-term rentals, tickets, alcohol, empty malls, and the Community Preservation Act.
- 5406 Taxes and payments from nonprofits and public land: What cities and towns receive for land that isn't taxed: payments by the state for land it owns, and taxes on or payments by colleges, hospitals and other nonprofits.
- 1000065 State tax collection, limits and refunds: How the state collects taxes and how much it may keep: interest and settlements, audits, notice of new taxes, the yearly limit that sends money back to taxpayers (Chapter 62F), and the rainy day fund.

### Technology, AI and privacy (technology)

- 5349 Artificial intelligence: Rules for artificial intelligence: telling people when they are dealing with it, bias and safety checks, its use at work and in health care decisions, chatbots, money to develop it, and the energy it uses.
- 1000066 Social media and children online: Protecting young people online: age limits, addictive feeds, advertising to children, how platforms choose what users see, and pay for children who appear in family videos.
- 5114 Data privacy and cybersecurity: Personal information held by companies and government: consent to collect or sell it, location and biometric data, data breaches, ransom attacks, and the security of the state's devices.
- 5274 Internet, phone and cable service: Getting connected and what it costs: broadband, help for low-income households, town-owned internet, net neutrality, cell coverage and antennas, cable contracts, and funding for community television.

### Economy and small business (economy)

- 5284 Help for small businesses: Loans, grants, lower fees and simpler rules for small businesses, including those owned by women, people of color, veterans, immigrants or their own workers; their seats on state boards; and a shop's right to buy its building.
- 1000067 New industries and jobs: Programs, tax credits and grants to start, attract or keep whole industries and large employers: computer chips, quantum science, video games, science and technology careers, and trade with other countries.
- 5199 Setting up and owning a company: The fees and rules for registering a company, who must be named as its owners, and shareholder meetings.
- 1000075 Downtowns, main streets and neighborhoods: Reviving downtowns, old mills and struggling neighborhoods: main street programs, business improvement districts, local development plans, grants to community groups, and the bodies that pay for them.
- 5387 Growth in cities, towns and regions: State help for the economy of particular places: Gateway Cities, rural areas, ports and polluted sites, and planning for a region's growth.
- 5461 Casinos, sports betting and the lottery: Legal gambling: casinos, sports and online betting, card rooms, the lottery and how towns share its money, charity raffles, taxes on winnings, and limits meant to reduce harm.
- 5237 Horse racing: Live and televised horse racing and betting on it: licenses, who oversees it, the fund that supports racing and breeding, and proposals to end it.

### Consumer protection and licensing (consumers)

- 5171 Alcohol sales rules: The state's rules for selling and serving alcohol: hours and holidays, happy hour, outdoor drinking, how many licenses a town or a chain may have, wholesalers, delivery, and checks and training for sellers.
- 5630 Liquor licenses in one city or town: Requests by a single city or town to give out more liquor licenses, change the kind it has, or license a named restaurant or store.
- 5416 Buying and repairing cars: Car dealers, auctions, loans, warranties, recalls, subscription features, and the right-to-repair law for cars.
- 5194 Prices, payment fees and event tickets: What shoppers pay and how: price signs and coupons, credit card surcharges, paying in cash, self-checkout, price gouging, and buying or reselling tickets to events.
- 5395 Sales calls and unfair sales practices: Protection from pressure and hidden terms: telemarketing and robocalls, free trials that turn into charges, canceling a gym, and contracts for home repairs or storage units.
- 1000068 Product safety and right to repair: What is sold, what its label must say, and whether owners can get it fixed: cosmetics, gas stoves, nitrous oxide, children's products, wheelchairs, farm equipment and electronics.
- 5147 Licenses for trades and services: Who may work in a licensed job outside health care, and how: electricians, plumbers, builders, hairdressers, massage therapists, funeral directors, veterinarians, accountants and harbor pilots, and rules for every license, such as past convictions.
- 5282 Real estate agents and property sales: Rules for buying and selling any property: agents and their training, appraisers, written agreements, and what sellers must disclose.

### Insurance and banking (insurance)

- 5187 Auto insurance: Insurance on cars and other vehicles: rates and surcharges, required coverage, injury claims, damage appraisers, and what insurers pay body shops.
- 5372 Home, property and flood insurance: Insurance on homes and other buildings: rates, cancellations, inspections, claims, floods, heating oil leaks, title insurance, and help making homes safer from storms.
- 5457 Life, disability and other insurance: Life, disability, travel, pet and other kinds of insurance, annuities, and rules that apply to every kind of insurer.
- 5448 Banks and credit unions: How banks and credit unions are chartered, overseen and run, where public money may be deposited, account and card fees, access to branches, and a state-owned bank.
- 5125 Mortgages, loans and debt collection: Borrowing money and what happens when payments are late: home loans, loans against a home's value, the rules for lenders, and debt collection.
- 5403 Financial fraud and new money services: Protecting people's money from scams and check fraud, and rules for newer services such as virtual currency, crypto kiosks and early access to wages.
- 1000073 Saving and financial education: Helping people build savings: retirement accounts through work, matched savings, trust funds for children (baby bonds), and learning to manage money.

### Cannabis (cannabis)

- 5118 Cannabis licenses, sales and taxes: Who may grow, sell and deliver cannabis and how: licenses, stores and delivery, agreements with cities and towns, taxes, hemp products, the Cannabis Control Commission, and whether sales stay legal.
- 5165 Cannabis safety, labels and advertising: Protecting the public, above all young people: limits on strength (THC), warning labels, lab testing, billboards and other advertising, and research on how cannabis is used.
- 1000074 Medical cannabis: Who can get medical cannabis, how the program is run, whether health plans may pay for it, and rules for patients, injured workers and first responders who use cannabis legally.
- 5292 Cannabis equity and workers: A fair share of the industry for communities hurt by past drug enforcement: the social equity fund and businesses, ownership limits that protect them, jobs for people with records, and cannabis workers' unions.
