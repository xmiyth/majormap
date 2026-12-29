# Exact-city Local discovery — 16 December 2026

Production verification at **07:31 UTC** found **two active, published, collected exact-city opportunities in each of Almaty, Tokyo, Berlin, London and Paris**. London and Paris were absent from the pre-task production location queue and were the two new verification cities. No UI, infrastructure, billing plan, database schema or dependency was changed.

## Publication and refresh results

Counts come from the unauthenticated production API through the actual application catalog mapper and Local filter. Curated records, remote jobs, nearby municipalities and other cities in the country do not count. Each completed city pass upserted two records; upserts are not two additional records on every refresh.

| Saved city | Before | Published exact city | Last successful refresh, Dec 16 UTC | Next due, Dec 17 UTC |
| --- | ---: | ---: | --- | --- |
| Almaty | 1 | 2 | 07:29:24 | 01:29:24 |
| Tokyo | 2 | 2 | 07:20:33 | 01:20:33 |
| Berlin | 1 | 2 | 07:19:46 | 01:19:46 |
| London | 0 | 2 | 07:29:13 | 01:29:13 |
| Paris | 0 | 2 | 07:23:46 | 01:23:46 |

Published sources:

- Almaty: [ada4her Case Championship](https://ada4her.vercel.app/register), girls aged 10–20 with an Almaty final; [Idea Monetization](https://mi.1c-sapa.kz/), with its source-stated student and age restrictions.
- Tokyo: the organizer's [December 22 study room](https://hfs.connpass.com/event/411238/) and [January 5 study room](https://hfs.connpass.com/event/414139/), both explicitly welcoming students.
- Berlin: [Build with Codex](https://www.hackathonmaxxing.com/event/berlin-dec18-build-codex) and [Build Your First AI App on AWS](https://www.hackathonmaxxing.com/event/berlin-dec16-hands-workshop), both source-described student activities.
- London: [kickoff building challenge](https://www.hackathonmaxxing.com/event/london-dec17-kickoff-hack), explicitly welcoming all levels with mentoring; [Startup Agony Clinic](https://www.hackathonmaxxing.com/event/london-jan12-startup-agony), restricted to the source's stated LSE audience.
- Paris: [AI x Finance student hackathon](https://www.hackathonmaxxing.com/event/paris-jan12-ai-finance) and [Le thaumatrope farfelu](https://openagenda.com/echosciences/events/le-thaumatrope-farfelu), a publisher-described practical science-making activity for adolescents and adults.

These are participation opportunities, not guaranteed seats or proof that every student meets each organizer's requirements. The Berlin AWS event starts at 17:00 UTC on December 16 and expires then. Counts are a dated snapshot, not a promise that expired events remain visible. Four other Japanese city records appear separately in the existing Across Japan group and are excluded from Tokyo's count.

Evidence: [public records, IDs and dates](exact-city-production-2026-12-16.json), [queue refresh times and budgets](exact-city-refresh-2026-12-16.json), [collection runs](exact-city-runs-2026-12-16.json). Reproduce the public read with:

```powershell
node --require ./scripts/register.cjs scripts/verify-local-discovery.cjs
```

## Bottlenecks corrected

- **Coverage and scheduling:** country-only records no longer satisfy a city's target. The target is two, not twenty. Due cities below two rank ahead of healthy cities and country jobs; overdue refreshes have an aging override. Successful sparse-city passes become due in 12 hours, healthy cities in 18 hours. Provider backoff remains authoritative. Country jobs keep their own schedule instead of being repeatedly expedited by city completion.
- **Search-independent refresh:** known permitted publisher calendars and the reviewed directory refresh before optional Brave discovery. Healthy feeds need no search. Brave runs only for insufficient coverage with a collection-capable search target; no reviewed publisher means an explicit `no-collectable-target` diagnostic rather than spending requests on uncollectable links.
- **Bounded source coverage:** the city feed first searches student records, avoiding the twenty nearest general networking events crowding them out, then makes at most one ordinary-feed request if needed. OpenAgenda searches require audience evidence and actual locality; a street containing “Paris” in Versailles is no longer a Paris match. Coordinate lookup calls were removed from the exact-city-only path. Existing nearby metadata and the UI's separate country grouping remain intact.
- **Eligibility/extraction:** practical student activities no longer require the literal word “workshop” in their title or “register” in their summary. Explicit student mentoring, adolescent making activities, and beginner-inclusive building challenges have narrow evidence gates. Professional-only events, exhibitions, concerts and incidental student mentions remain rejected. Feed location must agree with the saved city; a missing building/venue does not negate an explicitly published exact-city location. No address is invented.
- **Almaty registration:** a missing robots file is handled as 404, while other failures still fail closed. An organizer's same-origin `/register` link can be followed once only with a printed edition year and a future explicit registration deadline. The destination must contain an enabled participation/team-registration form. Cross-origin links, stale deadlines, generic contact forms and closed registration fail. The January 5 date uses a conservative midnight UTC cutoff, not an asserted organizer closing time.
- **Freshness:** licensed event records now also have a 48-hour verification expiry, bounded by their event end. Calendar and city-feed records retain their existing expiry checks. Nearby/nationwide records never contribute to exact-city coverage.

## Limits, costs and deployment

The atomic **900-attempt monthly Brave cap** is unchanged. December ended this verification at **58/900**, with **842 remaining**, no pending permit and no provider block. The starting counter was 53. Five permits were consumed: three conservative failed reservations in a server-side verification path that had no Brave key configured, and two successful searches. Counters were not reset. The final Almaty and London passes each published two records **without Brave**.

The existing **80 jobs/day and 16 AI reservations/day** remain. Discovery may use **24 of those 80 jobs**, increased from 12 to accommodate the saved-city refresh cadence. Final daily state: 49 jobs, 19 discovery reservations, 16 AI reservations. Original source text remains visible when presentation translation is pending; translation does not determine publication evidence. Calendar fetches are bounded to eight across refresh and fallback search, city-feed requests to two, and Brave to one reserved attempt per eligible job. Search envelopes have a fixed 256 KiB cap and are not retained.

Cloudflare Free flags, the 15-minute cron, no paid fallback and provider permissions remain unchanged. Sources use the existing [hackathonmaxxing reuse terms](https://www.hackathonmaxxing.com/dev), [OpenAgenda licensed dataset](https://public.opendatasoft.com/explore/dataset/evenements-publics-openagenda/), [Stavleak permission statement](https://www.stavleak.com/ai.txt), and permitted connpass calendar exports with applicable robots delay.

The five-city checks used the real production claim/complete and publication path: initially a local collector with server-side RPC, then a Cloudflare remote verification using existing Cloudflare bindings. They are not represented as five ordinary cron executions. The ordinary **07:30 UTC cron** was separately observed completing successfully with **7 ms CPU**, 3,189 ms wall time and no exception on version `aefafb17-d249-47b4-8392-8d67f5539d4d`. The final deployment, `6cce318e-cf25-4e87-8335-e79003a6b282`, additionally removes unnecessary coordinate requests and caps combined calendar checks; its packaging and targeted tests passed.

During the first verification attempt, unrelated catalog-monitor completions returned HTTP 400. Their leases were completed with explicit audit error diagnostics, preserving their cursors and normal failure handling; no catalog records were fabricated or repaired as part of this Local-only task. Temporary remote preview, tail session and server queue/RPC helpers were removed. Hook backups remain under `/home/ubuntu/pocketbase/backups/exact-city-20261216/`.

The pipeline accepts arbitrary saved cities and countries without a city allowlist. It cannot guarantee two permitted, eligible, currently active opportunities in every city. The global queue and fixed daily budget also cannot guarantee an 18-hour wall-clock service time for an unlimited number of saved locations; due times, provider backoff and actual completion are recorded separately.

Validation: 35 Worker tests, 12 focused backend/catalog/eligibility tests, TypeScript checking, Worker deployment packaging, the 900/901 request boundary, and the public production application-filter audit passed. Tests cover search-independent calendar refresh, exact-city versus suburban evidence, deadlines, registration-link permissions, eligibility restrictions, deduplication and bounded responses.
