# Local discovery · 100-city production check

UTC times. The cohort and the app filters are unchanged from [9b9178a](DISCOVERY_QUALITY_2026-12-30.md). Counts are grouped, active, non-demo, exact-city Local results. Nearby, national and online-only entries are excluded. Counts include university opportunities. The school-age review below covers the new sources separately.

**63 of 100 cities had at least two listings** at 14:30 UTC on January 1. That is five above the previous report and 27 short of the goal. The 413 listings include 282 internships. Only 27 cities had two or more non-internships.

Seven of the original 42 priority cities reached two. The new integrations helped Astana, Karachi, Miami, Prague and Sydney. The revised venue check helped Lahore. The existing internship feed supplied the second listing in Mexico City. Madrid and Vienna fell below two.

All nine new integrations completed two automatic refreshes. An older competition feed could not renew on the last check. Excluding all 17 still-visible listings from that feed leaves **396 listings and 56 cities with at least two**. This calculation isolates the effect of that feed.

The initial read at 2026-12-31 06:43:22 found 372 listings across 57 cities with two or more. The baseline immediately before the provider release accounts for ordinary updates while the integrations were being tested.

| Measure | 9b9178a | Pre-release | First pass | Refresh 1 | Refresh 2 |
|---|---|---|---|---|---|
| Checked (UTC) | 2026-12-30 20:02:42 | 2026-12-31 13:52:25 | 2026-12-31 15:35:38 | 2027-01-01 08:09:42 | 2027-01-01 14:30:40 |
| Listings | 349 | 389 | 419 | 416 | 413 |
| Cities with zero | 22 | 21 | 15 | 16 | 16 |
| Cities with one | 20 | 22 | 22 | 21 | 21 |
| Cities with at least two | 58 | 57 | 63 | 63 | 63 |
| Cities with 10 or more | 9 | 9 | 10 | 10 | 10 |
| Original 42 reaching two | 0 | 0 | 6 | 7 | 7 |
| Countries with coverage | 53 | 54 | 58 | 57 | 57 |
| Non-internships | 100 | 101 | 131 | 133 | 131 |
| Internship share | 71.3% | 74.0% | 68.7% | 68.0% | 68.3% |
| Valid English caches in cohort | 349 | 386 | 415 | 415 | 412 |
| Valid English caches, whole catalog | 502/502 | 533/536 | 563/567 | 562/567 | 556/561 |

## Categories

| Measure | 9b9178a | Pre-release | First pass | Refresh 1 | Refresh 2 | Cities at end |
|---|---|---|---|---|---|---|
| Competitions | 19 | 19 | 22 | 22 | 22 | 20 |
| Hackathons | 29 | 31 | 36 | 36 | 35 | 21 |
| Scholarships | 0 | 0 | 1 | 1 | 1 | 1 |
| Volunteering | 2 | 2 | 3 | 3 | 3 | 2 |
| Research | 14 | 14 | 14 | 14 | 14 | 12 |
| Summer programs | 9 | 9 | 26 | 27 | 27 | 10 |
| Workshops | 16 | 15 | 17 | 18 | 17 | 8 |
| Events | 11 | 11 | 12 | 12 | 12 | 5 |
| Internships | 249 | 288 | 288 | 283 | 282 | 56 |

## Automatic checks

The nine new readers supplied 29 distinct opportunities across 12 cities. All 54 applicable city and provider pairs had a successful initial check and two subsequent successful checks. The first renewals ran from 01:56 to 02:17 UTC on January 1 and the second from 13:57 to 14:18 UTC. All 29 records kept the same ID, had later verification and expiry times at both checks and passed the English cache validator. The existing Scholar’s Cup reader is shown separately.

The existing backend timer handles these reads. Each successful check schedules the next one 12 hours later. A source failure causes a retry with backoff. A verification expires after at most 24 hours, often sooner for a cutoff or start date. Each cell gives successful city checks, writes including renewals and the UTC time of the last successful check. Stale cells show the previous success. A repeated timestamp alone does not count as a refresh.

