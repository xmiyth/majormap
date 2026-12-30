import { Opportunity, opportunityCategories, opportunityExpiry, normalizeLocation } from './opportunities';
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
  const detail=record.aggregatorMeta || {};
  item.seriesKey=typeof detail.seriesKey==='string'?detail.seriesKey:undefined;
  for(const key of ['overview','deliverable','commitment','nextStep'] as const)if(typeof detail[key]==='string'&&detail[key])item[key]=detail[key];
  if(Array.isArray(detail.applicationSteps)&&detail.applicationSteps.length)item.applicationSteps=strings(detail.applicationSteps);
  if(typeof detail.requirements==='string'&&detail.requirements)item.eligibility=[item.eligibility,detail.requirements].join(' ');
  return opportunityExpiry(item) > now ? item : null;
}
function urlKey(url: string | null) {
  if (!url) return '';
  try { const u = new URL(url); u.hash = ''; for (const key of [...u.searchParams.keys()]) if (/^(utm_|gclid$|fbclid$)/i.test(key)) u.searchParams.delete(key); return u.href.replace(/\/$/, ''); } catch { return url; }
}
export function mergeCatalog(curated: Opportunity[], collected: Opportunity[]) {
  const seen = new Set<string>();
  const schoolPortals = new Set<string>();
  const unique=[...curated, ...collected].filter(item => {
    const portal = urlKey(item.officialUrl);
    // One ticket page can list independent physical stops. Each must still
    // have an organizer-confirmed city and a separate series identity.
    const stop = item.source==='majormap-aggregator' && item.country && item.city && (
      item.seriesKey?.startsWith('series:uniserv|') && /^https:\/\/uniserveducation\.com\/events\/[a-z0-9-]+$/.test(portal) ||
      item.seriesKey?.startsWith('series:lekkside|') && portal==='https://www.lekksideexpo.com'
    ) ? normalizeLocation(item.country)+'|'+normalizeLocation(item.city) : '';
    const url = stop ? portal+'|'+stop : portal;
    if (stop && seen.has(portal)) return false;
    // Several independent schools can share an organizer's nomination form.
    // Only independently identified editions may share a portal. A curated
    // entry or a repeat of the same edition still takes precedence.
    const edition = item.source==='majormap-aggregator' && /^series:summa\|[-a-z0-9:]{1,120}\|/i.test(item.seriesKey || '')
      ? item.sources?.find(s=>/^https:\/\/summamap\.com\/en\/opportunities\/[a-z0-9-]+\.html$/.test(s)) : undefined;
    const title = [item.title, item.organizer, item.country, stop || '', item.startsAt || item.deadline || ''].join('|').normalize('NFKC').toLowerCase();
    if (seen.has(title) || edition && seen.has(edition)) return false;
    if (url && seen.has(url) && !(edition && schoolPortals.has(url))) return false;
    if (edition) { seen.add(edition); schoolPortals.add(url); }
    seen.add(title); if (url) seen.add(url); return true;
  });
  const groups=new Map<string,Opportunity>();
  for(const item of unique){
    const key=item.seriesKey?.startsWith('recurring:')||item.seriesKey?.startsWith('series:')?item.seriesKey:'record:'+item.id;
    const previous=groups.get(key);
    if(!previous){groups.set(key,{...item,sessions:[{startsAt:item.startsAt,officialUrl:item.officialUrl}]});continue;}
    const sessions=[...(previous.sessions||[]),{startsAt:item.startsAt,officialUrl:item.officialUrl}].sort((a,b)=>Date.parse(a.startsAt||'9999')-Date.parse(b.startsAt||'9999'));
    const first=Date.parse(item.startsAt||'9999')<Date.parse(previous.startsAt||'9999')?item:previous;
    const dates=sessions.filter(s=>s.startsAt&&Number.isFinite(Date.parse(s.startsAt))).map(s=>new Date(s.startsAt!).toLocaleString('en-GB',{timeZone:'UTC',dateStyle:'medium',timeStyle:'short'})+' UTC');
    const steps=(first.applicationSteps||[first.nextStep||'Check the organizer page.']).filter(step=>!step.startsWith('Scheduled sessions:'));
    groups.set(key,{...first,sessions,applicationSteps:[...steps,'Scheduled sessions: '+dates.join('; ')+'. Source links below include each session.'],sources:[...new Set([...(previous.sources||[]),...(item.sources||[]),previous.officialUrl,item.officialUrl].filter((url):url is string=>!!url))]});
  }
  return [...groups.values()];
}
