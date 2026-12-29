# Discovery capacity on December 22, 2026

All timestamps are UTC. The [earlier city tests](AUTOMATIC_DISCOVERY_2026-12-22.md) include the Seoul timeline, Toronto, Stockholm, Bengaluru and the replacement of expired London records.

## How jobs run

* Cloudflare still triggers one Worker every five minutes. Quarter hours allow background monitors. Other ticks admit urgent saved locations or continue an unfinished job. The Free [CPU budget](https://developers.cloudflare.com/workers/platform/limits/) is 10 ms per invocation. An outcome of `ok` alone does not establish compliance.
* A preference save queues one normalized country and city. The indexed shared key survives retries, repeated saves and profile edits. Published results are shared across users. Nothing in the app calls Brave or the collector.
* PocketBase claims a single shared lease. The staged scheduler receives only a rotating continuation and, when necessary, a bounded inference or search request. The existing private state record holds the job, compressed provider checkpoint, metering and last progress time. The child process receives only its job and transient answer in a replacement environment. No provider credentials are installed on the host.
* The existing source readers run on the PocketBase machine in short-lived Node processes. They handle location planning, directories, calendar checks, extra feeds, independent publisher verification and display preparation. Each stage permits up to 24 fetches with individual timeouts, a 40-second network deadline, a 48-second process limit and a 96 MiB V8 old-space limit. Connections use filtered public IPv4 DNS answers. An IPv6-only source can be unavailable from this host.
* Between one and five stages run per authenticated call. Each transition commits independently, with no database write transaction held during I/O. After seven seconds the current group yields before starting another stage. The edge loop stops after ten rounds. A stale continuation can be reclaimed after 150 seconds within the ten-minute lease. A second failed execution of the same stage records an error. Expired leases can cause recollection. A lost binding response is never requested twice under the same lease. An unresolved Brave permit still blocks further searches for that month until reconciled.
* Active records can use a compact fingerprint of the source ID and the versioned input hash. The original field cache still supports partial changes. Every publication checks the actual server record and retains source, expiry, geography, duplicate, audience and English validation. The earliest loss of either distinct qualifying series advances the queue. Under a cold backlog every fourth discovery turn prefers a saved location needing replacement or refresh.

## Load and recovery tests

The optional load scenario uses 300 separate accounts in a disposable local PocketBase, prepared in advance. It issues concurrent HTTP updates through the test administrator, exercising the actual saved-preference hooks. Setup, user login, production network and mobile rendering are outside the measurement.

| Local operation | Observed result |
| --- | --- |
| 300 concurrent saves of one city | One queue row, p50 846 ms, p95 1,259 ms, maximum 1,289 ms |
| 40 simultaneous claims | One winner |
| 300 repeat saves | Still one row and one attempt, original next run retained |
| 300 unauthenticated catalog reads | All completed in 496 ms on the small fixture catalog |
| 300 different cities saved concurrently | 300 rows in 1,026 ms |
| Remaining admissions on the same simulated day | 23 different locations, then the 24/day limit stopped claims |

Three runs gave shared-city p95 values from 634 to 1,551 ms. These measurements establish local queue behavior. Production latency and simultaneous-user capacity remain unmeasured. The admission tests used empty completions to avoid sending hundreds of provider requests. A separate integration case used the real subprocess, simulated a lost inference response, resumed from a compressed checkpoint without spending another reservation, and rejected stale or replayed continuations. Another expired a covered record and checked automatic refill with a competing first-time city.

## Production measurements

The earlier four city runs used 27–71 ms CPU. The first staged release, `6b843cff-73d5-4e34-a366-bfe69000e397`, still took 11 ms CPU and 17.224 s elapsed at 13:25. It made five separate stage calls. San Francisco had 40 local feed rows scanned across two requests, 17 public feed candidates and 15 search hits. Sample rejections included missing evidence of student participation, venues outside the city and unconfirmed physical locality. Zero qualified. Other regional results were excluded from the count.

The next release, `8a3b5274-27f7-4619-97e1-6072f0fd3ebf`, combined consecutive requests while retaining individual commits. Only ordinary scheduled invocations against production are counted. A temporary account selected each location through the normal preference API.

At 13:30, New York took **2 ms CPU and 11.156 s elapsed** over five stages and two scheduler rounds. Eleven local feed rows yielded two distinct opportunities, one AI request and no Brave call. The public app filters and hashes confirmed [Back to School](https://www.hackathonmaxxing.com/event/new-york-jan30-back-school) and [PLAiGround Hackathon](https://www.hackathonmaxxing.com/event/new-york-jan23-plaiground-hackathon) with complete English presentations.

At 13:35, Nairobi took **7 ms CPU and 12.089 s elapsed** over five stages and three scheduler rounds. The local feed was pending coverage. The public feed scanned one candidate and the single Brave call returned 12 hits. No verified city opportunity qualified. Examples lacked evidence of student participation or matched a different location. The temporary profile was removed at 13:36. Each of the three new locations had one attempt. The counter stood at 91/900 for December with no unresolved permit.

At 13:40 the idle check used 0 ms reported CPU and 438 ms elapsed. At 13:45 the StudyMap business monitor used 2 ms CPU and 1.535 s elapsed. It published two records, returned to cursor zero at the end of the feed and scheduled its next refresh for 01:45 UTC on December 23. Four approved feeds were still overdue. The lease was clear and daily counters stood at 60/80 jobs, 20/24 discovery checks and 16/16 AI attempts.

The [scheduled trace summary](discovery-capacity-runs-2026-12-22.json) lists the exact deployed versions, times and CPU observations. All four final invocations completed without exceptions, with HTTP 200 for all nine backend calls. These samples cover a city with translation and a separate fallback search. They do not measure longer-term percentiles or a simultaneous Brave and AI run.

The nine pending records from the earlier snapshot already contained English. They were individually reviewed and cached in one guarded transaction at 13:15:51. Two further StudyMap research entries received the same review at 13:22:56 and two new business entries at 13:46:31. The repair used the current input hash and field validator and preserved the original text, links and freshness dates. The [13:46 public audit](discovery-capacity-catalog-2026-12-22.json) confirmed 51/51 active entries with valid English caches. New records can still await translation when the daily allowance runs out.

## Operating limits

One new city can start per five-minute tick. The daily caps remain 80 jobs, 24 discovery jobs and 16 AI attempts. Four discovery slots are reserved for saved locations. A Brave permit counts before the request, including failed attempts. The monthly ceiling remains 900. User count and active location count have different effects.

* At 18 hours per healthy refresh, 24 daily checks can sustain at most 18 healthy locations. At 12 hours per incomplete refresh the ceiling is 12. For planning, 10 to 15 shared locations leave some room for retries or new selections, depending on coverage. Country jobs and historical refreshes also consume capacity.
* Even with all 24 daily checks allocated to new selections, 100 different locations need at least five UTC quota days for first attempts and 300 need at least 13. Refresh work can extend this considerably. A first attempt may find fewer than two real opportunities. The translation quota can bind separately.

## Deployment and verification

The PocketBase working directory contains `pb_hooks/`, `workers/opportunity-aggregator/src/` and a private `discovery/node` executable. Keep the relative paths for shared converters. This installation uses Node v24.24.0 for Linux ARM64 from the [official distribution](https://nodejs.org/dist/v24.24.0/SHASUMS256.txt). The archive SHA-256 was checked against the published checksum. No new listener, service, storage product, npm runtime dependency, migration or paid plan was added.

Deploy the source directory and hooks before deploying `src/scheduler.mjs` with Wrangler. The production launcher uses `/usr/bin/timeout`. The isolated Windows integration test sets `MAJORMAP_NODE` to its own Node path. The old claim and completion interface remains available for compatibility. To roll back, first restore the previous Worker, wait for the shared lease to clear and then restore the matching server files from backup. Never reset budget or lease records to run tests.

```powershell
npm.cmd run typecheck
npm.cmd test
node --test workers/opportunity-aggregator/test/*.test.mjs
$env:DISCOVERY_LOAD='1'
node --require ./scripts/register.cjs --test tests/aggregator-backend.test.cjs
Remove-Item Env:DISCOVERY_LOAD
```

The app suite passed 135/135, Worker tests passed 52/52 and TypeScript passed. The five UI failures were stale labels, a changed specialization drill-down and missing animation or reduced-motion test doubles. The tests verify the actual career requirements, salary source, both paths to the same activity, specialization and profile actions. No screen changed.
