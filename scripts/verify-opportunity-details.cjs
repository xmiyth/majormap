// Read-only production audit: node --require ./scripts/register.cjs scripts/verify-opportunity-details.cjs
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const display=require('../pb_hooks/opportunity-presentation');
const {catalogRecord,mergeCatalog}=require('../src/lib/opportunityCatalog.ts');
const {filterOpportunities,normalizeLocation}=require('../src/lib/opportunities.ts');
const places=[['Almaty','Kazakhstan'],['Tokyo','Japan'],['Berlin','Germany'],['London','United Kingdom'],['Paris','France']];
(async()=>{
 const records=[];
 for(let page=1;;page++){
  const url=new URL('https://majormap.duckdns.org/api/collections/opportunities/records');
  url.search=new URLSearchParams({page:String(page),perPage:'100',filter:'source = "majormap-aggregator" && status = "published"'});
  const response=await fetch(url,{signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('Public catalog HTTP '+response.status);
  const data=await response.json();records.push(...data.items);if(page>=data.totalPages)break;
 }
 const rows=records.filter(r=>Date.parse(r.expiresAt)>Date.now());
 const invalid=[];
 for(const r of rows){
  const original=display.restore(structuredClone(r)),input=display.input(original),p=r.aggregatorMeta?.presentation;
  if(!p||p.hash!==createHash('sha256').update(input).digest('hex')||!display.valid(p,input)||r.aggregatorMeta.presentationPending)invalid.push(r.id);
  const visible=display.source(r);for(const [key,value]of Object.entries(visible))if(JSON.stringify(value)!==JSON.stringify(p?.fields[key]))invalid.push(r.id+':'+key);
 }
 const items=rows.map(r=>catalogRecord(r)).filter(Boolean),grouped=mergeCatalog([],items);
 const cities=places.map(([city,country])=>{
  const prefs={city,country,level:'University',interests:[]};
  const visible=filterOpportunities(items,prefs,'Local','','All',false,[]),groups=filterOpportunities(grouped,prefs,'Local','','All',false,[]);
  const exact=r=>r.mode!=='online'&&normalizeLocation(r.city)===normalizeLocation(city);
  const local=groups.filter(exact);
  return {city,country,publishedSessionRecords:visible.filter(exact).length,exactCityOpportunities:local.length,otherLocalOpportunities:groups.length-local.length,
   opportunities:local.map(r=>({id:r.id,title:r.title,officialUrl:r.officialUrl,sessions:r.sessions,sourceLinks:r.sources}))};
 });
 const report={checkedAt:new Date().toISOString(),method:'Unauthenticated production catalog, versioned source-hash validation, application mapper/filter and recurring-session grouping',publishedRecords:rows.length,englishComplete:rows.length-new Set(invalid.map(s=>s.split(':')[0])).size,invalid,cities};
 fs.writeFileSync('docs/opportunity-details-production-2026-12-17.json',JSON.stringify(report,null,2)+'\n');
 fs.writeFileSync('.expo/details-final.json',JSON.stringify(rows));
 console.log(JSON.stringify({...report,cities:cities.map(({opportunities,...r})=>r)},null,2));
 if(invalid.length)process.exitCode=1;
})().catch(e=>{console.error(e.message);process.exitCode=1;});
