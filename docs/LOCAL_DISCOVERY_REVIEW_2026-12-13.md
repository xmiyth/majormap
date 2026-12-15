# Local discovery investigation — 13 December 2026

## Diagnosis

The empty Local feed was primarily a coverage issue, with two implementation gaps:

- OpenAgenda is the only existing geographically filtered event publisher. Live country-wide future-event counts were Japan 2, Germany 7 and Brazil 1; the city/student queries returned zero for Tokyo, Berlin and São Paulo. The country-wide samples were predominantly unrelated cultural events. Increasing the limit would not create student opportunities.
- Native-language Wikipedia/Wikidata searches discover university homepages. They do not search university event calendars, establish collection permission, or produce application-ready listings.
- The secondary discovery request queried country-restricted remote jobs. These cannot establish city-specific coverage. The prior change correctly hid them from Local, exposing the underlying coverage gap.
- Workshops were absent from both the keyword expansion and relevance classifier. A practical student workshop could be rejected even when present.
- Remote-job results previously delayed refresh for a week. City discovery now retries daily under the same four-job discovery cap. Existing affected city checks were requeued without resetting counters or attempts.

## Implemented and deployed

Worker version: `93a42e58-e57f-4e51-9860-e5460fff9b19`.

City discovery now uses a reviewed free hackathonmaxxing city feed instead of the remote-job request. The URL is derived from the selected city or its translated English name, with no per-country or per-city source entries. Returned country, city, in-person status, venue, future dates and student/practical participation must match before publication. Unsupported cities, coverage pending, searched-empty and accepted results are recorded separately. The source attribution and event-page link are retained as required by its [developer terms](https://www.hackathonmaxxing.com/dev).

Native query plans now retain an English city name for platform slugs alongside native names. Existing native OpenAgenda searches remain; workshop keywords include native Japanese and Portuguese terms. The relevance gate recognizes practical student workshops and explicitly beginner-friendly practical workshops, without admitting generic exhibitions, talks or networking.

No new Global feed was added. Existing Global IDs were verified unchanged through the production public API. Authentication, curated records and account location settings were untouched. Production backend health returned HTTP 200. Cloudflare Free, Brave disabled, cron every 15 minutes, 80 daily jobs, 4 daily discovery jobs, 16 AI reservations, the 64 KB response limit and maximum 3 publications per job are unchanged. City requests replace an existing request, keeping the existing maximum of eight provider requests per discovery. API descriptions remain source claims, not guarantees of admission.

## Actual live discovery

The complete updated discovery function ran against live providers with no AI or database writes. See [the machine-readable results](local-discovery-live-2026-12-13.json).

| City | Automatic result | Evidence |
| --- | --- | --- |
| Berlin | One accepted local workshop: Studio Hours: Build Together, 15 December 2026, 14:00–15:00 CET, Ernst-Reuter-Platz | [Licensed directory record](https://www.hackathonmaxxing.com/event/berlin-dec15-studio-hours); [organizer registration](https://luma.com/qhj5f38q), manually checked and open during review |
| Tokyo | Zero accepted; new provider returns unsupported-city, existing OpenAgenda query returns zero | Not represented as “there are no opportunities in Tokyo.” |
| São Paulo | Zero accepted; new provider marks city launching_soon, existing OpenAgenda query returns zero | Not represented as a successful search with comprehensive coverage. |

**Production publication is pending, not claimed complete.** All three location jobs are queued. Today's production discovery counter was already 4/4; it was not reset or bypassed. Final counters remained 15 jobs, 4 AI reservations and 0 Brave. The next daily UTC budget reset is 14 December at 00:00 UTC (05:00 Asia/Qyzylorda). Normal cron will process queued work subject to availability and quotas. Berlin and São Paulo were missing city-level jobs in the audited production queue; only country-level test jobs existed. Tokyo's existing attempt count (2) was preserved; the newly queued cities have 0 attempts.

The production public feed therefore still has no collected city listings for these three cities at the end of this turn. The Berlin result is live-provider evidence, not a manually inserted production record. Backend publication was exercised using isolated PocketBase, including geography validation, public visibility, unknown deadline preservation and the daily cap.

## Other free/native-language methods investigated

| Source | Finding and decision |
| --- | --- |
| [Hackalendar](https://hackalendar.com/api) | Explicit free API reuse; all three city queries returned zero. Already reviewed; adding another global feed would not solve this issue. |
| [SciStarter](https://scistarter.org/api/key) | Licensed data. City keyword searches returned Tokyo 2, Berlin 4, São Paulo 1, but sample records lacked a specific local venue and included online projects. Rejected as proof of Local coverage. |
| [Foundercal](https://foundercal.com/docs) | Free API with [attribution terms](https://foundercal.com/terms). Tokyo returned four workshops and two hackathons, São Paulo returned none. Sample records lacked reliable country/mode/venue evidence or explicit student participation. Not auto-published based solely on a city-tagged feed; a hybrid webinar must not masquerade as a local workshop. |
| [Mobilizon](https://docs.mobilizon.org/5.%20Interoperability/3.graphql_api/) | Documented unauthenticated geographic GraphQL search. The shared search service was unreachable in the live probe. Instance discovery, availability and instance-specific content reuse need verification; open-source software licensing alone does not license all event text. |
| [cleanups.berlin](https://cleanups.berlin/en/einbinden/api) | Explicit CC BY 4.0 export and no key, suitable volunteering data. It covers Berlin only, so adding a city-specific exception would not meet this task's automatic worldwide discovery requirement. Not added as a shortcut. |
| [connpass](https://help.connpass.com/api/) | Requires issued API keys; commercial/corporate access is paid. Not enabled. |
| [Doorkeeper](https://www.doorkeeper.jp/developer/api?locale=en) | Requires a public API token; documented prefecture/search filters and attribution terms. No token configured, and permitted use must comply with its restrictions. Not bypassed. |
| [Sympla](https://developers.sympla.com.br/docs) | Documented producer API, not unrestricted discovery of all public city events. No private/internal endpoint scraping. |
| [AllEvents](https://developer.allevents.in/) | Geographic coverage is broad, but its 100-credit free trial does not renew. Rejected for an ongoing free-only pipeline. |
| Municipal open-data portals / Mapas Culturais | Useful metadata/API discovery, but no verified universal current student-opportunity dataset or automatically safe arbitrary-source parser. A government URL or RSS format does not by itself establish permission or current applications. |

Native-language web research found real Tokyo student workshops and São Paulo hackathons outside these feeds. Some São Paulo registration deadlines had already passed. These findings demonstrate a provider-access gap, not an absence of real events; they were not copied into production or used to fabricate automatic collection permissions.

## Validation and limits

23 targeted tests passed: 17 Worker tests and 6 backend/converter tests, including real isolated PocketBase local publication. No frontend change was needed for the new records: they use the existing catalog format and Local filter.

Free public APIs do not provide complete worldwide student opportunities. A generic city query can support any location while a provider's coverage remains sparse. The current implementation can automatically publish matching permitted records where available, but cannot honestly guarantee a couple of listings for every city. Broader reliable coverage needs more reviewed feeds or provider access agreements; paid APIs, unauthorized scraping, unrelated remote jobs and invented listings were not used to fill gaps.
