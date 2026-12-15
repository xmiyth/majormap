# Tokyo publication repair — 14 December 2026

## Production findings

- Production Worker `382f5448-2a2b-492c-96f3-19e2b2d1bbe1` was behind the local discovery code. It still used the broad query without publisher targeting. Tokyo's scheduled run at 00:15 UTC returned 10 Brave hits, zero publications, and no connpass collection diagnostics.
- The production database contained no published Tokyo city records. Japan's two published remote internships were correctly excluded from Local. The two unrelated cultural events were archived. This was not a frontend filter hiding valid Tokyo records.
- The undeployed local connpass collector also skipped all groups: it took Bingbot's 20-second crawl delay instead of the wildcard group's five seconds. Furthermore, `/ja.atom` on a group host does not match the current `/*/ja.atom` allow rule. The older deployed collector only checked for the existence of that rule, not whether it covered the requested path.
- Independently fetched calendars demonstrated that the broad and nested-OR queries selected historical events, including 2024/2025 hackathons. The expiry checks correctly rejected them. Search success was not publication success.

## Narrow correction

The existing connpass collector now resolves discovered event IDs to the main host's explicitly permitted `/event/{id}.ics` calendar export. It obeys the applicable five-second delay and checks the calendar's own canonical URL/ID, future dates, physical city venue, participation instructions, and student/beginner audience. Cancelled, expired, mismatched and online-only records remain excluded. Four calendar checks and at most two syndicated publications per job remain bounded; no API subscription, dependency, service or infrastructure was added.

Japanese city discovery uses a short native student-programming query with a calendar month, alternating the current and following month across days. Other country discovery remains on its existing path. Search results only select a publisher export; titles, descriptions, dates and canonical links come from that separate publisher response. Brave responses and result URLs are not saved.

Publication diagnostics now retain syndicated published/rejected counts and up to 16 existing diagnostic codes, so the earlier provider's `unsupported-city` result cannot conceal a later successful publication. The frontend mapper preserves the syndicated provenance and city aliases. Tokyo visibility already works with its existing exact country/city filter; no installed-app update is required for the new record to load.

## Verified result

Worker `4047e152-667a-419c-838c-82601a99e460` is deployed to the existing 15-minute schedule. The matching backend hooks are deployed with backups under `/home/ubuntu/pocketbase/backups/tokyo-calendar-20261214`.

The full discovery/production completion at **03:28:03 UTC** published record **`bn1tehhey7svm66`**:

- **毎週火曜にやってる！プログラミング&ITなんでも勉強部屋（12月第4週）** — Programming & IT study room.
- **22 December 2026, 19:00–22:00 JST**, Co-Creation LABO, Hirakawacho, Chiyoda, Tokyo.
- The organizer's calendar explicitly welcomes students aiming to become IT engineers. Participants can study programming and related topics; check registration availability and costs with the organizer.
- [Organizer registration](https://hfs.connpass.com/event/411238/) · [Publisher calendar](https://connpass.com/event/411238.ics).

At **03:28:58 UTC**, the actual `useOpportunityCatalog` hook loaded the unauthenticated production API, and `OpportunitiesScreen` rendered the Local card with Tokyo/Japan account preferences. The empty message was absent; pressing the card's official-link action produced the organizer URL above. This was a React component render with native primitives substituted for the test harness, not a screenshot of the user's phone. Reopening the app triggers the existing foreground reload.

The record retains the existing 48-hour verification expiry, **16 December 03:28 UTC**, and must be refreshed by the collector to remain visible. A calendar establishes a scheduled participation opportunity, not guaranteed available seats.

## Validation and limits

- 29 Worker tests, 8 frontend/catalog tests, isolated PocketBase integration, TypeScript checking and Worker packaging passed. The integration test includes request 900, denial of request 901, failed-attempt accounting, unresolved-permit blocking and provider blocking.
- Five explicit diagnostic searches increased the production counter from **17 to 22 / 900**. Final state: no pending permit, no active lease, last Brave status `ok`. Counters were not reset. The existing four regular discovery jobs/day and 80 total jobs/day were preserved; explicit audit jobs used the existing validation path.
- Free-plan flags, provider credit-exhaustion blocking, no automatic search retry and no paid fallback remain unchanged. No billing, prepaid balance or auto-reload settings were changed.
- The temporary remote preview was stopped and this turn's temporary server audit command removed. Existing unrelated workspace changes were preserved.

Permission references: [connpass robots](https://connpass.com/robots.txt), [Brave retention and billing rules](https://api-dashboard.search.brave.com/documentation/resources/help-feedback).
