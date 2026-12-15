import { Opportunity, opportunityCategories, opportunityExpiry } from './opportunities';
import { countries } from './locations';

export function catalogRecord(record: Record<string, any>, now = Date.now()): Opportunity | null {
  if (record.source !== 'majormap-aggregator' || record.status !== 'published' || record.isDemo || !record.verifiedAt || !Number.isFinite(Date.parse(record.verifiedAt)) || now - Date.parse(record.verifiedAt) > 30 * 86400000) return null;
  if (!record.expiresAt || !Number.isFinite(Date.parse(record.expiresAt)) || Date.parse(record.expiresAt) <= now) return null;
  if (!['title', 'organizer', 'description', 'eligibility'].every(key => typeof record[key] === 'string' && record[key].trim())) return null;
  if (!opportunityCategories.includes(record.category) || !['local', 'global'].includes(record.scope) || !['online', 'in-person', 'mixed'].includes(record.mode)) return null;
  try { if (new URL(record.officialUrl).protocol !== 'https:') return null; } catch { return null; }
  const strings = (value: unknown): string[] => Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : [];
  const item: Opportunity = {
    id: record.id, title: record.title, organizer: record.organizer, description: record.description, eligibility: record.eligibility,
    category: record.category, country: record.country || '', city: record.city || '', scope: record.scope, mode: record.mode,
    cost: ['free', 'paid', 'varies', 'funded', 'unknown'].includes(record.cost) ? record.cost : 'unknown', costDetails: record.costDetails || '',
    majors: strings(record.majors), levels: strings(record.levels), deadline: record.deadline || null, startsAt: record.startsAt || null, endsAt: record.endsAt || null,
    officialUrl: record.officialUrl, isDemo: false, source: record.source, sourceId: record.sourceId, status: 'published', kind: 'program',
    checkedAt: record.verifiedAt.slice(0, 10), sources: [record.aggregatorMeta?.sourceUrl, record.officialUrl].filter((v): v is string => typeof v === 'string' && v.startsWith('https://')),
    activities: strings(record.aggregatorMeta?.activities), verificationNote: record.aggregatorMeta?.provider === 'openagenda-public' ? `${record.aggregatorMeta.attribution} ${record.aggregatorMeta.verification}` : 'Automatically extracted from an approved official source. Check the organizer for changes.',
    nearbyCities: Array.isArray(record.aggregatorMeta?.nearbyCities) ? record.aggregatorMeta.nearbyCities.filter((place: any) => typeof place.city === 'string' && Number.isFinite(place.distanceKm) && place.distanceKm >= 0 && place.distanceKm <= 50) : [],
    nextStep: record.aggregatorMeta?.provider === 'openagenda-public' ? 'Open the event page to check admission, cost and registration. Participation is not confirmed.' : 'Read the eligibility requirements and apply on the official page.',
  };
  if (record.aggregatorMeta?.provider === 'openagenda-public') {
    item.kind = 'activity'; item.availability = 'check-intake';
    item.sources = [...new Set([...(item.sources || []), record.aggregatorMeta.datasetUrl, record.aggregatorMeta.licenseUrl].filter((url): url is string => typeof url === 'string' && url.startsWith('https://')))];
  }
  if (record.aggregatorMeta?.provider === 'himalayas') {
    item.locality = 'remote';
    item.eligibleCountries = strings(record.aggregatorMeta.eligibleCountries);
    item.verificationNote = `${record.aggregatorMeta.attribution} ${record.aggregatorMeta.verification}`;
    item.nextStep = 'Read the full requirements, then apply through Himalayas. Remote availability does not guarantee eligibility.';
    item.sources = [record.aggregatorMeta.sourceUrl, 'https://himalayas.app/terms'];
  }
  if (record.aggregatorMeta?.catalogProvider || ['connpass-calendar', 'connpass-atom', 'stavleak-public'].includes(record.aggregatorMeta?.provider)) {
    item.locality=record.aggregatorMeta.locality;
    item.countryCode=record.aggregatorMeta.countryCode;
    if(item.countryCode)item.country=countries.find(country=>country.code===item.countryCode)?.name ?? item.country;
    item.cityAliases=strings(record.aggregatorMeta.cityAliases);
    item.verificationNote=record.aggregatorMeta.verification;
    item.sources=strings(record.aggregatorMeta.sources);
    item.nextStep=record.aggregatorMeta.nextStep;
  }
  return opportunityExpiry(item) > now ? item : null;
}
function urlKey(url: string | null) {
  if (!url) return '';
  try { const u = new URL(url); u.hash = ''; for (const key of [...u.searchParams.keys()]) if (/^(utm_|gclid$|fbclid$)/i.test(key)) u.searchParams.delete(key); return u.href.replace(/\/$/, ''); } catch { return url; }
}
export function mergeCatalog(curated: Opportunity[], collected: Opportunity[]) {
  const seen = new Set<string>();
  return [...curated, ...collected].filter(item => {
    const url = urlKey(item.officialUrl);
    const title = [item.title, item.organizer, item.country, item.startsAt || item.deadline || ''].join('|').normalize('NFKC').toLowerCase();
    if (seen.has(title) || url && seen.has(url)) return false;
    seen.add(title); if (url) seen.add(url); return true;
  });
}
