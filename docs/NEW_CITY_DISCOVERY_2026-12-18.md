# Saved-city discovery investigation — December 18, 2026

Final production audit: **06:47 UTC**. Ordinary scheduled runs recovered **Seoul from 0 to 2**, published **2 in previously untested Dublin on its first automatic attempt**, and increased **Berlin from 1 to 3**. None of these three successful passes used Brave or AI. **42/42 active published records have valid complete English field caches.**

| Saved city | Distinct exact-city publications | Last completed source refresh, UTC | Next due, UTC |
| --- | ---: | --- | --- |
| Seoul | 2 | Dec 18 06:15:49 | Dec 19 00:15:49 |
| Dublin | 2 | Dec 18 06:30:42 | Dec 19 00:30:42 |
| Berlin | 3 | Dec 18 06:45:48 | Dec 19 00:45:48 |
| Almaty | 2 | Dec 18 04:00:52 | Dec 18 22:00:52 |
| Tokyo | 1 | Dec 18 06:01:23 | Dec 18 18:01:23 |
| London | 1 | Dec 17 21:45:44 | Dec 18 09:45:44 |
| Paris | 1 | Dec 17 20:45:42 | Dec 18 08:45:42 |

These are actual publication counts, not promises of universal coverage. Tokyo's two study-room sessions count once. Tokyo, London and Paris remain below target; the latter two were the previously untested cities in the December 16 audit. Their current counts have fallen as events expired. Their last source checks above predate this final deployment; only Seoul, Dublin and Berlin are claimed as the observed post-fix automatic publication checks. Nearby, country-wide and online results contribute zero to these exact-city totals. Backend `coverage` stops counting at the target of two; Berlin's three is the full public catalog count.

December Brave usage is **61/900**, leaving **839**. It began this investigation at 59; two attempts occurred during the initial Seoul diagnosis and a scheduled Tokyo search. No counter was reset. Final daily state: 28 jobs, 11 discovery jobs, 16 conservatively charged AI reservations and 2 Brave attempts. Existing Cloudflare Free configuration and cron are unchanged.

## Root causes established in production

Seoul was queued automatically. Its pre-fix state recorded two attempts, most recently December 17 at 18:45:42 UTC, zero publications, `plan: null`, `localProviderStatus: unsupported-city` and `braveStatus: no-collectable-target`. The scheduler was running; this was not a missing cron or a missing user location. The existing city feed did not cover Seoul. Two discovered university roots remained pending review rather than becoming collectible event records.

Three systemic bottlenecks compounded that source gap:

1. Historical jobs competed with currently selected cities. Source popularity was cached for a day, and examining only the oldest 100 queue records could hide a newly selected city.
2. Display work could consume all 16 daily AI reservations, leaving new locations without a native-language query plan. The old search gate required an already approved collector or Japan, so unsupported locations could remain unsearchable indefinitely.
3. Native eligibility vocabulary was incomplete. Production verification additionally exposed a legal-name/address mismatch: Wikidata returned `서울특별시`, while official venue addresses use `서울`. A conservative exact-string gate rejected the genuine source records.

The existing profile create/update hooks were intact. Backend service logs showed successful service operation and scheduled discovery state changes, not a queue-hook exception. Provider/candidate diagnostics, rather than the absence of records alone, established the failure modes.

## Changes

