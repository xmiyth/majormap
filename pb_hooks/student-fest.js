// A festival is eligible only for independently entered competitions with
// different rules, fees verified on the form and separate non-overlapping slots.
var root='https://dmipn-fest-2027.diucpc.com/';
var kinds={
 'math-olympiad':{title:'Math Olympiad',subject:'Solve ten individual mathematics problems and show your reasoning for partial credit.',slot:'9:00 AM – 10:00 AM',label:'Math Olympiad'},
 'it-quiz':{title:'IT Quiz Championship',subject:'Answer 40 multiple-choice questions about computing, software and the history of technology.',slot:'11:30 AM – 12:30 PM',label:'IT QUIZ'}
};
function convert(r,b,p,now){
 if(!r||!p||!b||p.country!=='Bangladesh'||!p.city||r.city!==p.city||!Object.prototype.hasOwnProperty.call(kinds,r.kind))return null;
 var c=kinds[r.kind],slug=r.kind+'-'+r.year;
 if(!/^[A-Za-z ]{2,52}$/.test(r.city)||r.organizer!==r.city+' International University'||r.district!=='Satarkul'||
    r.title!==c.title||r.slot!==c.slot||r.venue!=='BECL Building'||r.university!==true||r.solo!==true||r.open!==true||
    r.capacity!==100||!Number.isInteger(r.taken)||r.taken<0||r.taken>=100||r.fee!==100||
    r.url!==root+'contests/'+slug+'/'||r.registration!==root+'register/?contest='+slug||
    !Number.isSafeInteger(r.year)||root.indexOf('-'+r.year+'.')<0||r.start!==b.day2||r.deadline!==b.cutoff||
    !Number.isSafeInteger(r.start)||!Number.isSafeInteger(r.deadline)||r.start%86400000!==0||
    r.deadline%86400000!==64740000||!(now<r.deadline&&r.deadline<r.start-21600000&&r.start-r.deadline<31*86400000)||
    new Date(r.start).getUTCFullYear()!==r.year)return null;
 var id='studentfest:'+slug;
 return {country:p.country,city:p.city,scope:'local',mode:'in-person',category:'Competitions',
  organizer:r.organizer,title:c.title+' at Dr. M I Patwari National Fest '+r.year,officialUrl:r.url,
  source:'majormap-aggregator',sourceId:id,status:'published',isDemo:false,majors:[],levels:['University'],
  startsAt:new Date(r.start).toISOString(),endsAt:'',deadline:new Date(r.deadline).toISOString(),
  expiresAt:new Date(Math.min(now+86400000,r.deadline)).toISOString(),
  description:c.subject+' The festival schedule places this contest on day two in the BECL Building at the permanent campus in '+r.district+', '+p.city+'. Confirm the room and duration with the organizer because the overview and schedule differ.',
  eligibility:'Individual entry for university students studying in Bangladesh. The organizer accepts registrations in order of arrival until all 100 places are taken.',
  cost:'paid',costDetails:'The entry fee is BDT 100 per participant. Check the payment instructions for your chosen contest.',
  aggregatorMeta:{catalogProvider:'studentfest',seriesId:id,locality:'city',datePrecision:'date',activities:[],reasons:[],
   sourceUrl:r.url,sources:[r.url,root,root+'schedule/',r.registration],
   requirements:'Bring a valid university ID card and work individually. Electronic devices are prohibited.',
   verification:'The official registration form lists this competition as open. Confirm availability before paying.',
   nextStep:'Use Register on the contest page and check that '+c.title+' is selected. Enter your student and institution details, follow the payment instructions and keep the registration tracking code.'}};
}
module.exports={root:root,kinds:kinds,convert:convert};
