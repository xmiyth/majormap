# Local discovery production check, December 29, 2026

At 07:47 UTC the [public catalog check](discovery-resume-2026-12-29.json) found 170 active records. **10 of 16 queued cities had at least two distinct exact-city opportunities.** These are city jobs, including historical selections. The app's Local filter used the University profile and all topics. The count excludes nearby, national, online and expired opportunities and groups recurring sessions. The public report includes source links and verification dates. A published listing does not guarantee admission or remaining places.

| City | Distinct | Last direct check, UTC | Last full search, UTC |
| --- | ---: | --- | --- |
| Seoul | 7 | Dec 29 03:05 | Dec 28 14:15 |
| Almaty | 1 | Dec 28 19:16 | Dec 28 04:40 |
| Tokyo | 1 | Dec 28 19:19 | Dec 29 02:40 |
| Berlin | 2 | Dec 28 19:07 | Dec 29 02:50 |
| London | 4 | Dec 28 19:10 | Dec 28 04:05 |
| Paris | 2 | Dec 28 19:14 | Dec 29 03:10 |
| Dublin | 1 | Dec 28 19:06 | Dec 29 07:10 |
| Miami | 2 | Dec 28 19:12 | Dec 29 01:40 |
| Singapore | 1 | Dec 28 19:11 | Dec 28 09:10 |
| Bengaluru | 3 | Dec 28 19:18 | Dec 28 03:45 |
| Nairobi | 0 | Dec 28 19:05 | Dec 29 04:50 |
| San Francisco | 4 | Dec 28 19:09 | Dec 29 03:55 |
| São Paulo | 0 | Dec 28 19:15 | Dec 29 02:10 |
| New York | 4 | Dec 28 19:08 | Dec 28 05:35 |
| Toronto | 2 | Dec 28 19:17 | Dec 29 05:35 |
| Stockholm | 2 | Dec 28 19:13 | Dec 29 06:05 |

## What survived the interruption

The [previous rollout](DISCOVERY_PRODUCTION_2026-12-28.md) already tested automatic selection and publication in Miami (0 to 2) and Singapore (0 to 1). No test accounts, queue resets, manual discovery or duplicate deployments were needed. The subsequent December 28 backend expansion was live. All eight additional StudyMap categories returned catalog checks, including two with zero writes. Category writes are separate from local coverage. Saved logs show 55 Worker tests, a PocketBase integration test and the 100, 500 and 1,000 account runs passed.

The Worker remained at 100% on version `aae9b710-8ae9-4859-8b9a-1ae7eddb9775`. Of 44 normalized backend files, 43 matched. The backend copy of `scheduler.mjs` differs. The server adapter uses the staged reader and collection functions. Cloudflare runs the scheduler. No scheduler was replaced. The local and remote branch tips both resolved to `32c9dff`. The working tree contains uncommitted implementation files, so that commit alone does not reproduce production.

## Scheduled execution and limits

The [runtime snapshot](discovery-runtime-2026-12-29.json) covers backend calls from Dec 28 19:02 to Dec 29 07:45 UTC. All 153 claims, 12 steps, seven Brave permits and seven search reports returned HTTP 200. No matching stage failures or direct-feed warnings appeared. The lease was clear. December Brave use was 137/900, with no unresolved permit. The Free configuration was unchanged. All 150 Cloudflare analytics groups through 07:40 showed success. The p95 of minute CPU p99 readings was 4.761 ms. One successful minute reached 10.232 ms. Adaptive samples can omit invocations.

Each city had a direct check within 24 hours. Direct feeds normally run every eight hours for saved cities and 24 for historical jobs. The full search is due in 12 hours below two and 18 otherwise, subject to expiry, backoff and quotas. Five historical full searches were overdue at the snapshot, including Almaty and Singapore. Saved cities have priority. Seoul's latest direct pass scanned 24 youth programs and wrote three records. Its next full search was due at 08:15 UTC and its next direct check at 11:05. The [original Seoul investigation](NEW_CITY_DISCOVERY_2026-12-18.md) documents the source and address matching fixes.

The most recent rejection samples included unconfirmed physical locations in Tokyo and missing student evidence or mismatched cities in Dublin, Nairobi and Singapore. Almaty's source coverage was limited and one feed had no open application. São Paulo had no qualifying publication and no sampled rejection reason. Search hits alone cannot establish permission, eligibility or an open application.

## Work completed on December 29

One French title had passed the prior English check. A new phrase check covers scalar and list fields and exempts organizer names. It flagged only that title across the original 169 records. All eight presentation and series tests passed. After a backup, only the validator hook changed. PocketBase reloaded it at 07:44 UTC. The next scheduled claim succeeded and the creative writing catalog ran at 07:45.

For record `edio1jq9cgaiivp`, only the public and cached titles and the cache timestamp changed. The new Orwell Youth Prize record `kj4l54syxj3jooq` arrived after the background translation allowance reached 12. Its English title, organizer and description were reviewed and cached verbatim. Only cache metadata changed. Both corrections used source hashes and preserved original text, dates and links. Neither required an AI or Brave request. All **170/170** active records passed the source-hash, completeness and displayed-field checks. Automated checks cannot guarantee translation accuracy in every language.
