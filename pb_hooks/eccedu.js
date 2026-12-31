// The organizer uses one application form for several named programs.
// Packages, scholarship requests and optional placements are not extra rows.
var root='https://www.eccedu.net/',day=86400000;
var programs={'pre-university':'Pre-University Program','business-management':'Business & Management',
 law:'New Technology & Business Law',architecture:'Architecture & Design',engineering:'Engineering & Digital Technologies'};
function convert(r,b,p,now){
 if(!r||!p||!p.city||!r.city||r.city.toLowerCase()!==p.city.toLowerCase()||r.country!==p.country||
    r.country!=='Czechia'||!Object.prototype.hasOwnProperty.call(programs,r.slug)||programs[r.slug]!==r.name||
    r.url!==root+'programs/'+r.slug||r.application!==root+'apply?program='+r.slug||
    r.open!==true||r.inPerson!==true||r.scholarships!==true||r.english!=='B2'||
    !Number.isSafeInteger(r.fee)||r.fee<300||!Number.isSafeInteger(r.full)||r.full<=r.fee||r.full>50000||
    ![r.start,r.end,r.deadline].every(function(t){return Number.isSafeInteger(t)&&t%day===0;})||
    !(r.deadline-14*3600000>now&&r.deadline<r.start&&r.end-r.start===39*day))return null;
 var school=r.slug==='pre-university';
 if(r.audience!==(school?'school16':'university'))return null;
 var edition=new Date(r.start).getUTCFullYear(),id=r.slug+'|'+edition;
 var audience=school?'High school students aged 16 or older.':'University students and recent graduates.';
 var track=school?'Career exploration includes company visits and supervised accommodation. Ask about optional job shadowing. The program FAQ excludes an internship placement.':
  'The full package adds a four-week internship. Placement may be in a different city or country. The lectures-only package excludes the placement.';
 var costs='Tuition for lectures only is EUR '+r.fee+'. The listed full package costs EUR '+r.full+'. A non-refundable EUR 300 deposit counts toward tuition.';
 return {country:p.country,city:p.city,scope:'local',mode:'in-person',category:'Summer programs',cost:'paid',
  source:'majormap-aggregator',sourceId:'eccedu:'+id,officialUrl:r.url,status:'published',isDemo:false,majors:[],
  levels:school?['Grade 11','Grade 12']:['University'],organizer:'European Centre for Career Education (ECCEDU)',
  title:'ECCEDU '+r.name+' – '+edition,
  description:'Two weeks of in-person lectures and workshops in '+p.city+' during the advertised summer period. '+track,
  startsAt:new Date(r.start).toISOString(),endsAt:new Date(r.end).toISOString(),deadline:new Date(r.deadline).toISOString(),
  expiresAt:new Date(Math.min(now+day,r.deadline-14*3600000)).toISOString(),
  eligibility:audience+' Applicants need B2 English and a 30-minute online interview. Admission is subject to review.',
  costDetails:costs+' Check current discounts and accommodation costs. The organizer offers one full tuition scholarship per program per year and limited need-based awards of up to 50% of tuition. Funding is not guaranteed.',
  aggregatorMeta:{catalogProvider:'eccedu',seriesId:id,locality:'city',datePrecision:'date',sourceUrl:r.url,
   sources:[r.url,r.application,root+'scholarships',root+'faq'],activities:[],reasons:[],
   requirements:'Prepare an English CV in PDF format and a motivation letter in PDF or Word format.',
   nextStep:'Select Apply on the program page and choose your program and package. To request a scholarship, explain your goals and financial circumstances in the motivation letter.',
   verification:'The application form lists this program. Review is rolling and places can fill early. Confirm teaching dates, venue, final fees and the local deadline before applying.'}};
}
module.exports={convert:convert,programs:programs,root:root};
