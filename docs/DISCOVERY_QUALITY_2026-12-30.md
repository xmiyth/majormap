# Production discovery quality · 2026-12-30

The same 100 saved locations were checked at 2026-12-30T19:49:38.970Z and 2026-12-30T20:02:42.680Z. Both checks used the public production catalog, the Local filters and recurring-series grouping. Nearby, remote, national, demo and expired items were excluded. Each number is an exact-city count. No test location was added.

| Measure | Before | After | Change |
|---|---|---|---|
| Distinct listings | 327 | 349 | +22 |
| Cities with at least two | 50 | 58 | +8 |
| Cities with zero | 30 | 22 | -8 |
| Cities with one | 20 | 20 | 0 |
| Cities with at least ten | 9 | 9 | 0 |
| Countries with at least one | 48 | 53 | +5 |

The [previous report](worldwide-discovery-100-2026-12-30.md) counted 328. A Paris workshop passed its verification expiry at 19:14 UTC, before this release. The result is a gain of 21 against that report and 22 against the fresh baseline. All 22 additions were outside internships. The internship share fell from 76.1% to 71.3%.

The deployed inventory and current app filters agree in every city. The app code from `06aa689` showed 348 listings on the same public data. It collapsed one of the two Lekkside stops that use the same registration URL. The updated filter keeps different confirmed cities separate and still counts one occurrence of a series per city. Older installed builds need the client update. Both filters gave 58 cities with at least two.

Eight priority cities reached two or more, including Accra from zero and Nairobi from one to four. Almaty, Auckland, Cairo, Casablanca, Doha and Mumbai each moved from one to two. Seven additional cities went from zero to one. No city lost coverage during the measured release window. The number with 10 or more remained at nine. No new scholarship, hackathon, summer program or volunteering listing passed all checks in this window.

## Categories

| Category | Before | After | Change | Cities after |
|---|---|---|---|---|
| Internships | 249 | 249 | 0 | 57 |
| Competitions | 3 | 19 | +16 | 18 |
| Hackathons | 29 | 29 | 0 | 17 |
| Research | 12 | 14 | +2 | 12 |
| Summer programs | 9 | 9 | 0 | 5 |
| Volunteering | 2 | 2 | 0 | 1 |
| Scholarships | 0 | 0 | 0 | 0 |
| Events | 7 | 11 | +4 | 4 |
| Workshops | 16 | 16 | 0 | 9 |

## City results

The 50 priority locations appear first. Empty category counts are omitted. The last column shows the most recent deep discovery status recorded before the release, plus any candidate rejection counts. Provider coverage can be missing even after a successful search.

