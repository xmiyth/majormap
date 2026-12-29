# Discovery in production, December 28, 2026

All times are UTC. The [measurements and public record IDs](discovery-production-2026-12-28.json) accompany the [previous rollout](DISCOVERY_CAPACITY_2026-12-22.md). Worker `aae9b710-8ae9-4859-8b9a-1ae7eddb9775` reached 100% at 20:34:31 on December 27. The five-minute schedule, Free configuration, UI, provider permissions, evidence checks, model, and daily and monthly limits are unchanged.

## Production CPU

Cloudflare's [Free limit](https://developers.cloudflare.com/workers/platform/limits/) is 10 ms CPU per scheduled invocation. Network waits contribute to wall time. [Cloudflare metrics](https://developers.cloudflare.com/workers/observability/metrics-and-analytics/) can report more than the limit on a successful invocation.

| Observed window or group | Samples | Median ms | p95 ms | p99 ms | Peak ms | Above 10 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Dec 22 00:00–13:25, earlier versions | 66 | 9.652 | 58.922 | 83.352 | 83.352 | 30 |
| Dec 22 13:30 – Dec 27 20:15, staged version | 1,508 | 1.351 | 3.432 | 6.608 | 14.530 | 4 |
| Same version, matched Brave minutes | 29 | 6.069 | 13.300 | 14.530 | 14.530 | 4 |
| Dec 27 20:35 – Dec 28 16:20, deployed fix | 237 | 1.520 | 3.703 | 6.899 | 8.440 | 0 |
| Deployed fix, matched Brave minutes | 9 | 3.814 | 8.440 | 8.440 | 8.440 | 0 |

