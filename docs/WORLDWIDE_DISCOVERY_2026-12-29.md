# Worldwide Local discovery, December 29, 2026

The starting point is the [morning audit](DISCOVERY_RESUME_2026-12-29.md) and Git commit `a3c3c07`. The [public results](worldwide-publications-2026-12-29.json) include IDs, source URLs, dates, and exact counts. The [runtime snapshot](worldwide-discovery-2026-12-29.json) includes the immediately preceding baseline at 08:57:53 UTC, refresh times, quota counters, and sampled Worker CPU. All times are UTC.

## Counting and publication

The public check loads every page and applies the app's University profile with all topics, excluding expired, online, country-wide, nearby and other-city results. Series grouping precedes counting. Exact-city publication indicates the provider’s evidence passed the filters. Individual admission, vacancies and language or work authorization requirements still need employer confirmation.

The original sixteen cities had 36 distinct results at 07:47 and 38 immediately before this rollout. Seoul grew from seven to nine before the change. The rollout's first three internship batches added 47 distinct on-site listings, including eight in the two new test cities. They required no AI or Brave calls.

| City | Before rollout | After first batches |
| --- | ---: | ---: |
| Almaty | 1 | 1 |
| Bengaluru | 3 | 7 |
| Berlin | 2 | 5 |
| Dublin | 1 | 5 |
| London | 4 | 8 |
| Miami | 2 | 2 |
| Nairobi | 0 | 0 |
| New York | 4 | 8 |
| Paris | 2 | 6 |
| San Francisco | 4 | 5 |
| São Paulo | 0 | 2 |
| Seoul | 9 | 10 |
| Singapore | 1 | 5 |
| Stockholm | 2 | 2 |
| Tokyo | 1 | 5 |
| Toronto | 2 | 6 |

The original group improved from 10 to 14 cities meeting the two-opportunity target. It reached 77 distinct exact-city results. The two additional cities raised the total to 85. Most gains came from one provider. Changes in its inventory can therefore affect several cities simultaneously.

| Previously unqueued location | Preference saved | First successful scheduled publication | Distinct at that check |
| --- | --- | --- | ---: |
| Cape Town, South Africa | 08:58:03 | 09:00:00 | 4 |
| Amsterdam, The Netherlands | 09:00:18 | 09:04:00 | 4 |

A disposable profile used ordinary account endpoints. Both cities had zero exact matches at baseline. The earlier Cape Town event feed found zero. Amsterdam's initial full search was still running when the separate scheduled batch published four. The final check before a Brave permit at 09:10 saw sufficient coverage. No manual claim, queue edit, publication or counter reset was used. The temporary profile was removed at 09:04:44. The cities were chosen after checking source supply. These are functional checks, not a random sample.

## Sources and verification

