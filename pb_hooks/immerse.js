var root='https://www.immerse.education/',signup='https://my.immerse.education/enrol';
function slug(name){return name.toLowerCase().replace(/ /g,'-');}
function day(s){
 if(typeof s!=='string'||!/^\d{4}-\d\d-\d\d$/.test(s))return 0;
 var t=Date.parse(s);
 return isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?t:0;
}
function convert(r,b,p,now){
 if(!r||!b||!p||r.city!==p.city||r.country!==p.country||!/^(Australia|Canada)$/.test(r.country)||
    !/^[a-z][a-z ]{1,45}$/i.test(r.city)||typeof r.subject!=='string'||!/^[a-z][a-z ]{1,65}$/i.test(r.subject)||
    r.mode!=='onsite'||r.worldwide!==true||r.available!==true||r.minAge!==15||r.maxAge!==18||
    typeof r.venue!=='string'||r.venue.length>150||!/\b(?:University|College)\b/.test(r.venue)||
    !r.venue.endsWith(', '+r.country)||/[<>@#]|https?:|\b(?:virtual|online|hybrid|sold out|closed|postponed|cancell?ed|waitlist|residents only)\b/i.test(r.subject+' '+r.venue)||
    !/^\d{1,2},\d{3}$/.test(b.deposit)||!/^\d{1,2},\d{3}$/.test(b.minimum)||!/^\d{1,2},\d{3}$/.test(b.maximum))return null;
 var start=day(r.start),end=day(r.end),city=slug(r.city),subject=slug(r.subject);
 if(!(start>now&&end-start===13*86400000)||r.start.slice(0,4)!==b.year||r.start.slice(0,7)!==r.end.slice(0,7)||
    r.school!==root+'summer-schools/'+city||r.course!==root+'programmes/'+(subject==='artificial-intelligence'?'ai':subject)+'-'+city)return null;
 // Accept only an enrolment for this subject, campus and age or a dated
 // course instance. Generic catalogue links and arbitrary redirects fail.
 var query=signup+'?pathway=Academic+Insights&subject='+r.subject.replace(/ /g,'+')+'&location='+r.city.replace(/ /g,'+')+'&age=15';
 var month='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')[new Date(start).getUTCMonth()];
 var path=signup+'/'+subject+'-'+city+'-'+month+'-'+r.start.slice(0,4)+'-';
 if(r.apply!==query&&!(typeof r.apply==='string'&&r.apply.startsWith(path)&&/^[a-z0-9]{4,12}\?currency=(?:USD|GBP)$/.test(r.apply.slice(path.length))))return null;
 var series=subject+'-'+city;
 return {source:'majormap-aggregator',status:'published',isDemo:false,sourceId:'immerse:'+series,officialUrl:r.course,
  title:r.subject+' Summer School in '+r.city,organizer:'Immerse Education',city:p.city,country:p.country,
  category:'Summer programs',scope:'local',mode:'in-person',cost:'paid',majors:[],levels:[],
  startsAt:new Date(start).toISOString(),endsAt:new Date(end).toISOString(),deadline:'',
  expiresAt:new Date(Math.min(start,now+24*3600000)).toISOString(),
  description:'Study '+r.subject+' in person for two weeks with the Academic Insights program. The listed campus is '+r.venue+'.',
  eligibility:'Open to students aged 15 to 18 worldwide. Check the academic and English proficiency requirements for this course.',
  costDetails:'The provider lists fees across its summer schools from £'+b.minimum+' to £'+b.maximum+'. A £'+b.deposit+' deposit counts towards tuition. Check the exact course price and accommodation options before paying.',
  aggregatorMeta:{catalogProvider:'immerse',locality:'city',seriesId:series,sourceUrl:r.course,
   activities:[],reasons:[],datePrecision:'date',ageMin:r.minAge,ageMax:r.maxAge,sources:[r.course,r.apply,r.school,root+'summer-schools'],
   requirements:'Check the academic and English proficiency requirements for the subject and prepare to pay a deposit.',
   verification:'The school and course pages agree on the location and age group. Places are limited. Confirm availability and application dates with Immerse Education.',
   nextStep:'Choose Apply now on the course page. Check the subject, campus and dates, then complete the application and review the payment terms.'}};
}
module.exports={convert:convert};
