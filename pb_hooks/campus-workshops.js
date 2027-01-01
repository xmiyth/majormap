// The course, not its subjects, accommodation choices or duplicate sittings,
// is the unit of publication. Keep the evidence checks in both runtimes.
var academy='https://studyacademyvienna.com/',college='https://www.esscvp.eu/';
var catalog=academy+'ib-courses-overview',terms=academy+'terms-and-conditions',events=college+'events/';
var courses={
 junior:{name:'Junior Summer School Camp',path:'international-summer-camp-in-',signup:'summer-school-camp',
  eligibility:'For local and international students aged 12 to 15.',
  description:'Choose from languages, mathematics, science and visual art. Small teaching groups combine academic study with cultural activities.'},
 pre:{name:'PRE-IB Summer Courses',path:'pre-ib-summer-courses',signup:'pre-ib-course',
  eligibility:'For students about to start the International Baccalaureate Diploma Programme.',
  description:'Study topics from the first year of the IB Diploma Programme and practise answering exam questions with experienced IB teachers.'},
 mid:{name:'MID-IB Summer Courses',path:'mid-ib-summer-courses',signup:'mid-ib-summer-course',
  eligibility:'For International Baccalaureate Diploma students between their first and second years.',
  description:'Review first-year subjects, work on difficult topics and prepare for the final year of the IB Diploma Programme.'},
 revision:{name:'Final IB Easter Courses',path:'ib-easter-revision-courses',signup:'final-ib-easter-course',
  eligibility:'For students preparing for final International Baccalaureate exams.',
  description:'Review the IB syllabus in small groups. Work through past papers, learn exam techniques and receive feedback from IB teachers.'},
 practice:{name:'Final IB Easter Exam Practice & Techniques',path:'final-ib-exam-practice-techniques',signup:'final-ib-easter-exam-practice',
  eligibility:'For students preparing for final International Baccalaureate exams.',
  description:'Practise timed IB papers under exam conditions, review corrections and get individual feedback on how to improve your answers.'}
};
function date(year,month,day){
 var t=Date.UTC(year,month,day),d=new Date(t);
 return d.getUTCFullYear()===year&&d.getUTCMonth()===month&&d.getUTCDate()===day?t:0;
}
function courseUrl(id,city){
 return academy+'courses/'+courses[id].path+(id==='junior'?city.toLowerCase():'');
}
function base(r,p,now,title,category){
 var start=date(r.year,r.month,r.day),end=date(r.year,r.endMonth,r.endDay);
 // Both campuses use European civil time. Expire by the earliest possible
 // local midnight, without turning a date-only timetable into a start time.
 var until=start-2*3600000;
 if(!(until>now&&end>=start&&end-start<=20*86400000))return null;
 return {country:p.country,city:p.city,scope:'local',mode:'in-person',category:category,title:title,
  source:'majormap-aggregator',sourceId:'campusworkshops:'+r.id,status:'published',isDemo:false,
  officialUrl:r.url,majors:[],levels:[],cost:'paid',startsAt:new Date(start).toISOString(),endsAt:new Date(end).toISOString(),
  deadline:'',expiresAt:new Date(Math.min(now+86400000,until)).toISOString(),
  aggregatorMeta:{catalogProvider:'campusworkshops',seriesId:r.id,locality:'city',sourceUrl:r.url,
   datePrecision:'date',activities:[],reasons:[]}};
}
function international(r,p,now){
 if(!Object.prototype.hasOwnProperty.call(courses,r.id))return null;
 var c=courses[r.id],practice=r.id==='practice',spring=practice||r.id==='revision';
 if(r.name!==c.name||r.url!==courseUrl(r.id,r.city)||r.apply!==academy+'registration-for-'+c.signup||
   r.venue!=='Schloss Miller Aichholz Linzerstrasse, 429 1140 '+r.city||r.insurance!==true||
   r.deposit!==500||r.dayFee!==(practice?795:995)||r.residentialFee!==1325||
   r.month!==(practice?3:spring?2:6)||r.endMonth!==(spring?3:6)||
   (r.id==='junior'?(r.minAge!==12||r.maxAge!==15):r.ib!==true))return null;
 var data=base(r,p,now,c.name,spring?'Workshops':'Summer programs');
 if(!data)return null;
 var m=data.aggregatorMeta;
 data.organizer='Study Academy '+r.city;
 data.description=c.description+' Classes take place at Schloss Miller Aichholz, Linzerstrasse 429, '+r.city+'. Your timetable depends on your subject choices.';
 data.eligibility=c.eligibility;
 if(r.id==='junior'){m.ageMin=12;m.ageMax=15;}
 data.costDetails=(practice?'One or two subjects cost €795–€1,490 without accommodation or €1,325–€2,650 with a shared room.':
  'One to six subjects cost €995–€5,970 without accommodation or €1,325–€7,730 with a shared room.')+
  ' The €500 deposit becomes non-refundable upon confirmation. The balance is due about two months before the course. Late registrations require full payment.';
 m.sources=[r.url,catalog,terms,academy+'contact-us'];
 m.requirements='Bring proof of medical insurance. Students from Austria may use an e-card and other EU students may use an EHIC. Students from outside the EU need private medical and dental insurance.';
 m.nextStep='Select Register Now on the course page, choose subjects and accommodation, and complete the registration form. Confirm availability, the payment schedule and your individual attendance dates with the academy.';
 return data;
}
function health(r,p,now){
 var summer=r.id==='health-summer';
 if(!summer&&r.id!=='health-open-day'||!validCity(r.localCity)||r.venue!=='Avenida de Ceuta, 1 1300-125 '+r.localCity||
   r.url!==events+(summer?'academia-de-verao-':'dia-aberto-')+r.year+'/'||
   typeof r.apply!=='string'||!/^https:\/\/forms\.gle\/[a-zA-Z0-9]{15,24}$/.test(r.apply)||
   r.gradePriority!==12||r.month!==(summer?5:4)||r.endMonth!==(summer?6:4)||
   (summer?(r.fee!==50||r.capacity!==60||r.secondary!==true):r.fee!==null||r.shifts!==2))return null;
 var data=base(r,p,now,summer?'Health Sciences Summer Academy':'Health Sciences Open Day',summer?'Summer programs':'Events');
 if(!data||Date.parse(data.endsAt)-Date.parse(data.startsAt)!==(summer?2:0)*86400000)return null;
 var m=data.aggregatorMeta;
 data.organizer='Portuguese Red Cross Health School, '+r.city;
 data.description=(summer?'Spend three days in practical workshops in the school’s labs and gyms.':'Tour the school, try practical activities and ask faculty and students about degree courses and careers.')+
  ' Explore nursing, physiotherapy, biomedical laboratory sciences, medical imaging and radiotherapy, cardiopneumology and podiatry.';
 data.eligibility=(summer?'For secondary school students interested in health careers.':'For students exploring undergraduate health degrees.')+
  ' Priority goes to students in grade 12 or its equivalent.';
 data.cost=summer?'paid':'unknown';
 data.costDetails=summer?'The €50 fee includes all workshops, lunch and a school kit.':'The school does not list a fee. Confirm any costs before attending.';
 m.sources=[r.url,events,college+'contact/',college+'international/'];
 m.requirements='The school lists its campus at Avenida de Ceuta 1, '+r.city+'. Confirm the meeting point and any language requirements with the school.';
 m.nextStep=summer?'Use the registration button on the event page and wait for the school to confirm your place. Capacity is limited to 60 students.':
  'Use the registration button on the event page. Choose either 9 am to 1 pm or 2 pm to 6 pm, local time. Both sessions cover the same material. The school will send confirmation by email.';
 return data;
}
function validCity(s){return typeof s==='string'&&/^[A-Z][a-z]{1,45}$/.test(s);}
function convert(r,b,p,now){
 if(!r||!p||r.country!==p.country||!validCity(r.city)||r.city!==p.city||typeof r.id!=='string'||
   r.mode!=='in-person'||r.open!==true||r.confirmedByCatalog!==true||
   ![r.year,r.month,r.day,r.endMonth,r.endDay].every(Number.isSafeInteger))return null;
 if(r.country==='Austria')return international(r,p,now);
 if(r.country==='Portugal')return health(r,p,now);
 return null;
}
module.exports={academy:academy,college:college,catalog:catalog,terms:terms,events:events,courses:courses,
 courseUrl:courseUrl,date:date,convert:convert};
