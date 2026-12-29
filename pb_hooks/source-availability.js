// An explicit negative source check retires our matching record immediately.
// Transport failures and missing results are not evidence of cancellation.
function retire(app,bundle,place,now){
 if(!bundle||!place.city)return 0;
 var local=bundle.provider==='hackathonmaxxing';
 if(local){
  if(!bundle.city||bundle.city.country!==place.country||[place.city].concat(bundle.cityAliases||[]).indexOf(bundle.city.name)<0)return 0;
 }else if(bundle.country!==place.country||bundle.city!==place.city||['foundercal','youthnavi'].indexOf(bundle.provider)<0)return 0;
 var reasons=['registration-closed','registration-deadline-passed','inactive-event','no-open-session-with-places'],changed=0;
 (bundle.rejections||[]).slice(0,12).forEach(function(item){
  if(reasons.indexOf(item.reason)<0)return;
  var allowed=local?/^https:\/\/www\.hackathonmaxxing\.com\/event\/[a-z0-9-]+$/:bundle.provider==='foundercal'?/^https:\/\/foundercal\.com\/events\/[a-zA-Z0-9-]+$/:/^https:\/\/www\.youthnavi\.net\/customer\/expinfo\/detailExpinfo\?uidKey=PRGUIDNV\d+$/;
  if(!allowed.test(item.url||''))return;
  var field=local?'officialUrl':'aggregatorMeta.sourceUrl';
  app.findRecordsByFilter('opportunities','source = "majormap-aggregator" && status = "published" && country = {:country} && city = {:city} && aggregatorMeta.catalogProvider = {:provider} && '+field+' = {:url}','',8,0,{country:place.country,city:place.city,provider:bundle.provider,url:item.url}).forEach(function(r){
   var meta={};try{meta=JSON.parse(r.getString('aggregatorMeta')||'{}');}catch(_){}meta.availabilityCheck={at:new Date(now).toISOString(),reason:item.reason};r.set('aggregatorMeta',meta);r.set('expiresAt',new Date(now).toISOString());r.set('status','archived');app.save(r);changed++;
  });
 });return changed;
}
module.exports={retire:retire};
