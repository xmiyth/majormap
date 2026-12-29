// Private backend timer. No public trigger or additional Worker invocation.
cronAdd('majormap-direct-feeds','* * * * *',function(){
 require(__hooks+'/direct-feeds.js').tick($app);
});
