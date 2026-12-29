// Read-only production check. Run: node --require ./scripts/register.cjs scripts/verify-local-discovery.cjs
const fs = require('node:fs');
const {catalogRecord} = require('../src/lib/opportunityCatalog.ts');
const {filterOpportunities, normalizeLocation} = require('../src/lib/opportunities.ts');
const places = [['Almaty','Kazakhstan'],['Tokyo','Japan'],['Berlin','Germany'],['London','United Kingdom'],['Paris','France']];
(async () => {
  const rows = [];
  for (let page=1; ; page++) {
    const url = new URL('https://majormap.duckdns.org/api/collections/opportunities/records');
    url.search = new URLSearchParams({page:String(page),perPage:'100',filter:'source = "majormap-aggregator" && status = "published"'});
    const response = await fetch(url, {signal:AbortSignal.timeout(15000)});
    if (!response.ok) throw Error('Public catalog HTTP '+response.status);
    const data = await response.json(); rows.push(...data.items);
    if (page >= data.totalPages) break;
  }
  const checkedAt = new Date().toISOString();
  const results = places.map(([city,country]) => {
    const preferences = {city,country,level:'University',interests:[]};
    const visible = filterOpportunities(rows.map(catalogRecord).filter(Boolean),preferences,'Local','','All',false,[]);
    // Strict saved-city records only: no country-only records or radius matches.
    const exact = visible.filter(r => r.mode !== 'online' && normalizeLocation(r.city) === normalizeLocation(city));
    return {city,country,exactCityCount:exact.length,otherLocalCount:visible.length-exact.length,
      records:exact.map(item => {
        const r=rows.find(r=>r.id===item.id);
        return {id:r.id,title:r.title,category:r.category,mode:r.mode,city:r.city,officialUrl:r.officialUrl,
          verifiedAt:r.verifiedAt,expiresAt:r.expiresAt,startsAt:r.startsAt,endsAt:r.endsAt,deadline:r.deadline,
          eligibility:r.eligibility,provider:r.aggregatorMeta?.provider || r.aggregatorMeta?.catalogProvider};
      })};
  });
  const report={checkedAt,method:'Unauthenticated production API through the application catalog mapper and Local filter',results};
  fs.writeFileSync('docs/exact-city-production-2026-12-16.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({checkedAt,results:results.map(({records,...r})=>r)},null,2));
})().catch(error=>{console.error(error.message);process.exitCode=1;});
