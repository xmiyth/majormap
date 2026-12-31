// Two independent application routes. A camp's track choices share a place.
var camp='https://camp.nu.edu.kz/en',department='https://ssh.nu.edu.kz/chemistry';
var notice=/^https:\/\/ssh\.nu\.edu\.kz\/tpost\/[a-z0-9]{8,20}-accepting-applications-to-winter-chemist(?:ry-school)?$/;
var day=86400000;
function convert(r,b,p,now){
 if(!p||!r||!b||!b.city||b.country!=='Kazakhstan'||p.country!==b.country||!/^[A-Za-z -]{2,60}$/.test(b.city)||
    b.city.toLowerCase()!==p.city.toLowerCase()||!Number.isInteger(b.checked)||b.checked<=now-3600000||b.checked>now||
    r.onsite!==true||r.open!==true||r.minGrade!==9||![r.start,r.end].every(function(n){return Number.isSafeInteger(n)&&n%day===0;}))return null;
 var lab=r.kind==='chemistry',expiry=Math.min(now+day,r.start-14*3600000);
 if(expiry<=now||r.end-r.start!==(lab?4:5)*day||new Date(r.start).getUTCMonth()!==0)return null;
 if(lab){
  if(!notice.test(r.url)||r.maxGrade!==11||r.application!=='cv'||r.places!==20)return null;
 }else if(r.kind!=='camp'||r.url!==camp||r.maxGrade!==12||r.application!=='form'||r.minAge!==14||r.maxAge!==18||
   ![r.price,r.group,r.employee].every(function(n){return Number.isInteger(n)&&n>0&&n<1e7;})||
   !(r.price>=r.group&&r.group>=r.employee))return null;
 var year=new Date(r.start).getUTCFullYear(),id=r.kind+'|'+year;
 var meta={catalogProvider:'nulabs',seriesId:id,locality:'city',datePrecision:'date',sourceUrl:r.url,
  sources:[r.url,department],activities:[],reasons:[],
  requirements:lab?'Prepare a CV. The school selects 20 students.':'Choose one track. Classes are in English and the university recommends B1 or higher. Arrange your own travel and accommodation.',
  nextStep:lab?'Send your CV to the departmental email in the official announcement. Ask about costs and remaining places.':
   'Use Apply on the camp page. Wait for the manager to confirm your place and rate on WhatsApp before paying via Kaspi or Halyk Bank.',
  verification:'The organizer invites applications without specifying a closing date. Check capacity before making plans.'};
 if(!lab){meta.ageMin=r.minAge;meta.ageMax=r.maxAge;}
 return {country:p.country,city:p.city,scope:'local',mode:'in-person',category:'Workshops',
  source:'majormap-aggregator',sourceId:'nulabs:'+id,officialUrl:r.url,status:'published',isDemo:false,majors:[],
  levels:lab?['Grade 9','Grade 10','Grade 11']:['Grade 9','Grade 10','Grade 11','Grade 12'],
  organizer:lab?'Nazarbayev University Department of Chemistry':'Nazarbayev University Research Administration',
  title:(lab?'Winter Chemistry School ':'NU Winter Camp ')+year,
  description:lab?'Five days of laboratory workshops in Room 7.307 at Nazarbayev University. Meet at the entrance to Block 7 at 10 am on the first day. Sessions last one to three hours.':
   'Six days of practical projects and instruction with university researchers at 53 Kabanbay Batyr Avenue. Choose from five tracks in robotics, health, technology and engineering.',
  eligibility:lab?'High school students in grades 9 to 11. Participation is by selection.':'School students aged 14 to 18 in grades 9 to 12 who can attend campus every day.',
  startsAt:new Date(r.start).toISOString(),endsAt:new Date(r.end).toISOString(),deadline:'',expiresAt:new Date(expiry).toISOString(),
  cost:lab?'unknown':'paid',costDetails:lab?'The announcement does not specify fees. Confirm the cost with the department.':
   'KZT '+r.price+' per participant, KZT '+r.group+' each for groups of five or more, or KZT '+r.employee+' for children of university or subsidiary employees. Meals and materials are included. Lodging and travel are extra.',
  aggregatorMeta:meta};
}
module.exports={convert:convert,camp:camp,department:department,notice:notice};
