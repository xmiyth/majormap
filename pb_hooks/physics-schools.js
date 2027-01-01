// Official NBI edition. Use the same canonical event URL as the public
// catalog so a later catalog correction cannot publish a second copy.
var url='https://indico.nbi.ku.dk/event/2335/';
var registration=url+'registrations/1170/',dates=url+'page/885-important-dates';
var title='PhD Summer School on Neutrinos - Here, There & Everywhere';
function convert(r,b,p,now){
 if(!r||!p||r.url!==url||r.registration!==registration||r.dates!==dates||r.title!==title||
    !/^[A-Za-z][A-Za-z -]{1,60}$/.test(r.city)||r.city!==p.city||r.country!=='Denmark'||p.country!==r.country||
    r.address!=='Blegdamsvej 17\nDK-2100 '+r.city||r.map!=='Blegdamsvej 17, '+r.city+', Denmark'||
    r.room!=='Auditorium A'||r.venue!=='NBI, Blegdamsvej 17'||r.fee!==130||r.seats!==50||
    r.audience!=='PhD students and advanced Master students'||r.mode!=='In Person'||r.open!==true||
    r.verifiedForm!==true||r.cutoff!==r.inPersonCutoff||!Number.isSafeInteger(r.cutoff))return null;
 var start=Date.parse(r.start),end=Date.parse(r.end),hour=3600000;
 // Date-only cutoff. Stop publishing before the local cutoff day begins.
 var until=r.cutoff-2*hour;
 if(!/^\d{4}-07-\d\dT09:00:00\+02:00$/.test(r.start)||!/^\d{4}-07-\d\dT17:00:00\+02:00$/.test(r.end)||
    !(now<until&&r.cutoff<start&&end-start===104*hour)||r.cutoff%(24*hour)!==0)return null;
 return {country:p.country,city:p.city,scope:'local',mode:'in-person',category:'Summer programs',cost:'paid',
  organizer:'Niels Bohr Institute',title:title,officialUrl:url,source:'majormap-aggregator',
  sourceId:'physicsschools:nbi-2335',status:'published',isDemo:false,majors:[],levels:['University'],
  startsAt:new Date(start).toISOString(),endsAt:new Date(end).toISOString(),deadline:new Date(r.cutoff).toISOString(),
  expiresAt:new Date(Math.min(now+24*hour,until)).toISOString(),
  description:'Study neutrino theory, experiments, cosmology and astrophysics during a five-day school in Auditorium A at the Niels Bohr Institute, Blegdamsvej 17, '+r.city+'. The school starts at 09:00 on the first day and ends at 17:00 on the last day, local time.',
  eligibility:'PhD students and advanced master’s students can apply. The organizers select up to 50 in-person participants. An automated registration email only acknowledges the application.',
  costDetails:'The EUR 130 fee covers coffee breaks, lunches, the reception and the school dinner. Students pay their own travel and local expenses. Admitted students receive instructions for payment by card or bank transfer. Check Important Dates for the payment deadline.',
  aggregatorMeta:{catalogProvider:'physicsschools',seriesId:'nbi-neutrinos',locality:'city',activities:[],reasons:[],
   sourceUrl:url,sources:[url,registration,dates],
   requirements:'Provide your name, email, affiliation, country, academic level and dietary requirements. Indicate whether you would like to give a short talk. Read and accept the conduct, open science, photography and privacy terms.',
   verification:'The institute lists a separate deadline for in-person applications. Check the local closing time. For a visa invitation letter, contact the organizer listed on the event page.',
   nextStep:'Choose Register and select In Person. If you prefer to keep your name off the participant list, contact the organizer instead of using the form. Wait for the admission decision before paying.'}};
}
module.exports={url:url,registration:registration,dates:dates,title:title,convert:convert};
