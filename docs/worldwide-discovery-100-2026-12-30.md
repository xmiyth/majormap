# MajorMap worldwide discovery, December 30, 2026

At 15:17 UTC the updated app filter returned **328 distinct exact-city opportunities** across 100 cities in 67 countries. The 100-city baseline had 132. The number of cities with at least two rose from 25 to 50. Nine reached ten or more. Thirty still had none and twenty had one. The [verification data](worldwide-discovery-100-2026-12-30.json) includes per-city timestamps, public source links, deadlines, cache status and additions and removals.

## What was measured

All dates and times are UTC. The December 29 baseline covered the same 100 places before saving 63 previously unseen locations through the normal preference API. The disposable account was removed. No manual discovery runs, forced expiry or production clock changes were used. Measurements exclude nearby, online and nationwide opportunities. The app groups recurring sessions before counting exact matches. The baseline includes the 37 previously tested cities, so the increase includes expansion to new cities as well as new sources and deeper refreshes.

| Observation | Exact listings | Cities with two or more | Cities with ten or more | Empty cities |
| --- | ---: | ---: | ---: | ---: |
| Dec 29 11:01 baseline | 132 | 25 | 1 | 65 |
| Dec 29 13:48 initial pass | 235 | 50 | 1 | 31 |
| Dec 30 07:38 first refresh snapshot | 299 | 49 | 6 | 30 |
| Dec 30 14:09 second refresh snapshot | 329 | 50 | 9 | 30 |
| Dec 30 15:17 after expiry | 328 | 50 | 9 | 30 |

The initial pass and the first refresh snapshot used the earlier client. The final client distinguishes independent Summa editions that share a nomination portal. Replaying the previous client against the same ID-sorted final data produced 322 listings and 49 cities with two or more. Six programs become visible with the updated code. These are existing public records. No mobile release was issued during verification.

The 63 new locations span 54 countries on six continents. They finished with 132 listings and 26 cities reached two. The median time from saving to the first observed automated check was 136 seconds. Of the 63, 34 had a listing in the initial pass, with a median first publication time of 572 seconds. For the 25 that reached two on that pass the median was 627 seconds. These estimates use surviving records and recorded check times, which may be later than the first underlying attempt.

## Queue and resource use

Daily discovery admissions had reached 24 while the separate monthly Brave ledger had capacity. The catch-up rule excluded unsearched locations after a preference changed. Low-coverage cities can now take spare scheduled search turns. The existing idle backend timer handles provider-only turns separately, without a Brave permit or model reservation. All 18 original waiting locations completed deep checks, as did all 100 cities overall. A deep check can finish without spending a search request. There were 23 overdue deep checks at the first refresh snapshot, zero at the second, and 0 at the final observation. There were 0 overdue direct checks at the end.