| City | Country | Before | After | Categories after | Initial diagnostic for priority cities |
|---|---|---|---|---|---|
| Accra | Ghana | 0 | 2 | Events (1), Competitions (1) | coverage pending |
| Astana | Kazakhstan | 0 | 0 | – | coverage pending |
| Bishkek | Kyrgyzstan | 0 | 1 | Competitions (1) | unsupported city |
| Bogotá | Colombia | 0 | 0 | – | coverage pending |
| Busan | South Korea | 0 | 0 | – | unsupported city · 4 wrong city |
| Copenhagen | Denmark | 0 | 0 | – | no eligible open events · 3 physical locality unconfirmed |
| Dakar | Senegal | 0 | 0 | – | coverage pending · 1 wrong city or country |
| Dar es Salaam | Tanzania | 0 | 1 | Competitions (1) | coverage pending |
| Dhaka | Bangladesh | 0 | 0 | – | coverage pending |
| Johannesburg | South Africa | 0 | 0 | – | unsupported city |
| Karachi | Pakistan | 0 | 0 | – | unsupported city |
| Kigali | Rwanda | 0 | 0 | – | coverage pending |
| Lagos | Nigeria | 0 | 0 | – | coverage pending |
| Lima | Peru | 0 | 0 | – | coverage pending |
| Manila | Philippines | 0 | 0 | – | no eligible open events |
| Melbourne | Australia | 0 | 0 | – | coverage pending · 1 wrong city or country |
| New Delhi | India | 0 | 1 | Events (1) | no matching events |
| Osaka | Japan | 0 | 0 | – | coverage pending |
| Prague | Czechia | 0 | 0 | – | no eligible open events |
| Quito | Ecuador | 0 | 0 | – | coverage pending |
| Rio de Janeiro | Brazil | 0 | 1 | Competitions (1) | coverage pending |
| San José | Costa Rica | 0 | 0 | – | coverage pending · 1 wrong city or country |
| Santiago | Chile | 0 | 0 | – | unsupported city |
| Sydney | Australia | 0 | 0 | – | no eligible open events · 3 physical locality unconfirmed |
| Tashkent | Uzbekistan | 0 | 0 | – | unsupported city |
| Tbilisi | Georgia | 0 | 1 | Competitions (1) | unsupported city |
| Tunis | Tunisia | 0 | 0 | – | coverage pending |
| Wellington | New Zealand | 0 | 1 | Competitions (1) | coverage pending |
| Yaoundé | Cameroon | 0 | 0 | – | unsupported city |
| Ziguinchor | Senegal | 0 | 1 | Research (1) | unsupported city |
| Addis Ababa | Ethiopia | 1 | 1 | Research (1) | coverage pending |
| Algiers | Algeria | 1 | 1 | Research (1) | unsupported city |
| Almaty | Kazakhstan | 1 | 2 | Competitions (2) | published |
| Auckland | New Zealand | 1 | 2 | Internships (1), Competitions (1) | coverage pending · 1 wrong city or country |
| Bremerton | United States | 1 | 1 | Competitions (1) | unsupported city |
| Buenos Aires | Argentina | 1 | 1 | Internships (1) | no eligible open events |
| Bujumbura | Burundi | 1 | 1 | Research (1) | unsupported city · 1 wrong city or country |
| Cairo | Egypt | 1 | 2 | Internships (1), Competitions (1) | no matching events |
| Casablanca | Morocco | 1 | 2 | Research (1), Internships (1) | coverage pending |
| Doha | Qatar | 1 | 2 | Internships (1), Competitions (1) | coverage pending |
| Kampala | Uganda | 1 | 1 | Research (1) | unsupported city |
| Kathmandu | Nepal | 1 | 1 | Research (1) | unsupported city |
| Lahore | Pakistan | 1 | 1 | Hackathons (1) | unsupported city · 1 wrong city or country |
| Lisbon | Portugal | 1 | 1 | Internships (1) | no eligible open events · 4 student participation unconfirmed, 1 wrong city or country, 3 physical locality unconfirmed |
| Medellín | Colombia | 1 | 1 | Research (1) | coverage pending |
| Mexico City | Mexico | 1 | 1 | Internships (1) | no eligible open events · 1 physical locality unconfirmed |
| Miami | United States | 1 | 1 | Hackathons (1) | published · 4 student participation unconfirmed, 1 wrong venue city, 1 wrong city or country, 2 physical locality unconfirmed |
| Mumbai | India | 1 | 2 | Internships (1), Competitions (1) | no eligible open events · 3 physical locality unconfirmed |
| Nairobi | Kenya | 1 | 4 | Research (1), Events (2), Competitions (1) | no eligible open events · 3 student participation unconfirmed |
| Norfolk | United States | 1 | 1 | Internships (1) | unsupported city · 1 wrong city or country |
| Beijing | China | 2 | 2 | Internships (2) | – |
| Hanoi | Vietnam | 2 | 3 | Internships (2), Competitions (1) | – |
| Hong Kong | Hong Kong | 2 | 3 | Internships (2), Competitions (1) | – |
| Istanbul | Turkey | 2 | 2 | Internships (2) | – |
| Madrid | Spain | 2 | 2 | Internships (2) | – |
| Oslo | Norway | 2 | 2 | Internships (2) | – |
| Stockholm | Sweden | 2 | 2 | Hackathons (2) | – |
| Vienna | Austria | 2 | 2 | Internships (2) | – |
| Cape Town | South Africa | 3 | 3 | Internships (3) | – |
| Chicago | United States | 3 | 3 | Internships (1), Summer programs (1), Workshops (1) | – |
| Dresden | Germany | 3 | 3 | Internships (3) | – |
| Jakarta | Indonesia | 3 | 3 | Internships (3) | – |
| Los Angeles | United States | 3 | 3 | Internships (3) | – |
| Warsaw | Poland | 3 | 3 | Hackathons (1), Internships (2) | – |
| Barcelona | Spain | 4 | 4 | Internships (3), Hackathons (1) | – |
| Berkeley | United States | 4 | 4 | Summer programs (4) | – |
| Boston | United States | 4 | 4 | Internships (4) | – |
| Helsinki | Finland | 4 | 4 | Internships (2), Hackathons (1), Workshops (1) | – |
| Lincoln | United States | 4 | 4 | Internships (3), Summer programs (1) | – |
| Philadelphia | United States | 4 | 4 | Internships (3), Hackathons (1) | – |
| Riyadh | Saudi Arabia | 4 | 4 | Internships (4) | – |
| Austin | United States | 5 | 5 | Summer programs (1), Internships (3), Research (1) | – |
| Berlin | Germany | 5 | 5 | Workshops (2), Internships (3) | – |
| Budapest | Hungary | 5 | 6 | Internships (5), Competitions (1) | – |
| Milan | Italy | 5 | 5 | Internships (5) | – |
| Montréal | Canada | 5 | 5 | Summer programs (2), Internships (3) | – |
| San Francisco | United States | 5 | 5 | Hackathons (4), Internships (1) | – |
| São Paulo | Brazil | 5 | 5 | Research (3), Internships (2) | – |
| Vancouver | Canada | 5 | 5 | Internships (5) | – |
| Zurich | Switzerland | 5 | 5 | Internships (4), Hackathons (1) | – |
| Amsterdam | The Netherlands | 6 | 6 | Internships (6) | – |
| Calgary | Canada | 6 | 6 | Internships (4), Volunteering (2) | – |
| Dubai | United Arab Emirates | 6 | 6 | Internships (6) | – |
| Dublin | Ireland | 6 | 6 | Internships (5), Hackathons (1) | – |
| San Jose | United States | 6 | 6 | Internships (6) | – |
| Toronto | Canada | 7 | 7 | Internships (5), Competitions (1), Hackathons (1) | – |
| Bangkok | Thailand | 8 | 8 | Internships (7), Research (1) | – |
| Ho Chi Minh City | Vietnam | 8 | 8 | Internships (8) | – |
| Kuala Lumpur | Malaysia | 8 | 8 | Internships (8) | – |
| Munich | Germany | 9 | 9 | Hackathons (1), Internships (8) | – |
| Seattle | United States | 9 | 9 | Internships (8), Workshops (1) | – |
| Taipei | Taiwan | 10 | 10 | Workshops (1), Internships (9) | – |
| Bengaluru | India | 12 | 12 | Workshops (2), Internships (8), Hackathons (2) | – |
| Shanghai | China | 12 | 12 | Internships (12) | – |
| Paris | France | 13 | 13 | Internships (12), Hackathons (1) | – |
| Tokyo | Japan | 13 | 13 | Internships (12), Workshops (1) | – |
| Seoul | South Korea | 14 | 14 | Workshops (6), Events (7), Internships (1) | – |
| Singapore | Singapore | 14 | 15 | Internships (12), Hackathons (1), Workshops (1), Competitions (1) | – |
| New York | United States | 16 | 16 | Hackathons (4), Internships (12) | – |
| London | United Kingdom | 17 | 17 | Internships (12), Hackathons (5) | – |

