import {publicUrl,robotsAllowed} from './policy.mjs';
import programs from '../../../pb_hooks/program-feeds.js';

const root='https://www.atlasofopportunity.org/';
const finder=root+'finder?grade=0&state=&format=any&interests=%5B%5D&categories=%5B%5D&freeOnly=false&underrepOnly=false&maxDifficulty=Highly+Selective&q=&sort=fit&stipendMin=0&costMax=100000&durWeeksMin=0&durWeeksMax=52&verifiedRecent=false&openNow=false&hideSaved=false';
// Read only the CC BY public program fields. The finder embeds its catalog
// in server-rendered data. Never execute scripts, follow links or use private APIs.
const field=/"(?:[^"\\]|\\.)*"|null|\[[\d, ]*\]|\["[A-Z]{2,4}"\]/y;
const keys=['id','uuid','name','org','format','location','states','grades','cost','deadlineDate','description','url','category','sourceLabel'];
export function atlasRows(html){
 const rows=[],pattern=/\$R\[\d+\]=\{id:"[-a-z0-9]+",uuid:"[0-9a-f-]+",name:/g;
 for(const m of html.matchAll(pattern)){
  const end=html.indexOf('},$R[',m.index);
  if(end<0||end-m.index>8192)continue;
  const record=html.slice(m.index,end),values={};
  let from=0;
  for(const key of keys){
   const prefix=(key==='id'?'{':',')+key+':',at=record.indexOf(prefix,from);
   if(at<0)break;
   field.lastIndex=at+prefix.length;
   if(key==='states'||key==='grades'){
    const ref=/^\$R\[\d+\]=/.exec(record.slice(field.lastIndex));if(!ref)break;
    field.lastIndex+=ref[0].length;
   }
   const value=field.exec(record);if(!value)break;
   try{values[key]=JSON.parse(value[0]);}catch{break;}
   from=field.lastIndex;
  }
  if(!Object.hasOwn(values,'sourceLabel'))continue;
  const {id,name,org,format,location,states,grades,cost,description:desc,url,category,sourceLabel:label}=values;
  // deadlineDate is often the end of an estimated month. Never publish it.
  rows.push({id,name,org,format,location,states,grades,cost,desc,url,category,label});
 }
 return rows;
}
const months='january february march april may june july august september october november december'.split(' ');
function dates(text){
 const result=new Set();
 for(const m of text.matchAll(/\b([A-Za-z]{3,9})\.? (\d{1,2})(?:st|nd|rd|th)?,? (20\d\d)\b/g)){
  const month=months.indexOf(m[1].toLowerCase())+1;if(!month)continue;
  const day=m[3]+'-'+String(month).padStart(2,'0')+'-'+m[2].padStart(2,'0');
  if(programs.day(day))result.add(day);
 }
 return [...result];
}
function candidates(label){
 if(!label||!/\b(?:registration|application|apply|submit)\b/i.test(label)||/estimated|projected|last year|expected|closed|not yet|pending|opens? (?:in|on)\b/i.test(label))return [];
 return dates(label);
}
export function admission(html,row,now){
 if(/<meta[^>]*(?:noindex|nosnippet|none["'])/i.test(html))return null;
 const visible=html.replace(/<(script|style|noscript|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<!--[\s\S]*?-->/g,' ')
  .replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/\s+/g,' ').trim();
 if(!/\b(?:(?:registration|applications?) (?:is |are )?(?:now )?open\b|(?:apply|register) now\b)/i.test(visible)||
    /\b(?:closed|cancell?ed|waitlist|sold out|postponed|not yet open|full capacity|invitation only|registration opens|applications? open (?:in|on))\b/i.test(visible)||
    !/\b(?:students?|high school|grades?|teenagers?)\b/i.test(visible)||
    /\b(?:not accepting|no longer accepting|applications? (?:are )?not open|fully booked)\b/i.test(visible))return null;
 const words=row.name.toLowerCase().match(/[a-z0-9]{4,}/g)||[];
 const lower=visible.toLowerCase(),host=new URL(row.url).hostname;
 if(!words.some(w=>lower.includes(w)&&host.split('.').includes(w))&&new Set(words.filter(w=>lower.includes(w))).size<2)return null;
 const deadlines=new Set();
 for(const m of visible.matchAll(/\b(?:(?:registration|application|submission) (?:deadline|closes?|due)|(?:register|apply) by)\b[^.!?]{0,65}/gi)){
  for(const d of dates(m[0]))deadlines.add(d);
 }
 if(deadlines.size!==1)return null;
 const [cutoff]=deadlines;
 if(!candidates(row.label).includes(cutoff)||programs.day(cutoff)<=now)return null;
 return cutoff;
}
async function verify(row,read,now){
 const target=publicUrl(row.url);if(!target||target!==row.url)return null;
 const robots=await read(new URL('/robots.txt',target).href,65536,'robots');
 if(!robotsAllowed(robots,target))return null;
 return admission(await read(target,524288,'organizer'),row,now);
}
export async function atlasPrograms(places,read,now){
 const rules=await read(root+'robots.txt',16384);
 if(!robotsAllowed(rules,root)||!robotsAllowed(rules,finder))throw Error('invalid-catalog');
 const home=await read(root,131072);
 if(!/whole catalog is downloadable as CSV\/JSON under CC-BY/i.test(home))throw Error('invalid-catalog');
 const rows=atlasRows(await read(finder,8388608));
 if(!rows.length)throw Error('invalid-catalog');
 const groups=places.map(()=>({license:'CC-BY',records:[],complete:false,matched:0,reviewed:0,scanned:rows.length}));
 const domains=new Set(),tasks=[];
 // One confirmation per domain, at most six. Low-inventory cities come first.
 // One shared job reserves three other feeds, up to five club requests and
 // three Atlas reads, keeping the combined maximum at 23 requests.
 for(const [index,place] of places.entries()){
  const group=groups[index];
  for(const row of rows){
   if(!programs.atlasPlace(row,place))continue;
   group.matched++;
   if(tasks.length>=6||!publicUrl(row.url)||!candidates(row.label).some(d=>programs.day(d)>now))continue;
   const domain=new URL(row.url).hostname;
   if(domains.has(domain))continue;
   domains.add(domain);group.reviewed++;
   tasks.push(verify(row,read,now).then(cutoff=>{
    const confirmed={...row,confirmed:true,cutoff};
    if(cutoff&&programs.convert('atlas',confirmed,group,place,now))group.records.push(confirmed);
   }).catch(()=>{}));
  }
 }
 await Promise.all(tasks);
 return groups;
}
