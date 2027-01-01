// All standard Brave attempts must reserve here before any network request.
function value(r){try{return JSON.parse(r.getString('value') || '{}');}catch(_){return {};}}
function record(app,key){var r=app.findRecordsByFilter('opportunity_pipeline_state','key = {:key}','',1,0,{key:key})[0];if(!r){r=new Record(app.findCollectionByNameOrId('opportunity_pipeline_state'));r.set('key',key);r.set('value',{});}return r;}
// Pace only historical catch-up work. This is not a reservation. Every
// request still has to win the one-use permit inside the transaction below.
function catchupLimit(month,daily,now){
 var used=month.attempts||0;
 if(month.pending||month.blocked||month.retryAt>now||!Number.isInteger(used)||used<0||used>=900)return 0;
 var d=new Date(now),last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
 var days=last-d.getUTCDate()+1;
 // Reconstruct the start-of-day balance so taking a permit doesn't shrink
 // today's target. Leave room for 20 ordinary turns and four late arrivals.
 var today=Math.floor((900-used+Math.min(used,daily.brave||0))/days);
 // A scheduled discovery turn may finish without a network call. After
 // ordinary turns are spent, charge only actual Brave attempts and release
 // spare search allowance gradually. The four saved-location job slots
 // and monthly permit check remain independent of this pacing decision.
 if(daily.discovery>=20){
  var hour=d.getUTCHours(),reserve=hour>=22?0:4-Math.floor(hour/6);
  var turns=Math.max(0,Math.min(28,daily.catchup||0));
  return Math.min(28,turns+Math.max(0,today-(daily.brave||0)-reserve));
 }
 return Math.max(0,Math.min(28,today-24));
}
function permit(app,input){var out={allowed:false,reason:'not-authorized'};app.runInTransaction(function(tx){
 var lock=record(tx,'lease'),lease=value(lock),now=Date.now();
 if(!input.token || !$security.equal(input.token,lease.token || '') || lease.until<now || lease.type!=='discover' || !lease.allowBrave || lease.braveUsed)return;
 if(lease.runner&&lease.runner.split&&(lease.runner.stage!=='searched'||lease.runner.pending||lease.runner.paused||lease.runner.nonce!==input.nonce))return;
 // A direct batch can fill a city while a staged job is waiting for cron.
 // Recount before charging the ledger, including grouped series and expiry.
 if(!lease.validationKey&&lease.location&&lease.location.city&&require('./discovery-queue.js').coverage(tx,lease.location,now)>=2){
  out.reason='sufficient-coverage';return;
 }
 var month=new Date(now).toISOString().slice(0,7),r=record(tx,'brave-month:'+month),v=value(r);
 if(v.blocked){out.reason='provider-blocked';return;}if(v.pending){out.reason='unresolved-attempt';return;}if(v.retryAt>now){out.reason='provider-backoff';return;}
 if(!Number.isInteger(v.attempts || 0) || (v.attempts || 0)>=900){out.reason='monthly-cap';return;}
 v.attempts=(v.attempts || 0)+1;v.pending=$security.randomString(32);v.lastAttemptAt=now;
 lease.braveUsed=true;lease.braveMonth=month;lock.set('value',lease);tx.save(lock);r.set('value',v);tx.save(r);
 var daily=record(tx,'budget'),d=value(daily);d.brave=(d.brave || 0)+1;daily.set('value',d);tx.save(daily);
 out={allowed:true,month:month,permit:v.pending,remaining:900-v.attempts};
 });return out;}
function report(app,input){var out={recorded:false};app.runInTransaction(function(tx){
 if(!/^\d{4}-\d{2}$/.test(input.month || ''))return;
 var r=record(tx,'brave-month:'+input.month),v=value(r);
 if(!input.permit || !v.pending || !$security.equal(input.permit,v.pending))return;
 if(input.nonce!==undefined){
  var lease=value(record(tx,'lease')),runner=lease.runner;
  if(!runner||!runner.split||runner.stage!=='searched'||runner.paused||runner.nonce!==input.nonce||lease.until<Date.now()||lease.braveMonth!==input.month)return;
 }
 var statuses=['ok','credits-exhausted','auth-failed','rate-limited','request-failed'];if(statuses.indexOf(input.status)<0)return;
 v.pending='';v.lastStatus=input.status;v.reportedAt=Date.now();
 if(input.status==='credits-exhausted'||input.status==='auth-failed')v.blocked=true;
 if(input.status==='rate-limited')v.retryAt=Math.max(Date.now()+60000,Math.min(Date.now()+31*86400000,Number(input.retryAt)||0));
 r.set('value',v);tx.save(r);out.recorded=true;
 });return out;}
module.exports={permit:permit,report:report,catchupLimit:catchupLimit};
