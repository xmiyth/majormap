# English details and recurring opportunities — December 17, 2026

Production audit at 05:11 UTC: **41 of 41 active published aggregator records have complete, valid English detail caches**. The public API was checked against the source hashes, displayed values, application catalog mapper and Local filter. All official URLs, source IDs, verification timestamps, expiry dates, event dates and deadlines are unchanged from the pre-translation snapshot.

| Saved city | Published session records | Distinct exact-city opportunities | Last source refresh, UTC | Next due, UTC |
| --- | ---: | ---: | --- | --- |
| Almaty | 2 | 2 | Dec 17 02:31 | Dec 17 20:31 |
| Tokyo | 2 | 1 | Dec 17 01:45 | Dec 17 13:45 |
| Berlin | 1 | 1 | Dec 17 01:30 | Dec 17 13:30 |
| London | 2 | 2 | Dec 17 02:15 | Dec 17 20:15 |
| Paris | 2 | 2 | Dec 17 02:00 | Dec 17 20:00 |

Tokyo's December and January study-room sessions are one recurring opportunity. Berlin's December 16 workshop expired; its remaining event is Build with Codex. Neither city currently meets the two-opportunity target. They retain low-coverage priority and a 12-hour due interval. Healthy cities retain 18 hours. These are due times, subject to the existing queue and provider backoff, not promises of execution at an exact minute. The five source refreshes above occurred before this detail backfill; translating text did not claim to reverify source availability. Three other Japanese local records remain separate from Tokyo's exact-city total.

## What changed

- Versioned translation covers title, organizer, description, eligibility, cost details, requirements, next action, overview, deliverable, commitment, verification, attribution, activities and application steps. Original source text remains in provenance metadata. Proper organization names remain recognizable.
- Field hashes reuse identical translations across records and recurring sessions. Partial refreshes merge with valid existing fields instead of replacing complete caches. Changed source text invalidates its cache. Translation jobs resume missing fields without refetching sources.
- Plain-text cleanup removes Markdown, hashtags, HTML and escaped formatting. Irrelevant timetable, photo-publicity and co-organizer biography fragments no longer masquerade as eligibility. Actual fees and capacity are retained; missing eligibility is explicitly unconfirmed.
- Validation rejects invented numeric values, unsupported free-admission claims, removed uncertainty, malformed arrays and obvious untranslated prose. German working-student roles retain their distinction from internships. Fullwidth digits, Japanese monetary multipliers and thousands separators are supported.
- A real production failure exposed different Unicode-regex behavior between Goja and V8. Cleanup now uses compatible expressions and an idempotent normalized representation. The integration test exercises the real database runtime and Worker-side hash computation with hashtags, entities and fullwidth digits.
- Backend coverage and collection sufficiency count recurring identities, including original-language titles. Provider, organizer, city, country and activity category remain part of the identity; similar generic titles alone are insufficient. The client mapper groups sessions into one card and retains dates and links in existing detail fields. No screen layout or discovery infrastructure was rebuilt.

## Budget and deployment

No Brave calls were used for this work: December remains **58/900 attempts**, **842 remaining**. The daily audit shows 18 jobs, 10 discovery reservations and 16 AI reservations. The existing daily AI ceiling was respected; the remaining backfill was completed by source-by-source review without additional API calls. All 41 resulting caches were validated and written through a scoped source-hash-checked operation. Future unchanged text reuses those caches.

Production PocketBase hooks and Cloudflare Worker are deployed. Final Worker version: `35354c18-4ba0-4b9a-83fa-09dc32c3073f`. Cloudflare Free settings, the 15-minute cron, the 900-request monthly cap, source permission checks and original links remain unchanged. No credentials were exported. Temporary verification helpers were removed; hook backups remain under `/home/ubuntu/pocketbase/backups/english-series-20261217/`.

The client grouping and detail mapping are implemented and tested in this checkout. No new native app binary or EAS update was published; backend distinct-city counts and English published fields are live. The public-data audit uses the updated client mapper, not an assertion that every installed app has downloaded new code.

## Evidence and validation

- [Public production field and city-count audit](opportunity-details-production-2026-12-17.json)
- [Production refresh schedule and quota audit](opportunity-details-refresh-2026-12-17.json)
- 39 Worker tests and 7 focused backend/catalog tests passed, including the real PocketBase integration test; TypeScript checking passed.
- Hash-validated production backfill: 41 updated, 41 complete, zero pending. Subsequent unauthenticated read confirmed every field matches its cache.
- Comparison against the pre-change snapshot found zero changes to source IDs, official URLs, verification/expiry timestamps, start/end dates or deadlines.

Reproduce the read-only audit:

```powershell
node --require ./scripts/register.cjs scripts/verify-opportunity-details.cjs
```