* The [Dreamwork repository](https://github.com/dreamworkhq/Tech-Internships-2027) publishes [daily international listings](https://github.com/dreamworkhq/Tech-Internships-2027/blob/main/INTERNATIONAL.md) and a US list under the [included MIT license](DREAMWORK-LICENSE.txt). Its corpus can be partial. The reader checks the license and provenance, rejects feeds more than 36 hours old, and requires an explicit internship or co-op title, on-site mode, matching city and country, and a matching publisher job ID and URL. It does not scrape employer pages. The publisher rechecks open status. A fresh replacement withdraws missing roles, and expiry is capped at 48 hours from feed generation.
* Each due group of up to twelve cities shares downloads. The first pass admits up to four roles per city, increasing by four per successful refresh to twenty as distinct supply allows. The timer rechecks after twelve hours. Positions with the same employer, title and location share one identity. A role is not evidence of free participation, salary, specific dates, or guaranteed eligibility.
* Additional native-language query vocabulary covers Kazakh, Swahili, Dutch, Italian, Turkish, Polish, Indonesian and Hindi. The existing licensed OpenAgenda reader expands university programs, scholarship, competition, volunteering and internship matching, including explicit student access in descriptions. A live Paris replay recognized one French hands-on workshop. Replays are excluded from publication totals. Only approved official prefixes may supply child pages. University roots awaiting review confer no permission.
* The production source registry had 19 approvals, 144 pending and zero approved unrestricted child collectors. The [OpenAgenda dataset](https://public.opendatasoft.com/explore/dataset/evenements-publics-openagenda/), [SciStarter](https://scistarter.org/api/key) and [Hackalendar](https://hackalendar.com/api) checks returned no exact candidates for Almaty or Nairobi. No widened radius or country substitution was applied.
* Reviewed two pending Korean programs and one English competition in the earlier catalog and saved source-hash-checked display caches. These changes preserved the original fields and links. Cache validation checks completeness, displayed-field equality and known language or formatting problems. It cannot certify every translation.

## Scheduling and CPU

The existing five-minute Worker and one-minute backend timer remain in place. Twenty ordinary discovery slots plus four saved-location reserves remain. Previously checked cities past their due time can borrow up to sixteen background turns within the existing 80 total jobs, stopping before job 72. The AI ceiling remains sixteen. Provider retry times, the single lease, nonce rotation and expiry remain enforced. The idle backend path is for covered locations with a plan and no AI or search requirements. It cannot issue a search or take a live turn. A delayed provider stage may span multiple cron ticks.

Worker `d4839636-3d28-4603-862f-2023917397de` replaced the previous version once. A split search can receive the same atomic one-use permit on the claim, saving one Worker round trip. A second coverage check precedes authorization. Attempts are still counted before network access, capped at 900 per UTC month, with unresolved permits blocking further searches.

The local workerd benchmark used an identical 201,821-byte synthetic response for 800 iterations per path. Mean process CPU fell from 4.805 ms for the streamed relay with a separate reservation to 3.984 ms with an inline reservation. It includes the mock service and runtime. Production measurements are separate, using Cloudflare adaptive minute groups. An earlier successful production minute reached 10.232 ms. Short samples cannot rule out future spikes.

## Verification

The final app check at 09:46:22 found **220 active catalog records and 220 complete display caches**, including 85 distinct exact-city results across 18 cities. Sixteen of those cities reached two. The source-check timestamps for the four overdue full searches advanced automatically.

| City | Finished | Next due | Exact results |
| --- | --- | --- | ---: |
| London | Dec 29 09:20 | Dec 30 03:20 | 8 |
| New York | Dec 29 09:22 | Dec 30 03:22 | 8 |
| Singapore | Dec 29 09:26 | Dec 30 03:26 | 5 |
| Almaty | Dec 29 09:45 | Dec 29 21:45 | 1 |

At 09:45:57 none of the previously searched cities had an overdue full refresh. Cape Town's first full search remained queued as history after the profile switched cities. Its scheduled direct and internship checks had completed. Almaty's Brave lookup returned zero additional links, and its existing checked opportunity was refreshed. Nairobi had no qualifying new internships. Its last full search rejected candidates for unconfirmed student participation or the wrong city or country.

All 46 backend files in the comparison matched the checkout after normalizing line endings. The ten scheduled claim calls, one continuation and one streamed search report returned HTTP 200. No matching failure log entries, active lease, or unresolved Brave permits remained. The daily counters showed 41/80 jobs, 22 ordinary discovery turns, four catch-up turns and 13/16 AI reservations. The rollout used one Brave request, moving December usage from 137 to 138 of 900.

Cloudflare reported ten successful minute groups from 09:00 through 09:45. CPU peaked at 3.802 ms on the live Brave turn, below the [Free CPU limit](https://developers.cloudflare.com/workers/platform/limits/). This window includes only one actual Brave round trip.

The app suite passed 135 tests, Worker suite passed 59 tests, and TypeScript passed. The isolated backend suite exercises the real PocketBase lease and ledger. An initial 1,000-account run exposed two shared feed reads displacing city checks. Running the reads together within the request bound restored 100 unique city checks from 100 test turns. There was one shared queue row and one winner in 40 competing claims. The subsequent queue priority adjustment was tested with competing overdue jobs in the backend suite.