| Source | First pass | Refresh 1 | Refresh 2 | Two new successful checks |
|---|---|---|---|---|
| eduexplora | 6/6, 2 writes, 2026-12-31 13:55:05 | 6/6, 2 writes, 2027-01-01 01:56:04 | 6/6, 2 writes, 2027-01-01 13:57:03 | 6/6 |
| procup | 2/2, 2 writes, 2026-12-31 13:56:03 | 2/2, 2 writes, 2027-01-01 01:57:03 | 2/2, 2 writes, 2027-01-01 13:58:03 | 2/2 |
| ylaa | 2/2, 1 write, 2026-12-31 13:57:00 | 2/2, 1 write, 2027-01-01 01:58:00 | 2/2, 1 write, 2027-01-01 13:59:00 | 2/2 |
| eccedu | 1/1, 5 writes, 2026-12-31 13:58:14 | 1/1, 5 writes, 2027-01-01 01:59:10 | 1/1, 5 writes, 2027-01-01 14:00:11 | 1/1 |
| schoolhacks | 19/19, 5 writes, 2026-12-31 13:59:02 | 19/19, 5 writes, 2027-01-01 02:00:03 | 19/19, 5 writes, 2027-01-01 14:01:01 | 19/19 |
| immerse Australia | 2/2, 4 writes, 2026-12-31 14:00:00 | 2/2, 4 writes, 2027-01-01 02:01:01 | 2/2, 4 writes, 2027-01-01 14:02:01 | 2/2 |
| immerse Canada | 4/4, 6 writes, 2026-12-31 14:16:01 | 4/4, 6 writes, 2027-01-01 02:17:00 | 4/4, 6 writes, 2027-01-01 14:18:01 | 4/4 |
| cleanups | 14/14, 1 write, 2026-12-31 14:05:02 | 14/14, 1 write, 2027-01-01 02:06:03 | 14/14, 1 write, 2027-01-01 14:07:01 | 14/14 |
| nuniversity | 2/2, 1 write, 2026-12-31 14:06:04 | 2/2, 1 write, 2027-01-01 02:07:05 | 2/2, 1 write, 2027-01-01 14:08:05 | 2/2 |
| nulabs | 2/2, 2 writes, 2026-12-31 14:07:03 | 2/2, 2 writes, 2027-01-01 02:08:03 | 2/2, 2 writes, 2027-01-01 14:09:03 | 2/2 |
| Scholar’s Cup venue recheck | 38/38, 1 write, 2026-12-31 13:54:02 | 38/38, 1 write, 2027-01-01 01:55:02 | Stale, last success 2027-01-01 01:55:02 | 0/38 |
| Scholar’s Cup remaining | 62/62, 16 writes, 2026-12-31 08:00:01 | Stale, last success 2026-12-31 20:01:01 | Stale, last success 2026-12-31 20:01:01 | 0/62 |

## Source evidence and dates

The new readers and the revised competition check added 30 exact-city results, 25 with explicit evidence that school-age students may participate. All 30 were still visible at the final reading. Only Lahore lacked a second renewal. Availability means a current public intake route. The checks do not submit applications, sign in, pay fees or guarantee a seat.

The last column shows the verification expiry at the final reading. Timed values are UTC. A dash for the deadline means the publisher did not specify one. Dates without an hour follow the organizer’s local calendar. Date-only cutoffs can cause early withdrawal.

