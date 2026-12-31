// The application is for a single academy. Course preferences are alternatives.
var display=require('./opportunity-presentation.js');
var root='https://www.eduexplora.com/';
function norm(value){
 return String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
}
function day(value){
 if(typeof value!=='string'||!/^\d{4}-\d\d-\d\d$/.test(value))return 0;
 var time=Date.parse(value);
 return isFinite(time)&&new Date(time).toISOString().slice(0,10)===value?time:0;
}
function convert(r,b,p,now){
 if(!r||!p||!p.city||!p.country||norm(p.city)!==norm(r.city)||norm(p.country)!==norm(r.country)||
    !/^[a-z][a-z .'-]{1,70}$/.test(norm(r.city))||!/^[a-z][a-z -]{1,55}$/.test(norm(r.country))||
    r.open!==true||r.mode!=='in-person'||r.minGrade!==6||r.maxGrade!==12||r.application!==root+'honorsacademies/'||
    r.venue!=='a partner university in '+r.city||!Array.isArray(r.courses)||!r.courses.length||r.courses.length>12||
    r.courses.some(function(course){return typeof course!=='string'||course.length>100||
      !/^[A-Za-z][A-Za-z0-9 &.,:()'/-]{1,99}$/.test(course)||/\b(?:online|virtual|hybrid|closed|cancell?ed)\b/i.test(course);}))return null;
 var start=day(r.start),end=day(r.end);
 if(!(start>now&&end-start===4*86400000)||new Date(start).getUTCDay()!==1||
    r.url!==root+'ha-'+norm(r.country).replace(/ /g,'-')+'-'+r.start.slice(0,4)+'/')return null;
 if(![r.fee,r.partnerFee,r.scholarshipFee].every(function(f){return typeof f==='number'&&f>0&&f<100000&&f===Math.floor(f);})||
    r.partnerFee>r.fee||r.scholarshipFee>=r.fee)return null;
 var series='honors-academies|'+norm(r.country)+'|'+norm(r.city);
 return {city:p.city,country:p.country,scope:'local',mode:'in-person',category:'Summer programs',cost:'paid',
  organizer:'Eduexplora',title:'Honors Academies in '+p.city+' '+r.start.slice(0,4),officialUrl:r.url,
  source:'majormap-aggregator',sourceId:'eduexplora:'+series,majors:[],levels:['Grade 9','Grade 10','Grade 11','Grade 12'],
  status:'published',isDemo:false,startsAt:new Date(start).toISOString(),endsAt:new Date(end).toISOString(),
  deadline:'',expiresAt:new Date(Math.min(start,now+86400000)).toISOString(),
  description:'Study at a partner university in '+p.city+' for a week during the school holidays. Classes run from 9 am to 3:30 pm, Monday through Friday. Course options include '+r.courses.join(', ')+'.',
  eligibility:'Students must be in grades 6 through 12 when the program takes place. The academy is held in students’ home country. Confirm any academic and language requirements with Eduexplora.',
  costDetails:'Tuition is US$'+r.fee+'. The rate for partner institutions is US$'+r.partnerFee+' and tuition with a scholarship is US$'+r.scholarshipFee+'. Ask the organizer whether you qualify for a reduced rate.',
  aggregatorMeta:{catalogProvider:'eduexplora',locality:'city',seriesId:series,sourceUrl:r.url,
   activities:[],reasons:[],sources:[r.url,r.application,root+'programs/honors-academies/',root+'ha-new-id/'],
   verification:'Eduexplora lists applications as open for this city. Confirm the campus address, availability and deadline before applying.',
   nextStep:'Choose Apply Now on the academy page. Use Chrome and your Eduexplora Student ID, or register for an ID first. Select up to two course preferences in the application.'}};
}
module.exports={convert:convert};