- Current saved locations are evaluated on each discovery claim. Never-checked active cities and active cities below two distinct opportunities receive priority over historical locations and presentation work. Active queue records are fetched separately from the oldest historical 100. Saving an unchanged location preserves its existing refresh schedule.
- Verified country codes now support a reusable CLDR-based language/vocabulary plan without an AI call. Wikidata supplies native city labels. Korean municipal legal suffixes are normalized without merging different districts or neighboring municipalities. No city or event is hardcoded in discovery.
- Display work stops reserving AI at 12, leaving four of the unchanged 16 daily reservations for planning/extraction. Exhaustion no longer prevents structured-source discovery.
- Completed jobs report actual AI attempts and release only their own unused reservations in the same lease transaction. Failed AI calls remain counted. Old workers, missing usage reports and crashes remain conservatively reserved; completed leases cannot release twice or alter another day's budget. Existing counters were not reset or retroactively refunded. The Worker also enforces its per-job reserved attempt count before calling AI.
- The reviewed Foundercal API supplies global candidate coverage and independently fetched structured event evidence. Search can target this collector for any verified country. Existing published source pages refresh before candidate rotation, without Brave. At most three event pages are fetched from the city feed, and at most two reviewed event pages from a Brave result.
- Youthnavi supplies bounded public program facts for its supported country. One list and at most four detail responses are read; only program names, venue, dates, fee, participant codes and session availability survive the whitelist. No account, contact, bank, article or image fields are retained. Grade cohorts of the same named program share one series identity.
- Student-accessible build days and explicit German no-programming-experience workshops pass narrow activity/eligibility checks. Closed registration, expired deadlines, no available places, unsupported eligibility and wrong-city venues remain excluded.
- Candidate rejection reasons are persisted. Same-event cross-feed duplicates and recurring sessions do not satisfy the two-opportunity target twice. Nearby, country-wide and online listings remain outside exact-city coverage.
- An explicit closed/full/inactive result from a reviewed source retires its matching aggregator record immediately. A timeout, rate limit or missing result does not falsely cancel an opportunity.
- Low-coverage locations become due after 12 hours; locations meeting the target after 18 hours. Existing provider backoff remains authoritative. A capability revision retries old location jobs once automatically after these fixes.

## Source review

