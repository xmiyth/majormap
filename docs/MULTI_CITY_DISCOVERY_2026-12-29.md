# Multi-city discovery on December 29, 2026

The [production snapshot](multi-city-discovery-2026-12-29.json) records exact counts, publication links, provider checks, scheduled refreshes and Worker measurements. All times are UTC. The starting point is the [earlier December 29 release](WORLDWIDE_DISCOVERY_2026-12-29.md).

## Results at 10:30 UTC

The public catalog had **132 distinct exact-city listings across 37 locations**, up from 85 across the original 18. The 19 newly tested cities supplied 43 of the 47 additions. The other four were three in São Paulo and one in Nairobi. The newly integrated sources accounted for 14 additions across the full sample. The existing feeds supplied 33. All results remained visible after the test account was deleted.

| Count | Cities in the new test |
| ---: | --- |
| 5 | Austin, Bangkok, Seattle |
| 4 | Lincoln, Philadelphia, Vancouver |
| 3 | Chicago, Montréal |
| 2 | Dresden |
| 1 | Addis Ababa, Bremerton, Kampala, Kathmandu, Lahore, Lisbon, Medellín, Norfolk |
| 0 | Lima, Sydney |

The 19 cities cover 12 countries on six continents. First automatic checks took a median 84 seconds. Among the 17 cities with a publication the median first publication took 87 seconds. Among the nine with a second publication the median time to two was 85 seconds. The slowest first and second publications took 935 and 326 seconds respectively.

The new cities had 30 internships, five research opportunities, three summer programs, two workshops, two hackathons and one competition. Five listings explicitly identified grades 9–12 or a subset of those grades. Across all 37 cities, 35 had at least one listing, 25 had two or more, 19 had multiple categories and Seoul alone reached ten. There were matches in 23 of the 25 countries.

All 37 cities completed direct and shared checks. The 21 backend batches during the observation window recorded zero failures. Each new feed scheduled its next run 12 hours after its successful check. A full second production cycle had not elapsed. The independent deep-search path completed 19 locations including Seattle, with zero overdue repeat searches. Eighteen first searches remained queued at the daily cap of 24. The Brave counter stayed at 138 of 900. All 49 backend file hashes matched the local tree.

The app returned 268 active records across all scopes. Of those, 265 had complete validated English caches. The pending records were the Chicago and Lahore listings and a country-level competition. All 14 publications from the added sources had valid caches.

Cloudflare analytics reported eight successful scheduled invocations from 09:55 through 10:30, with zero errors and a maximum reported minute-level p99 CPU of 2.85 ms. The Worker remained on its existing Free deployment. Provider network and CPU work runs on the existing backend. The production batch timings below measure elapsed time, including network waits.

## What changed

The existing PocketBase timer reads shared sources for up to 40 due cities, prioritizing places with fewer than two results. Each feed keeps a separate 12-hour clock. A failed read backs off for at least two hours and honors longer Retry-After values. Successful reads refresh verification in place. New program records expire by the application cutoff, event start or 36 hours after checking, whichever comes first. The original Hack Club path retains its shorter of start time and 48-hour lifetime. The Worker schedule, infrastructure, UI and monthly Brave cap are unchanged.

| Source | Publication evidence and result |
| --- | --- |
| [Summa](https://summamap.com/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | The [public editions feed](https://summamap.com/api/opportunities.json) must have a recent scan and deadline refresh. Require one explicit city and country, matching venue text, in-person delivery, open status, current dates and student eligibility. Skip ambiguous sessions. The first 243 editions gave nine research programs and one summer school. |
| [OpenStreetMap Calendar](https://osmcal.org/documentation/) | Join its [events API](https://osmcal.org/static/api.html) and [calendar](https://osmcal.org/events.ics) on event ID. Require a physical venue, student or newcomer access and a mapping activity. Reject online, closed or ambiguous events. All 142 events were screened. None qualified in the test cities. |
| [Hack Club active programs](https://github.com/hackclub/events-api) | Match the [high-school directory](https://hackathons.hackclub.com/data/) to an active program, a public sign-up form, dates, location, eligibility and an available organizer offer. Of 47 active programs, one matched. [PHANTOM](https://phantom.hackclub.com/) requires 50 hours of project work to earn an invitation. |
| [Atlas of Opportunity](https://www.atlasofopportunity.org/) · CC BY | The [public finder](https://www.atlasofopportunity.org/finder) supplied 5,931 readable high-school records. Search categories include scholarships, competitions, volunteering, research, summer programs, hackathons, workshops and internships. A source note and the organizer page must agree on a full deadline, with explicit open admission. The adapter reads public data as text, checks robots rules and follows no redirects. It examines up to six organizer sites on an idle timer run. Three passed. |

The first shared run at 10:15:01 covered 33 cities in 1.759 seconds. It read 1,666,353 bytes in three research and mapping requests. The additional Hack Club checks used three more requests in the equivalent live adapter test. The subsequent scan at 10:23:04 picked up four additional cities. At 10:28:06 the Atlas check covered all 37 cities in 6.322 seconds and read 6,177,451 bytes in nine requests. Those sizes are decoded payloads. Each invocation remains bounded by 24 requests, a 40-second network deadline and a 96 MiB Node heap setting. These limits are separate from the Worker CPU measurements.

## Verification decisions

- [Technical University of Kenya](https://sites.google.com/tukenya.ac.ke/dft2027) confirms the Nairobi research school and its February 28, 2027 cutoff. Financial support is conditional.
- The [official Almaty olympiad invitation](https://izho.kz/invitation-letter/) closed full registration on December 13. Atlas's month-end estimate would have incorrectly included this competition.
- The [Bremerton fair](https://wssef.org/registration-info-forms/), [Lincoln summer program](https://www.wesleyansummergiftedprogram.org/) and [Austin summer program](https://www.mccombs.utexas.edu/undergraduate-programs/bba/academics/summer-high-school-programs/) confirmed March 15, June 6 and February 1, 2027 respectively. MajorMap hides date-only deadlines at the start of that UTC day.
- [Open Scholarships](https://github.com/Grudged/open-scholarships) had six future dated listings in the reviewed snapshot and no verified exact-city offering for this cohort. The separate [offline hackathon feed](https://webdevharsha.github.io/open-hackathons-api/) had eight past events. Neither was added to local publication.
- Funding attached to a research school is kept in its cost details. It does not create a separate scholarship. There were no new exact-city scholarships or volunteer opportunities.

## Measurement method

A single disposable profile saved 15 previously unseen cities across six continents, then four more US cities selected to exercise high-school source checks. All 19 were absent from the earlier location queue and had zero public exact matches before selection. There were no manual discovery runs, direct database inserts or forced refreshes. These measurements apply to the selected cities.

The read-only verifier uses the app’s catalog conversion, grouping and Local filter. Counts exclude online, nearby and nationwide options, expired listings and recurring sessions. Grades measure explicit grade tags. Admission, places and eligibility for an individual student remain subject to organizer rules. Publication latency uses the saved preference response time and the published record’s import time. It includes deployment wait time for new sources. The two timed cohorts are independent, so the two-listing median can be lower than the first-listing median.

The local test suite passed 135 app and backend tests, 64 adapter tests and TypeScript checking. The isolated 1,000-account test admitted one shared job for identical preferences, retained all 1,000 distinct locations and processed 100 direct claims. A clock-controlled database test rechecked one successful source without duplicating its row or resetting its import time while a failed provider remained on backoff.
