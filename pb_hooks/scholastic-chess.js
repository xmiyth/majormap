var root='https://www.kingregistration.com/',index=root+'tournaments';
function day(value){
 var t=Date.parse(value);
 return /^\d{4}-\d\d-\d\d$/.test(value)&&isFinite(t)&&new Date(t).toISOString().slice(0,10)===value?t:0;
}
// The organizer uses explicit Eastern Standard Time and one price across
// rated sections. Other organizers and time zones need their own rules.
function eligible(e,now){
 return e&&e.affiliate==='hrca'&&e.organizer==='Hampton Roads Chess Association'&&
  e.scholastic===true&&e.allscholastic===true&&e.adults===false&&e.online===false&&
  e.closed===false&&e.notopen===false&&e.staledeadline===false&&e.spotsleft>0&&
  /^[A-Za-z0-9_-]{1,50}$/.test(e.event)&&/^[A-Za-z .'-]{2,55}$/.test(e.city)&&
  e.countryname==='United States'&&e.state==='VA'&&e.statename==='Virginia'&&
  /^[A-Za-z0-9 .'-]{3,100}$/.test(e.name)&&/^[A-Za-z0-9 .'-]{3,100}$/.test(e.venue)&&
  /^hrca\|[a-z0-9 .'-]{3,100}$/.test(e.series)&&e.currency==='USD'&&
  Number.isSafeInteger(e.feemin)&&e.feemin>0&&e.feemin===e.feemax&&
  e.start===e.end&&day(e.start)>now&&/^\d{4}-(?:01|02|12)-/.test(e.start)&&
  /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(e.deadline);
}
function convert(r,b,p,now){
 if(!r||!p||!eligible(r.listed,now))return null;
 var e=r.listed,url=root+'event/'+e.event,form=root+'register/'+e.event;
 if(r.url!==url||r.form!==form||p.country!==e.countryname||p.city!==r.city||e.city!==r.city||
    !/^VA \d{5}$/.test(r.postal)||r.venue!==e.venue||!/^\d+ [A-Za-z .'-]{3,90}$/.test(r.street)||
    r.title!==e.name||r.open!==true||r.rated!==true||r.supervision!==14||r.openFee!==e.feemin||
    r.grades!=='Pre-K through 12th grade'||r.start!==e.start||r.close!==e.deadline.slice(0,10)||
    !Array.isArray(r.fees)||r.fees.length!==4)return null;
 // The catalog's timestamp has no zone. Require the same calendar day,
 // then use the explicit EST clock from the organizer's instructions.
 var due=Date.parse(r.close+'T23:59:00-05:00'),arrival=Date.parse(r.start+'T08:30:00-05:00');
 if(!day(r.close)||!(now<due&&due<arrival))return null;
 var cost=[],current=0,prev=0;
 for(var i=0;i<4;i++){
  var f=r.fees[i],date=f&&day(f.day);
  if(!date||date<=prev||date>day(r.close)||!Number.isSafeInteger(f.amount)||f.amount<1)return null;
  var lastMinute=Date.parse(f.day+(i===0?'T23:58:00-05:00':'T23:59:00-05:00'));
  if(!current&&now<lastMinute+60000)current=f.amount;
  cost.push('$'+f.amount+' through '+f.day+(i===0?' at 11:58 pm':''));
  prev=date;
 }
 if(current!==e.feemin||r.fees[3].day!==r.close)return null;
 return {country:p.country,city:p.city,scope:'local',mode:'in-person',category:'Competitions',cost:'paid',
  organizer:'Hampton Roads Chess Association',title:r.title,officialUrl:url,source:'majormap-aggregator',
  sourceId:'scholasticchess:'+e.event,status:'published',isDemo:false,majors:[],levels:['Grade 9','Grade 10','Grade 11','Grade 12'],
  startsAt:new Date(arrival).toISOString(),endsAt:'',deadline:new Date(due).toISOString(),
  expiresAt:new Date(Math.min(now+24*3600000,due)).toISOString(),
  description:'Play four or five rounds of scholastic chess at '+r.venue+', '+r.street+', '+r.city+', Virginia. Arrive between 8:30 and 9 am. Orientation starts at 9 am and the first round at 9:30 am. The finish time depends on play.',
  eligibility:'Students from pre-K through grade 12 may enter, including homeschoolers. High school players need US Chess membership for the rated sections. Unrated high school players may enter Open. Rookie sections only go through grade 8.',
  costDetails:'Entry in USD is '+cost.join(', ')+'. Check membership and transaction fees separately. Eligible withdrawals receive tournament credit only. No refunds after registration closes.',
  aggregatorMeta:{catalogProvider:'scholasticchess',seriesId:e.series,locality:'city',activities:[],reasons:[],
   sourceUrl:url,sources:[url,form,index],requirements:'A responsible adult must stay throughout for players under 14. Review the supervision, conduct and media policies. HRCA membership is only required for Scholastic Cup credit.',
   verification:'The Open section accepts entries. Check the organizer’s current section availability and rating rules before paying.',
   nextStep:'Use Register, choose a section for your rating, enter player details and complete payment by '+r.close+' at 11:59 pm EST. There is no on-site entry.'}};
}
module.exports={root:root,index:index,eligible:eligible,convert:convert};
