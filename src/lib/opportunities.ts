import { countryForName } from './locations';
export const opportunityCategories = ['Hackathons', 'Internships', 'Volunteering', 'Competitions', 'Research', 'Scholarships', 'Summer programs', 'Workshops', 'Courses', 'Events'] as const;
export const educationLevels = ['Grade 8 or below', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12', 'University', 'Other / gap year'] as const;
export const opportunityInterests = ['Computer Science', 'Engineering', 'Business', 'Medicine', 'Biology', 'Design', 'Social Sciences', 'Environmental Science'] as const;
export type OpportunityPreferences = { country: string; city: string; level: string; interests: string[] };
export type Opportunity = {
  id: string; title: string; organizer: string; category: typeof opportunityCategories[number];
  country: string; city: string; scope: 'local' | 'global'; mode: 'online' | 'in-person' | 'mixed';
  cost: 'free' | 'paid' | 'varies' | 'funded' | 'unknown'; costDetails: string; majors: string[]; levels: string[];
  description: string; eligibility: string; deadline: string | null; startsAt: string | null; endsAt: string | null;
  officialUrl: string | null; isDemo: boolean; source: string; sourceId: string; status: 'draft' | 'published' | 'archived';
  kind?: 'program' | 'directory' | 'activity';
  availability?: 'open' | 'ongoing' | 'check-intake' | 'closed';
  checkedAt?: string; sources?: string[]; socialUrl?: string; nextStep?: string; commitment?: string;
  overview?: string; activities?: string[]; deliverable?: string; applicationSteps?: string[];
  deadlineLabel?: string; verificationNote?: string;
  excludedCountries?: string[];
  eligibleCountries?: string[];
  countryCode?: string;
  locality?: 'city' | 'country' | 'remote' | 'global';
  cityAliases?: string[];
  nearbyCities?: { city: string; distanceKm: number }[];
  seriesKey?: string;
  sessions?: { startsAt: string | null; officialUrl: string | null }[];
  deadlineTimezone?: 'local';
};
const titles = ['Build a better city', 'Inside a design studio', 'Restore an urban garden', 'The student ideas challenge', 'Explore a research question', 'A pathway to further study', 'A summer of discovery', 'Prototype your first app'];
const majorGroups = [['Computer Science', 'Engineering'], ['Design', 'Business'], ['Environmental Science', 'Biology'], ['Business', 'Social Sciences'], ['Biology', 'Medicine'], ['Social Sciences', 'Business'], ['Engineering', 'Environmental Science'], ['Computer Science', 'Design']];
// Fictional examples only. Never substitute invented deadlines or URLs for missing information.
export const demoOpportunities: Opportunity[] = opportunityCategories.slice(0, 8).map((category, i) => ({
  id: `demo-opportunity-${i + 1}`, title: titles[i], organizer: 'MajorMap demo studio', category,
  country: i < 3 ? 'Kazakhstan' : '', city: i < 3 ? (i === 1 ? 'Astana' : 'Almaty') : '',
  scope: i < 3 ? 'local' : 'global', mode: [3, 4, 5, 7].includes(i) ? 'online' : 'in-person',
  cost: i === 6 ? 'paid' : 'free', costDetails: i === 6 ? 'Sample paid program; no price has been set.' : 'Free in this fictional example.',
  majors: majorGroups[i], levels: i === 1 || i === 4 ? ['University', 'Grade 12'] : [...educationLevels],
  description: `${titles[i]} is a fictional ${category.toLowerCase()} example. Explore what this kind of opportunity could involve: collaborate with peers, practice subject skills, and reflect on your interests. This is a product preview, not an open application.`,
  eligibility: i === 1 || i === 4 ? 'Example eligibility: Grade 12 and university students.' : 'Example eligibility: students at any education level. No prior experience assumed.',
  deadline: null, startsAt: null, endsAt: null, officialUrl: null, isDemo: true, source: 'majormap-demo', sourceId: String(i + 1), status: 'published',
}));
export const normalizeLocation = (text: string) => { const value = text.trim().normalize('NFKC').toLocaleLowerCase(); return ({ us: 'united states', usa: 'united states', 'united states of america': 'united states', kz: 'kazakhstan' } as Record<string, string>)[value] ?? value; };
export function countryEligible(item: Opportunity, prefs: OpportunityPreferences) {
  return (!!item.country && normalizeLocation(item.country) === normalizeLocation(prefs.country)) || !!item.eligibleCountries?.some(country => normalizeLocation(country) === normalizeLocation(prefs.country)) || (!!item.countryCode && countryForName(prefs.country)?.code === item.countryCode);
}
export function isLocal(item: Opportunity, prefs: OpportunityPreferences) {
  if(item.scope === 'global' || !countryEligible(item,prefs))return false;
  const locality=item.locality ?? (item.mode === 'online' ? 'remote' : item.city ? 'city' : 'country');
  if(locality === 'remote' || locality === 'global')return false;
  if(locality === 'country' || !prefs.city || prefs.city === 'Country-wide')return true;
  return [item.city,...(item.cityAliases ?? [])].some(city=>normalizeLocation(city)===normalizeLocation(prefs.city));
}
export function recommendationScore(item: Opportunity, prefs: OpportunityPreferences) {
  return (item.levels.includes(prefs.level) ? 10 : 0) + (item.majors.some(topic => prefs.interests.includes(topic)) ? 4 : 0) + (isLocal(item, prefs) ? 2 : 0)
    + (isLocal(item, prefs) && normalizeLocation(item.city) === normalizeLocation(prefs.city) ? 2 : 0);
}
export function localSection(item: Opportunity, prefs: OpportunityPreferences): 'near' | 'across' | null {
  if (item.scope === 'global' || !countryEligible(item, prefs) || item.locality === 'remote' || item.locality === 'global' || (item.mode === 'online' && item.locality !== 'country')) return null;
  const hasCity = !!prefs.city && prefs.city !== 'Country-wide';
  if (hasCity && item.city && [item.city, ...(item.cityAliases ?? [])].some(city => normalizeLocation(city) === normalizeLocation(prefs.city))) return 'near';
  if (hasCity && item.nearbyCities?.some(place => normalizeLocation(place.city) === normalizeLocation(prefs.city) && Number.isFinite(place.distanceKm) && place.distanceKm >= 0 && place.distanceKm <= 50)) return 'near';
  return 'across';
}
function localRank(item: Opportunity, prefs: OpportunityPreferences) {
  if (item.city && [item.city, ...(item.cityAliases ?? [])].some(city => normalizeLocation(city) === normalizeLocation(prefs.city))) return 0;
  const distance = item.nearbyCities?.find(place => normalizeLocation(place.city) === normalizeLocation(prefs.city))?.distanceKm;
  return localSection(item, prefs) === 'near' ? 1 + (distance ?? 50) : 100;
}
export function filterOpportunities(items: Opportunity[], prefs: OpportunityPreferences, tab: string, query: string, category: string, savedOnly: boolean, saved: string[], topic = 'All topics', now = Date.now()) {
  const needle = normalizeLocation(query);
  return items.filter(item => item.status === 'published'
    && opportunityAvailability(item, now) !== 'Closed'
    && (item.scope === 'global' || countryEligible(item, prefs))
    && !item.excludedCountries?.some(country => normalizeLocation(country) === normalizeLocation(prefs.country))
    && (!savedOnly || saved.includes(item.id))
    && (topic === 'All topics' || item.majors.includes(topic))
    && (category === 'All' || item.category === category)
    && (!needle || normalizeLocation([item.title, item.organizer, item.category, item.country, item.city, ...item.majors].join(' ')).includes(needle))
    && (tab !== 'Local' || localSection(item, prefs) !== null)
    && (!['Global', 'Online'].includes(tab) || item.scope === 'global'))
    .sort((a, b) => tab === 'For You' ? recommendationScore(b, prefs) - recommendationScore(a, prefs) : tab === 'Local' ? localRank(a, prefs) - localRank(b, prefs) || a.title.localeCompare(b.title) : a.title.localeCompare(b.title));
}
// Date-only deadlines stay valid through the stated day (UTC when no timezone is published).
export function opportunityExpiry(item: Opportunity): number {
  const dates = [item.deadline, item.endsAt].filter((date): date is string => !!date).map(date => {
    if (date === item.deadline && item.deadlineTimezone === 'local' && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const [year, month, day] = date.split('-').map(Number);
      return new Date(year, month - 1, day + 1).getTime();
    }
    return Date.parse(date) + (/^\d{4}-\d{2}-\d{2}$/.test(date) ? 86400000 : 0);
  }).filter(Number.isFinite);
  return dates.length ? Math.min(...dates) : Infinity;
}
export function opportunityValidity(item: Opportunity): string {
  const format = (date: string) => new Date(date).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC', ...(date.includes('T') ? { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' as const } : {}) });
  if (item.deadline) return `${item.deadlineLabel ?? 'Apply by'}: ${format(item.deadline)}${item.deadlineTimezone === 'local' ? ' (your local time)' : ''}`;
  if (item.endsAt) return `Available through ${format(item.endsAt)}`;
  if (item.kind === 'directory') return 'Dates vary by listing';
  return 'No closing date published';
}
export function opportunityAvailability(item: Opportunity, now = Date.now()) {
  if (item.availability === 'closed' || now >= opportunityExpiry(item)) return 'Closed';
  if (item.checkedAt && now - Date.parse(item.checkedAt) > 30 * 86400000) return 'Recheck availability';
  if (item.kind === 'directory') return 'Browse listings';
  if (item.availability === 'open') return 'Open at last check';
  if (item.availability === 'ongoing') return 'Ongoing';
  return 'Check next intake';
}
export const opportunityCostLabel = (item: Opportunity) => ({ free: 'Free', paid: 'Paid', varies: 'Cost varies', funded: 'Funding available', unknown: 'Check cost' }[item.cost]);
export function officialOpportunityUrl(item: Opportunity): string | null {
  if (item.isDemo || !item.officialUrl) return null;
  try { const url = new URL(item.officialUrl); return url.protocol === 'https:' && !url.username && !url.password ? url.href : null; } catch { return null; }
}
export type OpportunityState = { preferences: OpportunityPreferences | null; saved: string[] };
export function parseOpportunityState(raw: string | null): OpportunityState {
  if (!raw) return { preferences: null, saved: [] };
  const value = JSON.parse(raw);
  const p = value.preferences;
  if (!Array.isArray(value.saved) || !value.saved.every((id: unknown) => typeof id === 'string') || (p !== null && (!p || typeof p.country !== 'string' || !p.country.trim() || typeof p.city !== 'string' || !p.city.trim() || !educationLevels.includes(p.level) || !Array.isArray(p.interests) || !p.interests.every((x: unknown) => typeof x === 'string')))) throw new Error('Invalid saved preferences');
  return { preferences: p, saved: value.saved };
}

