import {boundedText,permitted} from './policy.mjs';
import catalog from '../../../pb_hooks/student-catalogs.js';
import {scienceProjects} from './science-projects.mjs';
const endpoints={studymap:'https://www.studyymap.com/api/competitions',hackalendar:'https://hackalendar.com/api/events',scistarter:'https://scistarter.org/p/finder'};
export async function collectCatalog(job){
  const source=job.source,root=endpoints[source.adapter];
  if(!root || !permitted(source.url,source) || source.url.split('?')[0]!==root)throw Error('catalog-not-permitted');
  const offset=Number.isInteger(job.previous?.cursor)&&job.previous.cursor>=0&&job.previous.cursor<=100000?job.previous.cursor:0;
  if(source.adapter==='scistarter'){
    // Resume even in the middle of a dense ten-project page. Older cursors
    // represented pages, so they simply revisit earlier projects once.
    const url=new URL(source.url);url.searchParams.set('page',String(1+Math.floor(offset/10)));
    const rows=await scienceProjects(url),records=[];
    let i=offset%10;
    for(;i<rows.length&&records.length<3;i++)if(catalog.convert('scistarter',rows[i],Date.now()))records.push(rows[i]);
    const cursor=i<rows.length||rows.length===10?offset-offset%10+i:0;
    return {token:job.token,catalog:{provider:source.adapter,records},cursor};
  }
  const url=new URL(source.url);url.searchParams.set('limit','6');url.searchParams.set('offset',String(offset));
  const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{'User-Agent':'MajorMapBot/1.0 (https://majormap.duckdns.org)',Accept:'application/json'}});
  if(!response.ok){await response.body?.cancel();throw Error('catalog-http-'+response.status);}
  const data=JSON.parse(await boundedText(response)),rows=data.data;if(!Array.isArray(rows))throw Error('catalog-invalid-response');
  const records=[];let visited=0;
  for(const row of rows.slice(0,6)){
    visited++;if(catalog.convert(source.adapter,row,Date.now()))records.push(row);
    if(records.length===3)break;
  }
  const more=visited<rows.length || (source.adapter==='studymap'?offset+visited<Number(data.total):data.meta?.hasMore===true);
  return {token:job.token,catalog:{provider:source.adapter,records},cursor:more?offset+visited:0};
}
