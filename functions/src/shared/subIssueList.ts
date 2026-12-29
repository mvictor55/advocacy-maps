import type { IssueName } from "./subIssues"

/**
 * The parts of the 29 issues, by the names readers see. What each one covers
 * is in subIssueCovers.ts, by the same numbers.
 *
 * The names and descriptions are drafts, written with AI, for MAPLE to
 * review. docs/issue-parts.md lists them for a reader, and docs/issue-bills
 * has the bills under each.
 *
 * The number (`id`) is in the part's address and in its followers' records,
 * so never change one or use one again. A new part takes the next of MAPLE's
 * own (OWN_NUMBERS in subIssues.ts). To close a part, delete its entry here and there: its
 * followers are told, by the name they followed it under. The order here is
 * the order readers see.
 */
export type SubIssueEntry = {
  id: number
  name: string
  /** On a group of bills that share a form and no subject, such as those each
   * about one named person: nobody can follow it as a whole, only its bills
   * one by one. */
  apart?: true
}

export const SUB_ISSUE_LIST: Readonly<
  Record<IssueName, readonly SubIssueEntry[]>
> = {
  housing: [
    { id: 5474, name: "Rent, landlords and tenants" },
    { id: 5304, name: "Rental assistance and preventing homelessness" },
    { id: 5419, name: "Emergency shelter" },
    { id: 1000001, name: "Public housing" },
    { id: 5197, name: "Condos and manufactured homes" },
    { id: 5367, name: "Zoning and building more homes" },
    { id: 5240, name: "Affordable housing" },
    { id: 1000076, name: "Local housing funds and property sale fees" },
    { id: 1000002, name: "Buying, owning and keeping a home" }
  ],
  transportation: [
    { id: 5345, name: "Buses, trains and ferries" },
    { id: 5195, name: "Traffic cameras and road safety" },
    { id: 1000003, name: "Impaired, distracted and reckless driving" },
    { id: 5270, name: "Driver's licenses and IDs" },
    { id: 5174, name: "Vehicle registration and inspection" },
    { id: 5400, name: "License plates" },
    { id: 5226, name: "Walking, biking and e-bikes" },
    { id: 1000004, name: "Motorcycles and off-road vehicles" },
    { id: 1000005, name: "Parking and towing" },
    { id: 1000006, name: "Ride-hailing, car sharing and self-driving cars" },
    { id: 5294, name: "Trucks and school buses" },
    { id: 5407, name: "Tolls and transportation funding" },
    { id: 5454, name: "Road work, highways and bridges" },
    { id: 1000007, name: "Naming roads and bridges" },
    { id: 1000008, name: "Drones and airports" }
  ],
  arts: [
    { id: 5295, name: "Libraries" },
    { id: 5430, name: "Arts, culture and tourism" },
    { id: 1000009, name: "History and historic places" }
  ],
  "public-health": [
    { id: 5211, name: "Vaccines" },
    { id: 5268, name: "Abortion and reproductive care" },
    { id: 5111, name: "End-of-life choices and care" },
    { id: 1000010, name: "Pregnancy, newborns and women's health" },
    { id: 5288, name: "Tobacco, vaping and kratom" },
    { id: 5390, name: "Hospitals and clinics" },
    { id: 5236, name: "Health care workers and staffing" },
    { id: 5357, name: "Licenses for health professions" },
    { id: 1000011, name: "Patients' rights and safety" },
    { id: 1000012, name: "Prescription drugs and pharmacies" },
    { id: 5221, name: "Disease prevention and screening" },
    { id: 5239, name: "Ambulances, defibrillators and emergency care" },
    { id: 1000013, name: "Fluoride, lead, mold and indoor air" },
    { id: 1000014, name: "Food safety and labeling" },
    { id: 1000015, name: "Funerals and burial" },
    { id: 1000016, name: "Birth, marriage and death records" }
  ],
  "health-costs": [
    { id: 1000017, name: "Medical bills and debt" },
    { id: 5264, name: "Care that MassHealth covers" },
    { id: 5265, name: "Who qualifies for MassHealth" },
    { id: 5267, name: "What MassHealth pays providers" },
    { id: 5193, name: "Health care costs and hospital finances" },
    { id: 5162, name: "Primary care" },
    { id: 5210, name: "Single-payer and public health plans" }
  ],
  "mental-health": [
    { id: 5466, name: "Mental health services" },
    { id: 5261, name: "Youth mental health" },
    { id: 1000018, name: "Mental health crises and suicide prevention" },
    { id: 1000019, name: "Addiction treatment and recovery homes" },
    { id: 5328, name: "Preventing drug use and overdoses" },
    { id: 5401, name: "Involuntary commitment and patients' rights" },
    { id: 5319, name: "Therapists, social workers and counselors" },
    { id: 1000020, name: "Psychedelics" }
  ],
  "older-adults": [
    { id: 5154, name: "Home care" },
    { id: 5355, name: "Nursing homes" },
    { id: 1000021, name: "Assisted living and retirement communities" },
    { id: 5186, name: "Elder abuse and financial exploitation" },
    { id: 5120, name: "Senior centers, dementia and aging services" }
  ],
  veterans: [
    { id: 5233, name: "Veterans' benefits and local offices" },
    { id: 5444, name: "Payments to disabled veterans and survivors" },
    { id: 5316, name: "Veterans' health care and housing" },
    { id: 5354, name: "National Guard and military families" },
    { id: 1000022, name: "Veterans' jobs, discounts and fair treatment" },
    { id: 5394, name: "Honoring veterans, and who counts" }
  ],
  schools: [
    { id: 5486, name: "Special education" },
    { id: 5335, name: "Child care and preschool" },
    { id: 5189, name: "School funding and busing costs" },
    { id: 5362, name: "What schools teach" },
    { id: 1000023, name: "Testing and graduation" },
    { id: 1000024, name: "Phones, AI and student data" },
    { id: 5299, name: "Student health and school meals" },
    { id: 5220, name: "School safety" },
    { id: 5263, name: "Discipline, bullying and attendance" },
    { id: 5396, name: "Charter schools and school choice" },
    { id: 1000025, name: "Vocational schools and career training" },
    { id: 5429, name: "Teachers and school staff" },
    { id: 5168, name: "School buildings" },
    { id: 1000026, name: "Equal access and integration in schools" },
    { id: 5141, name: "School sports, recess and after-school programs" },
    { id: 5459, name: "School boards, parents and students' voice" }
  ],
  colleges: [
    { id: 5289, name: "College tuition and financial aid" },
    { id: 1000027, name: "Student loans and debt" },
    { id: 5148, name: "Admissions and college credit" },
    { id: 1000028, name: "Campus life, health and safety" },
    { id: 5183, name: "College buildings, staff and finances" }
  ],
  families: [
    { id: 5271, name: "Foster care and child protection" },
    { id: 5353, name: "Cash and food assistance" },
    { id: 5377, name: "Disability rights and accessibility" },
    { id: 5214, name: "Autism and developmental disabilities" },
    { id: 5432, name: "Caregivers and human services workers" },
    { id: 1000029, name: "Services for children and parents" }
  ],
  energy: [
    { id: 5202, name: "Utility bills and help paying them" },
    { id: 5379, name: "Energy-efficient buildings and Mass Save" },
    { id: 5411, name: "Solar power" },
    { id: 5175, name: "Electric vehicles" },
    { id: 5467, name: "Natural gas and heating fuels" },
    { id: 5318, name: "Wind, nuclear and battery storage" },
    { id: 5420, name: "Power lines, utility poles and siting" },
    { id: 5218, name: "Municipal power and electricity suppliers" },
    { id: 5445, name: "Clean energy goals and carbon fees" }
  ],
  environment: [
    { id: 5190, name: "Drinking water" },
    { id: 1000030, name: "Sewers, septic systems and water pollution" },
    { id: 5145, name: "Recycling and trash" },
    { id: 1000077, name: "Bottle deposits, plastics and litter" },
    { id: 5225, name: "Toxic chemicals and pollution" },
    { id: 5442, name: "Pesticides and pollinators" },
    { id: 5344, name: "Climate change and flooding" },
    { id: 1000031, name: "Beaches, wetlands and harbors" },
    { id: 5302, name: "Parks, trails and forests" },
    { id: 5301, name: "Hunting, fishing and wildlife" },
    { id: 1000032, name: "Pets and animal welfare" }
  ],
  farming: [
    { id: 5348, name: "Farms and farmland" },
    { id: 5155, name: "Local food and food banks" },
    { id: 1000033, name: "Commercial fishing and seafood" }
  ],
  elections: [
    { id: 5322, name: "Voter registration, ID and eligibility" },
    { id: 1000034, name: "Mail, early and in-person voting" },
    { id: 1000035, name: "Primaries, parties and candidates" },
    { id: 5426, name: "Campaign finance" },
    { id: 5224, name: "How elections are run and protected" },
    { id: 5451, name: "Ranked choice voting" },
    { id: 5151, name: "Who can vote in local elections" },
    { id: 1000036, name: "Recalling local officials" },
    { id: 1000037, name: "Town and city elections" }
  ],
  courts: [
    { id: 5143, name: "Divorce, custody and child support" },
    { id: 1000038, name: "Domestic violence and crime victims" },
    { id: 5227, name: "Sexual assault and trafficking" },
    { id: 5153, name: "Crimes and penalties" },
    { id: 1000078, name: "Theft, fraud and property damage" },
    { id: 1000039, name: "Drug laws and penalties" },
    { id: 5358, name: "Bail, evidence and criminal trials" },
    { id: 5201, name: "Sentences and criminal records" },
    { id: 5216, name: "Juvenile justice" },
    { id: 5494, name: "Civil rights and hate crimes" },
    { id: 5281, name: "Surveillance, doxing and personal privacy" },
    { id: 5434, name: "Land, deeds and property rights" },
    { id: 1000040, name: "Wills, estates and guardians" },
    { id: 1000041, name: "Lawsuits and liability" },
    { id: 5229, name: "Courts, judges and juries" }
  ],
  "public-safety": [
    { id: 5440, name: "Guns and other weapons" },
    { id: 5378, name: "Police conduct, training and oversight" },
    { id: 1000042, name: "Support for police and first responders" },
    { id: 5471, name: "Immigration enforcement" },
    { id: 5243, name: "Prisons and jails" },
    { id: 1000043, name: "Parole, probation and reentry" },
    { id: 1000044, name: "Solving crimes and finding missing people" },
    { id: 1000045, name: "Sex offender registry" },
    { id: 5205, name: "Fire safety and fire departments" },
    { id: 1000046, name: "Building and equipment safety" }
  ],
  "state-government": [
    { id: 5246, name: "Public records and open meetings" },
    { id: 5456, name: "Ethics, lobbying and audits" },
    { id: 1000047, name: "The Legislature" },
    { id: 5307, name: "State agencies and regulations" },
    { id: 5441, name: "State boards and commissions" },
    { id: 1000048, name: "State budget, borrowing and grants" },
    { id: 5286, name: "Government purchasing" },
    { id: 5176, name: "Public construction" },
    { id: 5128, name: "State land and property" },
    { id: 5208, name: "Holidays and awareness days" },
    { id: 1000049, name: "State symbols and memorials" },
    { id: 5469, name: "Messages to Congress and the U.S. Constitution" }
  ],
  "local-government": [
    { id: 5291, name: "Zoning, permits and development" },
    { id: 1000050, name: "Town land and buildings" },
    { id: 5238, name: "Local budgets, borrowing and state aid" },
    { id: 1000051, name: "Legal notices and local newspapers" },
    { id: 1000052, name: "Town meetings and local boards" },
    { id: 1000053, name: "Local rules and fines" },
    { id: 5152, name: "How one town is run", apart: true }
  ],
  "public-employees": [
    { id: 5376, name: "Pension amounts and cost-of-living raises" },
    { id: 5404, name: "Early retirement: public safety and courts" },
    { id: 1000054, name: "Early retirement: other public jobs" },
    { id: 5364, name: "Retirement credit for past service" },
    { id: 5192, name: "Disability and line-of-duty benefits" },
    { id: 5206, name: "Health insurance for public employees" },
    { id: 5285, name: "Pension fund investments and funding" },
    { id: 5248, name: "How pension systems are run" },
    { id: 1000055, name: "Working after retirement" },
    { id: 5371, name: "Civil service and age limits" },
    { id: 1000056, name: "Pay and leave for public employees" },
    { id: 5163, name: "Bills about one employee or department", apart: true }
  ],
  emergencies: [
    { id: 5383, name: "Emergency and disaster preparedness" },
    { id: 1000057, name: "911 and emergency response" }
  ],
  jobs: [
    { id: 1000058, name: "Minimum wage, overtime and hours" },
    { id: 1000059, name: "Paid leave and time off" },
    { id: 5443, name: "Wage theft and paychecks" },
    { id: 5468, name: "Unemployment insurance" },
    { id: 5228, name: "Workplace safety and injured workers" },
    { id: 1000060, name: "Unions and collective bargaining" },
    { id: 5161, name: "Hiring, firing and job contracts" },
    { id: 1000061, name: "Discrimination, harassment and bullying at work" },
    { id: 1000062, name: "Independent contractors and app-based work" },
    { id: 1000063, name: "Prevailing wage on public projects" },
    { id: 5385, name: "Job training and apprenticeships" }
  ],
  taxes: [
    { id: 5306, name: "Property tax rules and bills" },
    { id: 5234, name: "Tax relief for older and disabled people" },
    { id: 5244, name: "Tax relief for veterans and the military" },
    { id: 5479, name: "Income and estate taxes" },
    { id: 5369, name: "Tax credits for families and caregivers" },
    { id: 5427, name: "Car, gas and travel taxes" },
    { id: 5393, name: "Sales, tobacco and alcohol taxes" },
    { id: 5389, name: "Business taxes" },
    { id: 1000064, name: "Local taxes on meals, hotels and more" },
    { id: 5406, name: "Taxes and payments from nonprofits and public land" },
    { id: 1000065, name: "State tax collection, limits and refunds" }
  ],
  technology: [
    { id: 5349, name: "Artificial intelligence" },
    { id: 1000066, name: "Social media and children online" },
    { id: 5114, name: "Data privacy and cybersecurity" },
    { id: 5274, name: "Internet, phone and cable service" }
  ],
  economy: [
    { id: 5461, name: "Casinos, sports betting and the lottery" },
    { id: 5237, name: "Horse racing" },
    { id: 5387, name: "Growth in cities, towns and regions" },
    { id: 1000067, name: "New industries and jobs" },
    { id: 5199, name: "Setting up and owning a company" }
  ],
  consumers: [
    { id: 5171, name: "Alcohol sales rules" },
    { id: 5630, name: "Liquor licenses in one city or town" },
    { id: 5416, name: "Buying and repairing cars" },
    { id: 5194, name: "Prices, payment fees and event tickets" },
    { id: 5395, name: "Sales calls and unfair sales practices" },
    { id: 1000068, name: "Product safety and right to repair" },
    { id: 5147, name: "Licenses for trades and services" },
    { id: 5282, name: "Real estate agents and property sales" }
  ],
  insurance: [
    { id: 5402, name: "Treatments health insurance must cover" },
    { id: 5146, name: "Health plans and premiums" },
    { id: 5213, name: "Prescription drug costs and coverage" },
    { id: 1000069, name: "Pharmacy benefit managers and drug discounts" },
    { id: 5352, name: "Mental health and addiction coverage" },
    { id: 5283, name: "Insurance approvals and denials" },
    { id: 1000070, name: "How insurers pay doctors and clinics" },
    { id: 1000071, name: "Pregnancy and fertility coverage" },
    { id: 1000072, name: "Dental insurance" },
    { id: 5187, name: "Auto insurance" },
    { id: 5372, name: "Home, property and flood insurance" },
    { id: 5457, name: "Life, disability and other insurance" },
    { id: 5448, name: "Banks and credit unions" },
    { id: 5125, name: "Mortgages, loans and debt collection" },
    { id: 5403, name: "Financial fraud and new money services" },
    { id: 1000073, name: "Saving and financial education" }
  ],
  cannabis: [
    { id: 5118, name: "Cannabis licenses, sales and taxes" },
    { id: 5165, name: "Cannabis safety, labels and advertising" },
    { id: 1000074, name: "Medical cannabis" },
    { id: 5292, name: "Cannabis equity and workers" }
  ],
  "small-business": [
    { id: 5284, name: "Help for small businesses" },
    { id: 1000075, name: "Downtowns, main streets and neighborhoods" }
  ]
}
