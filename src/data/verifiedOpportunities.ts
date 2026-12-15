import { opportunityDescriptions } from './opportunityDescriptions';
import { educationLevels, Opportunity } from '../lib/opportunities';

// Curated source snapshot, not a live availability API. Facts checked 2026-12-09.
// Unknown dates/costs stay unknown. Official rules take precedence over social posts.
const entry = (value: Partial<Opportunity> & Pick<Opportunity, 'id' | 'title' | 'organizer' | 'category' | 'description' | 'eligibility' | 'officialUrl' | 'nextStep'>): Opportunity => ({
  country: '', city: '', scope: 'global', mode: 'online', cost: 'unknown', costDetails: 'Confirm costs with the organizer.', majors: [], levels: [],
  deadline: null, startsAt: null, endsAt: null, isDemo: false, source: 'Official organizer', sourceId: value.id, status: 'published',
  kind: 'program', availability: 'check-intake', checkedAt: '2026-12-09', sources: value.officialUrl ? [value.officialUrl] : [], ...value, ...opportunityDescriptions[value.id],
});
export const verifiedOpportunities: Opportunity[] = [
  entry({
  "id": "sunnyhacks-jan-2027",
  "title": "SunnyHacks January 2027",
  "organizer": "SunnyHacks",
  "category": "Hackathons",
  "officialUrl": "https://sunnyhacks-jan-2027.devpost.com/",
  "description": "Build something that helps people follow through on a fresh start.",
  "eligibility": "Students ages 13+, teams of 1-4. Guardian permission for under-18s. Devpost country exceptions apply.",
  "nextStep": "Join on Devpost and read the rules.",
  "availability": "open",
  "deadline": "2027-01-31T23:45:00-08:00",
  "startsAt": "2027-01-25T09:00:00-08:00",
  "cost": "free",
  "costDetails": "Free entry; prizes are non-cash.",
  "levels": [
    "Grade 8 or below",
    "Grade 9",
    "Grade 10",
    "Grade 11",
    "Grade 12",
    "University"
  ],
  "majors": [
    "Computer Science",
    "Design",
    "Business"
  ],
  "commitment": "One week, online.",
  "sources": [
    "https://sunnyhacks-jan-2027.devpost.com/",
    "https://sunnyhacks-jan-2027.devpost.com/rules"
  ]
}),
  entry({
  "id": "checkpoint-games-2027",
  "title": "Checkpoint 1: Games for Good",
  "organizer": "Checkpoint",
  "category": "Hackathons",
  "officialUrl": "https://checkpoint-1.devpost.com/",
  "description": "Make a game that teaches, includes, or helps someone.",
  "eligibility": "Students ages 13-18, teams of 1-4. Beginners welcome. Devpost country exceptions apply.",
  "nextStep": "Register on Devpost and join the discussion board.",
  "availability": "open",
  "startsAt": "2027-01-08T19:00:00+07:00",
  "deadline": "2027-01-10T19:00:00+07:00",
  "cost": "free",
  "costDetails": "Free entry. Prize values include non-cash items.",
  "levels": [
    "Grade 8 or below",
    "Grade 9",
    "Grade 10",
    "Grade 11",
    "Grade 12"
  ],
  "majors": [
    "Computer Science",
    "Design",
    "Social Sciences"
  ],
  "commitment": "48 hours online."
}),
  entry({
  "id": "forgehacks-dec-2026",
  "title": "ForgeHacks December 2026",
  "organizer": "ForgeHacks",
  "category": "Hackathons",
  "officialUrl": "https://forgehacks-december-2026.devpost.com/",
  "description": "Build useful AI for education, security, social good, or your own idea.",
  "eligibility": "Students ages 13+, teams of 1-4; under-18s need guardian permission. Devpost exceptions apply.",
  "nextStep": "Register by the December 19 kickoff.",
  "availability": "open",
  "deadline": "2026-12-19",
  "deadlineLabel": "Register by",
  "startsAt": "2026-12-20T12:00:00-05:00",
  "endsAt": "2026-12-27T12:00:00-05:00",
  "cost": "free",
  "costDetails": "Free entry; perks depend on availability.",
  "levels": [
    "Grade 8 or below",
    "Grade 9",
    "Grade 10",
    "Grade 11",
    "Grade 12",
    "University"
  ],
  "majors": [
    "Computer Science",
    "Medicine",
    "Environmental Science"
  ],
  "commitment": "One build week; kickoff December 19 at noon Eastern.",
  "socialUrl": "https://www.instagram.com/forge.hacks",
  "verificationNote": "Registration is advertised through December 19; project submission closes December 27 at noon Eastern."
}),
  entry({
  "id": "hackstead-winter-2026",
  "title": "Hackstead: Winterfest",
  "organizer": "Hackstead",
  "category": "Hackathons",
  "officialUrl": "https://hackstead.devpost.com/",
  "description": "Create an app or website for winter emergency preparedness.",
  "eligibility": "Students ages 13-18. Rules permit 1-4 people, but the overview says team required; confirm solo entry.",
  "nextStep": "Read the full rules and confirm team setup.",
  "availability": "open",
  "deadline": "2026-12-20T16:00:00-06:00",
  "costDetails": "No entry charge stated; confirm any tool costs.",
  "levels": [
    "Grade 8 or below",
    "Grade 9",
    "Grade 10",
    "Grade 11",
    "Grade 12"
  ],
  "majors": [
    "Computer Science",
    "Design",
    "Environmental Science"
  ],
  "commitment": "Already underway; closes December 20.",
  "sources": [
    "https://hackstead.devpost.com/",
    "https://hackstead.devpost.com/rules"
  ]
}),
  entry({
  "id": "cloud9-jetbrains-2026",
  "title": "Cloud9 x JetBrains: Sky’s the Limit",
  "organizer": "Cloud9 & JetBrains",
  "category": "Hackathons",
  "officialUrl": "https://cloud9.devpost.com/",
  "description": "Build esports coaching software or an event mini-game.",
  "eligibility": "Legal age of majority required. Exclusions include Brazil, Russia, Cuba, Iran, North Korea, Crimea, and Quebec; full rules apply.",
  "nextStep": "Join and check the official rules.",
  "availability": "open",
  "deadline": "2027-01-12T11:00:00-08:00",
  "cost": "free",
  "costDetails": "No entry payment required. Check trial limits and hosting costs.",
  "levels": [
    "University",
    "Other / gap year"
  ],
  "majors": [
    "Computer Science",
    "Design"
  ],
  "excludedCountries": [
    "Brazil",
    "Russia",
    "Cuba",
    "Iran",
    "North Korea"
  ],
  "commitment": "Self-directed through January 12.",
  "sources": [
    "https://cloud9.devpost.com/",
    "https://cloud9.devpost.com/rules"
  ]
}),
  entry({
  "id": "twilio-voice-2027",
  "title": "Twilio Voice AI Hackathon",
  "organizer": "Twilio",
  "category": "Hackathons",
  "officialUrl": "https://twilio.devpost.com/",
  "description": "Build an AI assistant or character that handles a real phone call.",
  "eligibility": "Legal age of majority required. Exclusions include Brazil, Russia, Cuba, Iran, North Korea, Crimea, and Quebec; full rules apply.",
  "nextStep": "Read the rules and join on Devpost.",
  "availability": "open",
  "deadline": "2027-01-25T17:00:00-08:00",
  "cost": "varies",
  "costDetails": "No entry purchase required; phone, API, and hosting usage may cost money.",
  "levels": [
    "University",
    "Other / gap year"
  ],
  "majors": [
    "Computer Science",
    "Engineering",
    "Design"
  ],
  "excludedCountries": [
    "Brazil",
    "Russia",
    "Cuba",
    "Iran",
    "North Korea"
  ],
  "commitment": "Build and test through January 25.",
  "sources": [
    "https://twilio.devpost.com/",
    "https://twilio.devpost.com/rules"
  ]
}),
  entry({
  "id": "blue-ocean-2027",
  "title": "Blue Ocean Student Entrepreneur Competition 2027",
  "organizer": "Blue Ocean Competition",
  "category": "Competitions",
  "officialUrl": "https://blueoceancompetition.org/compete/",
  "description": "Pitch a business idea that solves an overlooked problem.",
  "eligibility": "High-school or equivalent pre-university students worldwide; homeschooled ages 14-18 also eligible. Teams of 1-5.",
  "nextStep": "Register every team member.",
  "availability": "open",
  "deadline": "2027-02-21",
  "deadlineTimezone": "local",
  "costDetails": "Check the registration form for any charges.",
  "levels": [
    "Grade 8 or below",
    "Grade 9",
    "Grade 10",
    "Grade 11",
    "Grade 12"
  ],
  "majors": [
    "Business",
    "Design",
    "Social Sciences"
  ],
  "commitment": "Prepare at your own pace before February 21."
}),
  entry({
  "id": "sony-youth-2027",
  "title": "Sony World Photography Awards: Youth 2027",
  "organizer": "World Photography Organisation",
  "category": "Competitions",
  "officialUrl": "https://www.worldphoto.org/sony-world-photography-awards/youth",
  "description": "Enter up to three original photographs.",
  "eligibility": "Photographers aged 19 and under; review consent and image eligibility rules.",
  "nextStep": "Create an account on the official competition site.",
  "availability": "open",
  "deadline": "2027-01-05T16:00:00Z",
  "cost": "free",
  "costDetails": "Free entry.",
  "majors": [
    "Design",
    "Social Sciences"
  ],
  "commitment": "Self-directed photography and submission."
}),
  entry({
  "id": "world-eight-billion-2027",
  "title": "World of 8 Billion Student Video Contest 2027",
  "organizer": "Population Education",
  "category": "Competitions",
  "officialUrl": "https://www.worldof8billion.org/video-contest/",
  "description": "Explain a sustainable solution in a one-minute film.",
  "eligibility": "Grades 6-12 or equivalent internationally; follow video and release-form requirements.",
  "nextStep": "Read the rules and judging rubric.",
  "availability": "open",
  "deadline": "2027-03-03T23:59:00-05:00",
  "costDetails": "No fee stated on the overview; review the submission form.",
  "levels": [
    "Grade 8 or below",
    "Grade 9",
    "Grade 10",
    "Grade 11",
    "Grade 12"
  ],
  "majors": [
    "Environmental Science",
    "Design",
    "Social Sciences"
  ],
  "commitment": "Research, script, and make a one-minute film.",
  "sources": [
    "https://www.worldof8billion.org/video-contest/",
    "https://www.worldof8billion.org/video-contest/rules-and-guidelines/"
  ]
}),
  entry({
  "id": "ghana-phenopulse",
  "title": "GhanaPhenoPulse: classify forest canopies",
  "organizer": "University of Energy and Natural Resources / Zooniverse",
  "category": "Research",
  "officialUrl": "https://www.zooniverse.org/projects/bofosubamfo/ghanaphenopulse",
  "description": "Identify leaves, flowers, and fruit in forest photographs.",
  "eligibility": "Remote citizen science; follow the tutorial and platform account terms. No research degree required.",
  "nextStep": "Open the project and select Get Started.",
  "availability": "ongoing",
  "kind": "activity",
  "cost": "free",
  "costDetails": "Free participation.",
  "majors": [
    "Biology",
    "Environmental Science"
  ],
  "commitment": "Flexible sessions.",
  "verificationNote": "Image availability changes; no closing date published."
}),
  entry({
  "id": "savanna-spy-sound",
  "title": "Savanna Spy: Sound",
  "organizer": "The Prairie Project / Zooniverse",
  "category": "Research",
  "officialUrl": "https://www.zooniverse.org/projects/creisdorf/savanna-spy-sound",
  "description": "Check AI identifications of recorded bird sounds.",
  "eligibility": "Remote citizen science; follow the tutorial and platform terms.",
  "nextStep": "Open the classification workflow.",
  "availability": "ongoing",
  "kind": "activity",
  "cost": "free",
  "costDetails": "Free participation.",
  "majors": [
    "Biology",
    "Environmental Science",
    "Computer Science"
  ],
  "commitment": "Short sessions at your own pace.",
  "verificationNote": "Workflow availability can change; no closing date published."
}),
  entry({
  "id": "twb-language-volunteer",
  "title": "TWB humanitarian translation volunteering",
  "organizer": "Translators without Borders / CLEAR Global",
  "category": "Volunteering",
  "officialUrl": "https://translatorswithoutborders.org/join-the-twb-community/",
  "description": "Translate, revise, subtitle, or record humanitarian material.",
  "eligibility": "Age 18+. Fluent in a language besides your native language; internet and basic computer skills. Formal qualifications not required.",
  "nextStep": "Join through the official community page.",
  "availability": "ongoing",
  "cost": "free",
  "costDetails": "Unpaid volunteering.",
  "levels": [
    "University",
    "Other / gap year"
  ],
  "majors": [
    "Social Sciences"
  ],
  "commitment": "Task-based; choose suitable commitments."
}),
  entry({
  "id": "harvard-cs50x",
  "title": "Harvard CS50x: Introduction to Computer Science",
  "organizer": "Harvard University",
  "category": "Courses",
  "officialUrl": "https://cs50.harvard.edu/x/",
  "description": "Learn programming through problem sets and a final project.",
  "eligibility": "OpenCourseWare welcomes learners outside Harvard, with or without programming experience. Submission platform terms apply.",
  "nextStep": "Start with Week 0.",
  "availability": "ongoing",
  "cost": "free",
  "costDetails": "Free OpenCourseWare; verified certificates and credit are separate paid options.",
  "majors": [
    "Computer Science",
    "Engineering"
  ],
  "commitment": "Eleven weeks of material, self-paced."
}),
  entry({
  "id": "yale-wellbeing",
  "title": "Yale: The Science of Well-Being",
  "organizer": "Yale University",
  "category": "Courses",
  "officialUrl": "https://online.yale.edu/courses/science-well-being",
  "description": "Explore psychology research and practise better habits.",
  "eligibility": "Open online learning; follow platform account terms. No Yale enrollment required.",
  "nextStep": "Use Yale’s page to choose free access or videos.",
  "availability": "ongoing",
  "cost": "free",
  "costDetails": "Free course or video access; optional certificates cost extra.",
  "majors": [
    "Social Sciences",
    "Medicine"
  ],
  "commitment": "About 10 hours across six weeks, according to Yale."
}),
  entry({
  "id": "mit-architecture-design",
  "title": "MIT: Introduction to Architecture & Environmental Design",
  "organizer": "MIT OpenCourseWare",
  "category": "Courses",
  "officialUrl": "https://ocw.mit.edu/courses/4-111-introduction-to-architecture-environmental-design-spring-2014/",
  "description": "Explore architectural design through studio exercises.",
  "eligibility": "Open materials, originally an undergraduate course. You may need your own model-making supplies.",
  "nextStep": "Open Assignments and choose an exercise.",
  "availability": "ongoing",
  "cost": "free",
  "costDetails": "Free materials; physical supplies are your responsibility.",
  "majors": [
    "Design",
    "Engineering",
    "Environmental Science"
  ],
  "commitment": "Self-paced archived course."
}),
  entry({
  "id": "openlearn-fiction",
  "title": "Start Writing Fiction",
  "organizer": "The Open University / OpenLearn",
  "category": "Courses",
  "officialUrl": "https://www.open.edu/openlearn/history-the-arts/creative-writing/start-writing-fiction/content-section-0",
  "description": "Practise turning observations into fiction.",
  "eligibility": "Open online learning; no university enrollment required. Account terms apply if saving progress.",
  "nextStep": "Start with the introduction.",
  "availability": "ongoing",
  "cost": "free",
  "costDetails": "Free OpenLearn course.",
  "majors": [
    "Design",
    "Social Sciences"
  ],
  "commitment": "Self-paced study."
}),

  entry({
  "id": "kz-infomatrix-2027",
  "title": "Infomatrix Asia 2027",
  "organizer": "Bilim Innovation Fund & CPFED",
  "category": "Competitions",
  "officialUrl": "https://infomatrix.asia/",
  "description": "Build a technology, science, or creative project and compete in Astana.",
  "eligibility": "Kazakhstan school students in grades 7-12. Usually 1-3 students and a supervisor; category rules may differ.",
  "nextStep": "Ask a supervisor to register your team.",
  "country": "Kazakhstan",
  "scope": "local",
  "availability": "open",
  "mode": "mixed",
  "city": "Astana",
  "deadline": "2027-01-31T23:59:00+05:00",
  "startsAt": "2027-03-25",
  "endsAt": "2027-03-27",
  "majors": [
    "Computer Science",
    "Engineering",
    "Design"
  ],
  "costDetails": "Confirm category fees and final-round travel costs with the organizer.",
  "commitment": "Online qualification; March 25-27 final."
}),
  entry({
  "id": "kz-nu-olympiad-2027",
  "title": "NU International Olympiad 2027",
  "organizer": "Nazarbayev University",
  "category": "Competitions",
  "officialUrl": "https://io.nu.edu.kz/",
  "description": "Compete in AI & Critical Thinking or Global Challenges.",
  "eligibility": "Grades 10-12, college students, and school graduates taking a gap year. Tasks are in English.",
  "nextStep": "Register on the NU website by February 10.",
  "country": "Kazakhstan",
  "scope": "local",
  "availability": "open",
  "mode": "mixed",
  "city": "Astana",
  "deadline": "2027-02-10",
  "cost": "paid",
  "costDetails": "KZT 5,000 registration fee. Confirm travel arrangements if selected.",
  "majors": [
    "Computer Science",
    "Social Sciences",
    "Environmental Science"
  ],
  "levels": [
    "Grade 10",
    "Grade 11",
    "Grade 12",
    "Other / gap year"
  ],
  "commitment": "Online in February; campus final March 27-28."
}),
  entry({
  "id": "kz-economics-2027",
  "title": "Kazakhstan Economics Olympiad 2027",
  "organizer": "Narxoz University",
  "category": "Competitions",
  "officialUrl": "https://econolympiad.kz/",
  "description": "Test economic reasoning through school, regional, and national rounds.",
  "eligibility": "Grades 8-12 in Kazakhstan general-education schools. Register through a school coordinator.",
  "nextStep": "Ask a teacher to register your school by February 7.",
  "country": "Kazakhstan",
  "scope": "local",
  "availability": "open",
  "mode": "mixed",
  "deadline": "2027-02-07",
  "cost": "free",
  "costDetails": "Free participation. Confirm travel arrangements for later rounds.",
  "majors": [
    "Business",
    "Social Sciences"
  ],
  "sources": [
    "https://econolympiad.kz/",
    "https://econolympiad.kz/regulations/"
  ],
  "commitment": "School round February 18; later rounds require qualification."
}),
  entry({
  "id": "kz-teeneagle-dec-2026",
  "title": "TeenEagle Kazakhstan local round",
  "organizer": "myOlympiad Kazakhstan",
  "category": "Competitions",
  "officialUrl": "https://myolympiad.kz/olympiad/road-to-malaysia-teeneagle/",
  "description": "Take the December online mathematics or English round.",
  "eligibility": "Grades 1-12. A computer with a camera is required for proctoring.",
  "nextStep": "Create a student account through the event page.",
  "country": "Kazakhstan",
  "scope": "local",
  "availability": "open",
  "mode": "online",
  "startsAt": "2026-12-26",
  "endsAt": "2026-12-27",
  "cost": "paid",
  "costDetails": "Published fee: KZT 9,900. Confirm per-subject charges and separate final costs.",
  "majors": [
    "Social Sciences",
    "Engineering"
  ],
  "commitment": "Mathematics December 26; English December 27.",
  "verificationNote": "No registration cutoff is published. Confirm availability before paying."
}),
  entry({
  "id": "kz-unicep-feb-2027",
  "title": "UniCEP Kazakhstan local round: February 2027",
  "organizer": "myOlympiad Kazakhstan",
  "category": "Competitions",
  "officialUrl": "https://myolympiad.kz/olympiad/road-to-malaysia-unicep/",
  "description": "Choose English, mathematics, science, or art in an online qualifying round.",
  "eligibility": "Grades 1-12. A computer with a camera is required for proctoring.",
  "nextStep": "Create a student account from the event page.",
  "country": "Kazakhstan",
  "scope": "local",
  "availability": "open",
  "mode": "online",
  "startsAt": "2027-02-13",
  "endsAt": "2027-02-21",
  "cost": "paid",
  "costDetails": "Published fee: KZT 9,900. Check per-subject charges; final travel is separate.",
  "majors": [
    "Design",
    "Biology",
    "Engineering",
    "Social Sciences"
  ],
  "commitment": "Subject rounds February 13, 14, 20, and 21.",
  "verificationNote": "No registration closing date is published on the event page."
}),
  entry({
  "id": "kz-gamepreneurs-dec-2026",
  "title": "GamePreneurs Demo Day: play the finalists",
  "organizer": "Astana Hub",
  "category": "Workshops",
  "officialUrl": "https://t.me/astana_hub/7554",
  "description": "Meet local game teams, watch their pitches, and try their games.",
  "eligibility": "For people interested in game development or video games. Minimum age is not published.",
  "nextStep": "Open the organizer post and follow its registration form.",
  "country": "Kazakhstan",
  "scope": "local",
  "availability": "open",
  "mode": "in-person",
  "city": "Astana",
  "startsAt": "2026-12-17T16:00:00+05:00",
  "endsAt": "2026-12-17T16:00:00+05:00",
  "costDetails": "No entry price is stated; confirm when registering.",
  "majors": [
    "Computer Science",
    "Design",
    "Business"
  ],
  "socialUrl": "https://t.me/astana_hub/7554",
  "sources": [
    "https://t.me/astana_hub/7554",
    "https://form.astanahub.com/form/view/248134"
  ],
  "commitment": "December 17, 16:00 Astana time; duration not published.",
  "verificationNote": "Hidden at event start because no closing time or late-entry policy is published."
}),
  entry({
  "id": "cosmo-hacks-2026",
  "title": "Cosmo Hacks 2026",
  "organizer": "Cosmo Hacks",
  "category": "Hackathons",
  "officialUrl": "https://www.cosmohacks.com/",
  "description": "Build an app, game, or tool for student and community life.",
  "eligibility": "School students ages 13-18 and college students worldwide, in separate divisions. Teams of up to four in the same division.",
  "nextStep": "Register through the official Devpost link.",
  "country": "",
  "scope": "global",
  "availability": "open",
  "mode": "online",
  "startsAt": "2026-12-19T10:00:00-06:00",
  "deadline": "2027-01-18T16:00:00-06:00",
  "cost": "free",
  "costDetails": "Free participation.",
  "majors": [
    "Computer Science",
    "Design"
  ],
  "commitment": "December 19 to January 18; work at your own pace.",
  "verificationNote": "Uses the updated organizer schedule, not older December 18-21 listings."
}),

  entry({ id: 'global-appathon-2027', title: 'Global Appathon 2027', organizer: 'MIT App Inventor & appinventor.org', category: 'Hackathons', availability: 'open',
    description: 'Build a mobile app that addresses a UN Sustainable Development Goal, solo or with a team.',
    eligibility: 'Worldwide. Teams of 1–5. Junior: under 13; Youth: 13–18 or grades 7–12; Adult: 19+. Age measured April 2, 2027; oldest member determines division.',
    cost: 'free', costDetails: 'Free entry.', majors: ['Computer Science', 'Design', 'Environmental Science', 'Business'], levels: [...educationLevels],
    startsAt: '2026-12-02', deadline: '2027-04-02T23:59:00-12:00', deadlineLabel: 'Project submission', commitment: 'Build at your own pace before April 2, 2027, 23:59 AoE.',
    officialUrl: 'https://globalappathon.org/registration-submission/', sources: ['https://globalappathon.org/', 'https://globalappathon.org/registration-submission/'],
    nextStep: 'Register on the official submission portal, select your division, and read the required submission materials.' }),
  entry({ id: 'mlh-open-source-dec-2026', title: 'Global Hack Week: Open Source — December 2026', organizer: 'Major League Hacking', category: 'Hackathons', availability: 'open',
    description: 'Join live online sessions and practical open-source challenges during December 4–10.',
    eligibility: 'Open worldwide to beginners and experienced participants. Follow MLH participation and community rules.',
    cost: 'free', costDetails: 'Free online participation.', majors: ['Computer Science', 'Engineering'], levels: [...educationLevels],
    startsAt: '2026-12-04', endsAt: '2026-12-10', commitment: 'December 4–10, 2026; choose sessions from the published schedule.',
    officialUrl: 'https://ghw.mlh.com/events/open-source-copy', sources: ['https://ghw.mlh.com/events/open-source-copy', 'https://ghw.mlh.com/'],
    verificationNote: 'Already in progress. Check the event schedule for remaining sessions. No separate registration closing time is published.',
    nextStep: 'Use the event registration link, then join the MLH community and choose a remaining session.' }),
  entry({ id: 'hackclub-explorables', title: 'Hack Club Explorables Challenge', organizer: 'Hack Club', category: 'Competitions', availability: 'open',
    description: 'Create a playable website that teaches an idea through interaction, then publish it for other teens to explore.',
    eligibility: 'Ages 13–18 worldwide. Solo or teams of up to 3. The San Francisco hackathon invitation is limited to US participants.',
    cost: 'free', costDetails: 'Free participation. International prize shipments may incur customs fees.', majors: ['Computer Science', 'Design'], levels: ['Grade 8 or below', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'],
    commitment: 'Self-directed project; approximately 10 minutes of interactive content per team member.',
    officialUrl: 'https://explorables.hackclub.com/', nextStep: 'Register through the teen sign-up, read the project rules, and choose an idea to explain interactively.' }),
  entry({ id: 'stanford-aimi-2027', title: 'Stanford AIMI Summer Research Internship 2027', organizer: 'Stanford Center for AI in Medicine & Imaging', category: 'Research', availability: 'open',
    description: 'A selective two-week online program combining health-AI instruction with a mentored team research project.',
    eligibility: 'US and international students entering grades 9–12 in fall 2027, older than 14 at the start. Strong independent programming skills and mathematics required.',
    cost: 'paid', costDetails: 'USD 3,000 tuition. Need-based aid is available only to eligible US residents; aid applications close January 15, 2027, 11:59 PM PT.',
    majors: ['Computer Science', 'Medicine', 'Biology'], levels: ['Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'],
    deadline: '2027-02-01T23:59:00-08:00', commitment: 'June 14–25 OR July 12–23, 2027. Weekdays 9 am–1 pm PDT, plus independent project work.',
    officialUrl: 'https://aimi.stanford.edu/education/summer-research-internship', nextStep: 'Prepare the application and arrange a recommendation, due February 8. Apply through the program page.' }),
  entry({ id: 'nasa-ostem-summer-2027', title: 'NASA OSTEM summer internships 2027', organizer: 'NASA', category: 'Internships', country: 'United States', scope: 'local', mode: 'mixed', availability: 'open',
    description: 'Work with NASA mentors on a project during the summer session.', eligibility: 'US citizen; 18+ by session start; minimum 3.0 GPA. Enrollment rules apply; graduating Grade 12 students may apply for the summer after graduation.',
    majors: ['Engineering', 'Computer Science', 'Biology', 'Business'], levels: ['Grade 12', 'University'], cost: 'funded', costDetails: 'Stipend depends on academic level and session duration. Review housing and travel needs.',
    deadline: '2027-03-01T23:59:00-05:00', commitment: '10-week summer session.', officialUrl: 'https://www.nasa.gov/learning-resources/internship-programs/',
    nextStep: 'Check eligibility, create a NASA STEM Gateway profile, and compare summer projects.' }),
  entry({ id: 'forage-robotics', title: 'Robotics & controls simulation', organizer: 'Johnson & Johnson · Forage', category: 'Workshops', kind: 'activity', availability: 'ongoing',
    description: 'Practice engineering work in a guided virtual job simulation. This is not an internship.', eligibility: 'Open-access learning; follow platform account terms. Intermediate difficulty.',
    cost: 'free', costDetails: 'Free, self-paced simulation.', majors: ['Engineering', 'Computer Science'], commitment: 'About 3–4 hours.',
    officialUrl: 'https://www.theforage.com/simulations/johnson-and-johnson/robotics-controls-aozc', nextStep: 'Review the task outline and start the first simulation module.' }),
  entry({ id: 'forage-banking', title: 'Investment banking simulation', organizer: 'Bank of America · Forage', category: 'Workshops', kind: 'activity', availability: 'ongoing',
    description: 'Try finance tasks in a virtual work simulation. No employment or internship is awarded.', eligibility: 'Open-access learning; follow platform account terms. Advanced difficulty.',
    cost: 'free', costDetails: 'Free, self-paced simulation.', majors: ['Business'], commitment: 'About 4–5 hours.',
    officialUrl: 'https://www.theforage.com/simulations/bank-of-america/investment-banking-bwp7', nextStep: 'Read the task outline and check whether the difficulty suits your experience.' }),
  entry({ id: 'forage-security', title: 'Cybersecurity consulting simulation', organizer: 'PwC US · Forage', category: 'Workshops', kind: 'activity', availability: 'ongoing',
    description: 'Explore cybersecurity consulting through a guided job simulation, not an employment placement.', eligibility: 'Open-access learning; follow platform account terms. Intermediate difficulty.',
    cost: 'free', costDetails: 'Free, self-paced simulation.', majors: ['Computer Science', 'Business'], commitment: 'About 4–5 hours.',
    officialUrl: 'https://www.theforage.com/simulations/pwc-us/cybersecurity-consulting-sr1m', nextStep: 'Open the simulation and review its first task and supporting resources.' }),
  entry({ id: 'technovation-2027', title: 'Technovation Challenge 2027', organizer: 'Technovation', category: 'Competitions',
    description: 'Build a digital solution to a community problem, then submit your project and pitch.',
    eligibility: 'Ages 8–18 on August 1, 2027. Teams of 1–5; Girls and Co-ed tracks. Under-16s need parental approval. Read the 2027 track rules.',
    cost: 'free', costDetails: 'Participation is free.', majors: ['Computer Science', 'Business', 'Design'], levels: [...educationLevels.slice(0, 5)],
    availability: 'open', deadline: '2027-03-11T23:59:00Z', deadlineLabel: 'Team registration closes', endsAt: '2027-05-06T00:00:00Z',
    commitment: 'Team project. Project submission: May 5, 2027 at 5pm PDT.',
    officialUrl: 'https://technovationchallenge.org/submission-guidelines/', sources: ['https://technovationchallenge.org/submission-guidelines/', 'https://technovationchallenge.org/get-involved/students/'],
    verificationNote: 'The student overview retains old dates; this listing uses the season-specific 2027 submission guidelines.',
    nextStep: 'Read the 2027 rules, form your team, and register before the team deadline.' }),
  entry({ id: 'nasa-planet-hunters', title: 'Planet Hunters TESS', organizer: 'NASA-supported citizen science', category: 'Research', kind: 'activity', availability: 'ongoing',
    description: 'Look through space-telescope data for signs of planets beyond our solar system.', eligibility: 'NASA lists this online project as open to anyone. Follow the project platform’s participation terms.',
    majors: ['Computer Science', 'Engineering'], levels: [...educationLevels], officialUrl: 'https://science.nasa.gov/citizen-science/planet-hunters-tess/',
    nextStep: 'Find Planet Hunters TESS in NASA’s directory, open the project, and complete its tutorial.' }),
  entry({ id: 'nasa-galaxy-zoo', title: 'Galaxy Zoo', organizer: 'NASA-supported citizen science', category: 'Research', kind: 'activity', availability: 'ongoing',
    description: 'Classify galaxy images to contribute to astronomy research.', eligibility: 'Online participation open to anyone according to NASA; platform terms apply.',
    majors: ['Computer Science', 'Engineering'], levels: [...educationLevels], officialUrl: 'https://science.nasa.gov/citizen-science/galaxy-zoo/',
    nextStep: 'Choose Galaxy Zoo from NASA’s project list and follow the image-classification tutorial.' }),
  entry({ id: 'nasa-snapshot-wisconsin', title: 'Snapshot Wisconsin', organizer: 'NASA citizen-science directory', category: 'Research', kind: 'activity', availability: 'ongoing',
    description: 'Identify wildlife in trail-camera photos to help track animal populations.', eligibility: 'NASA lists the online classification activity as open to anyone.',
    majors: ['Biology', 'Environmental Science'], levels: [...educationLevels], officialUrl: 'https://science.nasa.gov/citizen-science/snapshot-wisconsin/',
    nextStep: 'Find Snapshot Wisconsin in NASA’s directory and learn to classify images.' }),
  entry({ id: 'mit-ocw', title: 'MIT 6.0001: Introduction to Python', organizer: 'MIT OpenCourseWare', category: 'Courses', kind: 'activity', availability: 'ongoing',
    description: 'Learn Python through MIT 6.0001 lecture videos, coding exercises, and problem sets.', eligibility: 'Designed for learners with little or no programming experience. Open course materials, not MIT enrollment or academic credit.',
    cost: 'free', costDetails: 'Course materials are free to access.', majors: ['Engineering', 'Computer Science', 'Biology', 'Business', 'Design', 'Social Sciences'], levels: [...educationLevels],
    commitment: 'Self-paced.', officialUrl: 'https://ocw.mit.edu/courses/6-0001-introduction-to-computer-science-and-programming-in-python-fall-2016/', nextStep: 'Read the syllabus, open Lecture 1, and download the first programming assignment.' }),
  entry({ id: 'kz-hearteducation-2026', title: 'HeartEducation online tutoring', organizer: 'HeartEducation · Qazvolunteer listing', category: 'Volunteering', country: 'Kazakhstan', city: 'Shymkent', scope: 'local', mode: 'online', kind: 'activity',
    description: 'Teach school subjects online to pupils who lack access to paid tutoring.', eligibility: 'Regular commitment and willingness to teach a school subject. No teaching experience required; minimum age is not stated.',
    cost: 'unknown', costDetails: 'Lessons are free for pupils; volunteer costs are not specified.', majors: ['Social Sciences', 'Engineering', 'Biology'],
    startsAt: '2026-08-25', endsAt: '2026-12-30T23:59:59+05:00', commitment: 'Regular individual lessons of 50–60 minutes.',
    officialUrl: 'https://qazvolunteer.kz/en/projects/1603', nextStep: 'Contact the organizer through its listing to confirm open roles, subjects, and age requirements.' }),
];