## Newly visible listings

| City | Category | Provider | Organizer link |
|---|---|---|---|
| Almaty | Competitions | scholarscup | [World Scholar’s Cup 2027 – Almaty Regional Round, Senior Division](https://registration.scholarscup.org/onlineregistration.html?round=2027-almaty) |
| Singapore | Competitions | scholarscup | [World Scholar’s Cup 2027 – Singapore Regional Round, Senior Division](https://registration.scholarscup.org/onlineregistration.html?round=2027-singapore) |
| Nairobi | Events | uniserv | [International Education Fair: January 2027](https://uniserveducation.com/events/international-education-fair-january-2027) |
| Nairobi | Events | lekkside | [Nairobi International Education Fair February 2027](https://www.lekksideexpo.com/) |
| Nairobi | Competitions | scholarscup | [World Scholar’s Cup 2027 – Nairobi Regional Round, Senior Division](https://registration.scholarscup.org/onlineregistration.html?round=2027-nairobi-brookhouse) |
| Accra | Events | lekkside | [Accra International Education Fair February 2027](https://www.lekksideexpo.com/) |
| Accra | Competitions | scholarscup | [World Scholar’s Cup 2027 – Accra Regional Round, Senior Division](https://registration.scholarscup.org/onlineregistration.html?round=2027-accra) |
| Cairo | Competitions | scholarscup | [World Scholar’s Cup 2027 – Cairo Regional Round, Senior Division](https://registration.scholarscup.org/onlineregistration.html?round=2027-cairo) |
| Casablanca | Research | summa | [Mathematical Modeling and Artificial Intelligence for Health and Environmental Sciences](https://cimpa.info/en/ecoles/modelisation-mathematiques-et-intelligence-artificielle-au-service-des-sciences-de-la-sante) |
| Dar es Salaam | Competitions | scholarscup | [World Scholar’s Cup 2027 – Dar es Salaam Regional Round, Senior Division](https://registration.scholarscup.org/onlineregistration.html?round=2027-dar-es-salaam) |
| Ziguinchor | Research | summa | [Collaborative Workshop on Geometry, Algebra, Number Theory and Applications](https://cimpa.info/en/ecoles/atelier-collaboratif-en-geometrie-algebre-theorie-des-nombres-et-applications) |
| Bishkek | Competitions | scholarscup | [World Scholar’s Cup 2027 – Bishkek Regional Round, Senior Division](https://registration.scholarscup.org/onlineregistration.html?round=2027-bishkek) |
| Hanoi | Competitions | scholarscup | [World Scholar’s Cup 2027 – Hanoi Regional Round, Senior Division](https://registration.scholarscup.org/onlineregistration.html?round=2027-hanoi) |
| Mumbai | Competitions | scholarscup | [World Scholar’s Cup 2027 – Mumbai Regional Round, Senior Division](https://registration.scholarscup.org/onlineregistration.html?round=2027-mumbai) |
| New Delhi | Events | educationindia | [Beyond the Brochure: Explore Cybersecurity](https://educationusa.in/event/beyond-the-brochure-explore-cybersecurity/) |
| Hong Kong | Competitions | scholarscup | [World Scholar’s Cup 2027 – Hong Kong Regional Round, Senior Division](https://registration.scholarscup.org/onlineregistration.html?round=2027-hong-kong) |
| Doha | Competitions | scholarscup | [World Scholar’s Cup 2027 – Doha Regional Round, Senior Division](https://registration.scholarscup.org/onlineregistration.html?round=2027-doha) |
| Tbilisi | Competitions | scholarscup | [World Scholar’s Cup 2027 – Tbilisi Regional Round, Senior Division](https://registration.scholarscup.org/onlineregistration.html?round=2027-tbilisi) |
| Budapest | Competitions | scholarscup | [World Scholar’s Cup 2027 – Budapest Regional Round, Senior Division](https://registration.scholarscup.org/onlineregistration.html?round=2027-budapest) |
| Rio de Janeiro | Competitions | scholarscup | [World Scholar’s Cup 2027 – Rio de Janeiro Regional Round, Senior Division](https://registration.scholarscup.org/onlineregistration.html?round=2027-rio-de-janeiro) |
| Auckland | Competitions | scholarscup | [World Scholar’s Cup 2027 – Auckland Regional Round, Senior Division](https://registration.scholarscup.org/onlineregistration.html?round=2027-auckland) |
| Wellington | Competitions | scholarscup | [World Scholar’s Cup 2027 – Wellington Regional Round, Senior Division](https://registration.scholarscup.org/onlineregistration.html?round=2027-wellington) |

## Automatic checks

| Provider | Checked cities | Matched | Accepted | Earliest check (UTC) | Latest check (UTC) | Next interval (hours) |
|---|---|---|---|---|---|---|
| scholarscup | 100 | 24 | 16 | 2026-12-30T19:59:01.072Z | 2026-12-30T19:59:01.072Z | 12 |
| educationindia | 3 | 1 | 1 | 2026-12-30T20:01:03.799Z | 2026-12-30T20:01:03.799Z | 12 |
| uniserv | 1 | 1 | 1 | 2026-12-30T20:00:00.919Z | 2026-12-30T20:00:00.919Z | 12 |
| lekkside | 5 | 4 | 2 | 2026-12-30T20:02:06.632Z | 2026-12-30T20:02:06.632Z | 12 |
| summa | 100 | 33 | 21 | 2026-12-30T12:21:05.445Z | 2026-12-30T19:58:00.677Z | 12 |
| atlas | 100 | 101 | 3 | 2026-12-30T10:30:08.016Z | 2026-12-30T12:39:05.024Z | 12 |
| osmcal | 100 | 0 | 0 | 2026-12-30T10:17:01.204Z | 2026-12-30T11:13:01.211Z | 12 |
| linkedevents | 1 | 10 | 1 | 2026-12-30T12:26:04.054Z | 2026-12-30T12:26:04.054Z | 12 |
| volunteerconnector | 4 | 2 | 2 | 2026-12-30T12:24:03.256Z | 2026-12-30T12:24:03.256Z | 12 |

The public catalog had 502 of 502 active listings with complete English caches. The hash and every displayed detail were checked against the source fields. Within this city sample, 349 of 349 had valid caches.

## First automatic runs after the release

The backend release completed at 19:57:26 UTC. These are automatic job measurements. The duration includes network waits. Upserts include existing records. No search jobs were manually triggered.

| Source | Finished UTC | Status | Cities | Scanned | Requests | Response bytes | Elapsed ms | Upserts |
|---|---|---|---|---|---|---|---|---|
| Summa | 2026-12-30T19:58:00.677Z | checked | 5 | 246 | 1 | 1512941 | 674 | 3 |
| World Scholar’s Cup | 2026-12-30T19:59:01.072Z | checked | 100 | 146 | 4 | 610598 | 1072 | 16 |
| Uniserv | 2026-12-30T20:00:00.919Z | checked | 1 | 3 | 3 | 743913 | 919 | 1 |
| EducationUSA India | 2026-12-30T20:01:03.799Z | checked | 3 | 20 | 7 | 442287 | 3798 | 1 |
| Lekkside | 2026-12-30T20:02:06.632Z | checked | 5 | 7 | 6 | 1091365 | 6632 | 2 |

At 2026-12-30T20:02:24.391519+00:00 the budget showed 186 of 900 monthly Brave attempts, 36 today and 16 of 16 AI calls today. Both counts were unchanged from the pre-release reading. The backend timer recorded 0 failed batches for the UTC day.

Cloudflare analytics showed 51 Worker requests and 0 errors in the measurement window starting 15:49:20 UTC. The maximum one-minute CPU p99 was 3.811 ms. Of those requests, 2 were measured after the Worker release at 19:50:21 UTC. Their highest reported CPU time was 2.935 ms. Last measured minute was 2026-12-30T20:00:00Z. This short sample does not establish sustained performance or a second full refresh for the new sources.

## What changed

The pre-release queue contained 30 cities with no exact result and 20 with one. Of those 50, FounderCal lacked city coverage in 40. The local hackathon feed marked 17 cities unsupported, 25 pending and six failed. The retained candidate reasons included 14 wrong-city, country or venue decisions, 15 missing physical-locality checks and 11 unconfirmed student audiences. These are the latest recorded samples, not lifetime rejection totals.

- The [World Scholar’s Cup calendar](https://calendar.scholarscup.org/) and [organizer FAQ](https://scholarscup.org/faq/) must agree on dates and eligibility for the Senior Division. The public calendar must have an update within 24 hours. The check uses an exact city component in the venue address and requires open registration. Multiple rounds count once per city and season. The separate noindex service is excluded.
- [Uniserv Education](https://uniserveducation.com/events) requires two matching sets of public event facts, an enabled choice for the city, a free ticket offer and an explicit student audience.
- [EducationUSA India](https://educationusa.in/events/) requires an advertised RSS feed, registration link, student audience, calendar time and physical venue that agree with the event page.
- [Lekkside](https://www.lekksideexpo.com/) requires a matching stop on the [student calendar](https://educationfair.com.ng/students-parents-education-fair-registration/), an available free offer and the public registration portal. The interactive form was checked separately in a browser. Automatic checks stop before opening or submitting a form. The app uses the working registration portal. Dates have day precision where clocks differ. Ikeja was excluded from Lagos. The Kampala venue was unspecified and the Kigali dates conflicted.
- [Summa](https://summamap.com/) is used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Eligible French abstracts enter the English cache with their source text preserved. The date, venue, explicit English eligibility and funding checks still apply. The parser revision rechecked only sparse locations with previously rejected matches. One existing program in Kampala was refreshed.
- [Connpass terms](https://connpass.com/term/) restrict automated collection to authorized API access. The non-API calendar reader and search target were removed. No approved production monitor targeted that host. Ten additional languages have deterministic search terms. Existing custom query plans remain intact. These vocabulary changes are available on subsequent passes. No additional Brave searches were forced.

## Efficiency and limits

The Worker uses version `16ab5030-c575-4cd4-a0c3-bdabbacb8003`, on its existing five-minute Cloudflare Free trigger. The shared calendars run on the existing backend timer, with retry holds and a 12-hour interval after success. No extra scheduled Worker or paid service was added. At the final backend check, all 100 direct checks were within 12 hours and all deep checks were within 24 hours. No direct or deep job was overdue.

An offline replay of 145 records reduced serialized translation input from 121,087 to 97,702 bytes (19.3%) and fields from 572 to 471. Both runs used 13 simulated batches. The improvement is in prompt size. It does not establish fewer billed calls. Only identical fields and explicitly recognized English templates bypass translation. The reviewed cache update completed two French records and three already-English catalog entries after validating the current source hashes. It did not change availability, deadlines or source links.

TypeScript, 139 application tests including isolated PocketBase, and 85 worker and provider tests passed. The 16 installed backend file hashes matched the tested files. No test rows or profiles were created in production.