These are nearest-rank percentiles across one-minute, per-outcome groups of `workersInvocationsAdaptive.quantiles.cpuTimeP99`, converted from microseconds. The Worker normally runs once every five minutes. [Adaptive sampling](https://developers.cloudflare.com/analytics/graphql-api/sampling/) can leave gaps. There was no observation for one of 238 post-release backend claim slots. The pre-release query ended at 20:15 before deployment at 20:34. Only idle checks were seen in the intervening live tail. Historical Workers Logs were disabled. The first two post-release live tails reported 5 and 2 ms CPU, with 13,808 and 10,324 ms wall time. The tail disconnected during a local session interruption. Later measurements use Analytics.

* The first December 22 window included 32 script exceptions. Neither staged window returned an exception or an explicit CPU-limit outcome. All four later overages on the previous version had two step calls and a Brave round trip. Their CPU readings were 14.530, 13.300, 10.589 and 10.413 ms. The aggregate p95 includes mostly light checks and did not decrease. The improvement is in the expensive search path and observed maximum.
* PocketBase retained records from December 22 18:00 at the first review. Through December 27 20:25 it recorded 1,470 claims, 138 steps, 30 permits and 30 reports, all HTTP 200. The final post-deployment window had 238 claims, 14 steps, nine permits and nine streamed results, all HTTP 200, with zero stage failures. Only nine new search samples are available. The smallest measured headroom was 1.560 ms.
* At the final check on December 28, the lease was clear and Brave had used 130 of 900 December attempts, up from 121 just before release. No permit was unresolved. Daily counters were 35 of 80 jobs, 22 of 24 discovery jobs, 12 of 16 AI calls and eight Brave attempts. No counter was reset and no extra service was enabled.

## Changes and safety checks

The scheduler reuses the existing normalized city queue, location plans, source adapters, private PocketBase lease, single-use continuations and public catalog. The server still commits up to five provider stages per batch, yielding before another stage after seven seconds. Each subprocess retains its time, request and memory limits.

* A scheduled turn can issue one binding or search and accept its answer. Search waits for its own turn. The Worker streams the response directly to an authenticated reader instead of parsing and cleaning the body on the edge. The reader caps input at 256 KiB. Only bounded candidate URLs reach the existing URL and publisher checks. Search snippets and keys never enter the lease or listings. An attempt still requires a transactional, single-use permit before network access, including failed requests. Unresolved permits block further searches.
* The private lease distinguishes an unissued request from a lost response. Planned yields renew the ten-minute lease on progress with a 40-minute absolute bound. A later trigger can reclaim after 150 seconds. Planned resumes consume no crash retry or extra discovery admission. Across midnight only unissued inferences reserve against the new day. A larger job may take several five-minute turns.
* Translation work sends missing fields with a source hash. It prioritizes city records while continuing older work. Identical verified fields survive changes to other fields of the same listing. Exact app-authored templates need no inference. Long descriptions can resume across requests and replace the visible source only after complete validation. Stored original text, application links and verification timestamps remain separate from display text.

## What actually appeared in the app

One disposable account saved previously unqueued locations through the normal preference API. There was no manual claim, provider trigger, queue edit or publication. The test deliberately selected cities with some reviewed supply. A scheduled lookup cannot guarantee a result in every city.

| Location | Preference saved Dec 27 | Observed scheduled work | Exact Local results |
| --- | --- | --- | --- |
| Miami, United States | 20:34:26 | 20:35, 5.405 ms, one AI call, no Brave | 0 → 2 |
| Singapore, Singapore | 20:36:05 | 20:40, 20:45, 20:50, 20:55 at 2.080, 1.437, 8.363 and 3.703 ms | 0 → 1 |

The public audit at 20:35:56 showed both [NoMi Tech AI Workshop](https://www.hackathonmaxxing.com/event/miami-jan7-nomi-tech) and [Form & Function AI Hackathon](https://www.hackathonmaxxing.com/event/miami-jan16-form-function) with valid English caches. Ten other Local results were excluded from Miami's exact count. The directory's [event attribution](https://www.hackathonmaxxing.com) and individual event links are retained. A preparation diagnostic still showed one pending field before the backend filled the exact template. The final public row is the check for display readiness.

Singapore's permit and streamed search were recorded at 20:50, with the following completion step at 20:55:29. The subsequent 09:10 refresh on December 28 reused one cached presentation. The final public audit confirmed **AI for Good Hackathon 2026/27 – Finals**, record `nyydpzg822wx1qa`. No second distinct verified program was found. The local session interruption left the disposable profile active overnight. It was removed through its own API at 16:24:03 on December 28. Server verification found zero test profiles left. Shared location history persists under the normal queue policy.

**Expiry.** The [December 22 catalog](automatic-discovery-after-2026-12-22.json) contained Bengaluru records `b44doiqwvikl47i` and `3ycr6954nj33ry6`. Both were archived with expiries on December 25 and 26. The current filter found two different records, `mmsig402cc83h2u` and `klti4mkvhnsoi0i`. London retained three results. This is evidence of replacement over time. A separate isolated test expires a covered row, runs the new staged collector without another save and confirms a new ID restores coverage. No production event was deliberately expired.

**English.** The first audit had 82 complete caches out of 132 active records. The remaining 50 comprised 33 remote jobs, 15 catalog entries and two youth programs. At 20:40:20 a one-time reviewed repair completed the 50 pending caches in transactions of five, including translated text for German, Portuguese, Japanese and Korean fields. It reused already English source text and required matching source IDs, hashes, pending status and valid fields. The first one-off command restarted when its watcher saw its own backup. The backup check showed zero writes. The retry disabled that command's watcher. The production service remained active. Comparing all 50 with the backup found zero changes to source text, links, expiry or verification times.

The public audit after repair passed 134/134. The December 28 16:24 audit passed **142/142** active records through the app mapper, source hash, field validator and displayed-field comparison. These checks validate cache integrity and coverage. They cannot guarantee every translation is linguistically perfect or that a future batch will finish before the AI budget runs out. The one-time repair is separate from scheduled inference.

## Load, capacity and limits

Each size uses a disposable Windows PocketBase database with separate accounts created before timing. Concurrent preference updates use the test administrator and real account hooks. Reads use the public endpoint and a small fixture catalog. Each scenario races 40 claims, repeats the shared saves, then saves a different city per account. Timing is p95 completion time from the start of the burst, in milliseconds. Login, production network, mobile rendering and provider work are outside these timings.

| Accounts | Shared save | Repeat save | Public read | Unique save | Shared / unique queue rows | Best-case UTC quota days for unique first attempts |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 424 | 355 | 404 | 329 | 1 / 100 | 5 |
| 500 | 2,506 | 3,313 | 1,223 | 3,668 | 1 / 500 | 21 |
| 1,000 | 2,290 | 1,686 | 1,483 | 3,781 | 1 / 1,000 | 42 |

One claim won at every size. Repeat saves preserved one attempt and the original future schedule. After the shared claim, 23 unique cities were admitted and the daily cap stopped the next claim. The admission portion uses empty completions. The 500-account run overlapped another local integration check. Timing varies with host load. These observations do not establish production simultaneous-client capacity.

* Shared-city users reuse the same publications and refreshes. At 24 discovery admissions per UTC day, healthy locations on 18-hour schedules have a theoretical ceiling of 18, or 12 on 12-hour incomplete schedules. Roughly 10–15 shared locations is a planning range before country work, retries, replacements and new arrivals. Unique demand scales with the number of distinct locations. With a sustained backlog, every fourth discovery prefers due saved refreshes, so first attempts can fall to roughly 18 per day. At that rate the three bursts take about 6, 28 and 56 days. Maintaining full freshness in hundreds of unique cities is beyond the current quotas.
* There are 288 scheduled turns daily. The shared lease, multiple turns per job, four protected slots, source coverage, 16 AI calls and 24 discoveries per day can constrain throughput independently. The Brave ceiling remains 900 per month. One fallback per ordinary discovery would use at most 744 in a 31-day month. All authorized attempts share the monthly gate.
* Almaty, Dublin, Paris, Singapore and Tokyo had one exact result each. Nairobi, San Francisco and São Paulo had none. Remote, out-of-city, repeated and unverified opportunities are excluded from these counts. Source availability and eligibility evidence remain real limits.

The local Windows workerd benchmark used 800 dispatches per case and a 201,821-byte fixture served by a second local Worker. Mean process CPU was 11.758 ms on the previous combined path, 1.621 ms for collection control and 5.840 ms for the separate search. This includes the simulated service and runtime overhead. The production table above uses Cloudflare measurements.

## Verification and rollback

TypeScript, 135 app/backend tests, 55 Worker tests, the three opt-in load scenarios, Wrangler dry run and whitespace checks passed. The existing AP, Explore and profile tests passed before implementation and required no screen changes. The scheduler tests include replay rejection, interruption, an unseen city with two accounts, expiry, identical-field reuse and the 900th request boundary.

```powershell
npm.cmd run typecheck
npm.cmd test
node --test workers/opportunity-aggregator/test/*.test.mjs
node workers/opportunity-aggregator/benchmark-scheduler.mjs
foreach ($size in 100,500,1000) {
  $env:DISCOVERY_LOAD = "$size"
  node --require ./scripts/register.cjs --test tests/aggregator-backend.test.cjs
}
Remove-Item Env:DISCOVERY_LOAD
```

Deploy backend files before the scheduler. The existing host has the eight-file rollback archive at `/home/ubuntu/pocketbase/backups/discovery-20261227-2033/before.tar` and separate guarded English snapshots. For rollback, let the current split lease finish, revert the Worker to `8a3b5274-27f7-4619-97e1-6072f0fd3ebf`, then restore the matching server files during an idle slot and check health. Never replace budget or queue records with a backup. A display rollback must check the current source hash and avoid overwriting newer translations.
