// Run once via a separate PocketBase CLI hooks directory. Require the
// reviewed StudyMap listing adapter. Never reapprove a disabled URL.
$app.rootCmd.addCommand(new Command({use:'expand-student-catalogs',run:function(){
 $app.bootstrap();
 var categories=['essay_writing','creative_writing','film_video','finance','humanities','history','debate_mun','interdisciplinary'];
 var base='https://www.studyymap.com/api/competitions?category=';
 var added=[];
 $app.runInTransaction(function(tx){
  var existing=tx.findFirstRecordByFilter('opportunity_sources','url = {:url} && status = "approved"',{url:base+'research'});
  var template=JSON.parse(existing.getString('config'));
  if(template.adapter!=='studymap'||template.permittedPrefix!=='https://www.studyymap.com/api/'||template.allowChildren!==false||
   template.trustedOfficial!==false||!template.permissionNotes||template.review.permissionStatus!=='permitted-public-api')throw Error('StudyMap approval unavailable');
  categories.forEach(function(category){
   var url=base+category,key=$security.sha256(url);
   if(tx.findRecordsByFilter('opportunity_sources','url = {:url} || urlKey = {:key}','',1,0,{url:url,key:key}).length)return;
   var item=new Record(tx.findCollectionByNameOrId('opportunity_sources'));
   item.set('url',url);item.set('urlKey',key);item.set('status','approved');
   item.set('config',Object.assign({},template,{name:'studymap student catalog '+category}));
   tx.save(item);added.push({id:item.id,category:category});
  });
 });
 console.log(JSON.stringify({added:added}));
}}));
