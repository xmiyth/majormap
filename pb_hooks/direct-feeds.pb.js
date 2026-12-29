// Private backend timer. No public trigger or additional Worker invocation.
cronAdd('majormap-direct-feeds','* * * * *',function(){
 var result=require(__hooks+'/direct-feeds.js').tick($app);
 // Use only idle minutes away from the five-minute Worker trigger. The
 // existing lease, continuation protocol and daily limits still apply.
 var minute=new Date().getUTCMinutes()%5;
 if(!result&&minute>0&&minute<4)require(__hooks+'/aggregator-service.js').refreshCovered($app);
});
