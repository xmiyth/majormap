import {boundedText} from './policy.mjs';
import geo from '../../../pb_hooks/opportunity-geo.js';
async function api(params){
 const url=new URL('https://www.wikidata.org/w/api.php');url.search=new URLSearchParams({format:'json',...params});
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(10000),headers:{'User-Agent':'MajorMapBot/1.0 (https://majormap.duckdns.org)'}});
 if(!r.ok){await r.body?.cancel();throw Error('geography-unavailable');}
 return JSON.parse(await boundedText(r));
}
const values=(e,p)=>{
 const current=(e?.claims?.[p] || []).filter(c=>c.rank!=='deprecated'&&!c.qualifiers?.P582);
 const preferred=current.filter(c=>c.rank==='preferred');
 return (preferred.length?preferred:current).map(c=>c.mainsnak?.datavalue?.value);
};
const norm=s=>String(s||'').normalize('NFKC').toLowerCase().trim();
export async function cityOrigin(place,plan){
 if(!place.city || !plan.countryCodeVerified)return null;
 if(plan.origin?.city===place.city&&plan.origin.countryCode===plan.countryCode&&geo.point(plan.origin))return plan.origin;
 const search=await api({action:'wbsearchentities',search:place.city,language:'en',limit:'3',type:'item'});
 let candidates=(search.search||[]).filter(e=>/^Q\d+$/.test(e.id)&&/city|municipality|capital|metropolis|town|village|settlement|district|province|prefecture/i.test(e.description||'')&&!/used to|former city|historical city/i.test(e.description||'')&&[place.city,plan.city,plan.cityEnglish].filter(Boolean).map(norm).includes(norm(e.label)));
 const countryMatches=candidates.filter(e=>norm(e.description).includes(norm(place.country)));
 if(countryMatches.length)candidates=countryMatches;
 if(candidates.length!==1)return null; // Ambiguous names never establish a 50 km claim.
 const e=candidates[0];
 // Property-scoped responses avoid downloading a large city's entire claim graph.
 const coordinates=values(await api({action:'wbgetclaims',entity:e.id,property:'P625'}),'P625');
 const countries=values(await api({action:'wbgetclaims',entity:e.id,property:'P17'}),'P17');
 if(coordinates.length!==1||countries.length!==1||!/^Q\d+$/.test(countries[0].id))return null;
 const codes=values(await api({action:'wbgetclaims',entity:countries[0].id,property:'P297'}),'P297');
 if(!codes.includes(plan.countryCode))return null;
 const p=coordinates[0],origin={city:place.city,countryCode:plan.countryCode,lat:p.latitude,lon:p.longitude,source:'https://www.wikidata.org/wiki/'+e.id};
 return geo.point(origin)&&/Q2$/.test(p.globe||'')?origin:null;
}