| City | Source and title | Category | Audience | Start | Apply by | Verified until (UTC) |
|---|---|---|---|---|---|---|
| Astana | [Master’s state grant competition in computing and AI, 2027–2028](https://nu.edu.kz/admissions/how-to-apply/masters/financial-aid-end-scholarships-masters/) | Scholarships | Graduate applicants, Kazakhstan citizens only | – | 2027-02-12 09:00:00 | 2027-01-02 14:08:05 |
| Astana | [NU Winter Camp 2027](https://camp.nu.edu.kz/en) | Workshops | Ages 14–18, grades 9–12 | 2027-01-04 | – | 2027-01-02 14:09:03 |
| Astana | [Winter Chemistry School 2027](https://ssh.nu.edu.kz/tpost/thsoo4gb01-accepting-applications-to-winter-chemist) | Workshops | Grades 9–11, selection by CV | 2027-01-04 | – | 2027-01-02 14:09:03 |
| Calgary | [CalgaryHacks 2027](https://calgaryhacks.ca/) | Hackathons | 14+, parental consent for minors | 2027-02-13 | 2027-02-05 | 2027-01-02 14:01:01 |
| Hong Kong | [HK Hacks 2027](https://hkhacks.org/) | Hackathons | 11–18, grades 6–11, regional, team attendance | 2027-03-13 | 2027-02-20 | 2027-01-02 14:01:01 |
| Hong Kong | [HKJIC 2027](https://www.hkjic.org/register) | Competitions | Grades 6–12, enrolled locally | 2027-04-17 | 2027-04-03 | 2027-01-02 14:01:01 |
| Karachi | [Build Karo – AI Hackathon at ProCUP 2027](https://procup.maju.edu.pk/build-karo) | Hackathons | Intermediate or A-level students prioritized | 2027-01-08 | 2027-01-07 | 2027-01-02 13:58:03 |
| Karachi | [Logic Lagao – Competitive Programming at ProCUP 2027](https://procup.maju.edu.pk/logic-lagao) | Competitions | Intermediate or A-level students prioritized | 2027-01-08 | 2027-01-07 | 2027-01-02 13:58:03 |
| Lahore | [World Scholar’s Cup 2027 – Lahore Regional Round, Senior Division](https://registration.scholarscup.org/onlineregistration.html?round=2027-lahore) | Competitions | Senior school division, birth cutoff applies | 2027-01-31 | – | 2027-01-02 01:55:02 |
| Lima | [Honors Academies in Lima 2027](https://www.eduexplora.com/ha-peru-2027/) | Summer programs | Grades 6–12, home country | 2027-01-11 | – | 2027-01-02 13:57:03 |
| Miami | [Klean Street Klean Minds](https://volunteercleanup.org/event/en/klean-street-klean-minds-5) | Volunteering | All ages, guardian waiver under 18 | 2027-01-16 14:00:00 | – | 2027-01-02 14:07:01 |
| Montréal | [BrébeufHx 10.0](https://brebeufhackathon.com/) | Hackathons | Québec high school or CEGEP | 2027-01-08 | – | 2027-01-02 14:01:01 |
| Philadelphia | [PennApps XXVII](https://pennapps.com/) | Hackathons | High school through graduate | 2027-02-05 | 2027-01-06 | 2027-01-02 14:01:01 |
| Prague | [ECCEDU Architecture & Design – 2027](https://www.eccedu.net/programs/architecture) | Summer programs | University or recent graduate, B2 English | 2027-07-05 | 2027-03-31 | 2027-01-02 14:00:11 |
| Prague | [ECCEDU Business & Management – 2027](https://www.eccedu.net/programs/business-management) | Summer programs | University or recent graduate, B2 English | 2027-07-05 | 2027-03-31 | 2027-01-02 14:00:11 |
| Prague | [ECCEDU Engineering & Digital Technologies – 2027](https://www.eccedu.net/programs/engineering) | Summer programs | University or recent graduate, B2 English | 2027-07-05 | 2027-03-31 | 2027-01-02 14:00:11 |
| Prague | [ECCEDU New Technology & Business Law – 2027](https://www.eccedu.net/programs/law) | Summer programs | University or recent graduate, B2 English | 2027-07-05 | 2027-03-31 | 2027-01-02 14:00:11 |
| Prague | [ECCEDU Pre-University Program – 2027](https://www.eccedu.net/programs/pre-university) | Summer programs | High school, 16+, B2 English | 2027-07-05 | 2027-03-31 | 2027-01-02 14:00:11 |
| Santiago | [Honors Academies in Santiago 2027](https://www.eduexplora.com/ha-chile-2027/) | Summer programs | Grades 6–12, home country | 2027-01-11 | – | 2027-01-02 13:57:03 |
| Sydney | [Business Management Summer School in Sydney](https://www.immerse.education/programmes/business-management-sydney) | Summer programs | Ages 15–18, academic and English criteria | 2027-07-11 | – | 2027-01-02 14:02:01 |
| Sydney | [Engineering Summer School in Sydney](https://www.immerse.education/programmes/engineering-sydney) | Summer programs | Ages 15–18, academic and English criteria | 2027-07-11 | – | 2027-01-02 14:02:01 |
| Sydney | [Psychology Summer School in Sydney](https://www.immerse.education/programmes/psychology-sydney) | Summer programs | Ages 15–18, academic and English criteria | 2027-07-11 | – | 2027-01-02 14:02:01 |
| Sydney | [Secondary Youth Leadership Conference 2027 – Sydney](https://www.ylaaus.com/sylc/syd27sylc) | Events | Years 7–12, school booking | 2027-03-15 22:15:00 | – | 2027-01-02 13:59:00 |
| Sydney | [Veterinary Studies Summer School in Sydney](https://www.immerse.education/programmes/veterinary-studies-sydney) | Summer programs | Ages 15–18, academic and English criteria | 2027-07-11 | – | 2027-01-02 14:02:01 |
| Toronto | [Artificial Intelligence Summer School in Toronto](https://www.immerse.education/programmes/ai-toronto) | Summer programs | Ages 15–18, academic and English criteria | 2027-07-04 | – | 2027-01-02 14:18:01 |
| Toronto | [Business Management Summer School in Toronto](https://www.immerse.education/programmes/business-management-toronto) | Summer programs | Ages 15–18, academic and English criteria | 2027-07-04 | – | 2027-01-02 14:18:01 |
| Toronto | [Engineering Summer School in Toronto](https://www.immerse.education/programmes/engineering-toronto) | Summer programs | Ages 15–18, academic and English criteria | 2027-07-04 | – | 2027-01-02 14:18:01 |
| Toronto | [International Relations Summer School in Toronto](https://www.immerse.education/programmes/international-relations-toronto) | Summer programs | Ages 15–18, academic and English criteria | 2027-07-04 | – | 2027-01-02 14:18:01 |
| Toronto | [Medicine Summer School in Toronto](https://www.immerse.education/programmes/medicine-toronto) | Summer programs | Ages 15–18, academic and English criteria | 2027-07-04 | – | 2027-01-02 14:18:01 |
| Toronto | [Psychology Summer School in Toronto](https://www.immerse.education/programmes/psychology-toronto) | Summer programs | Ages 15–18, academic and English criteria | 2027-07-04 | – | 2027-01-02 14:18:01 |

## What the checks establish

- **School eligibility.** Of the 29 newly integrated listings, 24 explicitly include school-age students. Four [ECCEDU programs](https://www.eccedu.net/faq) require university study or recent graduation. The fifth accepts high school students aged at least 16. The [NU grant](https://nu.edu.kz/admissions/how-to-apply/masters/financial-aid-end-scholarships-masters/) covers domestic graduate applicants only. The separate Scholar’s Cup addition brought the school-accessible total to 25 at initial verification. The rest of the catalog has mixed audiences and has not been reclassified as high school.

- **Distinct opportunities.** Eight matching cleanup dates resolved to one Miami series. Its [waiver rules](https://volunteercleanup.org/faqs/) cover minors. Each [Honors Academy](https://www.eduexplora.com/programs/honors-academies/) counts once regardless of course preferences. The university camp has one application for five tracks. Different Immerse subjects require their own dated course and enrollment routes. ECCEDU fee packages and [scholarship options](https://www.eccedu.net/scholarships) add no listings. Karachi had [two separately entered contests](https://procup.maju.edu.pk/).

- **Admission.** The checks use the published offer, physical location, participant restrictions, dates and an active public route. A linked form, school booking, invitation to submit a CV or an application portal does not establish remaining capacity unless the source discloses it. No test registrations were sent. HK Hacks requires on-site attendance by a team member. The Australian leadership event requires a school booking. [Immerse](https://www.immerse.education/summer-schools) checks include a dated course and a reachable enrollment page. The automated check cannot establish availability behind the interactive portal.

- **Research.** No additional dedicated research placement passed verification. The two NU laboratory programs are short educational workshops. This report keeps them separate from research placements.

## Expiry and reliability

The [Scholar’s Cup calendar](https://calendar.scholarscup.org/) last showed a published round change at 01:57 UTC on December 31. After that evidence aged past 24 hours the reader rejected the snapshot. The [host address](https://lahoregrammarschool.com/1A1/contactus.html) can corroborate a missing address but cannot renew registration status. The Lahore result passed once more at 01:55 UTC on January 1. Its second renewal failed. The backend counted eight failed batches for the UTC day by 14:30. Scholar’s Cup was the only program provider with a failing latest status. No refresh was forced and the age limit was preserved.

At the final reading 16 previous Scholar’s Cup verifications were due to expire at 20:01 UTC on January 1. The Lahore verification expires at 01:55 UTC on January 2. If the source stays stale and nothing replaces them, Accra, Almaty, Auckland, Cairo, Doha, Lahore and Mumbai will fall below two. The rejected refreshes did not extend any of these dates.

Between the first pass and the final reading, the catalog lost 16 existing internship IDs, one legacy calendar record and one hackathon. Ten new internship IDs, a workshop and a summer program appeared between checks. These are observed changes, with no assumption that a new record directly replaced a removed one. Counts moved from 419 to 413. No new integration lost a published ID.

Public Local counts agreed with backend coverage for all 100 cities at all three post-release checks. All direct checks were under 9.43 hours old. All deep checks were under 18.13 hours old. Four covered cities were past their next scheduled deep check by at most 32 minutes. No city below two was overdue. One approved source monitor was due. Five active English caches were pending across the catalog, including one Seoul record in the cohort.

## Brave and infrastructure

The old schedule had reached 20 ordinary discovery turns and 16 extra turns by 13:33 UTC on December 31. That left ordinary capacity reserved for new locations even though only 220 of 900 monthly Brave attempts had been spent. Provider-only checks could replace the displayed search status. Searches also kept returning to the same two catalog domains. None of the 19 approved publishers allowed automatic child discovery.

Extra historical discovery now uses the UTC month balance and days remaining. The limit can rise to 28 turns while jobs stay below 72. The existing 80 jobs per day, four reserved late discovery turns, 16 daily AI reservations and single-use Brave permits remain. Each ordinary search first checks coverage and the monthly ledger. An unresolved permit or provider block prevents another attempt. The queue prioritizes empty cities while retaining oldest-first turns.

A subset of repeat searches rotates through school topics and local-language terms. The reader checks up to three public robots files and can retain an explicitly advertised same-origin sitemap for review. Search hits cannot publish a listing or confer permission. The new program adapters use deterministic parsing and cached English fields. They do not call Brave or AI.

December closed at 231 of 900 attempts, including 11 after the schedule change. January had used 23 of 900 by 14:30 UTC. The 34 additional attempts included the Lagos and Bogotá searches after the previous daily allowance was exhausted. Both ledgers showed no unresolved permit or block. January had used 54 of 80 jobs, 20 ordinary discovery turns, five extra turns and 16 of 16 AI reservations.

The pending review list contained 22 new sitemap URLs. Lagos yielded three and Bogotá one. The first Lagos checks primarily found school directories or admissions information. Examples of sources excluded from automatic publication include the [Nepal Hackathon waiting list](https://www.nepalhackathon.org/register), [Veritas AI interest form](https://highschoolhackathon.org/), [conflicting JAN terms](https://jan.intellectual.kg/terms) and [registration dates](https://jan.intellectual.kg/register), and the [Osaka museum’s reuse policy](https://www.sci-museum.jp/clause/). None of the pending maps is counted as an opportunity.

Cloudflare Free retained the existing five-minute Worker and backend scheduler. The Worker version was `fc2c65d4-5984-4bf5-92f4-2c7d8d43ec53`. Analytics from December 31 at 13:35:20 through January 1 at 14:29:59 UTC showed 308 requests, zero errors and 299 minute samples. The 95th percentile of minute CPU p99 readings was 4.185 ms. The maximum was 9.843 ms. The small margin below 10 ms merits continued monitoring.

The first provider release went live at 13:53:03 UTC. Its first additional verified competition appeared in the backend at 13:54:02. The last new country batch passed at 14:16:01. The additional provider release at 14:04:37 added volunteering and NU programs, with first writes at 14:05, 14:06 and 14:07. The Canadian and Australian course batches were split to keep each within 24 public reads. The Canadian batch used 16 reads and 2,533,014 bytes at the second refresh.

The 30 deployed backend files matched [e8235f1](https://github.com/xmiyth/majormap/commit/e8235f10b673664f2b1363522373679a9fde4981). TypeScript checking, 139 application and backend tests and 114 Worker tests passed. The measurements use [the public catalog verification script](../scripts/verify-automatic-discovery.cjs) with the unchanged city list below, plus read-only backend counters and Cloudflare analytics.

## City results

The 42 cities below two at 9b9178a appear first. Category counts refer to the final reading. The previous report and pre-release snapshot can differ because the old feeds continued to run.

| City | Country | 9b9178a | Pre-release | First pass | Refresh 1 | Refresh 2 | Categories at end |
|---|---|---|---|---|---|---|---|
| Addis Ababa | Ethiopia | 1 | 1 | 1 | 1 | 1 | Research (1) |
| Algiers | Algeria | 1 | 1 | 1 | 1 | 1 | Research (1) |
| Astana | Kazakhstan | 0 | 0 | 3 | 3 | 3 | Scholarships (1), Workshops (2) |
| Bishkek | Kyrgyzstan | 1 | 1 | 1 | 1 | 1 | Competitions (1) |
| Bogotá | Colombia | 0 | 0 | 0 | 0 | 0 | – |
| Bremerton | United States | 1 | 1 | 1 | 1 | 1 | Competitions (1) |
| Buenos Aires | Argentina | 1 | 1 | 1 | 1 | 1 | Internships (1) |
| Bujumbura | Burundi | 1 | 1 | 1 | 1 | 1 | Research (1) |
| Busan | South Korea | 0 | 0 | 0 | 0 | 0 | – |
| Copenhagen | Denmark | 0 | 1 | 1 | 1 | 1 | Hackathons (1) |
| Dakar | Senegal | 0 | 0 | 0 | 0 | 0 | – |
| Dar es Salaam | Tanzania | 1 | 1 | 1 | 1 | 1 | Competitions (1) |
| Dhaka | Bangladesh | 0 | 0 | 0 | 0 | 0 | – |
| Johannesburg | South Africa | 0 | 0 | 0 | 0 | 0 | – |
| Kampala | Uganda | 1 | 1 | 1 | 1 | 1 | Research (1) |
| Karachi | Pakistan | 0 | 0 | 2 | 2 | 2 | Competitions (1), Hackathons (1) |
| Kathmandu | Nepal | 1 | 1 | 1 | 1 | 1 | Research (1) |
| Kigali | Rwanda | 0 | 0 | 0 | 0 | 0 | – |
| Lagos | Nigeria | 0 | 0 | 0 | 0 | 0 | – |
| Lahore | Pakistan | 1 | 1 | 2 | 2 | 2 | Competitions (1), Hackathons (1) |
| Lima | Peru | 0 | 0 | 1 | 1 | 1 | Summer programs (1) |
| Lisbon | Portugal | 1 | 1 | 1 | 0 | 0 | – |
| Manila | Philippines | 0 | 0 | 0 | 0 | 0 | – |
| Medellín | Colombia | 1 | 1 | 1 | 1 | 1 | Research (1) |
| Melbourne | Australia | 0 | 0 | 0 | 0 | 0 | – |
| Mexico City | Mexico | 1 | 1 | 1 | 2 | 2 | Internships (2) |
| Miami | United States | 1 | 1 | 2 | 2 | 2 | Hackathons (1), Volunteering (1) |
| New Delhi | India | 1 | 1 | 1 | 1 | 1 | Events (1) |
| Norfolk | United States | 1 | 1 | 1 | 1 | 1 | Internships (1) |
| Osaka | Japan | 0 | 0 | 0 | 0 | 0 | – |
| Prague | Czechia | 0 | 0 | 5 | 5 | 5 | Summer programs (5) |
| Quito | Ecuador | 0 | 0 | 0 | 0 | 0 | – |
| Rio de Janeiro | Brazil | 1 | 1 | 1 | 1 | 1 | Competitions (1) |
| San José | Costa Rica | 0 | 0 | 0 | 0 | 0 | – |
| Santiago | Chile | 0 | 0 | 1 | 1 | 1 | Summer programs (1) |
| Sydney | Australia | 0 | 0 | 5 | 5 | 5 | Events (1), Summer programs (4) |
| Tashkent | Uzbekistan | 0 | 0 | 0 | 0 | 0 | – |
| Tbilisi | Georgia | 1 | 1 | 1 | 1 | 1 | Competitions (1) |
| Tunis | Tunisia | 0 | 0 | 0 | 0 | 0 | – |
| Wellington | New Zealand | 1 | 1 | 1 | 1 | 1 | Competitions (1) |
| Yaoundé | Cameroon | 0 | 0 | 0 | 0 | 0 | – |
| Ziguinchor | Senegal | 1 | 1 | 1 | 1 | 1 | Research (1) |
| Accra | Ghana | 2 | 2 | 2 | 2 | 2 | Competitions (1), Events (1) |
| Almaty | Kazakhstan | 2 | 2 | 2 | 2 | 2 | Competitions (2) |
| Amsterdam | The Netherlands | 6 | 7 | 7 | 7 | 7 | Internships (7) |
| Auckland | New Zealand | 2 | 2 | 2 | 2 | 2 | Competitions (1), Internships (1) |
| Austin | United States | 5 | 5 | 5 | 5 | 5 | Internships (3), Research (1), Summer programs (1) |
| Bangkok | Thailand | 8 | 8 | 8 | 8 | 8 | Internships (7), Research (1) |
| Barcelona | Spain | 4 | 2 | 2 | 2 | 2 | Hackathons (1), Internships (1) |
| Beijing | China | 2 | 2 | 2 | 2 | 2 | Internships (2) |
| Bengaluru | India | 12 | 13 | 13 | 13 | 12 | Hackathons (2), Internships (8), Workshops (2) |
| Berkeley | United States | 4 | 4 | 4 | 5 | 5 | Summer programs (5) |
| Berlin | Germany | 5 | 5 | 5 | 5 | 5 | Internships (3), Workshops (2) |
| Boston | United States | 4 | 4 | 4 | 4 | 4 | Internships (4) |
| Budapest | Hungary | 6 | 6 | 6 | 6 | 6 | Competitions (1), Internships (5) |
| Cairo | Egypt | 2 | 2 | 2 | 2 | 2 | Competitions (1), Internships (1) |
| Calgary | Canada | 6 | 6 | 7 | 7 | 7 | Hackathons (1), Internships (4), Volunteering (2) |
| Cape Town | South Africa | 3 | 3 | 3 | 3 | 3 | Internships (3) |
| Casablanca | Morocco | 2 | 2 | 2 | 2 | 2 | Internships (1), Research (1) |
| Chicago | United States | 3 | 2 | 2 | 3 | 3 | Internships (1), Summer programs (1), Workshops (1) |
| Doha | Qatar | 2 | 2 | 2 | 2 | 2 | Competitions (1), Internships (1) |
| Dresden | Germany | 3 | 2 | 2 | 2 | 2 | Internships (2) |
| Dubai | United Arab Emirates | 6 | 6 | 6 | 6 | 6 | Internships (6) |
| Dublin | Ireland | 6 | 7 | 7 | 7 | 7 | Hackathons (2), Internships (5) |
| Hanoi | Vietnam | 3 | 3 | 3 | 3 | 3 | Competitions (1), Internships (2) |
| Helsinki | Finland | 4 | 3 | 3 | 3 | 3 | Hackathons (1), Internships (1), Workshops (1) |
| Ho Chi Minh City | Vietnam | 8 | 9 | 9 | 9 | 9 | Internships (9) |
| Hong Kong | Hong Kong | 3 | 3 | 5 | 5 | 5 | Competitions (2), Hackathons (1), Internships (2) |
| Istanbul | Turkey | 2 | 3 | 3 | 3 | 3 | Internships (3) |
| Jakarta | Indonesia | 3 | 3 | 3 | 3 | 3 | Internships (3) |
| Kuala Lumpur | Malaysia | 8 | 8 | 8 | 7 | 7 | Internships (7) |
| Lincoln | United States | 4 | 4 | 4 | 2 | 2 | Internships (1), Summer programs (1) |
| London | United Kingdom | 17 | 25 | 25 | 25 | 25 | Hackathons (5), Internships (20) |
| Los Angeles | United States | 3 | 3 | 3 | 3 | 3 | Internships (3) |
| Madrid | Spain | 2 | 1 | 1 | 1 | 1 | Internships (1) |
| Milan | Italy | 5 | 5 | 5 | 5 | 5 | Internships (5) |
| Montréal | Canada | 5 | 5 | 6 | 6 | 6 | Hackathons (1), Internships (3), Summer programs (2) |
| Mumbai | India | 2 | 2 | 2 | 2 | 2 | Competitions (1), Internships (1) |
| Munich | Germany | 9 | 9 | 9 | 9 | 9 | Hackathons (1), Internships (8) |
| Nairobi | Kenya | 4 | 4 | 4 | 4 | 4 | Competitions (1), Events (2), Research (1) |
| New York | United States | 16 | 24 | 24 | 24 | 24 | Hackathons (4), Internships (20) |
| Oslo | Norway | 2 | 5 | 5 | 5 | 5 | Internships (5) |
| Paris | France | 13 | 18 | 18 | 18 | 18 | Hackathons (1), Internships (17) |
| Philadelphia | United States | 4 | 4 | 5 | 4 | 4 | Hackathons (2), Internships (2) |
| Riyadh | Saudi Arabia | 4 | 4 | 4 | 4 | 4 | Internships (4) |
| San Francisco | United States | 5 | 5 | 5 | 5 | 5 | Hackathons (4), Internships (1) |
| San Jose | United States | 6 | 6 | 6 | 6 | 6 | Internships (6) |
| São Paulo | Brazil | 5 | 5 | 5 | 5 | 5 | Internships (2), Research (3) |
| Seattle | United States | 9 | 9 | 9 | 8 | 8 | Internships (7), Workshops (1) |
| Seoul | South Korea | 14 | 14 | 14 | 15 | 15 | Events (7), Internships (1), Workshops (7) |
| Shanghai | China | 12 | 20 | 20 | 20 | 20 | Internships (20) |
| Singapore | Singapore | 15 | 22 | 22 | 22 | 21 | Competitions (1), Internships (20) |
| Stockholm | Sweden | 2 | 2 | 2 | 2 | 2 | Hackathons (2) |
| Taipei | Taiwan | 10 | 10 | 10 | 10 | 10 | Internships (9), Workshops (1) |
| Tokyo | Japan | 13 | 14 | 14 | 14 | 13 | Internships (13) |
| Toronto | Canada | 7 | 7 | 13 | 13 | 13 | Competitions (1), Hackathons (1), Internships (5), Summer programs (6) |
| Vancouver | Canada | 5 | 5 | 5 | 5 | 5 | Internships (5) |
| Vienna | Austria | 2 | 2 | 2 | 1 | 1 | Internships (1) |
| Warsaw | Poland | 3 | 3 | 3 | 3 | 3 | Hackathons (1), Internships (2) |
| Zurich | Switzerland | 5 | 5 | 5 | 5 | 5 | Hackathons (1), Internships (4) |
