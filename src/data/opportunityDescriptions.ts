import { Opportunity } from '../lib/opportunities';

// Summaries of the organizer sources linked on each listing; checked December 9, 2026.
export const opportunityDescriptions: Record<string, Pick<Opportunity, 'overview' | 'activities' | 'deliverable' | 'applicationSteps'>> = {

  "sunnyhacks-jan-2027": {
    "overview": "Make a tool for a new habit, learning goal, or community need. Software, hardware, games, and data projects are welcome. Start your actual project on January 25.",
    "activities": [
      "Pick one problem to solve.",
      "Build and test during January 25-31.",
      "Publish code and record a demo."
    ],
    "deliverable": "A Devpost entry, public repository, and demo under three minutes.",
    "applicationSteps": [
      "Join on Devpost and read the rules.",
      "Find teammates through the discussion tab.",
      "Submit by January 31 at 23:45 Pacific time."
    ]
  },
  "checkpoint-games-2027": {
    "overview": "Build a playable game in 48 hours that explains an idea, improves accessibility, or supports a cause. Any engine is allowed. Disclose AI use and wait until kickoff to create code or assets.",
    "activities": [
      "Research a cause and plan a small game.",
      "Build during the event.",
      "Test and explain who your game helps."
    ],
    "deliverable": "Playable build, short demo, explanation, AI disclosure, and code or reason it cannot be shared.",
    "applicationSteps": [
      "Register on Devpost and join the discussion board.",
      "Submit by January 10 at 19:00 ICT."
    ]
  },
  "forgehacks-dec-2026": {
    "overview": "Choose a real problem and build a working AI-powered solution. Workshops and community support are available. Explain any existing work and what you added during the hackathon.",
    "activities": [
      "Choose a track and target user.",
      "Build meaningful AI functionality.",
      "Demonstrate the result and its impact."
    ],
    "deliverable": "Track selection, description, repository, and public demo of three minutes or less.",
    "applicationSteps": [
      "Register by the December 19 kickoff.",
      "Join Discord and form your team.",
      "Build December 20-27; submit by noon Eastern on December 27."
    ]
  },
  "hackstead-winter-2026": {
    "overview": "Help communities prepare for or respond to winter emergencies. Build a usable app during the event and explain your own contribution, including any libraries or AI tools used.",
    "activities": [
      "Choose a winter emergency problem.",
      "Develop a preparedness or response tool.",
      "Test it and record a demo."
    ],
    "deliverable": "Working link, repository, description, and 3-5 minute video.",
    "applicationSteps": [
      "Read the full rules and confirm team setup.",
      "Join on Devpost and submit by December 20 at 16:00 CST."
    ]
  },
  "cloud9-jetbrains-2026": {
    "overview": "Use a JetBrains tool to develop VALORANT scouting software, a League of Legends coaching system, or an event mini-game. GRID data is available but optional. Judges need a working result.",
    "activities": [
      "Choose a category and read its blueprint.",
      "Build using a JetBrains tool.",
      "Document your approach and test judge access."
    ],
    "deliverable": "Licensed public repository, accessible build, methodology, and demo up to three minutes.",
    "applicationSteps": [
      "Join and check the official rules.",
      "Claim available trials and read Submission Specifics.",
      "Submit by January 12 at 11:00 Pacific time."
    ]
  },
  "twilio-voice-2027": {
    "overview": "Connect an AI backend to supported Twilio voice services. Choose a practical phone assistant or fictional character. Judges must be able to call or trigger the agent, not just watch an edited demonstration.",
    "activities": [
      "Choose a call workflow or character.",
      "Connect Twilio services to your AI backend.",
      "Test live conversations and record a call."
    ],
    "deliverable": "Working agent, test phone number or trigger, licensed repository, description, and demo under three minutes.",
    "applicationSteps": [
      "Read the rules and join on Devpost.",
      "Use the Resources tab to set up your voice stack.",
      "Submit by January 25 at 17:00 Pacific time."
    ]
  },
  "blue-ocean-2027": {
    "overview": "Learn the blue ocean approach, identify an unmet need, and propose a business to meet it. This virtual competition uses a short English video pitch rather than an in-person presentation.",
    "activities": [
      "Complete the required mini-course.",
      "Develop an original idea using the pitch templates.",
      "Record and publish your English pitch."
    ],
    "deliverable": "A pitch under five minutes, uploaded to YouTube and submitted through the official form.",
    "applicationSteps": [
      "Register every team member.",
      "Complete the mini-course and review video rules.",
      "Submit by February 21 at midnight in your own time zone."
    ]
  },
  "sony-youth-2027": {
    "overview": "Communicate a strong idea through photography. Eligible images must meet the January 1, 2026 to January 5, 2027 date window. You enter online without travelling to the awards or exhibition.",
    "activities": [
      "Read the theme and image rules.",
      "Select up to three photographs.",
      "Prepare files and captions."
    ],
    "deliverable": "An online entry with up to three eligible images.",
    "applicationSteps": [
      "Create an account on the official competition site.",
      "Upload your entry by January 5 at 16:00 GMT."
    ]
  },
  "world-eight-billion-2027": {
    "overview": "Connect population growth to city planning, fresh water use, or extreme weather. Research a focused problem and propose a sustainable solution, then communicate it in a short film.",
    "activities": [
      "Research one of the three topics.",
      "Write a script explaining a solution.",
      "Film and edit a one-minute video."
    ],
    "deliverable": "A contest film and required submission forms.",
    "applicationSteps": [
      "Read the rules and judging rubric.",
      "Prepare your film and forms.",
      "Submit by March 3 at 23:59 Eastern time."
    ]
  },
  "ghana-phenopulse": {
    "overview": "Help researchers track seasonal changes in Ghanaian trees and climbing plants. Examine canopy images and mark visible growth events to support research on forest resources and environmental change.",
    "activities": [
      "Learn the tutorial examples.",
      "Identify leafing, flowering, and fruiting.",
      "Mark observations and discuss uncertain images."
    ],
    "deliverable": "Image classifications contributing to a research dataset.",
    "applicationSteps": [
      "Open the project and select Get Started.",
      "Complete the tutorial before classifying."
    ]
  },
  "savanna-spy-sound": {
    "overview": "Help identify mistakes in automated bird observations. The recordings support research into how fire and grazing affect prairie birds. You can participate remotely without living near the study sites.",
    "activities": [
      "Learn the classification tutorial.",
      "Review recordings and proposed identifications.",
      "Submit observations and discuss uncertain examples."
    ],
    "deliverable": "Audio classifications that help check wildlife monitoring data.",
    "applicationSteps": [
      "Open the classification workflow.",
      "Use tutorial examples before submitting observations."
    ]
  },
  "twb-language-volunteer": {
    "overview": "Choose remote language tasks that match your skills and availability. Training and tools support volunteers. Joining the community does not guarantee immediate tasks for your particular language pair.",
    "activities": [
      "Complete your language profile.",
      "Use the training and style guides.",
      "Choose tasks and meet their deadlines."
    ],
    "deliverable": "Translated or revised text, subtitles, or voice recordings.",
    "applicationSteps": [
      "Join through the official community page.",
      "Complete onboarding and look for suitable tasks."
    ]
  },
  "harvard-cs50x": {
    "overview": "Study eleven weeks of material covering C, algorithms, memory, Python, SQL, and web development. Work at your own pace. Open access is not Harvard enrollment or an internship.",
    "activities": [
      "Watch lectures and explanations.",
      "Complete programming problem sets.",
      "Build your final software project."
    ],
    "deliverable": "Problem-set solutions and a final project.",
    "applicationSteps": [
      "Start with Week 0.",
      "Create the required account if submitting for feedback."
    ]
  },
  "yale-wellbeing": {
    "overview": "Examine misconceptions about happiness and how habits influence daily life. Combine research explanations with reflection and practical activities. This is educational material, not clinical care or a psychology qualification.",
    "activities": [
      "Explore research on happiness.",
      "Try the challenges and reflect on habits.",
      "Plan a wellness activity you can maintain."
    ],
    "deliverable": "Course activities and a personal habit plan.",
    "applicationSteps": [
      "Use Yale’s page to choose free access or videos.",
      "Check certificate pricing only if you want that option."
    ]
  },
  "mit-architecture-design": {
    "overview": "Explore design assignments and student examples from the archived Spring 2014 course. Independent access does not include studio teaching, instructor feedback, university enrollment, or academic credit.",
    "activities": [
      "Read the syllabus and materials.",
      "Attempt a published design exercise.",
      "Compare your approach with student examples."
    ],
    "deliverable": "Your own responses to the design exercises.",
    "applicationSteps": [
      "Open Assignments and choose an exercise.",
      "Review the gallery and gather its required materials."
    ]
  },
  "openlearn-fiction": {
    "overview": "Work through a structured creative-writing course using its reading and writing activities. Develop your own work and explore whether you want to pursue fiction writing further.",
    "activities": [
      "Read explanations and examples.",
      "Complete the writing activities.",
      "Revisit and develop your writing."
    ],
    "deliverable": "Responses to the course writing exercises.",
    "applicationSteps": [
      "Start with the introduction.",
      "Create an OpenLearn account if you want to track progress."
    ]
  }
,

  "kz-infomatrix-2027": {
    "overview": "Qualify online with your project, then defend it at Spectrum International School in Astana if selected. The March 25-27 final requires attendance in person. Required materials depend on your category.",
    "activities": [
      "Choose a category and read its rules.",
      "Build your project and prepare English documentation.",
      "Submit online; present your work if selected."
    ],
    "deliverable": "A category-specific project with its required video, repository, or supporting materials.",
    "applicationSteps": [
      "Ask a supervisor to register your team.",
      "Submit by January 31 at 23:59 Astana time.",
      "Check selection results on February 21."
    ]
  },
  "kz-nu-olympiad-2027": {
    "overview": "Choose technology and analytical reasoning, or sustainability and cross-cultural challenges. The online round takes place in the week of February 15. The top 400 advance to the March 27-28 campus final.",
    "activities": [
      "Practise reasoning and data interpretation in English.",
      "Complete online tasks in your chosen track.",
      "Compete on campus if you qualify."
    ],
    "deliverable": "A competition result. Study support for winners has additional conditions; admission is not guaranteed.",
    "applicationSteps": [
      "Register on the NU website by February 10.",
      "Pay the fee and check your confirmation email.",
      "Follow the emailed platform and demo-round instructions."
    ]
  },
  "kz-economics-2027": {
    "overview": "Start with the online school round on February 18. Qualifiers compete regionally on April 3 and at Narxoz in Almaty on April 24. Choose Kazakh, Russian, or English initially; the national oral exam is in English.",
    "activities": [
      "Prepare using the published practice exams.",
      "Take the school economics test.",
      "Progress to later examinations if you qualify."
    ],
    "deliverable": "Your competition result and a chance to qualify for the five-person national team.",
    "applicationSteps": [
      "Ask a teacher to register your school by February 7.",
      "Get the school access code and choose your test language.",
      "Read the current regulations before the school round."
    ]
  },
  "kz-teeneagle-dec-2026": {
    "overview": "This is the Kazakhstan qualifying round for the Kuala Lumpur final. Mathematics takes place December 26 and English December 27. Qualification is separate from arranging and paying for international travel.",
    "activities": [
      "Choose your subject.",
      "Complete the online round under proctoring rules.",
      "Review results in your account."
    ],
    "deliverable": "A subject result and certificate; qualifying students may receive a final invitation.",
    "applicationSteps": [
      "Create a student account through the event page.",
      "Confirm subject fees and the cutoff before paying.",
      "Check your test time and equipment instructions."
    ]
  },
  "kz-unicep-feb-2027": {
    "overview": "English runs February 13, mathematics February 14, science February 20, and art February 21. Winners may qualify for the June Kuala Lumpur final; overseas participation is a separate commitment.",
    "activities": [
      "Choose your subject.",
      "Follow its instructions and complete the online round.",
      "Review results and certificates in your account."
    ],
    "deliverable": "A subject result and possible international final invitation.",
    "applicationSteps": [
      "Create a student account from the event page.",
      "Confirm the subject cutoff and fee before paying.",
      "Log in on your subject date with the required equipment."
    ]
  },
  "kz-gamepreneurs-dec-2026": {
    "overview": "Attend as a guest at the GamePreneurs accelerator finale. Teams present their projects and let visitors experience their games. Starts December 17 at 16:00 in Astana Hub Event Hall, block C4.6, first floor.",
    "activities": [
      "Watch finalist teams pitch their games.",
      "Try the games demonstrated at the event.",
      "Meet local creators and explore their projects."
    ],
    "deliverable": "Hands-on exposure to local games; visitors do not submit a competition project.",
    "applicationSteps": [
      "Open the organizer post and follow its registration form.",
      "Confirm your registration and entry requirements.",
      "Arrive for the 16:00 start."
    ]
  },
  "cosmo-hacks-2026": {
    "overview": "A free online build event for beginners and experienced students. Develop your solution during the official build window, use workshops for support, and submit a working demonstration. School and college entries are judged separately.",
    "activities": [
      "Choose a student or community problem.",
      "Build and test a solution during the event.",
      "Publish code and record a demonstration."
    ],
    "deliverable": "A Devpost submission with a public GitHub repository, 2-3 minute demo, and explanation of AI use.",
    "applicationSteps": [
      "Register through the official Devpost link.",
      "Read the rules and join the event Discord.",
      "Submit by January 18, 2027 at 16:00 CST."
    ]
  }
,
  "global-appathon-2027": {
    "overview": "An international app-building competition using MIT App Inventor. Pick a problem linked to the UN Sustainable Development Goals and create a working mobile solution. Judges consider its usefulness, originality, design, and technical execution.",
    "activities": [
      "Choose the problem and intended users.",
      "Build and test a functional App Inventor app.",
      "Explain its impact and demonstrate how it works."
    ],
    "deliverable": "An app shared through the App Inventor Gallery or an .aia file, a 2–3 minute demo video, and a slide presentation. Forms and slides must be in English; videos need English captions.",
    "applicationSteps": [
      "Register every team member individually. Under-13s need a parent, guardian, or teacher to register them.",
      "Follow the submission checklist on the official portal.",
      "Submit by April 2, 2027 at 23:59 Anywhere on Earth."
    ]
  },
  "mlh-open-source-dec-2026": {
    "overview": "This is the December Open Source edition of Global Hack Week, a scheduled online event rather than a directory. Participants join live workshops, work through coding challenges, and connect with other developers through the MLH community. You can choose sessions that fit your experience instead of committing to every broadcast.",
    "activities": [
      "Follow the Open Source Week session schedule.",
      "Work on the event challenges alongside other participants.",
      "Ask questions and share progress in the MLH community."
    ],
    "deliverable": "Completed coding challenges and practice contributing to open-source projects; this is not an internship or job offer.",
    "applicationSteps": [
      "Open this edition’s event page and register.",
      "Join the linked community and review the remaining December 4–10 sessions.",
      "Follow each session’s instructions for participating and sharing work."
    ]
  },
  "hackclub-explorables": {
    "overview": "Build an “explorable”: a website where someone learns by changing, playing with, or experimenting with an idea. Choose a topic you care about and make the explanation interactive. Beginners can use the organizer’s guides and community support.",
    "activities": [
      "Choose a question and design an interactive explanation.",
      "Build and publish the website, individually or with up to two teammates.",
      "Explore and respond to projects made by other participants."
    ],
    "deliverable": "A public interactive website. Rewards depend on program rules; the US-only hackathon trip is selective, not guaranteed.",
    "applicationSteps": [
      "Use the teen registration form.",
      "Read the project requirements before building.",
      "Submit your published project through the program. AI-assisted code must be understood; AI-generated images and audio are not allowed."
    ]
  },
  "stanford-aimi-2027": {
    "overview": "Students investigate medical AI with Stanford mentors in small research teams. This is a tuition-based educational research program, not paid employment.",
    "activities": [
      "Attend technical lectures and mentor sessions.",
      "Analyze health data and develop a team research project.",
      "Present findings."
    ],
    "deliverable": "A collaborative research project and presentation.",
    "applicationSteps": [
      "Choose available session dates.",
      "Apply by February 1; recommendation due February 8."
    ]
  },
  "nasa-ostem-summer-2027": {
    "overview": "The summer 2027 OSTEM session places selected students on NASA projects with a mentor. Work can span engineering, computing, science, and business functions. Each placement has its own responsibilities and location, so the application requires selecting projects that match your skills. This is a competitive program, not guaranteed placement.",
    "activities": [
      "Review specific summer project descriptions in NASA STEM Gateway.",
      "If selected, work on the assigned project with a NASA mentor.",
      "Contribute technical or operational work relevant to that placement."
    ],
    "deliverable": "Project work defined by the selected placement; duties and compensation depend on the assignment.",
    "applicationSteps": [
      "Check citizenship, age, enrollment, and GPA requirements.",
      "Create a STEM Gateway profile and prepare the requested application materials.",
      "Apply to suitable summer 2027 projects before the stated deadline."
    ]
  },
  "forage-robotics": {
    "overview": "Take the role of an engineer investigating a robotic surgical arm in a Johnson & Johnson work simulation. The scenario connects control-code performance with mechanical design decisions. Work is self-paced and uses supplied learning resources; you are not operating a real medical device or joining the company as an intern.",
    "activities": [
      "Analyze control code to identify response and performance problems.",
      "Evaluate changes that improve precision and reliability.",
      "Prepare design recommendations using the diagnostic findings."
    ],
    "deliverable": "Technical findings and a structured improvement recommendation for the simulated robotic system.",
    "applicationSteps": [
      "Create a Forage account and enroll in this simulation.",
      "Read the scenario and download its task resources.",
      "Complete the tasks and review the supplied example work."
    ]
  },
  "forage-banking": {
    "overview": "Experience a client-analysis workflow in Bank of America’s investment-banking simulation. The opening task uses an annual report to examine a business’s historical performance and competitive position. It is an educational exercise with sample resources, not an application for a banking job.",
    "activities": [
      "Read the client annual report and identify strategic strengths and risks.",
      "Prepare a financial summary in Excel.",
      "Work through the remaining finance tasks using the program resources."
    ],
    "deliverable": "Financial analysis and a spreadsheet summary for the simulated client.",
    "applicationSteps": [
      "Enroll in the specific Forage program.",
      "Open the first task and its annual-report resources.",
      "Complete the exercises at your own pace and compare your work with examples."
    ]
  },
  "forage-security": {
    "overview": "Act as a consultant reviewing a fictional client’s purchasing and payment process. The first task focuses on identifying gaps in business and system controls, understanding their risks, and communicating the findings. This is a guided consulting simulation, not live penetration testing or employment at PwC.",
    "activities": [
      "Review how the client’s procure-to-pay process operates.",
      "Identify missing controls and the risks they create.",
      "Write a clear email summarizing the findings."
    ],
    "deliverable": "A risk assessment and client-style written summary, followed by the program’s remaining tasks.",
    "applicationSteps": [
      "Enroll in PwC US Cyber Security Consulting on Forage.",
      "Read the risk-assessment brief and supporting resources.",
      "Submit your task responses and review the example answers."
    ]
  },
  "technovation-2027": {
    "overview": "Teams create a working digital solution for a real community problem. The 2027 format allows more than mobile apps: interactive web apps, chatbots, dashboards, and other coded or AI-based tools can qualify. Teams must test with real users and explain why their chosen format fits the problem.",
    "activities": [
      "Research a community need and develop a working solution.",
      "Test it with users and document what changed.",
      "Prepare the written and video materials required for your age division."
    ],
    "deliverable": "A functioning digital solution and division-specific competition submission. Written materials must be in English; other-language videos need English subtitles.",
    "applicationSteps": [
      "Register a team and complete each member’s profile and consent requirements.",
      "Read your division’s rubric and submission checklist.",
      "Submit project materials by May 5, 2027 at 5pm PDT."
    ]
  },
  "nasa-planet-hunters": {
    "overview": "Help researchers search for planets using brightness measurements from NASA’s TESS telescope. A planet passing in front of a star can produce a dip in its light curve. Volunteers inspect these patterns through the project interface; you do not need a telescope or a research affiliation.",
    "activities": [
      "Complete the project’s light-curve tutorial.",
      "Inspect stellar brightness plots for possible transit patterns.",
      "Submit classifications through the project interface."
    ],
    "deliverable": "Contributed classifications used in the project’s planet-search workflow; a discovery is not guaranteed.",
    "applicationSteps": [
      "Open the project link from its NASA page.",
      "Read the tutorial and platform participation terms.",
      "Start classifying available data."
    ]
  },
  "nasa-galaxy-zoo": {
    "overview": "Contribute to astronomy by examining real galaxy images. The project asks volunteers to describe visible structures through a guided classification interface. Many independent observations help researchers study how galaxies form and change; no astronomy degree or telescope is required.",
    "activities": [
      "Read the image-classification tutorial.",
      "Answer the project’s questions about each galaxy’s visible features.",
      "Submit classifications and continue with available images."
    ],
    "deliverable": "Galaxy classifications contributed to a citizen-science research project, rather than a graded course or internship.",
    "applicationSteps": [
      "Follow the Galaxy Zoo project link on NASA’s page.",
      "Learn the interface with the tutorial.",
      "Classify a small batch of images at your own pace."
    ]
  },
  "nasa-snapshot-wisconsin": {
    "overview": "Help identify animals photographed by trail cameras in Wisconsin. Online volunteers classify images to support wildlife monitoring and research. The activity can be done remotely: it does not require traveling to Wisconsin or installing your own camera.",
    "activities": [
      "Learn the identification and classification instructions.",
      "Inspect camera images and identify visible wildlife.",
      "Submit observations using the project’s interface."
    ],
    "deliverable": "Wildlife image classifications supporting the project’s monitoring data.",
    "applicationSteps": [
      "Open the Snapshot Wisconsin project from its NASA page.",
      "Read the classification tutorial.",
      "Begin with available image sets and follow the guidance for uncertain identifications."
    ]
  },
  "mit-ocw": {
    "overview": "Study the archived Fall 2016 version of MIT’s 6.0001 course, taught by Ana Bell, Eric Grimson, and John Guttag. It introduces computational problem-solving to people with little or no programming experience through lectures, code examples, and assignments. The materials use Python 3.5; they are not a live cohort or a credential program.",
    "activities": [
      "Watch the lecture videos and review the accompanying slides and code.",
      "Practice with in-class questions and video solutions.",
      "Work through the programming assignments independently."
    ],
    "deliverable": "Your own completed Python exercises and problem sets. Access does not provide MIT admission, course credit, or a degree.",
    "applicationSteps": [
      "Read the syllabus and setup guidance.",
      "Begin with Lecture 1 and its examples.",
      "Download the assignments and work through them alongside the lectures."
    ]
  },
  "kz-hearteducation-2026": {
    "overview": "HeartEducation volunteers tutor pupils in grades 1–11 who cannot access paid tutoring. Subjects include English, mathematics, physics, chemistry, and Russian. Lessons are online and individual, with teaching materials supplied by the organization. The listing runs from August 25 to December 30, 2026; confirm that a matching student is still available.",
    "activities": [
      "Choose a school subject you can explain confidently.",
      "Prepare using the organization’s materials.",
      "Teach regular 50–60 minute online sessions to an assigned pupil."
    ],
    "deliverable": "Ongoing tutoring support. The organizer advertises a participation certificate; confirm its requirements directly.",
    "applicationSteps": [
      "Contact HeartEducation through the project’s published contact details.",
      "Confirm minimum age, subject needs, and available lesson times.",
      "Agree on the recurring teaching commitment before joining."
    ]
  }
};
