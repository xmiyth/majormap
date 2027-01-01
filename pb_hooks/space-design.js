var root='https://www.zasdc.org/',competition=root+'compete',registration=root+'register';
function convert(r,b,p,now){
 if(!p||!b||!r||p.country!=='South Africa'||p.city!==r.city||!/^[A-Za-z ]{2,48}$/.test(r.city)||
    r.url!==root+'w-c'||r.region!=='Western Cape'||r.host!=='University of '+r.city||
    r.route!=='regional'||r.inPerson!==true||r.open!==true||r.free!==true||
    b.school!==true||r.ageMin!==14||r.ageMax!==18||r.minTeam!==4||r.maxTeam!==12||
    r.application!==registration||![r.deadline,r.start,r.end].every(function(t){return Number.isSafeInteger(t)&&t%86400000===0;})||
    !(now<r.deadline-7200000&&r.start>r.deadline&&r.start<r.deadline+90*86400000&&r.end-r.start===86400000))return null;
 var year=new Date(r.start).getUTCFullYear(),id='spacedesign:wc:'+year;
 return {source:'majormap-aggregator',sourceId:id,status:'published',isDemo:false,officialUrl:r.url,
  city:p.city,country:p.country,scope:'local',mode:'in-person',category:'Competitions',
  organizer:'South African Space Design Competition',title:'Space Design Competition – '+r.region+' Regional '+year,
  levels:['Grade 9','Grade 10','Grade 11','Grade 12'],majors:[],cost:'free',
  costDetails:'Entry is free. Ask the organizer about travel, meals and other expenses.',
  description:'Design and present a future space settlement at the '+r.host+'. Roles include engineering, design, business and human factors. Selected teams advance to the national finals.',
  eligibility:'Students aged 14 to 18 in grades 8 to 12 at schools in the '+r.region+'. No prior STEM experience is required. The international finals have a separate minimum age of 15.',
  startsAt:new Date(r.start).toISOString(),endsAt:new Date(r.end).toISOString(),deadline:new Date(r.deadline).toISOString(),
  expiresAt:new Date(Math.min(now+86400000,r.deadline-7200000)).toISOString(),
  aggregatorMeta:{locality:'city',catalogProvider:'spacedesign',sourceUrl:r.url,sources:[r.url,competition,registration],
   seriesId:id,ageMin:14,ageMax:18,activities:[],reasons:[],datePrecision:'date',
   requirements:'Form a school-affiliated team of 4 to 12 with a supervising teacher or adult from the school. Each school can enter one team. Joint teams must represent at least two schools.',
   nextStep:'Ask your school supervisor to follow the national registration link, choose the '+r.region+' Regional and submit your team. Check the confirmation and preparation materials from the organizer.',
   verification:'School registration is open. Places are allocated in registration order. Confirm availability and the closing time with the organizer.'}};
}
module.exports={root:root,competition:competition,registration:registration,convert:convert};
