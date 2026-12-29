// Public API redistribution permission: https://himalayas.app/terms, section 113.
// Read only the first complete records, cancelling the 20-item response within 64 KB.
export async function jobPrefix(response, limit=3, field='jobs') {
  if(!['jobs','entities'].includes(field))throw Error('invalid-array-field');
  if(!response.ok){const error=Error('provider-http-'+response.status), retry=response.headers.get('retry-after');if(retry)error.retryAt=/^\d+$/.test(retry)?Date.now()+Number(retry)*1000:Date.parse(retry);await response.body?.cancel();throw error;}
  if(!response.body)throw Error('empty-document');
  const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
  let buffer='',bytes=0,cursor=0,start=-1,depth=0,quoted=false,escaped=false,inJobs=false;
  const jobs=[];
  try {
    while(jobs.length<limit){
      const {done,value}=await reader.read();if(done)break;
      const remaining=65536-bytes,chunk=value.subarray(0,remaining);bytes+=chunk.length;
      buffer+=decoder.decode(chunk,{stream:true});
      if(!inJobs){const match=new RegExp('"'+field+'"\\s*:\\s*\\[').exec(buffer);if(!match){if(bytes===65536)break;continue;}cursor=match.index+match[0].length;inJobs=true;}
      for(;cursor<buffer.length;cursor++){
        const c=buffer[cursor];
        if(quoted){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c==='"')quoted=false;continue;}
        if(c==='"'){quoted=true;continue;}
        if(c==='{'){if(depth===0)start=cursor;depth++;}
        else if(c==='}'){depth--;if(depth===0&&start>=0){jobs.push(JSON.parse(buffer.slice(start,cursor+1)));start=-1;if(jobs.length===limit)return jobs;}}
        else if(c===']'&&depth===0)return jobs;
      }
      if(bytes===65536)break;
    }
  } finally {await reader.cancel();}
  if(!inJobs)throw Error('invalid-provider-response');
  return jobs;
}
export async function studentJobs(place, code, limit, role='Intern,Volunteer') {
  if(!limit)return null;
  const url=new URL('https://himalayas.app/jobs/api/search');
  url.search=new URLSearchParams({country:code,employment_type:role==='Volunteer'||role==='Intern'?role:'Intern,Volunteer',exclude_worldwide:'true',ai_training:'hide',sort:'recent'});
  const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{'User-Agent':'MajorMapBot/1.0 (https://majormap.duckdns.org)',Accept:'application/json'}});
  const jobs=await jobPrefix(response,limit);
  // No AI, no employer-page scraping. Preserve apply URL exactly as required by the API.
  const records=jobs.map(job=>({title:job.title,companyName:job.companyName,employmentType:job.employmentType,
    description:String(job.description || '').slice(0,6000),locationRestrictions:job.locationRestrictions,
    timezoneRestrictions:job.timezoneRestrictions,pubDate:job.pubDate,expiryDate:job.expiryDate,
    applicationLink:job.applicationLink,guid:job.guid}));
  return {provider:'himalayas',country:place.country,countryCode:code,records};
}
