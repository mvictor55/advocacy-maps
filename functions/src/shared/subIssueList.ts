import type { IssueName } from "./subIssues"

/**
 * The parts of the 29 issues: the names readers see, and what each one
 * covers.
 *
 * All the wording is here, so that it can be reviewed and changed in one
 * place. The names and descriptions are drafts, written with AI, for MAPLE to
 * review. docs/issue-parts.md lists them for a reader, and docs/issue-bills
 * has the bills under each and the rules they were sorted by.
 *
 * `covers` is what a bill is sorted by, and readers see it under the name on
 * the part's page. A change to it can mean that some bills belong elsewhere.
 *
 * The number (`id`) is in the part's address and in its followers' records,
 * so never change one or use one again. A new part takes the next of MAPLE's
 * own (OWN_NUMBERS in subIssues.ts). To close a part, delete its entry: its
 * followers are told, by the name they followed it under. The order here is
 * the order readers see.
 */
export type SubIssueEntry = {
  id: number
  name: string
  covers: string
  /** On a group of bills that share a form and no subject, such as those each
   * about one named person: nobody can follow it as a whole, only its bills
   * one by one. */
  apart?: true
}

export const SUB_ISSUE_LIST: Readonly<
  Record<IssueName, readonly SubIssueEntry[]>
