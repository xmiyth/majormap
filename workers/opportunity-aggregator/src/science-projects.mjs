import {jobPrefix} from './student-jobs.mjs';
export async function scienceProjects(url){
  if(url.origin!=='https://scistarter.org'||url.pathname!=='/p/finder')throw Error('science-url-not-permitted');
  const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{'User-Agent':'MajorMapBot/1.0 (https://majormap.duckdns.org)',Accept:'application/json'}});
  const rows=await jobPrefix(response,1,'entities');
  // Drop API editing metadata and all personal/contact fields before leaving the Worker.
  const keys=['id','name','slug','publish','draft','is_test','duplicate','status','changed','description','task','goal','presenter','url','signup_url','how_to_join','audience','limited_to','specific_audience','location_type','entirely_online','country','city','begin','end','total_expense','promotion_time'];
  return rows.map(row=>Object.fromEntries(keys.map(k=>[k,typeof row[k]==='string'?row[k].slice(0,6000):row[k]])));
}
