const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {spawn,execFileSync} = require('node:child_process');
const {randomBytes,createHash} = require('node:crypto');

test('isolated PocketBase: leases, shared publication, deduplication, expiry, permissions and budgets', {timeout:process.env.DISCOVERY_LOAD?300000:90000}, async () => {
  const binary=path.resolve('pocketbase.exe');
  if (!fs.existsSync(binary)) throw Error('This integration test requires pocketbase.exe at the repository root.');
  const root=path.resolve('.expo/aggregator-integration-'+Date.now());fs.mkdirSync(root,{recursive:true});
  const migrations=path.join(root,'pb_migrations'),hooks=path.join(root,'pb_hooks');
  fs.mkdirSync(migrations);fs.mkdirSync(hooks);
  fs.cpSync('workers/opportunity-aggregator/src',path.join(root,'workers/opportunity-aggregator/src'),{recursive:true});
  // Stub only the external provider boundary in the disposable Node process.
  // Each invocation still uses the production stage machine, converters and lease.
  const runnerPath=path.join(root,'workers/opportunity-aggregator/src/runner.mjs');
  function fixtureFetch(){
    const {job}=JSON.parse(process.env.DISCOVERY_INPUT);
    const {country,city}=job.location||{};
    const slug=city?.toLowerCase().replaceAll(' ','-');
    return async url=>{
      const u=new URL(url);
      if(job.programs&&u.hostname==='summamap.com'){
        const today=new Date().toISOString().slice(0,10),place=job.programs.find(p=>p.city.startsWith('Workshop '));
        if(!place)return new Response('',{status:503});
        const catalog={_license:'CC BY 4.0',_license_url:'https://creativecommons.org/licenses/by/4.0/',
          _canonical:'https://summamap.com/',_attribution:'Summa',generated:today,deadline_refresh_date:today,source_scan_date:today,
          opportunities:[{programme_id:'test-program',cities:[place.city],countries:[place.country],location:place.city,mode:'in-person',
            application_status:'open',directory_tier:'competitive-funding',title:'Test field school',organizer:'Test school',type:'summer school',
            source_url:'https://example.org/school',application_url:'https://example.org/apply',language_urls:{en:'https://summamap.com/en/opportunities/test.html'},
            summary:'This summer school offers students a chance to learn together.',eligibility:'University students are eligible for this program.',
            application_deadline:'2098-10-01',start_date:'2099-06-02',end_date:'2099-06-10',sessions:[]}]};
        if(!job.location)catalog.opportunities.push({...catalog.opportunities[0],programme_id:'another-program',
          title:'École de recherche',summary:'Cet atelier de recherche pour les doctorants présente des applications.',
          location:'Field station',location_basis:'named_location',venues:['Field station'],
          language_urls:{en:'https://summamap.com/en/opportunities/another.html'}});
        return Response.json(catalog);
      }
      if(job.internships&&u.hostname==='raw.githubusercontent.com'){
        if(u.pathname.endsWith('/LICENSE'))return new Response('MIT License\nCopyright (c) 2026 Dreamwork\nPermission is hereby granted, free of charge');
        const id='00000000-0000-0000-0000-000000000001';
        const target=job.internships.find(p=>p.country==='Canada');
        return Response.json({list:'Tech-Internships-2027',scope:'international',source:'https://www.dreamworkhq.com',
          generatedAt:new Date().toISOString(),count:1,listings:[{id,location:target?.city,locationCountryCode:'CA',remoteType:'onsite',
          company:'Fixture Company',title:'Data Science Intern',url:'https://www.dreamworkhq.com/job/'+id}]});
      }
      if(u.hostname!=='www.hackathonmaxxing.com'||u.pathname!=='/'+slug+'.json')return new Response('',{status:404});
      const topics=job.blocked?Array.from({length:16},(_,i)=>'Direct'+i):['Robotics',job.coverage===1?'Chemistry':'Coding'];
      const events=topics.map(topic=>({
        id:'auto-'+topic,title:'Student '+topic+' Workshop',country,city:slug,organizer:'Student Center',venue:'Main campus',
        mode:'in-person',status:'upcoming',start:'2099-01-02T12:00:00Z',end:'2099-01-02T16:00:00Z',
        summary:'Students build practical projects together and get feedback in a hands-on workshop.',
        page_url:'https://www.hackathonmaxxing.com/event/auto-'+topic.toLowerCase()
      }));
      return Response.json({city:{name:city,slug,country,status:'live'},last_refresh:new Date().toISOString(),events});
    };
  }
  fs.writeFileSync(runnerPath,'globalThis.fetch=('+fixtureFetch.toString()+')();\n'+fs.readFileSync(runnerPath,'utf8'));
  fs.copyFileSync('pb_hooks/discovery-runner.js',path.join(hooks,'discovery-runner.js'));
  fs.copyFileSync('pb_hooks/internship-feed.js',path.join(hooks,'internship-feed.js'));
  fs.copyFileSync('pb_hooks/program-feeds.js',path.join(hooks,'program-feeds.js'));
  fs.copyFileSync('pb_hooks/education-india.js',path.join(hooks,'education-india.js'));
  const adapters=['eduexplora','procup','ylaa','eccedu','school-hacks','immerse','cleanups','nuniversity','nu-labs',
    'academic-calls','campus-workshops','physics-schools','kulighthouse','city-arts','cvnz','scholastic-chess','student-fest','space-design'];
  for(const name of adapters)fs.copyFileSync(path.join('pb_hooks',name+'.js'),path.join(hooks,name+'.js'));
  fs.copyFileSync('pb_hooks/scholars-cup.js',path.join(hooks,'scholars-cup.js'));
  fs.copyFileSync('pb_hooks/lekkside.js',path.join(hooks,'lekkside.js'));
  for(const file of fs.readdirSync('pb_migrations'))if(file.endsWith('.js'))fs.copyFileSync(path.join('pb_migrations',file),path.join(migrations,file));
  for(const file of ['direct-feeds.js','hack-club.js','source-availability.js','youth-programs.js','public-event-feed.js','opportunity-series.js','opportunity-presentation.js','opportunity-geo.js','aggregator-policy.js','aggregator-service.js','discovery-queue.js','licensed-events.js','student-relevance.js','student-jobs.js','student-catalogs.js','local-events.js','brave-budget.js','syndicated-events.js','opportunity-aggregator.pb.js'])fs.copyFileSync(path.join('pb_hooks',file),path.join(hooks,file));
  fs.writeFileSync(path.join(hooks,'test-backfill.pb.js'),"routerAdd('POST','/test/backfill',function(e){require(__hooks+'/discovery-queue.js').backfill(e.app);return e.json(200,{ok:true});},$apis.requireAuth('_superusers'));\n");
  fs.writeFileSync(path.join(hooks,'test-maintenance.pb.js'),"routerAdd('POST','/test/maintenance',function(e){require(__hooks+'/aggregator-service.js').maintenance(e.app);return e.json(200,{ok:true});},$apis.requireAuth('_superusers'));\n");
  // Only the disposable test server exposes this authenticated clock.
  fs.writeFileSync(path.join(hooks,'test-direct.pb.js'),`routerAdd('POST','/test/direct',function(e){
    var d=require(__hooks+'/direct-feeds.js'),now=Date.now(),body=e.requestInfo().body;
    if(body.idle)return e.json(200,{result:require(__hooks+'/aggregator-service.js').refreshCovered(e.app)});
    if(body.sample){
      var cities=[],begin=Date.now();
      for(var i=0;i<Number(body.sample);i++){
        var t=now+i*60000,c=d.claim(e.app,t);if(!c)break;
        if(c.job.location)cities.push(c.job.location.city);
        d.finish(e.app,c,{records:[],status:'checked',feeds:{local:{provider:'hackathonmaxxing',records:[],status:'checked'}}},t+30);
      }
      return e.json(200,{cities:cities,ms:Date.now()-begin});
    }
    return e.json(200,{result:d.tick(e.app)||null});
  },$apis.requireAuth('_superusers'));`);
  const flags=['--dir='+path.join(root,'pb_data'),'--migrationsDir='+migrations,'--hooksDir='+hooks];
  execFileSync(binary,['migrate','up',...flags],{stdio:'pipe'});
  const password=randomBytes(24).toString('hex'),secret=randomBytes(32).toString('hex');
  execFileSync(binary,['superuser','upsert','aggregator-test@example.com',password,...flags],{stdio:'pipe'});
  // The persistence suite also starts PocketBase in parallel.
  const socket=require('node:net').createServer();
  await new Promise((resolve,reject)=>socket.once('error',reject).listen(0,'127.0.0.1',resolve));
  const address='127.0.0.1:'+socket.address().port;
  await new Promise(resolve=>socket.close(resolve));
  const server=spawn(binary,['serve','--http='+address,...flags],{env:{...process.env,MAJORMAP_NODE:process.execPath,AGGREGATOR_SECRET:secret},windowsHide:true,stdio:['ignore','pipe','pipe']});
  let logs='';server.stdout.on('data',d=>logs+=d);server.stderr.on('data',d=>logs+=d);
  const base='http://'+address;let token='';
  async function request(url,method='GET',body,auth=true){
    const response=await fetch(base+url,{method,headers:{'Content-Type':'application/json',...(auth?{Authorization:token}:{})},body:body?JSON.stringify(body):undefined});
    const data=await response.json();if(!response.ok)throw Error(response.status+' '+JSON.stringify(data));return data;
  }
  const records='/api/collections/';
  const create=(name,data)=>request(records+name+'/records','POST',data);
  const update=(name,id,data)=>request(records+name+'/records/'+id,'PATCH',data);
  async function rpc(action,body={}){const response=await fetch(base+'/api/majormap/aggregator/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-Aggregator-Key':secret},body:JSON.stringify(body)});const data=await response.json();if(!response.ok)throw Error(response.status+' '+JSON.stringify(data));return data;}
  try {
    let ready=false;
    for(let n=0;n<80;n++){try{ready=(await fetch(base+'/api/health')).ok;if(ready)break;}catch{}await new Promise(r=>setTimeout(r,100));}
    assert.ok(ready,'Server failed to start: '+logs);
    token=(await request('/api/collections/_superusers/auth-with-password','POST',{identity:'aggregator-test@example.com',password},false)).token;
    const unauth=await fetch(base+'/api/majormap/aggregator/claim',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});assert.equal(unauth.status,401);
    assert.equal((await fetch(base+records+'opportunity_sources/records')).status,403);
    const url='https://organizer.example.org/events/one';
    const config={kind:'event',country:'Nepal',city:'Kathmandu',scope:'local',language:'en',locationTerms:['Kathmandu'],permissionNotes:'Fixture explicit permission',permittedPrefix:'https://organizer.example.org/events/',trustedOfficial:true,officialHosts:['organizer.example.org']};
    const source=await create('opportunity_sources',{url,urlKey:createHash('sha256').update(url).digest('hex'),status:'approved',config});
    assert.equal((await rpc('claim',{discoveryEnabled:true,urgentOnly:true})).reason,'no-urgent-location','intermediate ticks leave due background jobs alone');
    const item={title:'Student challenge',organizer:'University',description:'Build a useful project.',eligibility:'Students aged 16 and above.',activities:['Build a prototype.'],costDetails:'Free registration.',cost:'free',category:'Hackathons',mode:'in-person',officialUrl:url,deadline:'2099-12-20T18:00:00Z',startsAt:null,endsAt:null,evidence:{title:'Student challenge',organizer:'University',description:'Build a useful project.',eligibility:'Students aged 16 and above.',costDetails:'Free registration.',mode:'In-person event.',location:'Hosted in Kathmandu.',availability:'Registration open.'}};
    const page={url,applicationCheckedUrl:url,text:[...Object.values(item.evidence),...item.activities,item.deadline].join(' '),links:[]};
    const job=(await rpc('claim')).job;assert.equal(job.source.id,source.id);assert.equal(job.allowAI,true);
    assert.equal((await rpc('claim')).reason,'busy');
    assert.equal((await rpc('complete',{token:job.token,page,item,hash:'hash1'})).status,'published');
    await assert.rejects(rpc('complete',{token:job.token,page,item,hash:'hash1'}),/400/);
    let publicFeed=await request(records+'opportunities/records','GET',undefined,false);assert.equal(publicFeed.items.length,1);
    const saved=publicFeed.items[0];assert.equal(saved.country,'Nepal');assert.equal(saved.aggregatorMeta.activities[0],'Build a prototype.');
    const after=await request(records+'opportunity_sources/records/'+source.id);assert.ok(Date.parse(after.nextRunAt)>Date.now()+43000000);
    assert.equal((await rpc('claim')).reason,'nothing-due');
    const aiBeforeCached=(await request(records+'opportunity_pipeline_state/records?filter='+encodeURIComponent('key = "budget"'))).items[0].value.ai;
    await update('opportunity_sources',source.id,{nextRunAt:''});
    const again=(await rpc('claim')).job;await rpc('complete',{token:again.token,page,item,hash:'hash1',aiAttempts:0});
    assert.equal((await request(records+'opportunity_pipeline_state/records?filter='+encodeURIComponent('key = "budget"'))).items[0].value.ai,aiBeforeCached,'unchanged cached work releases only its unused AI reservation');
    await assert.rejects(rpc('complete',{token:again.token,page,item,hash:'hash1',aiAttempts:0}),/400/,'completed leases cannot release reservations twice');
    assert.equal((await request(records+'opportunities/records','GET',undefined,false)).items.length,1);
    await update('opportunity_sources',source.id,{nextRunAt:''});
    const invalid=(await rpc('claim')).job;
    assert.equal((await rpc('complete',{token:invalid.token,page,item:{...item,costDetails:'Invented full funding'},hash:'changed'})).status,'draft');
    assert.equal((await request(records+'opportunities/records','GET',undefined,false)).items.length,0);
    await update('opportunity_sources',source.id,{nextRunAt:''});
    const restore=(await rpc('claim')).job;await rpc('complete',{token:restore.token,page,item,hash:'restored'});
    const listingUrl='https://organizer.example.org/events/';
    const listing=await create('opportunity_sources',{url:listingUrl,urlKey:createHash('sha256').update(listingUrl).digest('hex'),status:'approved',config:{...config,kind:'listing',allowChildren:true}});
    const linksJob=(await rpc('claim')).job;assert.equal(linksJob.source.id,listing.id);
    await rpc('complete',{token:linksJob.token,page:{url:listingUrl,text:'Events',links:['https://organizer.example.org/events/two','https://other.example.org/event']},hash:'index'});
    const registry=(await request(records+'opportunity_sources/records')).items;
    assert.equal(registry.find(r=>r.url.endsWith('/events/two')).status,'approved');
    assert.equal(registry.find(r=>r.url==='https://other.example.org/event').status,'pending');
    const budgetRecord=(await request(records+'opportunity_pipeline_state/records?filter='+encodeURIComponent('key = "budget"'))).items[0];
    await update('opportunity_pipeline_state',budgetRecord.id,{value:{...budgetRecord.value,ai:16}});
    const capped=(await rpc('claim')).job;assert.equal(capped.allowAI,false);
    await assert.rejects(rpc('complete',{token:capped.token,page:{...page,url:capped.source.url},item,hash:'over-budget'}),/400/);
    await rpc('complete',{token:capped.token,error:'ai-budget-exhausted'});
    await update('opportunities',saved.id,{expiresAt:'2000-01-01T00:00:00Z'});
    assert.equal((await request(records+'opportunities/records','GET',undefined,false)).items.length,0);
    // Every saved location queues once, including countries absent from the source registry.
    const locations=[{country:'Japan',city:'Tokyo'},{country:'Germany',city:'Berlin'},{country:'Brazil',city:'São Paulo'}];
    const account={password,passwordConfirm:password,name:'Test Student',grade:'11',school:'Test School',gpa:'3.5'};
    const users=[];
    for(let i=0;i<locations.length;i++)users.push(await create('users',{...account,username:'discovery'+i,email:'discovery'+i+'@example.com',opportunityPreferences:locations[i]}));
    await create('users',{...account,username:'discoveryduplicate',email:'duplicate@example.com',opportunityPreferences:locations[0]});
    const locationQueue=async()=>{
      const rows=[];
      for(let page=1;;page++){
        const data=await request(records+'opportunity_pipeline_state/records?perPage=500&sort=id&page='+page+'&filter='+encodeURIComponent('key ~ "discovery-location:"'));
        rows.push(...data.items);
        if(page>=data.totalPages)return rows;
      }
    };
    assert.equal((await locationQueue()).length,3,'same location must share one job');
    assert.equal((await request('/test/backfill','POST',{})).ok,true,'first backfill initializes a nullable state field');
    assert.equal((await locationQueue()).length,3,'backfill reuses location jobs');
    await update('users',users[0].id,{opportunityPreferences:{country:'Japan',city:'Osaka'}});
    assert.equal((await locationQueue()).length,4,'settings changes immediately enqueue new city');
    let budget=(await request(records+'opportunity_pipeline_state/records?filter='+encodeURIComponent('key = "budget"'))).items[0];
    await update('opportunity_pipeline_state',budget.id,{value:{...budget.value,jobs:0,ai:0,brave:0,discovery:0}});
    const firstDiscovery=(await rpc('claim',{discoveryEnabled:true,braveEnabled:false})).job;
    assert.equal(firstDiscovery.type,'discover');assert.equal(firstDiscovery.allowBrave,false);assert.equal(firstDiscovery.allowAI,true);
    const shared='https://shared-university.example.org/';
    await rpc('complete',{token:firstDiscovery.token,location:{country:'Wrong',city:'Wrong'},links:[shared,shared],diagnostics:['fixture']});
    const discovered=(await request(records+'opportunity_sources/records?filter='+encodeURIComponent('url = "'+shared+'"'))).items;
    assert.equal(discovered.length,1);assert.equal(discovered[0].status,'pending');
    assert.equal(discovered[0].config.country,firstDiscovery.location.country,'lease location overrides submitted context');
    assert.equal((await locationQueue()).filter(r=>r.value.country===firstDiscovery.location.country&&r.value.city==='').length,0,'nearby pass precedes country fallback');
    const secondDiscovery=(await rpc('claim',{discoveryEnabled:true})).job;
    const licensedRow={uid:'123456',canonicalurl:'https://openagenda.com/test/events/science-talk',title_fr:'Student hackathon',longdescription_fr:'University students can register to participate and build a working project together.',firstdate_begin:'2099-01-01T10:00:00Z',lastdate_end:'2099-01-01T12:00:00Z',updatedat:'2026-12-01T10:00:00Z',location_countrycode:'JP',location_city:'Test city',location_address:'University campus, Test city',originagenda_title:'Test university',status:'{"id":1}',attendancemode:'{"id":1}'};
    const testCode={Japan:'JP',Germany:'DE',Brazil:'BR'}[secondDiscovery.location.country];
    licensedRow.location_countrycode=testCode;
    const completion=await rpc('complete',{token:secondDiscovery.token,links:[shared],diagnostics:['fixture'],licensed:{provider:'openagenda-public',license:'Open License v1.0',country:secondDiscovery.location.country,countryCode:testCode,records:[licensedRow]}});
    assert.equal(completion.published,1);
    const published=(await request(records+'opportunities/records?filter='+encodeURIComponent('sourceId = "openagenda:123456"'),'GET',undefined,false)).items[0];
    const coverageState=(await locationQueue()).find(r=>r.value.city===secondDiscovery.location.city && r.value.country===secondDiscovery.location.country).value;
    assert.equal(coverageState.coverage,0,'a different city cannot satisfy exact-city coverage');
    assert.equal(coverageState.target,20);
    assert.ok(coverageState.nextRunAt-coverageState.lastCheckedAt>=43200000 && coverageState.nextRunAt-coverageState.lastCheckedAt<=86400000);
    assert.equal(published.category,'Hackathons');assert.equal(published.cost,'unknown');assert.equal(published.country,secondDiscovery.location.country);
    assert.match(published.aggregatorMeta.attribution,/Open Licence v1.0/);
    const reused=(await request(records+'opportunity_sources/records/'+discovered[0].id));
    assert.equal(reused.config.discoveredLocations.length,2);assert.equal(reused.status,'pending');
    const pendingLocation=(await locationQueue()).find(r=>r.value.city===firstDiscovery.location.city&&r.value.country===firstDiscovery.location.country);
    await update('users',users.find((u,i)=>locations[i].country===firstDiscovery.location.country)?.id||users[0].id,{opportunityPreferences:firstDiscovery.location});
    const unchanged=(await locationQueue()).find(r=>r.id===pendingLocation.id);assert.equal(unchanged.value.nextRunAt,pendingLocation.value.nextRunAt);
    const studentJob=(await rpc('claim',{discoveryEnabled:true})).job;
    const studentRow={title:'Research Intern',companyName:'Fixture university',employmentType:'Intern',description:'University students can apply to analyze research data, document experiments and work with a supervisor. Enrollment and work authorization required.',locationRestrictions:[studentJob.location.country],timezoneRestrictions:[],pubDate:Math.floor(Date.now()/1000)-100,expiryDate:Math.floor(Date.now()/1000)+86400,guid:'https://himalayas.app/companies/fixture/jobs/research-intern',applicationLink:'https://himalayas.app/companies/fixture/jobs/research-intern?utm_source=api'};
    const studentResult=await rpc('complete',{token:studentJob.token,studentListings:{provider:'himalayas',country:studentJob.location.country,records:[studentRow]}});
    assert.equal(studentResult.published,1);
    const actualStudent=(await request(records+'opportunities/records?filter='+encodeURIComponent('aggregatorMeta.provider = "himalayas"'),'GET',undefined,false)).items[0];
    assert.equal(actualStudent.officialUrl,studentRow.applicationLink);assert.equal(actualStudent.mode,'online');assert.equal(actualStudent.city,'');assert.equal(actualStudent.category,'Internships');
    // Finish any remaining new profile first. Their random record IDs must
    // not affect which fixture is next when several locations were saved.
    for(let i=0;i<4;i++){
      const next=await rpc('claim',{discoveryEnabled:true,urgentOnly:true});
      if(!next.job)break;
      await rpc('complete',{token:next.job.token,diagnostics:['fixture']});
    }
    await create('opportunity_pipeline_state',{key:'discovery-location:local-adapter-fixture',value:{country:'Germany',city:'Berlin',nextRunAt:-1,attempts:0,status:'queued'}});
    const localJob=(await rpc('claim',{discoveryEnabled:true})).job;
    assert.equal(localJob.location.city,'Berlin');
    const duplicateUrl='https://foundercal.com/events/fixture-local';
    const duplicateEvent={'@id':duplicateUrl,name:'Student practical coding workshop',description:'Students can register to build practical projects together and get feedback in a hands-on workshop.',organizer:{name:'Fixture organizer from another feed'},url:'https://organizer.example.org/same-event',startDate:'2099-01-01T10:00:00Z',endDate:'2099-01-01T12:00:00Z',eventStatus:'https://schema.org/EventScheduled',eventAttendanceMode:'https://schema.org/OfflineEventAttendanceMode',location:{address:{addressCountry:'DE',addressLocality:'Berlin',streetAddress:'Fixture campus, Berlin'}}};
    const localResult=await rpc('complete',{token:localJob.token,localListings:{provider:'hackathonmaxxing',status:'checked',city:{name:'Berlin',slug:'berlin',country:'Germany'},updatedAt:new Date().toISOString(),records:[{id:'fixture:local',title:'Student practical coding workshop',summary:'Students build practical projects together and get feedback in a hands-on workshop.',organizer:'Fixture organizer',city:'berlin',country:'Germany',mode:'in-person',status:'upcoming',venue:'Fixture campus',start:'2099-01-01T10:00:00Z',end:'2099-01-01T12:00:00Z',page_url:'https://www.hackathonmaxxing.com/event/fixture-local'}]},publicListings:{provider:'foundercal',status:'checked',country:'Germany',city:'Berlin',countryCode:'DE',records:[{sourceUrl:duplicateUrl,event:duplicateEvent}]}});
    assert.equal(localResult.published,1);
    assert.equal(localResult.preserved,1,'the same source-described event from another feed must not create a second publication');
    const localRecord=(await request(records+'opportunities/records?filter='+encodeURIComponent('sourceId = "hackathonmaxxing:fixture:local"'),'GET',undefined,false)).items[0];
    assert.equal(localRecord.city,'Berlin');assert.equal(localRecord.scope,'local');assert.equal(localRecord.deadline,'');
    // Exercise real Goja/V8 cleanup parity rather than only ASCII fixture hashes.
    const displayFixture={description:'**Students build** C# projects. &amp;gt; #coding #somosBHS #学生 Session ６１',eligibility:'Students welcome. Bring a laptop.'};
    await update('opportunities',localRecord.id,{...displayFixture,aggregatorMeta:{...localRecord.aggregatorMeta,originalText:{...localRecord.aggregatorMeta.originalText,...displayFixture}}});
    // Display-only backfill is lease-bound, preserves verification freshness and original facts.
    const displayJob=(await rpc('claim',{presentationOnly:true})).job;
    assert.equal(displayJob.type,'presentation');
    const display=require('../pb_hooks/opportunity-presentation.js');
    const beforeDisplay=await Promise.all(displayJob.items.map(r=>request(records+'opportunities/records/'+r.id)));
    const translations=displayJob.items.map(r=>({version:2,sourceId:r.sourceId,hash:createHash('sha256').update(display.input(r)).digest('hex'),language:'en',fields:display.fields(r)}));
    const displayDone=await rpc('complete',{token:displayJob.token,displayUpdates:translations});
    assert.equal(displayDone.status,'presentation-updated');assert.equal(displayDone.updated,displayJob.items.length);
    for(const before of beforeDisplay){const after=await request(records+'opportunities/records/'+before.id);assert.equal(after.verifiedAt,before.verifiedAt);assert.equal(after.expiresAt,before.expiresAt);assert.equal(after.officialUrl,before.officialUrl);assert.equal(after.aggregatorMeta.presentation.version,2);assert.ok(after.aggregatorMeta.originalText.eligibility);}
    const full=await request(records+'opportunities/records/'+localRecord.id);
    const meta=structuredClone(full.aggregatorMeta);
    meta.presentationPending=true;
    for(const key of ['verification','nextStep','costDetails'])delete meta.presentation.fields[key];
    await update('opportunities',full.id,{aggregatorMeta:meta});
    await request('/test/maintenance','POST',{});
    const repaired=await request(records+'opportunities/records/'+localRecord.id);
    assert.equal(repaired.aggregatorMeta.presentationPending,false);
    assert.deepEqual(repaired.aggregatorMeta.presentation.fields,full.aggregatorMeta.presentation.fields);
    assert.equal(repaired.verifiedAt,full.verifiedAt);assert.equal(repaired.expiresAt,full.expiresAt);
    // Run the real private subprocess without external services. Simulate an
    // interrupted scheduler just after its single inference was reserved.
    const uncached=structuredClone(repaired.aggregatorMeta);
    delete uncached.presentation;uncached.presentationPending=true;
    await update('opportunities',full.id,{aggregatorMeta:uncached});
    const batch=await rpc('claim',{presentationOnly:true,staged:true,batch:true});
    const staged=batch.job;
    assert.equal(staged.type,'presentation');
    assert.equal(staged.items,undefined);
    const step=batch.next;
    assert.equal(step.stages,1);
    assert.equal(step.ai.max_completion_tokens,4000);
    await assert.rejects(rpc('step',{nonce:staged.nonce}),/400/);
    const lease=(await request(records+'opportunity_pipeline_state/records?filter='+encodeURIComponent('key = "lease"'))).items[0];
    assert.equal(lease.value.runner.aiAttempts,1);
    assert.ok(lease.value.runner.checkpoint);
    lease.value.runner.touched=Date.now()-151000;
    await update('opportunity_pipeline_state',lease.id,{value:lease.value});
    const resumed=(await rpc('claim',{staged:true,urgentOnly:true})).job;
    assert.equal(resumed.resumed,true);
    await assert.rejects(rpc('step',{nonce:step.nonce}),/400/);
    const done=await rpc('step',{nonce:resumed.nonce,answer:null});
    assert.equal(done.status,'presentation-updated');
    assert.equal((await request(records+'opportunities/records/'+full.id)).aggregatorMeta.presentationPending,true);
    await assert.rejects(rpc('step',{nonce:resumed.nonce}),/400/);
    // A normal preference update must outrank historical jobs even with no AI left.
    budget=(await request(records+'opportunity_pipeline_state/records?filter='+encodeURIComponent('key = "budget"'))).items[0];
    await update('opportunity_pipeline_state',budget.id,{value:{...budget.value,ai:16}});
    for(let i=0;i<101;i++)await create('opportunity_pipeline_state',{key:'discovery-location:historical-'+i,value:{country:'Fixture country',city:'Old city '+i,nextRunAt:-1000,attempts:0,status:'queued'}});
    const newPlace={country:'South Korea',city:'Previously unseen fixture city'};
    await update('users',users[0].id,{opportunityPreferences:newPlace});
    const automatic=(await rpc('claim',{discoveryEnabled:true,presentationEnabled:true})).job;
    assert.deepEqual(automatic.location,newPlace);assert.equal(automatic.allowAI,false);assert.equal(automatic.allowPresentationAI,false);
    const youthRow={uidKey:'PRGUIDNV123',title:'2027 Drone Class(중고등)',status:'IXVNV00002',scopeList:'DIVNVSCLNV003000',applyStartDate:'2020-01-01',applyEndDate:'2099-01-08',centerName:'Fixture youth center',price:40000,address:'가상시 예제로 123',plans:[{startDate:'2099-01-14',endDate:'2099-01-28',rcpStartDate:'2020-01-01',rcpEndDate:'2099-01-08',statusCode:'IXVNV00002',availCnt:10}]};
    const automaticDone=await rpc('complete',{token:automatic.token,youthListings:{provider:'youthnavi',status:'checked',...newPlace,countryCode:'KR',cityAliases:['가상시'],records:[youthRow,{...youthRow,uidKey:'PRGUIDNV124',title:'2027 Drone Class(초등)'},{...youthRow,uidKey:'PRGUIDNV125',title:'2027 AI 드론 크리에이터(중고등)'}]}});
    assert.equal(automaticDone.published,2,'grade cohorts count once');
    const automaticState=(await locationQueue()).find(r=>r.value.city===newPlace.city).value;
    assert.equal(automaticState.coverage,2);assert.equal(automaticState.discoveryRevision,4);assert.equal(automaticState.nextRunAt-automaticState.lastCheckedAt,64800000);
    await update('users',users[0].id,{opportunityPreferences:newPlace});
    assert.equal((await locationQueue()).find(r=>r.value.city===newPlace.city).value.nextRunAt,automaticState.nextRunAt,'profile resaves preserve refresh schedule');
    // Expire a record in the isolated database. No resave or queue mutation.
    const expired=(await request(records+'opportunities/records?filter='+encodeURIComponent('sourceId = "youthnavi:PRGUIDNV125"'))).items[0];
    assert(automaticState.coverageIds.includes(expired.id));
    await update('opportunities',expired.id,{expiresAt:'2000-01-01T00:00:00Z'});
    // A backlog of first-time cities must leave turns for expired coverage.
    const fresh={country:'Fixture country',city:'Cold backlog'};
    await update('users',users[1].id,{opportunityPreferences:fresh});
    const refillBudget=(await request(records+'opportunity_pipeline_state/records?filter='+encodeURIComponent('key = "budget"'))).items[0];
    await update('opportunity_pipeline_state',refillBudget.id,{value:{...refillBudget.value,discovery:3}});
    const refill=(await rpc('claim',{discoveryEnabled:true,urgentOnly:true})).job;
    assert.deepEqual(refill.location,newPlace);assert.equal(refill.coverage,1);
    assert(!refill.knownEvents.includes(expired.officialUrl));
    const replacement={...youthRow,uidKey:'PRGUIDNV126',title:'2027 Robot Workshop(중고등)'};
    await rpc('complete',{token:refill.token,youthListings:{provider:'youthnavi',status:'checked',...newPlace,countryCode:'KR',cityAliases:['가상시'],records:[replacement]}});
    const cold=(await rpc('claim',{discoveryEnabled:true,urgentOnly:true})).job;
    assert.deepEqual(cold.location,fresh);
    await rpc('complete',{token:cold.token,links:[]});
    await update('users',users[1].id,{opportunityPreferences:locations[1]});
    const restored=(await locationQueue()).find(r=>r.value.city===newPlace.city).value;
    assert.equal(restored.coverage,2);assert(!restored.coverageIds.includes(expired.id));
    assert.equal((await request(records+'opportunities/records?filter='+encodeURIComponent('city = "'+newPlace.city+'"'),'GET',undefined,false)).items.length,2);
    // A later explicit negative availability check must not leave a published closed event.
    for(const location of await locationQueue())await update('opportunity_pipeline_state',location.id,{value:{...location.value,discoveryRevision:4,nextRunAt:Date.now()+86400000}});
    const refreshState=(await locationQueue()).find(r=>r.value.city===newPlace.city);
    await update('opportunity_pipeline_state',refreshState.id,{value:{...refreshState.value,nextRunAt:0}});
    const availabilityJob=(await rpc('claim',{discoveryEnabled:true})).job;assert.deepEqual(availabilityJob.location,newPlace);
    await rpc('complete',{token:availabilityJob.token,youthListings:{provider:'youthnavi',status:'checked',...newPlace,records:[],rejections:[{url:'https://www.youthnavi.net/customer/expinfo/detailExpinfo?uidKey=PRGUIDNV123',reason:'no-open-session-with-places'},{url:'https://www.youthnavi.net/customer/expinfo/detailExpinfo?uidKey=PRGUIDNV125',reason:'provider-http-429'}]}});
    const afterAvailability=(await locationQueue()).find(r=>r.value.city===newPlace.city).value;assert.equal(afterAvailability.retired,1);assert.equal(afterAvailability.coverage,1,'provider failure does not retire the other active program');
    // A first catalog insert has a nullable JSON field in PocketBase. It must
    // advance the source cursor and release the lease even without display AI.
    const catalogUrl='https://scistarter.org/p/finder?format=json&q=online';
    const catalogSource=await create('opportunity_sources',{url:catalogUrl,urlKey:createHash('sha256').update(catalogUrl).digest('hex'),status:'approved',config:{kind:'listing',adapter:'scistarter',permissionNotes:'Fixture',permittedPrefix:catalogUrl}});
    const catalogJob=(await rpc('claim')).job;
    assert.equal(catalogJob.source.id,catalogSource.id);
    const project={id:123,publish:true,status:{value:1},changed:Date.now(),audience:[{value:113}],name:'Student observations',description:'Students contribute observations to a collaborative research project.',task:'Record observations',url:'https://scistarter.org/fixture',slug:'fixture',entirely_online:true,location_type:{value:'ANY'}};
    const catalogResult=await rpc('complete',{token:catalogJob.token,catalog:{provider:'scistarter',records:[project]},cursor:7});
    assert.equal(catalogResult.published,1);
    assert.equal((await request(records+'opportunity_sources/records/'+catalogSource.id)).lastResult.cursor,7);
    // A location previously searched in the background becomes urgent on
    // selection. Retrying early must never bypass a provider's backoff.
    const oldCity={city:'Restored town',country:'Fixture country'};
    const historical=await create('opportunity_pipeline_state',{key:'discovery-location:'+createHash('sha256').update('fixture country/restored town').digest('hex'),value:{...oldCity,coverage:0,discoveryRevision:4,lastCheckedAt:Date.now(),nextRunAt:Date.now()+43200000,savedAtCheck:false}});
    await update('users',users[0].id,{opportunityPreferences:oldCity});
    const newSelection=(await rpc('claim',{discoveryEnabled:true,urgentOnly:true})).job;
    assert.deepEqual(newSelection.location,oldCity);
    const backoff=Date.now()+3*86400000;
    await rpc('complete',{token:newSelection.token,retryAt:backoff});
    await update('users',users[0].id,{opportunityPreferences:oldCity});
    assert.equal((await locationQueue()).find(r=>r.id===historical.id).value.nextRunAt,backoff);
    assert.equal((await rpc('claim',{discoveryEnabled:true,urgentOnly:true})).reason,'no-urgent-location');
    budget=(await request(records+'opportunity_pipeline_state/records?filter='+encodeURIComponent('key = "budget"'))).items[0];
    assert.equal(budget.value.ai,16,'discovery succeeds without increasing the existing AI cap');
    await update('opportunity_pipeline_state',budget.id,{value:{...budget.value,discovery:24}});
    assert.equal((await rpc('claim',{discoveryEnabled:true})).job,null,'discovery is capped even with waiting locations');
    const overdue={country:'Fixture country',city:'Due city'};
    const olderCovered=await create('opportunity_pipeline_state',{key:'discovery-location:older-covered',value:{...overdue,city:'Older covered',lastCheckedAt:Date.now()-110000000,nextRunAt:Date.now()-10000,status:'published',coverage:5}});
    await create('opportunity_pipeline_state',{key:'discovery-location:overdue-test',value:{...overdue,lastCheckedAt:Date.now()-90000000,nextRunAt:Date.now()-1000,status:'published',coverage:0}});
    assert.equal((await request('/test/direct','POST',{idle:true})).result,null,'a low-coverage city retains its search turn');
    const extra=(await rpc('claim',{discoveryEnabled:true,urgentOnly:true,braveEnabled:true})).job;
    assert.deepEqual(extra.location,overdue);
    await update('opportunity_pipeline_state',olderCovered.id,{value:{...olderCovered.value,nextRunAt:Date.now()+86400000}});
    assert.equal(extra.allowBrave,true);
    await rpc('complete',{token:extra.token,links:[]});
    const accounting=(await request(records+'opportunity_pipeline_state/records/'+budget.id)).value;
    assert.equal(accounting.discovery,24);
    assert.equal(accounting.catchup,1);
    assert.equal(accounting.jobs,budget.value.jobs+1);
    const month=new Date().toISOString().slice(0,7);
    const monthly=await create('opportunity_pipeline_state',{key:'brave-month:'+month,value:{attempts:897}});
    // Exercise the streamed protocol in PocketBase and the real Node runner,
    // without sending anything to a provider. Use an already resolved plan.
    const validation=await create('opportunity_pipeline_state',{key:'brave-validation:split',value:{
      status:'queued',country:'Japan',city:'Fixture',plan:{countryCode:'JP',countryCodeVerified:true,
        alternateNames:[],language:'ja',country:'Japan',city:'Fixture',terms:['project'],university:'University'}}});
    const split={braveEnabled:true,staged:true,batch:true,split:true};
    const paused=await rpc('claim',split);
    assert.equal(paused.next.paused,true);
    assert.equal((await rpc('claim',split)).reason,'busy');
    const checkpoint=await request(records+'opportunity_pipeline_state/records/'+lease.id);
    const pending=checkpoint.value.runner;
    assert.ok(pending.pending.search);
    assert.equal((await rpc('brave-permit',{token:pending.job.token,nonce:pending.nonce})).allowed,false);
    pending.touched-=151000;
    await update('opportunity_pipeline_state',lease.id,{value:checkpoint.value});
    const resumedSearch=await rpc('claim',{...split,urgentOnly:true,inlinePermit:true});
    assert.equal(resumedSearch.job.resumed,true);
    const {nonce,search}=resumedSearch.next;
    const receipt=resumedSearch.next.reservation;
    assert.equal((await rpc('brave-permit',{token:search.token,nonce})).allowed,false);
    assert.equal(receipt.remaining,2);
    const postHits=key=>fetch(base+'/api/majormap/aggregator/search-result',{method:'POST',headers:{
      'Content-Type':'application/octet-stream','X-Aggregator-Key':secret,
      'X-Discovery-Receipt':JSON.stringify({month,permit:receipt.permit,nonce:key,status:'ok'})},
      body:JSON.stringify({web:{results:[{url:'https://example.org/workshop',description:'private'.repeat(15000)},
        {url:'https://localhost/data'},{url:'http://example.org'}]}})});
    assert.equal((await postHits(pending.nonce)).status,400);
    const delivered=await postHits(nonce);
    assert.equal(delivered.status,200);
    assert.equal((await delivered.json()).status,'validation-complete');
    assert.equal((await postHits(nonce)).status,400);
    const checked=(await request(records+'opportunity_pipeline_state/records/'+validation.id)).value;
    assert.deepEqual(checked.result,{status:'ok',hits:1});
    assert.ok(!JSON.stringify(checked).includes('private'));
    assert.equal((await request(records+'opportunity_pipeline_state/records/'+monthly.id)).value.pending,'');
    async function validationJob(n){await create('opportunity_pipeline_state',{key:'brave-validation:fixture-'+n,value:{status:'queued',country:'Japan',city:'Tokyo',plan:{}}});return (await rpc('claim',{braveEnabled:true})).job;}
    const firstSearch=await validationJob(1);
    const permits=await Promise.all([rpc('brave-permit',{token:firstSearch.token}),rpc('brave-permit',{token:firstSearch.token})]);
    assert.equal(permits.filter(p=>p.allowed).length,1,'one lease cannot authorize duplicate network attempts');
    const p1=permits.find(p=>p.allowed);assert.equal(p1.remaining,1);
    assert.equal((await rpc('brave-report',{...p1,status:'request-failed'})).recorded,true);
    await rpc('complete',{token:firstSearch.token,braveResult:{status:'request-failed',hits:0}});
    const secondSearch=await validationJob(2),p2=await rpc('brave-permit',{token:secondSearch.token});assert.equal(p2.remaining,0,'failed requests count toward 900');
    await rpc('brave-report',{...p2,status:'ok'});await rpc('complete',{token:secondSearch.token,braveResult:{status:'ok',hits:0}});
    const thirdSearch=await validationJob(3);assert.equal((await rpc('brave-permit',{token:thirdSearch.token})).reason,'monthly-cap');await rpc('complete',{token:thirdSearch.token});
    await update('opportunity_pipeline_state',monthly.id,{value:{attempts:2,blocked:true}});
    const blockedSearch=await validationJob(4);assert.equal((await rpc('brave-permit',{token:blockedSearch.token})).reason,'provider-blocked');await rpc('complete',{token:blockedSearch.token});
    await update('opportunity_pipeline_state',monthly.id,{value:{attempts:2,pending:'unresolved'}});
    const unresolved=await validationJob(5);assert.equal((await rpc('brave-permit',{token:unresolved.token})).reason,'unresolved-attempt');await rpc('complete',{token:unresolved.token});
    await update('opportunity_pipeline_state',monthly.id,{value:{attempts:2}});
    budget=(await request(records+'opportunity_pipeline_state/records?filter='+encodeURIComponent('key = "budget"'))).items[0];
    await update('opportunity_pipeline_state',budget.id,{value:{day:new Date().toISOString().slice(0,10),jobs:80,ai:16,brave:2}});
    assert.equal((await rpc('claim')).reason,'daily-budget');
    // Exercise every stage on an unseen location selected by two accounts.
    // Expiry must fetch a different program without another preference save.
    await update('opportunity_pipeline_state',budget.id,{value:{...budget.value,jobs:0,discovery:0,ai:0,brave:0}});
    const fixture={country:'Canada',city:'Workshop '+randomBytes(5).toString('hex')};
    for(const user of users.slice(0,2))await update('users',user.id,{opportunityPreferences:fixture});
    const cron={...split,discoveryEnabled:true,presentationEnabled:true,urgentOnly:true};
    const planned=await rpc('claim',cron);
    assert.equal(planned.next.ai.max_completion_tokens,500);
    assert.deepEqual(JSON.parse(planned.next.ai.messages[1].content),fixture);
    const plan={...fixture,countryCode:'CA',language:'en',university:'university',terms:['workshop'],alternateNames:[]};
    const yielded=await rpc('step',{nonce:planned.next.nonce,answer:JSON.stringify(plan)});
    assert.equal(yielded.paused,true);
    const deferred=await request(records+'opportunity_pipeline_state/records/'+lease.id);
    assert.equal(deferred.value.runner.aiAttempts,1,'second inference has not been issued');
    deferred.value.runner.touched-=151000;
    await update('opportunity_pipeline_state',lease.id,{value:deferred.value});
    const translate=async turn=>{
      assert.equal(turn.next.ai.max_completion_tokens,4000);
      const entries=JSON.parse(turn.next.ai.messages[1].content);
      const answer=JSON.stringify({items:entries.map(({id})=>({id,unchanged:true}))});
      assert.equal((await rpc('step',{nonce:turn.next.nonce,answer})).status,'recorded');
      return entries;
    };
    const translationTurn=await rpc('claim',cron);
    assert.equal(translationTurn.job.resumed,true);
    await translate(translationTurn);
    const fixtureQueue=async()=>(await locationQueue()).filter(r=>r.value.city===fixture.city);
    const selected=await fixtureQueue();
    assert.equal(selected.length,1);assert.equal(selected[0].value.attempts,1);
    assert.equal(selected[0].value.coverage,2);
    const fixtureRows=async()=>(await request(records+'opportunities/records?filter='+encodeURIComponent('city = "'+fixture.city+'"'),'GET',undefined,false)).items;
    const initial=await fixtureRows();
    assert.equal(initial.length,2);
    assert.ok(initial.every(r=>r.aggregatorMeta.presentationPending===false));
    assert.equal((await rpc('claim',cron)).job,null);
    const removed=initial.find(r=>r.title.includes('Coding'));
    await update('opportunities',removed.id,{expiresAt:'2000-01-01T00:00:00Z'});
    const replacementFields=await translate(await rpc('claim',cron));
    assert.deepEqual(replacementFields.map(e=>e.source),['Student Chemistry Workshop']);
    const renewed=(await fixtureQueue())[0].value;
    assert.equal(renewed.coverage,2);
    assert.ok(!renewed.coverageIds.includes(removed.id));
    assert.equal((await request(records+'opportunity_pipeline_state/records/'+monthly.id)).value.attempts,2);
    assert.equal((await request(records+'opportunity_pipeline_state/records/'+budget.id)).value.ai,3);
    const direct=body=>request('/test/direct','POST',body||{});
    await create('opportunity_pipeline_state',{key:'direct-club',value:{next:Date.now()+36000000,checked:Date.now(),records:[]}});
    const advanceMinute=async()=>{
      const timer=(await request(records+'opportunity_pipeline_state/records?filter='+encodeURIComponent('key = "direct-timer"'))).items[0];
      await update('opportunity_pipeline_state',timer.id,{value:{...timer.value,minute:0}});
    };
    for(const row of await locationQueue())if(row.value.city!==fixture.city){
      const next=Date.now()+86400000;
      await update('opportunity_pipeline_state',row.id,{value:{...row.value,internships:{next},programs:{summa:{next},osmcal:{next},atlas:{next}},direct:{active:true,checked:Date.now(),next,retry:next}}});
    }
    const firstPass=await direct();
    assert.equal(firstPass.result?.upserts,8,JSON.stringify(firstPass));
    assert.equal((await direct()).result,null,'single admission per minute');
    const expanded=(await fixtureQueue())[0];
    assert.equal(expanded.value.coverage,10);
    assert.equal(expanded.value.coverageIds.length,10);
    assert.equal(expanded.value.direct.next-expanded.value.direct.checked,8*3600000);
    assert.equal(expanded.value.lastCheckedAt,renewed.lastCheckedAt);
    assert.equal((await fixtureRows()).filter(x=>x.aggregatorMeta.presentationPending===false).length,2);
    await advanceMinute();
    await update('opportunity_pipeline_state',expanded.id,{value:{...expanded.value,direct:{...expanded.value.direct,next:0}}});
    const mixedRun=await direct(),programState=(await fixtureQueue())[0].value.programs;
    assert.equal(mixedRun.result?.upserts,9,JSON.stringify({mixedRun,programState}));
    assert.equal((await fixtureQueue())[0].value.coverage,15,'reserved slots advance beyond known listings');
    await advanceMinute();
    const internshipRun=await direct();
    assert.equal(internshipRun.result?.status,'internships',JSON.stringify(internshipRun));
    assert.equal(internshipRun.result.upserts,1);
    const refreshed=(await fixtureQueue())[0].value.programs;
    assert.equal(refreshed.summa.upserts,1);
    assert.equal(refreshed.summa.next-refreshed.summa.checked,12*3600000);
    assert.equal(refreshed.osmcal.status,'http-404');
    const publishedProgram=(await request(records+'opportunities/records?filter='+encodeURIComponent('aggregatorMeta.catalogProvider="summa"'))).items[0];
    assert.equal(publishedProgram.aggregatorMeta.presentationPending,false);
    assert.equal(publishedProgram.city,fixture.city);
    // Only the disposable database clock is advanced. A failed calendar
    // remains on backoff while a due catalog revalidates the same row.
    const queuedProgram=(await fixtureQueue())[0];
    await update('opportunity_pipeline_state',queuedProgram.id,{value:{...queuedProgram.value,
      programs:{...refreshed,summa:{...refreshed.summa,next:0},atlas:{next:Date.now()+86400000}}}});
    const locked=(await request(records+'opportunity_pipeline_state/records?filter='+encodeURIComponent('key = "direct-timer"'))).items[0];
    await update('opportunity_pipeline_state',locked.id,{value:{...locked.value,minute:0,programHold:{...locked.value.programHold,summa:0}}});
    const recheck=await direct();
    assert.equal(recheck.result?.status,'programs');
    const rechecked=(await request(records+'opportunities/records?filter='+encodeURIComponent('aggregatorMeta.catalogProvider="summa"'))).items;
    assert.equal(rechecked.length,2);
    rechecked.sort((a,b)=>Number(b.id===publishedProgram.id)-Number(a.id===publishedProgram.id));
    assert.equal(rechecked[0].officialUrl,rechecked[1].officialUrl);
    assert.notEqual(rechecked[0].urlKey,rechecked[1].urlKey);
    assert.equal(rechecked[0].id,publishedProgram.id);
    const mixedLanguage=rechecked[1].aggregatorMeta;
    assert.equal(mixedLanguage.presentationPending,true);
    assert.equal(mixedLanguage.presentation.fields.eligibility,publishedProgram.eligibility);
    assert.equal(mixedLanguage.presentation.fields.description,undefined);
    assert.equal(mixedLanguage.presentation.fields.title,undefined);
    assert.equal(rechecked[0].importedAt,publishedProgram.importedAt);
    assert.ok(rechecked[0].verifiedAt>publishedProgram.verifiedAt);
    assert.equal((await fixtureQueue())[0].value.programs.osmcal.next,refreshed.osmcal.next);
    assert.equal((await request(records+'opportunities/records?filter='+encodeURIComponent('aggregatorMeta.catalogProvider="dreamwork"'))).items[0].aggregatorMeta.presentationPending,false);
    assert.equal((await request(records+'opportunity_pipeline_state/records/'+monthly.id)).value.attempts,2);
    assert.equal((await request(records+'opportunity_pipeline_state/records/'+budget.id)).value.ai,3);
    // A standalone calendar failure has its own retry clock and cannot
    // consume a search permit or invalidate another provider's data.
    await advanceMinute();
    const calendarRun=await direct();
    assert.equal(calendarRun.result?.status,'programs-deferred',JSON.stringify(calendarRun));
    const calendars=(await fixtureQueue())[0].value.programs;
    assert.equal(calendars.scholarscup.status,'http-404');
    assert.ok(calendars.scholarscup.next>Date.now());
    assert.equal(calendars.summa.upserts,2);
    assert.equal((await request(records+'opportunity_pipeline_state/records/'+monthly.id)).value.attempts,2);
    const dueFixture=(await fixtureQueue())[0];
    const previousBudget=(await request(records+'opportunity_pipeline_state/records/'+budget.id)).value;
    await update('opportunity_pipeline_state',budget.id,{value:{...previousBudget,discovery:24}});
    await update('opportunity_pipeline_state',dueFixture.id,{value:{...dueFixture.value,nextRunAt:Date.now()-1000,lastCheckedAt:Date.now()-90000000}});
    const background=await direct({idle:true});
    assert.equal(background.result?.done,true,JSON.stringify(background));
    const afterIdle=(await request(records+'opportunity_pipeline_state/records/'+budget.id)).value;
    assert.equal(afterIdle.ai,previousBudget.ai);
    assert.equal(afterIdle.brave,previousBudget.brave);
    assert.equal(afterIdle.catchup||0,previousBudget.catchup||0);
    assert.equal(afterIdle.providerChecks,(previousBudget.providerChecks||0)+1);
    assert.equal(afterIdle.jobs,previousBudget.jobs);
    assert.ok((await fixtureQueue())[0].value.nextRunAt>Date.now());
    // New historical cities must be eligible for the split search lane
    // when ordinary discovery slots are gone. Accounting stays atomic.
    const pendingTown={country:'Canada',city:'Unseen fixture',status:'queued',coverage:0,nextRunAt:0};
    const pendingRow=await create('opportunity_pipeline_state',{key:'discovery-location:unseen-test',value:pendingTown});
    const oldQueue=await locationQueue();
    for(const row of oldQueue)if(row.id!==pendingRow.id&&row.id!==dueFixture.id){
      await update('opportunity_pipeline_state',row.id,{value:{...row.value,retryAt:Date.now()+86400000}});
    }
    // This translation turn displaces an eligible catch-up search. Reserve
    // only the actual inference and keep the cold search queued.
    await update('opportunity_pipeline_state',budget.id,{value:{...afterIdle,jobs:49,ai:14}});
    const translated=await rpc('claim',cron);
    assert.equal(translated.job.type,'presentation');
    assert.equal(translated.next.ai.max_completion_tokens,4000);
    const translatedBudget=(await request(records+'opportunity_pipeline_state/records/'+budget.id)).value;
    assert.equal(translatedBudget.ai,15);
    assert.equal(translatedBudget.catchup||0,afterIdle.catchup||0);
    assert.equal((await request(records+'opportunity_pipeline_state/records/'+pendingRow.id)).value.status,'queued');
    await update('opportunity_pipeline_state',lease.id,{value:{}});
    await update('opportunity_pipeline_state',budget.id,{value:afterIdle});
    const scheduledTurn=await rpc('claim',{...cron,presentationEnabled:false});
    const historicalAdmission=(await request(records+'opportunity_pipeline_state/records/'+pendingRow.id)).value;
    assert.equal(historicalAdmission.attempts,1,JSON.stringify(scheduledTurn));
    const firstBudget=(await request(records+'opportunity_pipeline_state/records/'+budget.id)).value;
    assert.equal(firstBudget.catchup,(afterIdle.catchup||0)+1);
    assert.equal(firstBudget.discovery,24);
    assert.equal(firstBudget.ai,afterIdle.ai);
    // Let the idle path handle a second first pass when the Worker is full.
    await update('opportunity_pipeline_state',lease.id,{value:{}});
    await update('opportunity_pipeline_state',budget.id,{value:{...firstBudget,jobs:80,ai:16}});
    await update('opportunity_pipeline_state',pendingRow.id,{value:pendingTown});
    const idleNew=await direct({idle:true});
    assert.ok(idleNew.result?.done,JSON.stringify(idleNew));
    const localBudget=(await request(records+'opportunity_pipeline_state/records/'+budget.id)).value;
    assert.equal(localBudget.jobs,80);
    assert.equal(localBudget.ai,16);
    assert.equal(localBudget.brave,firstBudget.brave);
    assert.equal(localBudget.providerChecks,afterIdle.providerChecks+1);
    assert.ok((await request(records+'opportunity_pipeline_state/records/'+pendingRow.id)).value.lastCheckedAt);
    await update('opportunity_pipeline_state',budget.id,{value:{...localBudget,providerChecks:180}});
    const cappedState=(await request(records+'opportunity_pipeline_state/records/'+pendingRow.id)).value;
    await update('opportunity_pipeline_state',pendingRow.id,{value:{...cappedState,nextRunAt:0}});
    assert.equal((await direct({idle:true})).result,null);
    await update('opportunity_pipeline_state',pendingRow.id,{value:cappedState});
    if(process.env.DISCOVERY_LOAD){
      // Only against this disposable PocketBase. Password creation is setup,
      // outside the measured burst of distinct users saving their preferences.
      const accounts=[],count=Number(process.env.DISCOVERY_LOAD);
      const size=count===1?300:count;
      assert.ok([100,300,500,1000].includes(size));
      for(let i=0;i<size;i+=10)accounts.push(...await Promise.all(Array.from({length:10},(_,j)=>
        create('users',{...account,username:'load'+(i+j),email:'load'+(i+j)+'@example.com'}))));
      async function burst(action){
        const start=performance.now();
        const times=await Promise.all(accounts.map(async(u,i)=>{
          await action(u,i);
          return Math.ceil(performance.now()-start);
        }));
        times.sort((a,b)=>a-b);
        return {p50:times[Math.ceil(size*.5)-1],p95:times[Math.ceil(size*.95)-1],max:times.at(-1)};
      }
      const place={city:'Shared location',country:'Fixture country'};
      const sharedMs=await burst(u=>update('users',u.id,{opportunityPreferences:place}));
      const queue=await locationQueue();
      assert.equal(queue.filter(row=>row.value.city===place.city).length,1);
      await update('opportunity_pipeline_state',budget.id,{value:{...budget.value,jobs:0,discovery:0,ai:16}});
      const claim={discoveryEnabled:true,urgentOnly:true};
      const attempts=await Promise.all(Array.from({length:40},()=>rpc('claim',claim)));
      const winners=attempts.filter(x=>x.job);
      assert.equal(winners.length,1);
      assert.deepEqual(winners[0].job.location,place);
      await rpc('complete',{token:winners[0].job.token,links:[]});
      const repeatMs=await burst(u=>update('users',u.id,{opportunityPreferences:place}));
      const same=(await locationQueue()).filter(row=>row.value.city===place.city);
      assert.equal(same.length,1);assert.equal(same[0].value.attempts,1);
      assert.ok(same[0].value.nextRunAt>Date.now());
      const readMs=await burst(()=>request(records+'opportunities/records?perPage=50','GET',undefined,false));
      const distinctMs=await burst((u,i)=>update('users',u.id,{opportunityPreferences:{...place,city:'Burst '+i}}));
      const distinct=(await locationQueue()).filter(r=>r.value.city.startsWith('Burst '));
      assert.equal(distinct.length,accounts.length);
      const seen=new Set();
      // Exercise admission and completion only. No external provider traffic.
      for(let i=0;i<23;i++){
        const {job}=await rpc('claim',claim);
        assert.ok(job);assert.match(job.location.city,/^Burst /);assert.ok(!seen.has(job.location.city));seen.add(job.location.city);
        await rpc('complete',{token:job.token,links:[]});
      }
      assert.equal((await rpc('claim',claim)).job,null);
      const endBudget=(await request(records+'opportunity_pipeline_state/records/'+budget.id)).value;
      assert.equal(endBudget.discovery,24);
      await advanceMinute();
      const sample=await direct({sample:Math.min(size,100)});
      assert.equal(new Set(sample.cities).size,Math.min(size,100));
      console.log(JSON.stringify({accounts:size,directClaims:sample.cities.length,directMs:sample.ms,sharedMs,repeatMs,readMs,distinctMs,sharedRows:same.length,
        claims:attempts.length,winners:winners.length,distinct:distinct.length,admitted:seen.size,discovery:endBudget.discovery}));
    }
  } catch (error) { error.message += '\nTest backend logs:\n' + logs.slice(-5000); throw error; } finally {server.kill();await new Promise(resolve=>{if(server.exitCode!==null)resolve();else server.once('exit',resolve);});}
});