[Foundercal terms](https://foundercal.com/terms) explicitly discuss API and automated access under fair-use limits and require linked attribution. The adapter follows robots rules and preserves publisher and registration links. It does not treat search snippets as publication evidence.

[Youthnavi terms](https://www.youthnavi.net/customer/footer/terms?shared=Y) describe public information access and retain authors' rights to posted works. Its public browser endpoints and robots policy allow these bounded reads; this is **not** treated as an open-content license. The adapter uses structured factual metadata only and links back to the official program page. It does not republish articles or images. Sources with explicit automation restrictions were not collected.

Rejected examples included a Seoul student hackathon whose recruitment ended December 11, a Suwon event mislabeled by a metropolitan feed, a professional workshop without student/beginner access evidence, and capacity-closed Singapore events. No rejected record was fabricated or relaxed into publication to reach a target.

## Verification and limits

The isolated real-PocketBase integration test exercises normal preference creation/update, immediate queueing, 101 competing historical jobs, an exhausted AI budget, two distinct publications, cohort deduplication, preserved resave scheduling and the 18-hour next due time. Its fixtures exist only in an isolated local database.

Production verification uses the ordinary scheduled Worker and public catalog reads. A disposable account is used for the normal preference-save path; real user preferences are not modified. Publication and refresh evidence is recorded separately from test results.

The **06:15 UTC cron** automatically published **two Seoul programs** at **06:15:49.365 UTC**: AI Drone Creator and Drone Class, both at Seongbuk Youth Center. Four grade-cohort listings became two distinct opportunities. The source reports open registration, ten available places in the selected session, and respective program fees of **KRW 50,000** and **KRW 40,000**. The published eligibility preserves the portal's middle-school/high-school/university participant codes and asks users to confirm their selected cohort. Neither program was inserted manually. Next refresh due: **December 19, 00:15:49 UTC**.

The scheduled run completed with `outcome: ok`, no exception, 12,632 ms wall time and 43 ms reported CPU, on Worker `f91f3a4f-d7fe-4ab9-9ead-20f9062d2484`. No plan/billing change was made. This is an observed successful invocation, not a claim that the code always uses less than a nominal per-invocation CPU allowance.

At **06:16:34 UTC**, the disposable account selected **Dublin, Ireland** through the ordinary authenticated user-preference update. The immediate audit showed a newly created queue record with `attempts: 0`, `plan: null`, `status: queued`, and `nextRunAt: 0`. There was no direct queue write or manual collector invocation for publication.

The **06:30 UTC cron** then published **two distinct Dublin opportunities on the first attempt**, at **06:30:42.241 UTC**: [Merch Hackathon](https://www.hackathonmaxxing.com/event/dublin-feb3-merch-hackathon) and [Multimodal Data Build Day](https://foundercal.com/events/multimodal-data-build-day-give-a-go-tabN1u11KWk2BNK). It used **zero Brave and zero AI calls** despite the already exhausted daily AI counter. The run completed successfully in 5,641 ms wall time, with 36 ms reported CPU and no exception. Its next refresh is due **December 19, 00:30:42 UTC**. The source's registration approval and full-day attendance requirements are preserved. Two unrelated candidates failed student-participation checks and were not published.

At **06:18:46 UTC**, three pending English detail caches were completed by source-hash-checked review, with no translation API calls: the two newly published Seoul records and one refreshed Berlin record. This changed display fields only, after automatic publication; original text, links, dates and verification/publication evidence were preserved. The subsequent public audit found **38 active published records, zero pending caches**. Future unknown text still uses the existing automatic cached translation queue within the daily budget.

At **06:34:42 UTC**, the two new Dublin records received reviewed English caches without API calls. A full source-hash and displayed-field audit then found **40/40 complete**, with no invalid cache. This review is separate from, and occurred after, the fully automatic publication proof.

The disposable account selected existing sparse **Berlin** through ordinary preferences at **06:31:42 UTC**. Its **06:45 UTC cron** completed at **06:45:48.857 UTC**, upserting the existing student Codex workshop and adding the beginner-inclusive Vibe Coding workshop and berlinCreators eLAB workshop. The source explicitly describes eLAB's recurring Tuesday/Friday sessions; they share one recurring identity. The run completed with no exception, 12,185 ms wall time and 41 ms reported CPU. No Brave or AI call was needed. The two new German records received source-checked English caches at **06:46:54 UTC**, including required laptop, optional account and audience restrictions.

Final Worker version: `90f8257b-63ce-4d44-a3b0-6744748e65c0`. The disposable account was deleted at **06:47:00 UTC**; the aggregate saved-location audit again shows only the original Seoul selection and four accounts without a saved location. Temporary remote audit/translation helpers and the tail session were removed. Backups remain under `/home/ubuntu/pocketbase/backups/new-city-20261218/`. No real user preference, billing plan, infrastructure or UI layout was changed.

Cloudflare Free configuration, the 15-minute cron, 80 jobs/day, 24 discovery jobs/day, the 16-call daily AI ceiling and atomic 900 Brave attempts/month remain unchanged. AI capacity is reserved before execution; only proven-unused capacity is released. No quota counter is reset. No infrastructure or UI redesign is included. Publication evidence does not depend on translation: newly collected non-English fields retain source text and enter the existing cached translation queue when AI capacity becomes available.

Two genuine eligible opportunities cannot be guaranteed for every city. The fixed global budget also cannot guarantee a 12–24-hour completion SLA for unlimited saved cities. Due times and actual completed refreshes are reported separately; sparse or permission-limited coverage stays explicit.

## Reproducible evidence

- [Public exact-city counts and source links](new-city-publication-2026-12-18.json)
- [Queue, refresh and quota state](new-city-refresh-2026-12-18.json)
- [Observed scheduled invocations](new-city-cron-2026-12-18.json)
- [Full English cache validation](new-city-english-2026-12-18.json)

Run the read-only public count check with `node --require ./scripts/register.cjs scripts/verify-new-city-discovery.cjs`. Counts use the current catalog mapper and recurring-session grouping, and are cross-checked against backend distinct coverage. No native app binary or OTA release is included in this backend task; installed clients are not asserted to have downloaded newer grouping code.

Validation includes the 43-test Worker suite, real PocketBase integration and 12 focused catalog/eligibility tests. The integration additionally exercises cross-feed deduplication in Goja, native address handling, lease-bound budget releases, the 900-request boundary and immediate retirement of closed programs. Worker deployment packaging and `git diff --check` passed.
