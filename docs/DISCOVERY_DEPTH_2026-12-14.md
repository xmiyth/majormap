# Discovery depth and Local grouping — 14 December 2026

The existing worker, PocketBase collections, source permissions and refresh schedule were retained. No new infrastructure, database migration, paid provider or billing setting was introduced.

## Changes

- Local is grouped into **Near you** and **Across [country]**. Saved-city matches rank first, followed by independently located results within 50 km of the city centre, followed by other in-country listings. Unknown distances remain nationwide. Remote jobs remain excluded; explicitly national opportunities remain national.
- Location discovery remains shared across users and accepts arbitrary saved cities/countries. Wikidata provides country-checked city coordinates; ambiguous names fail closed. The existing OpenAgenda API supports a country-bound 50 km radius search. Provider coverage and available coordinates still determine whether nearby results exist.
- Category queries rotate, request up to 20 Brave results, and paginate within the existing one-permit-per-job design. Calendar candidates increased from four to ten; bounded publication capacity increased from three to eight per discovery job. Collection payloads remain below the existing backend limit.
- Low-coverage locations target 20 published listings and become eligible for another pass after six hours. The shared daily discovery allocation is 12 of the existing 80 jobs. City and nearby passes precede creation/expedition of the shared nationwide job when coverage is below 10. Actual throughput depends on the number of queued locations and provider backoff.
- Country-only calendar discovery no longer requires a city filter. It requires an organizer-published administrative address and retains the actual locality; it does not infer nationwide eligibility or nearby distance.
- Titles and descriptions are translated/summarized into English, the app's current language, using the existing Workers AI binding and shared 16-call daily reservation. Strict structured output, numeric-claim validation and source-text hashes guard display transformations. Original text, eligibility, dates, cost uncertainty and source links are retained. Cached translations are reused; AI failures leave cleaned source text with a pending marker for refresh.
- Markdown, inline link syntax and hashtags are removed from display text. Verified source links remain separately actionable. Known organizer URLs used for refresh come from independently verified stored records, not retained Brave responses.

## Production verification

The public production PocketBase API was read through the real catalog hook and `OpportunitiesScreen`. Native primitives were mocked with React Test Renderer; these checks are not device screenshots or an app-store release. The Local tab was selected, actual database cards were located, the empty state was checked, and the original source action was exercised.

| Saved location | Verified collected Local listings | Total Local cards including existing curated listings |
| --- | ---: | ---: |
| Tokyo, Japan | 1 | 1 |
| Almaty, Kazakhstan | 1 | 5 |
| Berlin, Germany | 2 (previously 1) | 2 |

Observed organizer/source actions:

- Tokyo: [Weekly Programming & IT Study Room](https://hfs.connpass.com/event/411238/), 22 December 2026. The English title and summary were persisted in production; the original Japanese text is retained in metadata.
- Almaty: [Idea Monetization 2026–2027](https://mi.1c-sapa.kz/). Both “Near you” and “Across Kazakhstan” rendered. The four additional cards are existing curated entries, not newly discovered listings.
- Berlin: [Studio Hours](https://www.hackathonmaxxing.com/event/berlin-dec15-studio-hours) and [Build Your First AI App on AWS](https://www.hackathonmaxxing.com/event/berlin-dec16-hands-workshop). Both persisted with concise English summaries.

The corrected radius lookup was verified against Wikidata for Tokyo, Almaty and Berlin. Production Tokyo and Berlin jobs recorded `nearby-50km-search`; these passes returned no additional eligible OpenAgenda records. No unverified distance was used to populate Near you.

## Limits and remaining bottlenecks

**The 10–20 target has not been reached in the tested locations.** Deeper searches must not be confused with verified publication counts. Remaining calendar candidates failed the existing date/location/student-evidence gates. Hackathonmaxxing reported unsupported city coverage for Tokyo and Almaty. No reviewed publisher parents were available for automatically collecting arbitrary new website results. The nationwide Japan run also encountered a Himalayas HTTP 429; provider backoff is retained, and those remote jobs would not count as nearby coverage.

The permissions and evidence requirements remain unchanged. Brave URLs/snippets are not stored; only aggregate search diagnostics and independently fetched permitted publisher facts are retained. The atomic **900-attempt monthly cap**, unresolved-permit fail-closed behavior, credit/auth blocking and no-retry search policy remain intact. Cloudflare Free confirmation flags and the existing 15-minute cron remain unchanged.

Final production quota check: **30/900 Brave attempts** in December, no pending permit, empty lease, and zero unfinished validation jobs. Eight requests were used for this task's validation. The corrected final nationwide Japan pass examined 20 search hits but published no additional eligible records. The temporary preview was stopped and its server-side queue helper removed.

Validation: 32 worker tests, 27 focused application/backend tests, and TypeScript checking passed. Tests include the 900/901 request boundary, permission/expiry rejection, country-only calendars, near/nationwide grouping, 50 km boundaries, source-text cache invalidation, and rejection of invented numeric claims.

Backend backups: `/home/ubuntu/pocketbase/backups/discovery-depth-20261214`. Final worker version: `854831c0-d908-467d-baa7-0351790b5d78`.
