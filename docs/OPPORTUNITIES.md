# Opportunities

The Schools navigation slot now opens Opportunities, using the Feather globe icon. The internal Opportunities route is unchanged. SchoolsScreen.tsx, school data, memberships and existing settings remain intact. Unrelated screens are unchanged.

## Preview and signup

Opening Opportunities shows a compact three-card preview without questions. Locked features open the existing signup/login screen directly. Signup collects account details first, then required country, city, education level and interests before creating the account. Opportunity preferences are saved under the new account ID before the app enters the feed, so new accounts skip a second questionnaire. Other signup entry points retain their existing school/GPA fields and also collect country/city/interests.

Returning users with saved preferences skip setup. Existing accounts without preferences can complete them after choosing Unlock. The globe icon and Opportunities title remain unchanged.

The `1795478500_defer_opportunity_academics.js` migration is still required for signup from Opportunities, which collects education level in opportunity preferences and does not require school/GPA. No GPS or street address is requested.

## Current data and storage

The feed uses eight explicitly fictional examples from src/lib/opportunities.ts. No event is represented as active; dates and application URLs are null. Demo application buttons are disabled deliberately. The official-link handler accepts HTTPS only, blocks credentials and demo links, and shows opening errors. There are no external API calls, imports, or scraping.

Preferences and saved IDs use the existing AsyncStorage approach, under majormap.opportunities.v1:<account ID or guest>. They persist across restarts on this device, but do not sync between devices. Account-keyed scenes prevent cross-account state reuse. Failed reads block writes and offer retry; failed writes retain the previous saved state. No GPS, exact birth date, or extra profile information is collected.

Manual country/city input accepts any location. Local uses a trimmed, case-insensitive country match; city matches boost For You ranking. Country aliases are not geocoded or normalized to country codes. For You ranks by selected majors, level, country and city; it is a recommendation ranking, not an eligibility guarantee. Search, category and Saved filters combine with the four feed tabs. A reset action clears all filters.

## Optional PocketBase schema

Browsing the demo needs no backend changes. Account-only signup requires the deferred-academics migration above. The additive migration 1795478400_add_opportunities.js creates an empty catalog for future use; the client intentionally does not read it yet. Apply with `npm run backend:migrate` against the intended backend when ready, following the existing deployment/backup process. This change does not run a migration against production.

The schema supports category, organizer, manual location, delivery mode, scope, cost, majors, education levels, eligibility, dates and official URL. Source/sourceId form a unique import identity; importedAt/verifiedAt support later provenance checks. Published records are publicly readable; all client writes are blocked (superuser administration only). Draft/archived records are hidden. Indexes cover source identity, feed and location. A future repository adapter should page PocketBase records, validate/normalize them (including JSON arrays, dates and HTTPS links), and require editorial verification before publication. No import automation or live-catalog toggle is included.

## Manual smoke checks

Open Next Steps as guest and confirm preview cards appear without questions. Tap each locked action; dismiss the prompt and confirm scrolling stays available. Check both Create an account and Log in, then request personalization, cancel once, and complete setup. Search and combine categories with Local/Global/Online; save a card; open details; confirm demo applications are unavailable. Restart and confirm saved preferences and bookmarks. Edit preferences and check ranking/local changes. Switch accounts to check isolation. Check light/dark themes, narrow phone layout, keyboard entry, screen reader labels, reduced motion, Android back on modals, and the existing Home/Explore/Discover/Profile tabs.

