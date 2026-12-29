# Automatic city discovery on December 22, 2026

This snapshot ends at 13:01 UTC. See the [later production rollout](DISCOVERY_CAPACITY_2026-12-22.md) for the English cache repair, UI test results, CPU measurements and capacity.

## Seoul since December 17

On December 17 Seoul had no published city records. The [December 18 catalog snapshot](new-city-publication-2026-12-18.json) shows two Youthnavi programs first published by the 06:15 UTC scheduled run. The [December 22 baseline](automatic-discovery-before-2026-12-22.json) shows the same two IDs, reverified at 09:00:55 UTC. The production database contained no other Seoul entries, including drafts and archives. Further upserts of the same IDs are refreshes.

* [AI Drone Creator](https://www.youthnavi.net/customer/expinfo/detailExpinfo?uidKey=PRGUIDNV00000000000000018691) and [Drone Class](https://www.youthnavi.net/customer/expinfo/detailExpinfo?uidKey=PRGUIDNV00000000000000018679) have different program identities. Separate grade cohorts count once per program. Both had valid English caches.
* One account had Seoul selected. The location had nine attempts before this deployment. HackathonMaxxing reported the city unsupported, Youthnavi supplied both records, and three university roots remained pending review. No university homepage was treated as an opportunity.

## What failed

The December 22 baseline audit of retained PocketBase logs found 503 successful claim requests and 429 completion requests since December 17 at 06:00 UTC. Of those completions, 121 succeeded and 308 logged status zero. A claim can return no work. The scheduler was active. The logs showed 96 claims on each complete day from December 18 through 21.

The repeated exception came from reading the English cache on a fresh PocketBase record whose JSON metadata was null. Eight StudyMap configurations and one SciStarter configuration were still recording attempts against cursors last completed on December 16. They consumed job slots without advancing. The registry held 11 approved sources and 116 pending at baseline. Dedicated structured city feeds run separately from the approved source monitors.

The isolated first-insert test failed before the fix and passed after it. On the production 11:45 UTC cron, the StudyMap mathematics cursor advanced from 18 to 24, two records were published and the completion returned HTTP 200. Cloudflare reported 9 ms CPU, 2,824 ms elapsed and no exception. These were catalog records and contributed nothing to the city tests.

## Changes to discovery

* The scheduler matches all distinct saved locations before limiting results. Previously only the 100 most popular locations received priority. The queue tracks whether its previous attempt was for a saved location. Repeated saves preserve a healthy schedule. A low-coverage background check can be retried when a user selects that city. Provider backoff still applies.
* Quarter-hour runs still handle background collection. Intervening five-minute checks only claim urgent saved locations. An empty check takes no job reservation. Four daily job and discovery slots remain available for saved locations when background work reaches the reserve. Caps remain 80 jobs, 24 discovery jobs and 16 AI calls per UTC day. Brave still requires an atomic permit for each attempt, including failures, with a 900-attempt monthly ceiling.
* Exact-city coverage uses active, verified local records. Expiry, end time, deadline, verification age, cross-feed duplicates and repeated sessions all affect coverage. The queue remembers the two longest-lived distinct results and schedules a refresh by the first coverage loss. An earlier expiry, deletion or retirement is detectable on the next claim. Explicit closures can retire a matched listing. A network failure cannot establish closure.
* The Worker can resolve country codes independently of AI and Wikidata availability from the app's country data. The Worker test checks that the projection still matches all picker countries. Wikidata labels and aliases can resolve a provider's city directory entry. Event evidence must still show the selected locality and country.
* A chronological list of 40 events could exclude every later workshop. The Worker uses the [provider's category filters](https://foundercal.com/llms.txt), checks at most three detail pages in this pass and reserves space for a new result. An unavailable detail no longer discards successful reads. Postal codes before or after a city are accepted only in recognizable formats. Outlying towns, missing locality, closed registration, virtual-only delivery and postponed events remain excluded.
* The [student-filtered directory](https://www.hackathonmaxxing.com/dev) can now verify short summaries that state both a student audience and a specific team task. Its rejection reasons and scanned counts are retained. Beginner-accessible practical activities remain eligible. Registration and individual eligibility should be confirmed with the organizer.

The Worker stayed on Free. [Cloudflare's published limits](https://developers.cloudflare.com/workers/platform/limits/) include 50 subrequests and 10 ms of CPU on Free. Calendar fetches share a five-URL allowance across both passes. The separate organizer directory checks up to two candidates. These are bounds on work, not a guarantee of CPU headroom.

## Scheduled verification

Toronto, Stockholm and Bengaluru were absent from both the production discovery queue and the catalog before this test. I chose cities in three countries where read-only checks of the reviewed feeds indicated possible coverage. This is a targeted test of cities with available supply. The [public baseline](automatic-discovery-before-2026-12-22.json) recorded zero for each. I used a single temporary account, saving each new city through the ordinary authenticated preference update after the previous job completed. The account was deleted at 12:11:50 UTC. Seoul was already selected by a real user and remained untouched.

Each new city entered the queue with zero attempts, no plan and an immediate due time. The [production audit](automatic-discovery-runs-2026-12-22.json) pairs those saves with actual scheduled invocations and HTTP completions. All four invocations completed with outcome `ok` and no exceptions. No manual claim, forced queue update, preview trigger, manual publication, manual translation or quota reset was used.

| City | Saved UTC | Completed UTC | Distinct before → after | CPU | Records |
| --- | --- | --- | --- | --- | --- |
| Toronto, Canada | 11:51:34 | 12:01:01 | 0 → 2 | 27 ms | [Boundless](https://www.hackathonmaxxing.com/event/toronto-jan16-boundless-ai), [MoonshotHacks](https://www.hackathonmaxxing.com/event/toronto-mar6-moonshothacks-build) |
| Stockholm, Sweden | 12:01:22 | 12:05:37 | 0 → 2 | 71 ms | [Cancer Pulse Hackathon](https://www.hackathonmaxxing.com/event/stockholm-jan21-cancer-pulse), [Builders & Brews](https://luma.com/builders-wtxf) |
| Bengaluru, India | 12:06:30 | 12:10:54 | 0 → 2 | 62 ms | [AI Career Lab](https://www.hackathonmaxxing.com/event/bengaluru-dec26-ai-career), [Builders & Brews](https://luma.com/builders-5jr3) |
| Seoul, South Korea | Existing selection | 12:15:44 | 2 → 2 | 58 ms | [AI Drone Creator](https://www.youthnavi.net/customer/expinfo/detailExpinfo?uidKey=PRGUIDNV00000000000000018691), [Drone Class](https://www.youthnavi.net/customer/expinfo/detailExpinfo?uidKey=PRGUIDNV00000000000000018679) |

The [public catalog check](automatic-discovery-after-2026-12-22.json) uses the app's mapper, recurring-session grouping and Local filters. It also checks country, exact city, non-remote mode and distinct series independently. All eight passed, including the English source hash and visible-field checks. The two Builders & Brews events are separate city stops with different registration links, dates and venues. A second feed for Stockholm's Cancer Pulse Hackathon contributed no extra record. The Stockholm feed's event in Huddinge, a live stream labeled in-person in Bengaluru and a postponed coding challenge were excluded.

Toronto's initial English cache lacked standard app text. Hourly maintenance filled the missing fields at 12:07. Two Bengaluru records repeated already verified English descriptions in eligibility and requirements. Subsequent scheduled cache completion accepted only verbatim text matching the description and exact application templates under the same source hash. No event date or verification time was changed by that step. Unknown text stays in the original translation queue. The 12:15 Seoul run reused both caches with zero AI attempts.

Three AI attempts were charged across the four city checks. December Brave attempts remained at 89/900. The final Worker version was `b7fe0191-88ea-45f4-a630-fe99698f82a3`. The evidence includes the intermediate versions for each run. Backend hook backups are on the existing host under `/home/ubuntu/pocketbase/backups/discovery-20261222-*`.

## Automatic replacement and remaining limits

London provides a separate test of recovery from a real coverage loss. The old records `icheqng499cww37` and `7gwl8rpwcy3fyl3` expired on December 17 and 18. One event started and the other exceeded its verification lifetime. Both remained archived. At 11:52 UTC the public Local filter found zero London results. No account selected London during this test. The first background discovery turn after the upgrade selected the previously depleted city. The 12:30:26 UTC claim completed at 12:30:40 with HTTP 200 and published two different IDs.

* [Lovable Hackathon with LSE Generate and YFL](https://www.hackathonmaxxing.com/event/london-jan14-lovable-hackathon), January 14, 2027, record `c54k11hisr7tlcb`.
* [Builders & Brews in London](https://luma.com/builders-nx5e), January 22, 2027, record `bof55tirtsc0n7d`.

The live Cloudflare tail covers the four requested city runs and ends at 12:20. London is verified from the backend claim and completion logs, the persisted location state and the public before/after record IDs. No CPU measurement is available for London. This is a recovery of legacy expired coverage. The new early-expiry path was also exercised in an isolated real PocketBase database. Changing one local record's expiry while the queue was scheduled 18 hours out caused the next urgent claim to return that city with coverage one. Ingesting a different eligible program restored two without a resave or queue change. No live opportunity was deliberately expired.

At **13:01 UTC**, production showed 55/80 jobs, 17/24 discovery jobs, 15/16 AI attempts and 89/900 monthly Brave attempts. The disposable account was gone. All post-fix aggregator completions in the audit returned HTTP 200. The mathematics, coding and international StudyMap feeds advanced on schedule. Six other formerly stuck feeds had yet to run again.

* The public audit found 36 complete English caches among 45 active entries. The nine pending entries were the two London replacements and seven StudyMap records. Their source excerpts were already English. They remain in the automatic cache queue, outside the eight fully verified city records. No budget was reset to finish those fields.
* Tokyo and Paris still had one distinct result each. Sources do not cover every city. Some require permission, have no approved adapter, omit the venue or provide no participation evidence. A listing indicates a future opportunity at verification time. Individual eligibility and remaining capacity can change.
* The four observed scheduled city runs succeeded but exceeded Cloudflare's nominal 10 ms Free CPU allowance. This remains a reliability risk. No upgrade, paid fallback, new dependency or UI release was made. The fixed quotas limit throughput when many locations become due together.
* All 48 Worker tests and 37 focused app/backend tests passed. TypeScript, Worker dry run, deployment and whitespace checks passed. The full app suite passed 130/135. Five failures outside opportunity discovery remain in the AP courses, Explore and profile tests, including an expected Qualifications label and missing React Native animation mocks. The dated opportunity fixture now uses its original date, and remote-only test expectations match the existing Local and Global filters.

## Repeat the public check

From the repository root, pass an output filename and any number of city and country pairs. The script does not save preferences or invoke a collector.

```powershell
node --require ./scripts/register.cjs scripts/verify-automatic-discovery.cjs .expo/current-discovery.json 'Seoul|South Korea' 'Toronto|Canada' 'Stockholm|Sweden' 'Bengaluru|India' 'London|United Kingdom'
```