> = {
  housing: [
    {
      id: 5474,
      name: "Rent, landlords and tenants",
      covers:
        "The rules between a landlord and a tenant: rent limits, fees, evictions, the right to a lawyer, a tenant's right to buy, conditions such as heat and window guards, pets in rentals, and broker fees."
    },
    {
      id: 5304,
      name: "Rental assistance and preventing homelessness",
      covers:
        "Money and services that keep people housed: rental vouchers, emergency rent help (RAFT), help leaving or avoiding shelter (HomeBASE), supportive housing, help with utility bills, and tax breaks for renters."
    },
    {
      id: 5419,
      name: "Emergency shelter",
      covers:
        "The state's shelter system: who qualifies, security, where shelters go, and what they cost."
    },
    {
      id: 1000001,
      name: "Public housing",
      covers:
        "State and local housing authorities, waiting lists and the common application for them (CHAMP), and the rights of residents."
    },
    {
      id: 5197,
      name: "Condos and manufactured homes",
      covers:
        "The rights of condo owners and of residents of mobile home parks, their associations and elections, who runs them, and how they are taxed."
    },
    {
      id: 5367,
      name: "Zoning and building more homes",
      covers:
        "What may be built, where, and how it is approved: Chapters 40B and 40R, accessory apartments, tiny houses that can be moved, the MBTA Communities law, permits, and goals for new homes."
    },
    {
      id: 5240,
      name: "Affordable housing",
      covers:
        "Creating and keeping homes people can afford: tax credits for builders, limits that keep a home affordable, fair housing, co-ops, homesharing, homes for people with disabilities, and seasonal communities."
    },
    {
      id: 1000076,
      name: "Local housing funds and property sale fees",
      covers:
        "The fees, surcharges and taxes a city or town may charge to pay for homes, such as one on property sales or empty homes, and the local housing trusts and land banks that spend the money."
    },
    {
      id: 1000002,
      name: "Buying, owning and keeping a home",
      covers:
        "First-time buyers and help with a down payment, help with home repairs such as crumbling foundations, foreclosure, homestead protection, and removing people who occupy a home without permission."
    }
  ],
  transportation: [
    {
      id: 5345,
      name: "Buses, trains and ferries",
      covers:
        "The MBTA, commuter rail, regional buses, The Ride and ferries: fares, new lines and stations, electric trains, safety, parking at stations, and who runs them; also freight railroads."
    },
    {
      id: 5195,
      name: "Traffic cameras and road safety",
      covers:
        "Cameras that catch speeding and red-light running, and everyday rules of the road: speed limits, right of way, crossing guards, seat belts and child seats, clearing snow off cars, moving over for emergency vehicles, and warning lights."
    },
    {
      id: 1000003,
      name: "Impaired, distracted and reckless driving",
      covers:
        "Driving drunk or on drugs, using a phone or video screen at the wheel, fleeing the police, hit and runs, and driving with a suspended license: the tests, penalties and prevention."
    },
    {
      id: 5270,
      name: "Driver's licenses and IDs",
      covers:
        "Getting, renewing or regaining a license or state ID, driver's education, teen drivers, suspensions over unpaid fines, licenses on a phone, driving records, and service at the Registry of Motor Vehicles."
    },
    {
      id: 5174,
      name: "Vehicle registration and inspection",
      covers:
        "Titles and registration, trucks' fees included, passing a car on after a death, yearly inspections, and what a vehicle must have to be on the road: headlights, mufflers, glass, imported and antique cars."
    },
    {
      id: 5400,
      name: "License plates",
      covers:
        "Special plates for veterans, first responders and causes, what plates cost, vanity and low-number plates, plate design, and covers that hide a plate."
    },
    {
      id: 5226,
      name: "Walking, biking and e-bikes",
      covers:
        "Safety and rules for people walking and cycling, and for electric bikes, scooters and mopeds: crosswalks, sidewalks, helmets, bike programs and trails."
    },
    {
      id: 1000004,
      name: "Motorcycles and off-road vehicles",
      covers:
        "Motorcycle permits, training, helmets and lane rules, and the use of dirt bikes, all-terrain vehicles, snowmobiles and golf carts."
    },
    {
      id: 1000005,
      name: "Parking and towing",
      covers:
        "Parking fines and permits, parking for people with disabilities, parking enforcement by camera, and what may be charged to tow or store a vehicle."
    },
    {
      id: 1000006,
      name: "Ride-hailing, car sharing and self-driving cars",
      covers:
        "Uber, Lyft, delivery apps, renting out a car, and vehicles that drive themselves: safety, fees, data and customer service."
    },
    {
      id: 5294,
      name: "Trucks and school buses",
      covers:
        "Weights, equipment and safety rules for trucks, farm vehicles, school buses and coaches, and the licensing, training and supply of their drivers."
    },
    {
      id: 5407,
      name: "Tolls and transportation funding",
      covers:
        "Where the money comes from and how it is shared: tolls and discounts, charges by the mile, local transportation taxes, and Chapter 90 road money for cities and towns."
    },
    {
      id: 5454,
      name: "Road work, highways and bridges",
      covers:
        "Building and repairing roads and bridges, how projects are run, land for highways, private and unpaved roads, highway noise, stormwater, litter, billboards and long-range plans."
    },
    {
      id: 1000007,
      name: "Naming roads and bridges",
      covers:
        "Naming a road, bridge, station or intersection for a person or event, and historic routes and markers."
    },
    {
      id: 1000008,
      name: "Drones and airports",
      covers:
        "Where and how drones may fly, airport noise, and rules for airlines."
    }
  ],
  arts: [
    {
      id: 5295,
      name: "Libraries",
      covers:
        "Public and school libraries: which books and digital materials they can offer, readers' privacy, librarians, and money and support for local libraries."
    },
    {
      id: 5430,
      name: "Arts, culture and tourism",
      covers:
        "Support for artists, cultural centers and councils, space for creative work, public art, the state's poet and choreographer, film, and money to promote tourism."
    },
    {
      id: 1000009,
      name: "History and historic places",
      covers:
        "Protecting historic buildings, records and Native American heritage, museums of history, and the state and local commissions that look after them."
    }
  ],
  "public-health": [
    {
      id: 5211,
      name: "Vaccines",
      covers:
        "Vaccine requirements for schools, jobs and entry to buildings, medical and religious exemptions, how vaccination rates are reported, how the state buys vaccines, and tax breaks for being vaccinated."
    },
    {
      id: 5268,
      name: "Abortion and reproductive care",
      covers:
        "Who may provide an abortion, when and where, public money for it, protections for patients and providers, and what pregnancy resource centers may say."
    },
    {
      id: 5111,
      name: "End-of-life choices and care",
      covers:
        "Medical aid in dying, care for people with terminal illnesses, and health care proxies: who decides when a patient cannot."
    },
    {
      id: 1000010,
      name: "Pregnancy, newborns and women's health",
      covers:
        "Care during pregnancy and after birth, tests and safe sleep for newborns, menopause, endometriosis, and menstrual products."
    },
    {
      id: 5288,
      name: "Tobacco, vaping and kratom",
      covers:
        "Who may buy tobacco, vaping and nicotine products, the flavor ban, where people may smoke, help quitting, and sales of kratom, cough medicine and diet pills."
    },
    {
      id: 5390,
      name: "Hospitals and clinics",
      covers:
        "Opening, closing, licensing and running hospitals, clinics, surgery centers, medical spas and laboratories, including who may own them and state approval of new equipment."
    },
    {
      id: 5236,
      name: "Health care workers and staffing",
      covers:
        "Shortages of nurses, doctors and aides, limits on patients per nurse, training, and help repaying loans."
    },
    {
      id: 5357,
      name: "Licenses for health professions",
      covers:
        "Who needs a license to provide health care, what each profession may do, continuing education, and agreements to accept other states' licenses."
    },
    {
      id: 1000011,
      name: "Patients' rights and safety",
      covers:
        "What patients can expect in care: medical records, informed consent, privacy, interpreters, a support person, accessible offices, safe discharge, and preventing errors and infections."
    },
    {
      id: 1000012,
      name: "Prescription drugs and pharmacies",
      covers:
        "How medicines are prescribed, filled, given, tracked, donated and disposed of, access to pharmacies, and drug companies' gifts to prescribers."
    },
    {
      id: 5221,
      name: "Disease prevention and screening",
      covers:
        "Awareness, testing, research and planning for illnesses such as cancer, diabetes, Lyme disease and HIV, organ donation, dental and other school health checks, and local boards of health."
    },
    {
      id: 5239,
      name: "Ambulances, defibrillators and emergency care",
      covers:
        "Ambulance services and the paramedics who staff them, defibrillators and first aid supplies in public places, CPR, sudden cardiac arrest, and emergency allergy treatment."
    },
    {
      id: 1000013,
      name: "Fluoride, lead, mold and indoor air",
      covers:
        "Health hazards in water, buildings and nearby technology: fluoride in water, lead, mold, radon, indoor air, and radiation from wireless devices."
    },
    {
      id: 1000014,
      name: "Food safety and labeling",
      covers:
        "What may be in food, what labels, menus and delivery apps must say, inspection of food trucks and kitchens, and healthier food in public places."
    },
    {
      id: 1000015,
      name: "Funerals and burial",
      covers:
        "Funeral homes, burial, cremation and newer alternatives to them, unclaimed remains, cemeteries, the medical examiner and autopsies, and who may arrange a funeral."
    },
    {
      id: 1000016,
      name: "Birth, marriage and death records",
      covers:
        "What birth, marriage and death certificates say, how they are corrected, who may see them, and changing a name."
    }
  ],
  "health-costs": [
    {
      id: 1000017,
      name: "Medical bills and debt",
      covers:
        "What patients are billed and what happens when they can't pay: surprise bills, ambulance bills, prices told in advance, hospital financial assistance, the Health Safety Net, and medical debt collection."
    },
    {
      id: 5264,
      name: "Care that MassHealth covers",
      covers:
        "The treatments and services MassHealth members can get, and how they get them: dental care, home nursing for children, autism services, genetic testing and referrals."
    },
    {
      id: 5265,
      name: "Who qualifies for MassHealth",
      covers:
        "Who can get MassHealth or help with Medicare costs, and what they may keep: income and asset limits, coverage for children and immigrants, spending allowances in nursing homes, and claims on a member's estate."
    },
    {
      id: 5267,
      name: "What MassHealth pays providers",
      covers:
        "The rates and extra payments MassHealth gives hospitals, clinics, home health and day programs, pharmacies and schools for treating its members."
    },
    {
      id: 5193,
      name: "Health care costs and hospital finances",
      covers:
        "How the state tracks and limits health care spending: the yearly cost growth target, caps on what providers charge, hospital profits, borrowing and financial reports, private equity owners, and the agencies that watch the market."
    },
    {
      id: 5162,
      name: "Primary care",
      covers:
        "More primary care and easier access to it: spending targets, training and loan help for doctors and nurses in primary care and at community health centers, and paying a doctor directly by monthly fee."
    },
    {
      id: 5210,
      name: "Single-payer and public health plans",
      covers:
        "Replacing private health insurance with one state-run plan for everyone, or adding a state-run plan that people could choose."
    }
  ],
  "mental-health": [
    {
      id: 5466,
      name: "Mental health services",
      covers:
        "The mental health care the state plans, runs and pays for: hospital beds, treatment units, clinics, research, and commissions on how well the system works."
    },
    {
      id: 5261,
      name: "Youth mental health",
      covers:
        "Mental health care for children and teenagers, including counselors, lessons, check-ups and excused absences at school, and the effects of social media."
    },
    {
      id: 1000018,
      name: "Mental health crises and suicide prevention",
      covers:
        "Help in a mental health emergency: crisis teams, short-stay centers run by people who have been through it, transport, the 988 line, and preventing suicide."
    },
    {
      id: 1000019,
      name: "Addiction treatment and recovery homes",
      covers:
        "Treatment for alcohol, drug and gambling addiction, sober homes and their residents, recovery high schools, and support for parents in recovery."
    },
    {
      id: 5328,
      name: "Preventing drug use and overdoses",
      covers:
        "Naloxone (Narcan) and who carries it, sites and services that reduce the harm of drug use, tracking overdoses, teaching about opioids, and spending opioid settlement money."
    },
    {
      id: 5401,
      name: "Involuntary commitment and patients' rights",
      covers:
        "When a person can be held or treated against their will, for mental illness or addiction, and the rights of patients in hospitals and in Bridgewater State Hospital."
    },
    {
      id: 5319,
      name: "Therapists, social workers and counselors",
      covers:
        "Licensing, training, pay and supply of mental health workers, including behavior analysts and music therapists, and agreements to accept other states' licenses."
    },
    {
      id: 1000020,
      name: "Psychedelics",
      covers:
        "Psilocybin and other psychedelics: trials and treatment, studies, licensing, and penalties for possession."
    }
  ],
  "older-adults": [
    {
      id: 5154,
      name: "Home care",
      covers:
        "Care that lets older people stay in their own homes: who qualifies, licensing of home care agencies, their workers, and coming home from the hospital."
    },
    {
      id: 5355,
      name: "Nursing homes",
      covers:
        "Care, staffing, privacy, safety and residents' rights in nursing homes and rest homes, who manages them, and what MassHealth pays them."
    },
    {
      id: 1000021,
      name: "Assisted living and retirement communities",
      covers:
        "Rules, fees, inspections and residents' rights in assisted living, including memory care units, and entrance fees at retirement communities."
    },
    {
      id: 5186,
      name: "Elder abuse and financial exploitation",
      covers:
        "Reporting and preventing abuse, neglect and scams that target older adults, penalties for them, visits from family, and lessons on managing money."
    },
    {
      id: 5120,
      name: "Senior centers, dementia and aging services",
      covers:
        "Councils on aging and senior centers, meals and volunteers, support for people with dementia, and state offices and commissions for older adults."
    }
  ],
  veterans: [
    {
      id: 5233,
      name: "Veterans' benefits and local offices",
      covers:
        "Monthly help for veterans in need under the state's Chapter 115 law, what counts as income, burial costs, town and city veterans' offices and their funding, applying for benefits, and protection from benefits fraud."
    },
    {
      id: 5444,
      name: "Payments to disabled veterans and survivors",
      covers:
        "The yearly payment (annuity) to severely disabled veterans, parents and spouses of those who died in service, who qualifies and how much, and one-time bonuses for serving."
    },
    {
      id: 5316,
      name: "Veterans' health care and housing",
      covers:
        "Medical and dental care, mental health and suicide prevention, exposure to Agent Orange and burn pits, service dogs, rides to care, research, and help paying rent."
    },
    {
      id: 5354,
      name: "National Guard and military families",
      covers:
        "The National Guard and Reserves: who commands them, when they may be sent to fight, recruiting, pay and protection when called to serve, death and injury benefits, and schooling and safety for military families."
    },
    {
      id: 1000022,
      name: "Veterans' jobs, discounts and fair treatment",
      covers:
        "Hiring and job protection for veterans, turning military training into a license, protection from discrimination, and free or cheaper parking, parks, transit, hunting and fishing."
    },
    {
      id: 5394,
      name: "Honoring veterans, and who counts",
      covers:
        'The legal meaning of "veteran" and "Gold Star family", and ways of honoring service: memorials, medals, flags, headstones and museums.'
    }
  ],
  schools: [
    {
      id: 5486,
      name: "Special education",
      covers:
        "Teaching, services and rights for students with disabilities: who pays, disputes between parents and districts, private placements, classroom cameras, sports for students with disabilities, and the move to adult services at 22."
    },
    {
      id: 5335,
      name: "Child care and preschool",
      covers:
        "Care and teaching before first grade: universal preschool, full-day kindergarten, the age to start, what child care costs, help for providers and family child care homes, and health and safety rules for child care programs."
    },
    {
      id: 5189,
      name: "School funding and busing costs",
      covers:
        "State aid to school districts, help for rural and regional districts, joining districts together, the cost of state rules, and who pays for getting students to school and what bus companies may charge."
    },
    {
      id: 5362,
      name: "What schools teach",
      covers:
        "The subjects and lessons taught: history and cultures, civics, health and sex education, money skills, climate, science, arts, languages, computer science, media literacy, CPR and advanced classes, and parents' say in them."
    },
    {
      id: 1000023,
      name: "Testing and graduation",
      covers:
        "Statewide tests such as MCAS, what students must do to earn a high school diploma, how schools are rated, and what happens to schools with low results."
    },
    {
      id: 1000024,
      name: "Phones, AI and student data",
      covers:
        "Cell phones in class, artificial intelligence, internet and wireless service, electronic textbooks, and the privacy of students' and teachers' information."
    },
    {
      id: 5299,
      name: "Student health and school meals",
      covers:
        "Students' physical health during the school day: nurses and medicine for allergies, seizures, asthma and diabetes, period products, sunscreen, school lunches, and learning about food and farming."
    },
    {
      id: 5220,
      name: "School safety",
      covers:
        "Keeping schools safe from violence and abuse: police officers in schools, panic alarms, emergency plans and drills, telling parents about police calls, gun storage information, background checks on staff, and preventing sexual abuse."
    },
    {
      id: 5263,
      name: "Discipline, bullying and attendance",
      covers:
        "Suspension and expulsion, physical punishment, dress and hair rules, bullying, absences and excused days, dropping out, the age students may leave school, and what time school starts."
    },
    {
      id: 5396,
      name: "Charter schools and school choice",
      covers:
        "Charter, innovation and virtual schools, homeschooling, going to public school in another district, using public money or tax breaks for private school, and how charter schools are paid for, approved and overseen."
    },
    {
      id: 1000025,
      name: "Vocational schools and career training",
      covers:
        "Vocational, technical and agricultural high schools: who gets in, new programs and job credentials for students, plus career programs in other high schools and data on where graduates work."
    },
    {
      id: 5429,
      name: "Teachers and school staff",
      covers:
        "Becoming and staying a teacher: licenses, training, pay, layoffs, substitute and student teachers, classroom supplies, a more diverse workforce, and how administrators treat staff."
    },
    {
      id: 5168,
      name: "School buildings",
      covers:
        "Building, repairing and equipping schools: the state's School Building Authority, air quality, classroom temperature, drinking water, energy use, carbon monoxide alarms and swimming pools."
    },
    {
      id: 1000026,
      name: "Equal access and integration in schools",
      covers:
        "Fair access to school for every student: the METCO program and school segregation, discrimination, English learners and interpreters, team names and mascots, and schooling for students who are pregnant, parents or locked up."
    },
    {
      id: 5141,
      name: "School sports, recess and after-school programs",
      covers:
        "School and youth sports, including who may play on which team, injuries, fees and coaches, as well as recess, student clubs and after-school programs."
    },
    {
      id: 5459,
      name: "School boards, parents and students' voice",
      covers:
        "Who makes decisions about schools: school committees and their training, student members and their votes, parent councils and parents' rights, and the state education board and department."
    }
  ],
  colleges: [
    {
      id: 5289,
      name: "College tuition and financial aid",
      covers:
        "What students pay and the help they get: free public college, tuition freezes, waivers for seniors, foster children and others, who gets in-state rates, scholarships, work-study, cheaper textbooks and tax breaks for tuition."
    },
    {
      id: 1000027,
      name: "Student loans and debt",
      covers:
        "Paying back money borrowed for college: loan forgiveness, help from employers, tax breaks for repayment, advice about borrowing, and colleges holding back transcripts over unpaid bills."
    },
    {
      id: 5148,
      name: "Admissions and college credit",
      covers:
        "Getting into college and earning credit: entrance tests, preferences for relatives of graduates, AP and early college courses, access for students with disabilities, support for colleges that serve many Hispanic students, and facts given before choosing a major."
    },
    {
      id: 1000028,
      name: "Campus life, health and safety",
      covers:
        "Students' wellbeing at college: sexual misconduct, hunger, housing for students in recovery, overdose and vaccine rules, study abroad, campus police, hostile treatment, student records and college athletes' rights."
    },
    {
      id: 5183,
      name: "College buildings, staff and finances",
      covers:
        "How colleges are run and paid for: campus construction and repairs, private gifts and endowments, naming buildings, the University of Massachusetts board, part-time teachers, and conflicts of interest."
    }
  ],
  families: [
    {
      id: 5271,
      name: "Foster care and child protection",
      covers:
        "Children who are abused, neglected or in state care: the Department of Children and Families, foster parents, keeping relatives together, adoption from foster care, the Child Advocate, centers that help abused children, and young adults leaving care."
    },
    {
      id: 5353,
      name: "Cash and food assistance",
      covers:
        "Help with money and food for people with low incomes: cash benefits, SNAP, diapers and period products, funeral costs, who qualifies, benefit cards, proof of identity or legal status, and local assistance offices."
    },
    {
      id: 5377,
      name: "Disability rights and accessibility",
      covers:
        "Access and fair treatment for people with any disability: buildings, restaurants, captions, service animals, jobs, making one's own decisions with support, respectful wording in the laws, and protection from abuse."
    },
    {
      id: 5214,
      name: "Autism and developmental disabilities",
      covers:
        "Services for people with autism, intellectual or developmental disabilities, or brain injuries: who qualifies, the Department of Developmental Services, training for doctors and police, care in group programs, and the use of electric shock."
    },
    {
      id: 5432,
      name: "Caregivers and human services workers",
      covers:
        "People who look after others at home or in programs: personal care attendants, paying spouses and relatives as caregivers, human services workers' pay, training and student loans, and state rates for the agencies that employ them."
    },
    {
      id: 1000029,
      name: "Services for children and parents",
      covers:
        "Help for families in general: state offices and commissions for children and youth, grandparents raising grandchildren, support for pregnant and new parents, children's health standards, help for teenagers on their own, diaper changing tables, and safety at camps and in the water."
    }
  ],
  energy: [
    {
      id: 5202,
      name: "Utility bills and help paying them",
      covers:
        "What people pay for electricity and gas: rate increases, delivery charges, what utilities may charge customers for, fuel and cooling assistance, discounts, shutoffs and service quality."
    },
    {
      id: 5379,
      name: "Energy-efficient buildings and Mass Save",
      covers:
        "Using less energy and cleaner heat in homes, schools and other buildings: Mass Save, heat pumps, home energy ratings, building energy codes, all-electric buildings, and efficient lights and appliances."
    },
    {
      id: 5411,
      name: "Solar power",
      covers:
        "Solar panels on homes, public buildings and land: where they may go, how they are taxed, payment for the power they make, buyers' protection, and access for people with low incomes."
    },
    {
      id: 5175,
      name: "Electric vehicles",
      covers:
        "Electric cars, trucks and school buses: sales deadlines, rebates and taxes, charging stations, and government vehicles."
    },
    {
      id: 5467,
      name: "Natural gas and heating fuels",
      covers:
        "Gas pipes and leaks, limits on new gas lines, safety for workers and neighbors, replacing gas with underground heating networks, and rules for heating oil and propane."
    },
    {
      id: 5318,
      name: "Wind, nuclear and battery storage",
      covers:
        "Offshore wind and its cables on land, studies of nuclear power and safety at old plants, and where large batteries that store electricity may go."
    },
    {
      id: 5420,
      name: "Power lines, utility poles and siting",
      covers:
        "The electric grid and what is built for it: doubled-up utility poles, wires and digging, smart meters, and how the state decides where power plants and lines go."
    },
    {
      id: 5218,
      name: "Municipal power and electricity suppliers",
      covers:
        "Town-owned light companies, towns and groups that buy electricity together, public ownership of utilities, and the rules for companies that compete to supply power."
    },
    {
      id: 5445,
      name: "Clean energy goals and carbon fees",
      covers:
        "Statewide steps to cut greenhouse gases: fees on carbon, cleaner fuel standards, how much power must be renewable and what counts, including burning wood, and money and jobs for clean energy."
    }
  ],
  environment: [
    {
      id: 5190,
      name: "Drinking water",
      covers:
        "Whether tap water is safe and there is enough of it: testing, private wells, lead and PFAS in water, drought, how much may be drawn from rivers and reservoirs, local water districts, water bills, and money for water pipes."
    },
    {
      id: 1000030,
      name: "Sewers, septic systems and water pollution",
      covers:
        "Keeping waste out of rivers, bays and groundwater: sewer systems and their rates, sewage overflows, septic rules (Title 5), stormwater, and limits on lawn fertilizer."
    },
    {
      id: 5145,
      name: "Recycling and trash",
      covers:
        "What happens to things people throw away: recycling programs, mattresses, batteries, electronics and solar panels, landfills and other trash sites, and trash collection."
    },
    {
      id: 1000077,
      name: "Bottle deposits, plastics and litter",
      covers:
        "Deposits on bottles and cans, limits on single-use plastics, foam, bags and packaging, small liquor bottles, balloons and other litter."
    },
    {
      id: 5225,
      name: "Toxic chemicals and pollution",
      covers:
        "Harmful substances in the air, the ground and everyday surfaces, and the neighborhoods that bear most of the burden (environmental justice): cleaning up contaminated land, chemicals in industry, air quality, artificial turf, and noise and fumes from equipment."
    },
    {
      id: 5442,
      name: "Pesticides and pollinators",
      covers:
        "Rules on chemicals that kill pests and weeds, including rat poison, glyphosate and insecticides that harm bees; a town's right to ban them; mosquito control; and habitat for bees and other pollinators."
    },
    {
      id: 5344,
      name: "Climate change and flooding",
      covers:
        "Preparing for a hotter, wetter climate and paying for it: flood protection, buying out homes that flood, stronger buildings, charging fossil fuel companies for damage, and storing carbon in land and forests."
    },
    {
      id: 1000031,
      name: "Beaches, wetlands and harbors",
      covers:
        "Protecting and using the coast, wetlands, rivers and harbors: erosion, dredging, wetland permits, boating facilities, public access to the shore, port areas, and offshore drilling."
    },
    {
      id: 5302,
      name: "Parks, trails and forests",
      covers:
        "State parks, reservations and forests, their fees and funds, trails and outdoor recreation, trees, open space, invasive species, and the naming of parks."
    },
    {
      id: 5301,
      name: "Hunting, fishing and wildlife",
      covers:
        "Hunting and trapping seasons and methods, fishing for sport, licenses and their fees, the state's wildlife agency and its funds, and protecting wild and endangered animals."
    },
    {
      id: 1000032,
      name: "Pets and animal welfare",
      covers:
        "How animals in people's care are treated: cruelty and its penalties, dog rules, breeders, pet shops and shelters, animals used in research or product testing, fur, and burial of pets."
    }
  ],
  farming: [
    {
      id: 5348,
      name: "Farms and farmland",
      covers:
        "Keeping farms in business and land in farming: city farms, farm taxes, selling or protecting farmland, soil, crop damage, visits to farms, fairness for new farmers, and help with climate change and contamination."
    },
    {
      id: 5155,
      name: "Local food and food banks",
      covers:
        "Getting food to people who need it and local food to more buyers: food pantries, donated food, community fridges, matching money for fresh produce, homemade food for sale, and state food planning."
    },
    {
      id: 1000033,
      name: "Commercial fishing and seafood",
      covers:
        "Lobstermen and other commercial fishermen, shellfish and fish farming: permits, closed areas, gear, taxes, help with lost income, and the state offices in charge."
    }
  ],
  elections: [
    {
      id: 5322,
      name: "Voter registration, ID and eligibility",
      covers:
        "Who may vote in state elections and how they sign up: Election Day and automatic registration, voter lists and the yearly town census, showing ID, voting with a felony conviction, and 17-year-olds in primaries."
    },
    {
      id: 1000034,
      name: "Mail, early and in-person voting",
      covers:
        "How people cast a ballot: mail and absentee ballots, early voting and who pays for it, ballot languages, secrecy, and polling places that people with disabilities can use."
    },
    {
      id: 1000035,
      name: "Primaries, parties and candidates",
      covers:
        "How candidates reach the ballot: the date of the state primary, all-party primaries, party committees and endorsements, residency, what the ballot says about a candidate, and what happens if one dies."
    },
    {
      id: 5426,
      name: "Campaign finance",
      covers:
        "Money in politics: limits on giving, public funding, reports, political ads and calls, spending by corporations and foreign owners, and what campaign money may be used for."
    },
    {
      id: 5224,
      name: "How elections are run and protected",
      covers:
        "Counting, checking and guarding the vote: ballot design, audits, drop boxes, election workers' safety, registrars, voting districts, the federal census, emergencies, false election information, and how presidential electors are chosen."
    },
    {
      id: 5451,
      name: "Ranked choice voting",
      covers:
        "Letting voters rank candidates in order, statewide or in one city or town."
    },
    {
      id: 5151,
      name: "Who can vote in local elections",
      covers:
        "Letting 16- and 17-year-olds, or residents who aren't citizens, vote in city and town elections, statewide or in one place."
    },
    {
      id: 1000036,
      name: "Recalling local officials",
      covers:
        "How voters in a city, town or school district can remove an elected official before the term ends."
    },
    {
      id: 1000037,
      name: "Town and city elections",
      covers:
        "Holding local elections: dates, preliminary elections, filling an empty seat, who may run for or hold local office, and confirming results after a mistake in the notice."
    }
  ],
  courts: [
    {
      id: 5143,
      name: "Divorce, custody and child support",
      covers:
        "Family law: divorce, alimony, custody and visits, child support, grandparents' rights, adoption and marriage."
    },
    {
      id: 1000038,
      name: "Domestic violence and crime victims",
      covers:
        "Help and protection for people harmed by crime: protective and harassment orders, services for survivors of abuse, victims' rights in court, and money for victims of violent crime."
    },
    {
      id: 5227,
      name: "Sexual assault and trafficking",
      covers:
        "Sexual crimes and their victims: evidence kits, time limits for charges and lawsuits, sexual abuse of children, human trafficking, the sex trade, and sexual images made or shared without consent."
    },
    {
      id: 5153,
      name: "Crimes and penalties",
      covers:
        "Crimes that no other part covers: assaults on workers, officers and officials, threats and false reports, homicide, harm to children, panhandling, and repeal of old laws."
    },
    {
      id: 1000078,
      name: "Theft, fraud and property damage",
      covers:
        "Shoplifting and organized retail theft, stolen cars, check, gift card and identity fraud, phishing, and damage to property and graves."
    },
    {
      id: 1000039,
      name: "Drug laws and penalties",
      covers:
        "Which drugs are illegal and the penalties for having, making or selling them, including fentanyl, deaths caused by drugs, and minimum sentences for drug crimes."
    },
    {
      id: 5358,
      name: "Bail, evidence and criminal trials",
      covers:
        "How a criminal case proceeds: arrest, bail, release with a tracking device, taking property linked to crime, evidence, witnesses, grand juries, and whether a person is fit to stand trial."
    },
    {
      id: 5201,
      name: "Sentences and criminal records",
      covers:
        "What follows a conviction: life sentences, the death penalty, minimum sentences in general, sealing or erasing criminal records, and payment to people wrongly convicted."
    },
    {
      id: 5216,
      name: "Juvenile justice",
      covers:
        "Minors accused of crimes: the age at which someone is tried as an adult, questioning by police, bail, programs that avoid court, fees and fines, and the juvenile courts."
    },
    {
      id: 5494,
      name: "Civil rights and hate crimes",
      covers:
        "Protection from discrimination outside work, hate crimes, lawsuits over violated rights, including by police, and studies of reparations for slavery."
    },
    {
      id: 5281,
      name: "Surveillance, doxing and personal privacy",
      covers:
        "Watching, tracking or exposing a person: wiretaps, facial recognition, searches, drones over property, hidden trackers, hiding or posting someone's home address, and using a person's image or voice without consent."
    },
    {
      id: 5434,
      name: "Land, deeds and property rights",
      covers:
        "Owning land and buildings of any kind: titles and deeds, property shared by heirs, liens, boundaries, and the taking of private land by government."
    },
    {
      id: 1000040,
      name: "Wills, estates and guardians",
      covers:
        "Decisions made for someone who has died or can't manage their own affairs: estates, trusts, online accounts, powers of attorney, guardians and conservators."
    },
    {
      id: 1000041,
      name: "Lawsuits and liability",
      covers:
        "Who can sue, for how much and how long: injuries and wrongful death, charities' and public agencies' liability, suits meant to silence speech, defamation, journalists' sources, and the rules of civil cases."
    },
    {
      id: 5229,
      name: "Courts, judges and juries",
      covers:
        "Running the courts: judges, clerks and their pay, courthouses and their names, which court hears which cases, jury duty, court fees, serving court papers, legal help for people who can't afford a lawyer, and rules for lawyers."
    }
  ],
  "public-safety": [
    {
      id: 5440,
      name: "Guns and other weapons",
      covers:
        "Who may own, carry, buy and sell guns and ammunition: licenses, banned models, registration, red flag orders, lost or stolen guns, penalties for gun crimes, preventing gun violence, and weapons such as stun guns and pepper spray."
    },
    {
      id: 5378,
      name: "Police conduct, training and oversight",
      covers:
        "How police are trained, certified and held to account: the POST Commission, use of force, equipment, drones, body cameras, records of misconduct, traffic stops, campus and special officers, and constables."
    },
    {
      id: 1000042,
      name: "Support for police and first responders",
      covers:
        "Recruiting and keeping police and other first responders, and looking after them: counseling, leave after a serious incident, memorials, and care for police dogs."
    },
    {
      id: 5471,
      name: "Immigration enforcement",
      covers:
        "When police, jails, courts and other public agencies may or must work with federal immigration authorities such as ICE, including requests to hold people."
    },
    {
      id: 5243,
      name: "Prisons and jails",
      covers:
        "Life and care inside prisons and jails: health care, addiction treatment, visits and calls, education, work release, fees, solitary confinement, sheriffs, new prison buildings, and independent oversight."
    },
    {
      id: 1000043,
      name: "Parole, probation and reentry",
      covers:
        "How and when people leave prison and are supervised afterward: the parole board, medical parole, who may ask for parole, probation, community corrections, and help returning home such as ID cards."
    },
    {
      id: 1000044,
      name: "Solving crimes and finding missing people",
      covers:
        "Investigations and public alerts: the state DNA database, the crime lab and its oversight board, evidence storage, unsolved homicides, missing people, and Purple and Blue Alerts."
    },
    {
      id: 1000045,
      name: "Sex offender registry",
      covers:
        "Who must register as a sex offender, how risk levels are set, who can see the information, and where registered people may live or work."
    },
    {
      id: 5205,
      name: "Fire safety and fire departments",
      covers:
        "Preventing and fighting fires: fireworks, sprinklers, smoke, gas and carbon monoxide alarms, hot work, battery storage in buildings, hydrants, firefighter training, staffing, gear and technical rescue."
    },
    {
      id: 1000046,
      name: "Building and equipment safety",
      covers:
        "Safety rules for buildings and machines: the building and plumbing codes, elevators, cranes and other hoisting, amusement rides, race tracks, snow on roofs, door locks, and paying for new police and fire stations."
    }
  ],
  "state-government": [
    {
      id: 5246,
      name: "Public records and open meetings",
      covers:
        "What the public can see: records requests, including the Legislature's and governor's records, how long records are kept, and rules for open, remote and closed meetings of public boards."
    },
    {
      id: 5456,
      name: "Ethics, lobbying and audits",
      covers:
        "Keeping officials honest: conflicts of interest, financial disclosure, lobbyists, public pay lists, and the powers of the state auditor and inspector general."
    },
    {
      id: 1000047,
      name: "The Legislature",
      covers:
        "How the House and Senate work: legislators' pay, committee rules and hearings, research and budget staff, harassment complaints, and residents' right to petition."
    },
    {
      id: 5307,
      name: "State agencies and regulations",
      covers:
        "How state government is set up and serves people: the governor, the lieutenant governor and the Governor's Council, new offices and cabinet posts, how regulations are made and posted, plain language, translation, help for new immigrants, and access for people who are deaf or blind."
    },
    {
      id: 5441,
      name: "State boards and commissions",
      covers:
        "Who serves on state boards and how seats are filled, and permanent commissions that speak for a group, such as women or transgender people."
    },
    {
      id: 1000048,
      name: "State budget, borrowing and grants",
      covers:
        "How the state plans, borrows and shares out money: budget rules, bond terms, treasury operations, and grants to nonprofits and communities."
    },
    {
      id: 5286,
      name: "Government purchasing",
      covers:
        "How the state, cities and towns buy goods and services: bidding rules (Chapter 30B), buying local, hiring private companies for public work, contracts for diverse businesses, and selling surplus supplies."
    },
    {
      id: 5176,
      name: "Public construction",
      covers:
        "Bidding, contracts, payment, materials and inspections for public buildings, roads and other projects, including a fair share of work for minority- and women-owned firms."
    },
    {
      id: 5128,
      name: "State land and property",
      covers:
        "Selling, leasing, swapping or changing the rules on particular pieces of state land, buildings and rights of way, and what to do with empty state property."
    },
    {
      id: 5208,
      name: "Holidays and awareness days",
      covers:
        "New state holidays, days, weeks and months set aside for a cause or person, and whether to keep changing the clocks."
    },
    {
      id: 1000049,
      name: "State symbols and memorials",
      covers:
        "The state flag, official symbols such as a state fish or song, and memorials, portraits and names at the State House."
    },
    {
      id: 5469,
      name: "Messages to Congress and the U.S. Constitution",
      covers:
        "Resolutions that ask Congress or the president to act, votes on amending the U.S. Constitution, and calls for a constitutional convention."
    }
  ],
  "local-government": [
    {
      id: 5291,
      name: "Zoning, permits and development",
      covers:
        "How zoning works for buildings and land of every kind: variances, special permits, subdivisions, votes to change zoning, the exemption for schools and nonprofits (the Dover Amendment), planning boards, plans for large institutions and developers' fees to a town."
    },
    {
      id: 1000050,
      name: "Town land and buildings",
      covers:
        "Selling, leasing, swapping or changing the use of land and buildings that a city, town, county or local district owns, including conservation land, parks, old schools and easements."
    },
    {
      id: 5238,
      name: "Local budgets, borrowing and state aid",
      covers:
        "How cities and towns pay their bills: state aid, costs the state puts on them without paying (unfunded mandates), bonds, reserve and special funds, fees for public improvements, unpaid charges, and help paying for town buildings."
    },
    {
      id: 1000051,
      name: "Legal notices and local newspapers",
      covers:
        "How a city or town must publish official notices, in print newspapers, on news websites or on its own website, including one town's request to publish online only."
    },
    {
      id: 1000052,
      name: "Town meetings and local boards",
      covers:
        "Rules for how all cities and towns govern themselves: joining a town meeting remotely, postponing meetings, training for board members, forms of city government, when terms start, and towns or counties working together."
    },
    {
      id: 1000053,
      name: "Local rules and fines",
      covers:
        "The everyday rules a city or town enforces and what breaking them costs: noise, snow on sidewalks, nuisance properties, local business licenses, face coverings, and the largest fines a town may set."
    },
    {
      id: 5152,
      name: "How one town is run",
      covers:
        "Bills on how one city, town, county or local district is run: its charter, the size of its select board, whether an office is elected or appointed, and its boards and their members.",
      apart: true
    }
  ],
  "public-employees": [
    {
      id: 5376,
      name: "Pension amounts and cost-of-living raises",
      covers:
        "How large a public pension is: yearly cost-of-living raises, how a pension is calculated, what counts as pay, employees' own contributions, extra allowances for veterans, early retirement offers, and what a surviving spouse or other beneficiary receives."
    },
    {
      id: 5404,
      name: "Early retirement: public safety and courts",
      covers:
        "Which jobs in police, fire, emergency dispatch, campus and port police, sheriffs, prisons, youth detention, probation and the courts are placed in the state's retirement groups 2 and 4, whose members can retire at a younger age."
    },
    {
      id: 1000054,
      name: "Early retirement: other public jobs",
      covers:
        "Which other public jobs, such as social workers, caregivers, highway crews, water system workers, building inspectors and skilled trades, are placed in the state's retirement groups 2 and 4, whose members can retire at a younger age."
    },
    {
      id: 5364,
      name: "Retirement credit for past service",
      covers:
        "Counting or buying years toward a public pension for earlier work or time away: military service, teaching in other states or private schools, call firefighting, national service, parental leave, and work during COVID-19."
    },
    {
      id: 5192,
      name: "Disability and line-of-duty benefits",
      covers:
        "Pay and pensions for public employees hurt, made ill or killed because of their work, benefits for their families, and which illnesses, such as cancer, heart disease and PTSD, are assumed to come from the job."
    },
    {
      id: 5206,
      name: "Health insurance for public employees",
      covers:
        "Health, dental and vision coverage for state and local employees and retirees: the Group Insurance Commission, what it covers, what members pay, Medicare, and coverage for spouses and partners."
    },
    {
      id: 5285,
      name: "Pension fund investments and funding",
      covers:
        "Where public pension money is invested, including bills to sell holdings in fossil fuels, firearms or certain countries, who sits on the state investment board, and how pension debts are paid off."
    },
    {
      id: 5248,
      name: "How pension systems are run",
      covers:
        "Retirement boards and their members, the state commission that oversees them, appeals, late payments, losing a pension after a crime, which agencies' and schools' workers may join a public pension system, and savings plans such as the SMART Plan."
    },
    {
      id: 1000055,
      name: "Working after retirement",
      covers:
        "How many hours public retirees may work and how much they may earn in a public job while drawing a pension, including retired teachers, police officers and firefighters."
    },
    {
      id: 5371,
      name: "Civil service and age limits",
      covers:
        "The state's civil service system: exams, hiring preferences, leaving the system, who hears appeals, how far away officers may live, and the oldest age to be hired as, or keep working as, a police officer or firefighter."
    },
    {
      id: 1000056,
      name: "Pay and leave for public employees",
      covers:
        "Pay, sick leave, vacation, bilingual pay, police detail pay and job protections for people who work for the state, a city or a town."
    },
    {
      id: 5163,
      name: "Bills about one employee or department",
      covers:
        "Bills about one named public employee or a few named people, such as a sick leave bank, an age waiver or a pension change, or about one city's, town's or county's police, fire or other department.",
      apart: true
    }
  ],
  emergencies: [
    {
      id: 5383,
      name: "Emergency and disaster preparedness",
      covers:
        "Getting ready for storms, outbreaks and other disasters: state and local emergency management agencies, stockpiles, the governor's emergency powers, planning for older adults and hospitals, places to cool off in a heat wave, and active shooter response."
    },
    {
      id: 1000057,
      name: "911 and emergency response",
      covers:
        "Calling for help and what arrives: 911 fees and privacy, regional dispatch centers, disability notes for 911, and the warning lights and rescue gear on police, fire and town vehicles."
    }
  ],
  jobs: [
    {
      id: 1000058,
      name: "Minimum wage, overtime and hours",
      covers:
        "The least a worker must be paid and for how long: the minimum wage, including for home care, airport, farm and city workers, overtime, Sunday and hazard pay, tips, the four-day week, and child labor."
    },
    {
      id: 1000059,
      name: "Paid leave and time off",
      covers:
        "Paid family and medical leave, sick time, earned time off, meal and rest breaks, and time off for a birth, a death, voting, a court date, organ donation or escaping abuse, including who is covered and protection for people who take it."
    },
    {
      id: 5443,
      name: "Wage theft and paychecks",
      covers:
        "Making sure workers get the pay they earned: penalties and lawsuits over unpaid wages, who is responsible when a contractor doesn't pay, how and when paychecks and pay cards work, and final pay."
    },
    {
      id: 5468,
      name: "Unemployment insurance",
      covers:
        "Unemployment benefits: who qualifies, how much they receive, overpayments, fraud, the online system, the state department that runs it, and employers' costs."
    },
    {
      id: 5228,
      name: "Workplace safety and injured workers",
      covers:
        "Preventing injuries at work, such as from heat, cold, construction, warehouse quotas and violence, and workers' compensation for people who are hurt, made ill or killed on the job."
    },
    {
      id: 1000060,
      name: "Unions and collective bargaining",
      covers:
        "Joining a union, union dues, contract talks, arbitration, strikes and the state board that settles disputes, for private and public employees, including teachers, police and legislative staff."
    },
    {
      id: 5161,
      name: "Hiring, firing and job contracts",
      covers:
        "The terms of getting, keeping and leaving a job: noncompete and nondisclosure agreements, credit and immigration checks, references, personnel records, layoff notices, wrongful firing, and which state's law covers remote workers."
    },
    {
      id: 1000061,
      name: "Discrimination, harassment and bullying at work",
      covers:
        "Protection from unfair treatment at work: discrimination, sexual harassment, bullying, required training and policies, and hiring bias against unemployed people or people who legally use cannabis."
    },
    {
      id: 1000062,
      name: "Independent contractors and app-based work",
      covers:
        "Who counts as an employee and who is an independent contractor, and the pay, benefits and rights of delivery drivers and others who work through an app or a staffing company."
    },
    {
      id: 1000063,
      name: "Prevailing wage on public projects",
      covers:
        "The wage rates the state sets for construction and other work paid for by government, which jobs and projects they apply to, and how they are enforced."
    },
    {
      id: 5385,
      name: "Job training and apprenticeships",
      covers:
        "Programs that prepare people for work: apprenticeships, including on public projects, training funds, English and reading classes for adults, help for people who have trouble keeping a job, and reports on which workers employers need."
    }
  ],
  taxes: [
    {
      id: 5306,
      name: "Property tax rules and bills",
      covers:
        "How property is valued and taxed: limits on yearly increases, exemptions for residents, small businesses or several groups at once, rates for homes and businesses, appeals, late interest, and how towns send and collect the bills."
    },
    {
      id: 5234,
      name: "Tax relief for older and disabled people",
      covers:
        "Lower or delayed taxes because of age or disability: property tax exemptions based on income, deferrals, volunteer work-off programs, the senior circuit breaker credit, taxes on pensions, and credits for hearing aids and similar needs."
    },
    {
      id: 5244,
      name: "Tax relief for veterans and the military",
      covers:
        "Tax breaks for people who serve or served, and their surviving spouses: property tax exemptions for disabled veterans, car taxes, military pay, work-off programs, and meals at veterans' clubs."
    },
    {
      id: 5479,
      name: "Income and estate taxes",
      covers:
        "What people pay on wages, tips, investments and what they leave when they die: rates, personal exemptions, deductions open to anyone, the surtax on high incomes, and gifts made on the tax form."
    },
    {
      id: 5369,
      name: "Tax credits for families and caregivers",
      covers:
        "Tax breaks for raising children or looking after relatives: the child and family credit, the earned income credit, child care costs, adoption, saving for college, school fees, baby supplies, and care for an aging parent."
    },
    {
      id: 5427,
      name: "Car, gas and travel taxes",
      covers:
        "Taxes on vehicles and fuel: the yearly car excise tax, gas and jet fuel taxes, and sales tax on cars, trucks and planes."
    },
    {
      id: 5393,
      name: "Sales, tobacco and alcohol taxes",
      covers:
        "The sales tax rate, what is exempt, how shops collect it, and taxes on particular products and services: nicotine, alcohol, sugary drinks, guns, phones, deliveries and online advertising."
    },
    {
      id: 5389,
      name: "Business taxes",
      covers:
        "What companies pay: corporate income and minimum taxes, taxes on inventory, offshore profits and high executive pay, public tax reports, and credits any kind of business can use, such as for research or hiring."
    },
    {
      id: 1000064,
      name: "Local taxes on meals, hotels and more",
      covers:
        "Taxes and surcharges a city or town may choose to add: restaurant meals, hotel rooms, short-term rentals, tickets, alcohol, empty malls, and the Community Preservation Act."
    },
    {
      id: 5406,
      name: "Taxes and payments from nonprofits and public land",
      covers:
        "What cities and towns receive for land that isn't taxed: payments by the state for land it owns, and taxes on or payments by colleges, hospitals and other nonprofits."
    },
    {
      id: 1000065,
      name: "State tax collection, limits and refunds",
      covers:
        "How the state collects taxes and how much it may keep: interest and settlements, audits, notice of new taxes, the yearly limit that sends money back to taxpayers (Chapter 62F), and the rainy day fund."
    }
  ],
  technology: [
    {
      id: 5349,
      name: "Artificial intelligence",
      covers:
        "Rules for artificial intelligence: telling people when they are dealing with it, bias and safety checks, its use at work and in health care decisions, chatbots, money to develop it, and the energy it uses."
    },
    {
      id: 1000066,
      name: "Social media and children online",
      covers:
        "Protecting young people online: age limits, addictive feeds, advertising to children, how platforms choose what users see, and pay for children who appear in family videos."
    },
    {
      id: 5114,
      name: "Data privacy and cybersecurity",
      covers:
        "Personal information held by companies and government: consent to collect or sell it, location and biometric data, data breaches, ransom attacks, and the security of the state's devices."
    },
    {
      id: 5274,
      name: "Internet, phone and cable service",
      covers:
        "Getting connected and what it costs: broadband, help for low-income households, town-owned internet, net neutrality, cell coverage and antennas, cable contracts, and funding for community television."
    }
  ],
  economy: [
    {
      id: 5461,
      name: "Casinos, sports betting and the lottery",
      covers:
        "Legal gambling: casinos, sports and online betting, card rooms, the lottery and how towns share its money, charity raffles, taxes on winnings, and limits meant to reduce harm."
    },
    {
      id: 5237,
      name: "Horse racing",
      covers:
        "Live and televised horse racing and betting on it: licenses, who oversees it, the fund that supports racing and breeding, and proposals to end it."
    },
    {
      id: 5387,
      name: "Growth in cities, towns and regions",
      covers:
        "State help for the economy of particular places: Gateway Cities, rural areas, ports and polluted sites, and planning for a region's growth."
    },
    {
      id: 1000067,
      name: "New industries and jobs",
      covers:
        "Programs, tax credits and grants to start, attract or keep whole industries and large employers: computer chips, quantum science, video games, science and technology careers, and trade with other countries."
    },
    {
      id: 5199,
      name: "Setting up and owning a company",
      covers:
        "The fees and rules for registering a company, who must be named as its owners, and shareholder meetings."
    }
  ],
  consumers: [
    {
      id: 5171,
      name: "Alcohol sales rules",
      covers:
        "The state's rules for selling and serving alcohol: hours and holidays, happy hour, outdoor drinking, how many licenses a town or a chain may have, wholesalers, delivery, and checks and training for sellers."
    },
    {
      id: 5630,
      name: "Liquor licenses in one city or town",
      covers:
        "Requests by a single city or town to give out more liquor licenses, change the kind it has, or license a named restaurant or store."
    },
    {
      id: 5416,
      name: "Buying and repairing cars",
      covers:
        "Car dealers, auctions, loans, warranties, recalls, subscription features, and the right-to-repair law for cars."
    },
    {
      id: 5194,
      name: "Prices, payment fees and event tickets",
      covers:
        "What shoppers pay and how: price signs and coupons, credit card surcharges, paying in cash, self-checkout, price gouging, and buying or reselling tickets to events."
    },
    {
      id: 5395,
      name: "Sales calls and unfair sales practices",
      covers:
        "Protection from pressure and hidden terms: telemarketing and robocalls, free trials that turn into charges, canceling a gym, and contracts for home repairs or storage units."
    },
    {
      id: 1000068,
      name: "Product safety and right to repair",
      covers:
        "What is sold, what its label must say, and whether owners can get it fixed: cosmetics, gas stoves, nitrous oxide, children's products, wheelchairs, farm equipment and electronics."
    },
    {
      id: 5147,
      name: "Licenses for trades and services",
      covers:
        "Who may work in a licensed job outside health care, and how: electricians, plumbers, builders, hairdressers, massage therapists, funeral directors, veterinarians, accountants and harbor pilots, and rules for every license, such as past convictions."
    },
    {
      id: 5282,
      name: "Real estate agents and property sales",
      covers:
        "Rules for buying and selling any property: agents and their training, appraisers, written agreements, and what sellers must disclose."
    }
  ],
  insurance: [
    {
      id: 5402,
      name: "Treatments health insurance must cover",
      covers:
        "Requirements that health plans pay for a treatment, test, device or kind of care, such as cancer screenings, hearing aids, autism services and prosthetics, and how the state reviews such requirements."
    },
    {
      id: 5146,
      name: "Health plans and premiums",
      covers:
        "What health plans cost and how they are sold and overseen: premiums and rate reviews, deductibles, limited networks of doctors, proof of coverage, notice of changes, insurers' finances, the Health Connector, Medicare supplements, and plans for small businesses."
    },
    {
      id: 5213,
      name: "Prescription drug costs and coverage",
      covers:
        "What patients pay for medicines and which ones their plan covers: copay limits, coupons and rebates, insulin and epinephrine, being switched to another drug, and what drug makers charge."
    },
    {
      id: 1000069,
      name: "Pharmacy benefit managers and drug discounts",
      covers:
        "The companies that run drug benefits for insurers (pharmacy benefit managers), what they pay pharmacies, which pharmacies are in a plan, and the federal drug discount program for hospitals and clinics known as 340B."
    },
    {
      id: 5352,
      name: "Mental health and addiction coverage",
      covers:
        "What health plans must cover for mental health and addiction, for how long, at what cost to the patient, and which kinds of counselors they must pay."
    },
    {
      id: 5283,
      name: "Insurance approvals and denials",
      covers:
        "When a health plan must agree before it pays for care: prior authorization, how fast insurers answer, referrals, denied claims and outside reviews."
    },
    {
      id: 1000070,
      name: "How insurers pay doctors and clinics",
      covers:
        "Contracts and payment rates between health insurers and those who give care: equal pay for different professions, telehealth, community health centers, interpreters, and copays patients leave unpaid."
    },
    {
      id: 1000071,
      name: "Pregnancy and fertility coverage",
      covers:
        "What health plans must cover for pregnancy, birth, infertility, abortion and gynecological care, including doulas, midwives and breast pumps."
    },
    {
      id: 1000072,
      name: "Dental insurance",
      covers:
        "What dental plans cover, how they treat patients and dentists, and how their rates and networks are overseen."
    },
    {
      id: 5187,
      name: "Auto insurance",
      covers:
        "Insurance on cars and other vehicles: rates and surcharges, required coverage, injury claims, damage appraisers, and what insurers pay body shops."
    },
    {
      id: 5372,
      name: "Home, property and flood insurance",
      covers:
        "Insurance on homes and other buildings: rates, cancellations, inspections, claims, floods, heating oil leaks, title insurance, and help making homes safer from storms."
    },
    {
      id: 5457,
      name: "Life, disability and other insurance",
      covers:
        "Life, disability, travel, pet and other kinds of insurance, annuities, and rules that apply to every kind of insurer."
    },
    {
      id: 5448,
      name: "Banks and credit unions",
      covers:
        "How banks and credit unions are chartered, overseen and run, where public money may be deposited, account and card fees, access to branches, and a state-owned bank."
    },
    {
      id: 5125,
      name: "Mortgages, loans and debt collection",
      covers:
        "Borrowing money and what happens when payments are late: home loans, loans against a home's value, the rules for lenders, and debt collection."
    },
    {
      id: 5403,
      name: "Financial fraud and new money services",
      covers:
        "Protecting people's money from scams and check fraud, and rules for newer services such as virtual currency, crypto kiosks and early access to wages."
    },
    {
      id: 1000073,
      name: "Saving and financial education",
      covers:
        "Helping people build savings: retirement accounts through work, matched savings, trust funds for children (baby bonds), and learning to manage money."
    }
  ],
  cannabis: [
    {
      id: 5118,
      name: "Cannabis licenses, sales and taxes",
      covers:
        "Who may grow, sell and deliver cannabis and how: licenses, stores and delivery, agreements with cities and towns, taxes, hemp products, the Cannabis Control Commission, and whether sales stay legal."
    },
    {
      id: 5165,
      name: "Cannabis safety, labels and advertising",
      covers:
        "Protecting the public, above all young people: limits on strength (THC), warning labels, lab testing, billboards and other advertising, and research on how cannabis is used."
    },
    {
      id: 1000074,
      name: "Medical cannabis",
      covers:
        "Who can get medical cannabis, how the program is run, whether health plans may pay for it, and rules for patients, injured workers and first responders who use cannabis legally."
    },
    {
      id: 5292,
      name: "Cannabis equity and workers",
      covers:
        "A fair share of the industry for communities hurt by past drug enforcement: the social equity fund and businesses, ownership limits that protect them, jobs for people with records, and cannabis workers' unions."
    }
  ],
  "small-business": [
    {
      id: 5284,
      name: "Help for small businesses",
      covers:
        "Loans, grants, lower fees and simpler rules for small businesses, including those owned by women, people of color, veterans, immigrants or their own workers; their seats on state boards; and a shop's right to buy its building."
    },
    {
      id: 1000075,
      name: "Downtowns, main streets and neighborhoods",
      covers:
        "Reviving downtowns, old mills and struggling neighborhoods: main street programs, business improvement districts, local development plans, grants to community groups, and the bodies that pay for them."
    }
  ]
}
