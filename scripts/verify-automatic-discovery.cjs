// Read-only. Pass the output path followed by one or more "city|country" pairs.
// Run with node --require ./scripts/register.cjs to load the actual app filters.
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const display = require('../pb_hooks/opportunity-presentation');
const series = require('../pb_hooks/opportunity-series');
const {catalogRecord, mergeCatalog} = require('../src/lib/opportunityCatalog.ts');
const {filterOpportunities, normalizeLocation} = require('../src/lib/opportunities.ts');

function hasEnglishCache(row) {
  const input = display.input(display.restore(structuredClone(row)));
  const meta = row.aggregatorMeta, p = meta?.presentation;
  if (!p || meta.presentationPending || p.hash !== createHash('sha256').update(input).digest('hex') || !display.valid(p,input)) return false;
  return Object.entries(display.source(row)).every(([key,value]) => JSON.stringify(value) === JSON.stringify(p.fields[key]));
}

async function main() {
  const [output,...pairs] = process.argv.slice(2);
  if (!output || !pairs.length || pairs.some(p => !/^[^|]+\|[^|]+$/.test(p))) throw Error('Expected an output path and city|country pairs');
  const rows = [];
  for (let page=1;;page++) {
    const endpoint = new URL('https://majormap.duckdns.org/api/collections/opportunities/records');
    endpoint.search = new URLSearchParams({page:String(page),perPage:'100',sort:'id',filter:'source = "majormap-aggregator" && status = "published"'});
    const response = await fetch(endpoint,{signal:AbortSignal.timeout(15000)});
    if (!response.ok) throw Error('Public catalog HTTP '+response.status);
    const data = await response.json();
    rows.push(...data.items);
    if (page >= data.totalPages) break;
  }
  const now = Date.now();
  const byId = new Map(rows.map(r=>[r.id,r]));
  const active = rows.map(r=>catalogRecord(r,now)).filter(Boolean);
  const english = new Set(active.filter(item=>hasEnglishCache(byId.get(item.id))).map(item=>item.id));
  const grouped = mergeCatalog([],active);
  const cities = pairs.map(pair=>{
    const [city,country] = pair.split('|');
    const prefs = {city,country,level:'University',interests:[]};
    const visible = filterOpportunities(grouped,prefs,'Local','','All',false,[],'All topics',now);
    const exact = visible.filter(i=>i.mode!=='online' && !['country','remote','global'].includes(i.locality)
      && normalizeLocation(i.country)===normalizeLocation(country) && normalizeLocation(i.city)===normalizeLocation(city));
    const distinct = series.count(exact.map(item=>byId.get(item.id)));
    return {city,country,distinct,visibleExact:exact.length,otherLocal:visible.length-exact.length,
      englishComplete:exact.filter(i=>english.has(i.id)).length,
      records:exact.map(item=>{
        const r = byId.get(item.id);
        return {id:r.id,title:r.title,officialUrl:r.officialUrl,provider:r.aggregatorMeta.catalogProvider||r.aggregatorMeta.provider,
          category:r.category,levels:r.levels,importedAt:r.importedAt,
          sourceUrl:r.aggregatorMeta.sourceUrl||r.officialUrl,verifiedAt:r.verifiedAt,expiresAt:r.expiresAt,
          deadline:r.deadline,startsAt:r.startsAt,endsAt:r.endsAt,englishCacheValid:english.has(r.id)};
      })};
  });
  const report = {checkedAt:new Date(now).toISOString(),activeCatalog:active.length,englishComplete:english.size,cities};
  fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({...report,cities:cities.map(({records,...summary})=>summary)}));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