Brave moved from 138 to 186 of 900 December attempts. The December 30 counters at the last observation were 55 of 80 scheduled jobs, 14 of 16 AI calls and 73 of 180 backend-only turns. The Cloudflare Worker remained on its existing version and plan. From December 29 11:00 to December 30 15:15, Cloudflare returned 333 measured invocations with zero errors or failed statuses. Across reported one-minute CPU p99 values, the 95th percentile was 4.183 ms and the maximum was 6.639 ms. The [Workers Free CPU limit](https://developers.cloudflare.com/workers/platform/limits/) is 10 ms. These are observed samples. Backend log totals and analytics windows can differ.

## Refreshes and expiry

All 100 direct-feed cursors advanced at least twice from the initial snapshot by 14:09. Ninety-nine advanced twice and one advanced three times. Seven cities had already completed both turns by the first refresh snapshot, so 93 direct timestamps changed between the first and second refresh observations. All 100 internship counters advanced twice. Summa, OpenStreetMap Calendar and Atlas check times advanced in both intervals for all cities, as did the regional checks for four Canadian cities and one Finnish city. Deep search follows its own 12–18 hour queue. The two-cycle result applies to the scheduled provider feeds.

The internship snapshots at the second check carried December 29 generation times of 19:01 and 21:24, within the 48-hour freshness window. The summer program data was dated December 30. The same upstream edition can appear in successive fetches. London and Miami each lost a listing at a verification expiry in the first interval. Neither showed a same-interval addition imported after its cutoff.

At 15:00 on December 30, four Seoul registration deadlines passed. The automatic check at 15:00:11 removed them from the active count and published three distinct replacements. Seoul went from 15 to 14. All eight previously incomplete English caches were reviewed against exact source hashes, including a conflict between a free flag and a request for cash. All eight retained their official links. The three new Korean records received separately reviewed English translations through the same source-hash check. The reviewed cache writes used no additional translation API calls. Automatic translation had left those records pending, so future arrivals may need review. All 479 active records were verified with complete English fields at the final check. No verification dates were extended by cache repair.

## Sources and gaps

The [VolunteerConnector public API](https://www.volunteerconnector.org/api) yielded two Calgary volunteer roles with explicit youth eligibility, dated availability, an application link and a verified physical address. The [Linked Events open data service](https://avoindata.suomi.fi/data/en_GB/dataset/linked-events-tapahtumarajapinta) supplied one Helsinki student workshop after recurring sessions were grouped. [Summa](https://summamap.com/) supplies distinct program and edition identities for summer schools and research. The listing still links to the organizer.

The final sample contains 249 internships, 29 hackathons, 17 workshops, 12 research opportunities, nine summer programs, seven other events, three competitions and two volunteer roles. No exact-city scholarship passed verification. There are results in 48 countries. Twenty-six cities have multiple categories. Nine records explicitly tag at least one of grades 9–12. This measure excludes age-only evidence. Almaty and Nairobi each still have one listing. Source coverage remains uneven and the ten-to-twenty goal is reached in only nine cities.

## Exact-city results

The table is ordered by final count. Category totals refer to the final snapshot.

| City | Country | Baseline | Initial pass | Refresh 1 | Refresh 2 | Final | Categories |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Accra | Ghana | 0 | 0 | 0 | 0 | 0 | — |
| Astana | Kazakhstan | 0 | 0 | 0 | 0 | 0 | — |
| Bishkek | Kyrgyzstan | 0 | 0 | 0 | 0 | 0 | — |
| Bogotá | Colombia | 0 | 0 | 0 | 0 | 0 | — |
| Busan | South Korea | 0 | 0 | 0 | 0 | 0 | — |
| Copenhagen | Denmark | 0 | 0 | 0 | 0 | 0 | — |
| Dakar | Senegal | 0 | 0 | 0 | 0 | 0 | — |
| Dar es Salaam | Tanzania | 0 | 0 | 0 | 0 | 0 | — |
| Dhaka | Bangladesh | 0 | 0 | 0 | 0 | 0 | — |
| Johannesburg | South Africa | 0 | 0 | 0 | 0 | 0 | — |
| Karachi | Pakistan | 0 | 0 | 0 | 0 | 0 | — |
| Kigali | Rwanda | 0 | 0 | 0 | 0 | 0 | — |
| Lagos | Nigeria | 0 | 0 | 0 | 0 | 0 | — |
| Lima | Peru | 0 | 0 | 0 | 0 | 0 | — |
| Manila | Philippines | 0 | 0 | 0 | 0 | 0 | — |
| Melbourne | Australia | 0 | 0 | 0 | 0 | 0 | — |
| New Delhi | India | 0 | 1 | 0 | 0 | 0 | — |
| Osaka | Japan | 0 | 0 | 0 | 0 | 0 | — |
| Prague | Czechia | 0 | 0 | 0 | 0 | 0 | — |
| Quito | Ecuador | 0 | 0 | 0 | 0 | 0 | — |
| Rio de Janeiro | Brazil | 0 | 0 | 0 | 0 | 0 | — |
| San José | Costa Rica | 0 | 0 | 0 | 0 | 0 | — |
| Santiago | Chile | 0 | 0 | 0 | 0 | 0 | — |
| Sydney | Australia | 0 | 0 | 0 | 0 | 0 | — |
| Tashkent | Uzbekistan | 0 | 0 | 0 | 0 | 0 | — |
| Tbilisi | Georgia | 0 | 0 | 0 | 0 | 0 | — |
| Tunis | Tunisia | 0 | 0 | 0 | 0 | 0 | — |
| Wellington | New Zealand | 0 | 0 | 0 | 0 | 0 | — |
| Yaoundé | Cameroon | 0 | 0 | 0 | 0 | 0 | — |
| Ziguinchor | Senegal | 0 | 0 | 0 | 0 | 0 | — |
| Addis Ababa | Ethiopia | 1 | 1 | 1 | 1 | 1 | Research 1 |
| Algiers | Algeria | 0 | 1 | 1 | 1 | 1 | Research 1 |
| Almaty | Kazakhstan | 1 | 1 | 1 | 1 | 1 | Competitions 1 |
| Auckland | New Zealand | 0 | 1 | 1 | 1 | 1 | Internships 1 |
| Bremerton | United States | 1 | 1 | 1 | 1 | 1 | Competitions 1 |
| Buenos Aires | Argentina | 0 | 1 | 1 | 1 | 1 | Internships 1 |
| Bujumbura | Burundi | 0 | 1 | 1 | 1 | 1 | Research 1 |
| Cairo | Egypt | 0 | 1 | 1 | 1 | 1 | Internships 1 |
| Casablanca | Morocco | 0 | 1 | 1 | 1 | 1 | Internships 1 |
| Doha | Qatar | 0 | 1 | 1 | 1 | 1 | Internships 1 |
| Kampala | Uganda | 1 | 1 | 1 | 1 | 1 | Research 1 |
| Kathmandu | Nepal | 1 | 1 | 1 | 1 | 1 | Research 1 |
| Lahore | Pakistan | 1 | 1 | 1 | 1 | 1 | Hackathons 1 |
| Lisbon | Portugal | 1 | 1 | 1 | 1 | 1 | Internships 1 |
| Medellín | Colombia | 1 | 1 | 1 | 1 | 1 | Research 1 |
| Mexico City | Mexico | 0 | 1 | 1 | 1 | 1 | Internships 1 |
| Miami | United States | 2 | 2 | 1 | 1 | 1 | Hackathons 1 |
| Mumbai | India | 0 | 2 | 1 | 1 | 1 | Internships 1 |
| Nairobi | Kenya | 1 | 1 | 1 | 1 | 1 | Research 1 |
| Norfolk | United States | 1 | 1 | 1 | 1 | 1 | Internships 1 |
| Beijing | China | 0 | 0 | 2 | 2 | 2 | Internships 2 |
| Hanoi | Vietnam | 0 | 2 | 2 | 2 | 2 | Internships 2 |
| Hong Kong | Hong Kong | 0 | 2 | 2 | 2 | 2 | Internships 2 |
| Istanbul | Turkey | 0 | 2 | 2 | 2 | 2 | Internships 2 |
| Madrid | Spain | 0 | 2 | 2 | 2 | 2 | Internships 2 |
| Oslo | Norway | 0 | 3 | 2 | 2 | 2 | Internships 2 |
| Stockholm | Sweden | 2 | 2 | 2 | 2 | 2 | Hackathons 2 |
| Vienna | Austria | 0 | 2 | 2 | 2 | 2 | Internships 2 |
| Cape Town | South Africa | 4 | 4 | 4 | 3 | 3 | Internships 3 |
| Chicago | United States | 3 | 3 | 2 | 3 | 3 | Internships 1, Summer programs 1, Workshops 1 |
| Dresden | Germany | 2 | 2 | 3 | 3 | 3 | Internships 3 |
| Jakarta | Indonesia | 0 | 3 | 3 | 3 | 3 | Internships 3 |
| Los Angeles | United States | 0 | 3 | 3 | 3 | 3 | Internships 3 |
| Warsaw | Poland | 0 | 3 | 3 | 3 | 3 | Hackathons 1, Internships 2 |
| Barcelona | Spain | 0 | 4 | 4 | 4 | 4 | Internships 3, Hackathons 1 |
| Berkeley | United States | 0 | 0 | 1 | 4 | 4 | Summer programs 4 |
| Boston | United States | 0 | 4 | 4 | 4 | 4 | Internships 4 |
| Helsinki | Finland | 0 | 4 | 4 | 4 | 4 | Internships 2, Hackathons 1, Workshops 1 |
| Lincoln | United States | 4 | 4 | 4 | 4 | 4 | Internships 3, Summer programs 1 |
| Philadelphia | United States | 4 | 4 | 4 | 4 | 4 | Internships 3, Hackathons 1 |
| Riyadh | Saudi Arabia | 0 | 4 | 4 | 4 | 4 | Internships 4 |
| Austin | United States | 5 | 5 | 5 | 5 | 5 | Summer programs 1, Internships 3, Research 1 |
| Berlin | Germany | 5 | 5 | 5 | 5 | 5 | Workshops 2, Internships 3 |
| Budapest | Hungary | 0 | 4 | 5 | 5 | 5 | Internships 5 |
| Milan | Italy | 0 | 4 | 5 | 5 | 5 | Internships 5 |
| Montréal | Canada | 3 | 3 | 3 | 5 | 5 | Summer programs 2, Internships 3 |
| San Francisco | United States | 5 | 5 | 5 | 5 | 5 | Hackathons 4, Internships 1 |
| São Paulo | Brazil | 5 | 5 | 5 | 5 | 5 | Research 3, Internships 2 |
| Vancouver | Canada | 4 | 4 | 5 | 5 | 5 | Internships 5 |
| Zurich | Switzerland | 0 | 5 | 5 | 5 | 5 | Internships 4, Hackathons 1 |
| Amsterdam | The Netherlands | 4 | 4 | 6 | 6 | 6 | Internships 6 |
| Calgary | Canada | 0 | 6 | 6 | 6 | 6 | Internships 4, Volunteering 2 |
| Dubai | United Arab Emirates | 0 | 4 | 6 | 6 | 6 | Internships 6 |
| Dublin | Ireland | 5 | 5 | 6 | 6 | 6 | Internships 5, Hackathons 1 |
| San Jose | United States | 0 | 4 | 6 | 6 | 6 | Internships 6 |
| Toronto | Canada | 6 | 6 | 7 | 7 | 7 | Internships 5, Competitions 1, Hackathons 1 |
| Bangkok | Thailand | 5 | 5 | 8 | 8 | 8 | Internships 7, Research 1 |
| Ho Chi Minh City | Vietnam | 0 | 4 | 8 | 8 | 8 | Internships 8 |
| Kuala Lumpur | Malaysia | 0 | 4 | 8 | 8 | 8 | Internships 8 |
| Munich | Germany | 0 | 5 | 9 | 9 | 9 | Hackathons 1, Internships 8 |
| Seattle | United States | 5 | 5 | 9 | 9 | 9 | Internships 8, Workshops 1 |
| Taipei | Taiwan | 0 | 5 | 9 | 10 | 10 | Workshops 1, Internships 9 |
| Bengaluru | India | 7 | 8 | 12 | 12 | 12 | Workshops 2, Internships 8, Hackathons 2 |
| Shanghai | China | 0 | 4 | 8 | 12 | 12 | Internships 12 |
| Tokyo | Japan | 5 | 5 | 9 | 13 | 13 | Internships 12, Workshops 1 |
| Paris | France | 6 | 6 | 10 | 14 | 14 | Internships 12, Hackathons 1, Workshops 1 |
| Seoul | South Korea | 10 | 13 | 15 | 15 | 14 | Workshops 6, Events 7, Internships 1 |
| Singapore | Singapore | 5 | 6 | 10 | 14 | 14 | Internships 12, Hackathons 1, Workshops 1 |
| New York | United States | 8 | 8 | 12 | 16 | 16 | Hackathons 4, Internships 12 |
| London | United Kingdom | 8 | 8 | 13 | 17 | 17 | Internships 12, Hackathons 5 |
