// One domestic grant competition, regardless of the number of degree choices.
var root='https://nu.edu.kz/',school='https://scai.nu.edu.kz/';
var funding=root+'admissions/how-to-apply/masters/financial-aid-end-scholarships-masters/';
var faq=root+'other/frequently-asked-questions/admissions/';
var international=root+'admissions/international-admission/international-admission_general/';
var portal='https://admissions.nu.edu.kz/wps/portal';
var months='January February March April May June July August September October November December'.split(' ');
function announcement(year){
 return root+'announcement/online-application-for-the-nu-masters-programs-and-doctor-of-medicine-program-for-the-'+year+'-'+(year+1)+'-academic-year-is-open/';
}
function convert(r,b,p,now){
 if(!r||!p||!p.city||r.city!==p.city||r.clock!==r.city||r.country!==p.country||p.country!=='Kazakhstan'||!/^[A-Za-z][A-Za-z -]{1,48}$/.test(r.city)||
    !Number.isSafeInteger(r.year)||r.announcement!==announcement(r.year)||r.application!==portal||r.url!==funding||
    r.campus!==school+'msc-cs'||r.mode!=='full-time on-campus'||r.audience!=='domestic masters'||
    r.open!==true||r.gpa!==2.5||r.ielts!==6||r.workYears!==3||r.priorFundingExcluded!==true||
    r.fee!==15000||r.multiplier!==3||r.guarantee!==100000)return null;
 if(![r.opened,r.deadline,r.tests].every(Number.isSafeInteger)||!(r.opened>0&&r.opened<=now&&now<r.deadline&&
    r.tests>r.deadline&&r.tests-r.deadline<90*86400000&&r.deadline-r.opened<366*86400000)||
    new Date(r.deadline).getUTCFullYear()!==r.year||new Date(r.tests).getUTCFullYear()!==r.year||
    r.deadline%86400000!==9*3600000||r.tests%86400000!==0)return null;
 var tests=new Date(r.tests),due=tests.getUTCDate()+' '+months[tests.getUTCMonth()]+' '+r.year;
 var id='masters-state-grant-'+r.year;
 return {country:p.country,city:p.city,scope:'local',mode:'in-person',category:'Scholarships',cost:'paid',
  organizer:'Nazarbayev University',title:'Master’s state grant competition in computing and AI, '+r.year+'–'+(r.year+1),
  officialUrl:funding,source:'majormap-aggregator',sourceId:'nuniversity:'+id,status:'published',isDemo:false,
  majors:[],levels:['University'],startsAt:'',endsAt:'',deadline:new Date(r.deadline).toISOString(),
  expiresAt:new Date(Math.min(r.deadline,now+86400000)).toISOString(),
  description:'Apply for state funding for full-time graduate study at Nazarbayev University in '+r.city+'. The on-campus MSc in Computer Science is a two-year program taught in English. Funding is competitive.',
  eligibility:'This listing covers Kazakhstan citizens applying for a master’s state grant. A bachelor’s degree or equivalent and a GPA of at least 2.5 out of 4 are required. Final-year students may submit a current official transcript. A previous master’s funded by the state or Bolashak excludes repeat funding at this level. International applicants should check separate funding rules and dates.',
  costDetails:'The non-refundable application fee is KZT 15,000. It rises to KZT 45,000 in the last two weeks before the first approved deadline and during any extension. Accepting an offer requires a refundable KZT 100,000 guarantee.',
  aggregatorMeta:{catalogProvider:'nuniversity',seriesId:id,locality:'city',activities:[],reasons:[],sourceUrl:funding,
   sources:[funding,portal,r.campus,r.announcement,faq,international,school+'masters'],
   requirements:'Strong reading, analytical and mathematics skills are required. Academic IELTS requires 6.0 overall and in writing, and 5.5 in each other section, or equivalent TOEFL scores. NU may grant an exemption. IELTS Online, TOEFL iBT Home Edition and TOEFL PDT are excluded. GRE or GMAT is optional.',
   verification:'State grant recipients from Kazakhstan generally must work for at least three years after graduation. Confirm the service terms, fees and any exemptions with NU.',
   nextStep:'Select Apply now, register for Masters and upload the requested documents. You may apply to two master’s or PhD programs and accept only one. Pay and submit online by 2 pm '+r.city+' time on the listed deadline. Have the test provider send official scores to NU and upload certificates by '+due+'. NU emails your referees after submission. Attend an interview in English if invited.'}};
}
module.exports={root:root,school:school,funding:funding,faq:faq,international:international,portal:portal,announcement:announcement,convert:convert};
