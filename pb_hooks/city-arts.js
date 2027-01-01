var root='https://www.city.osaka.lg.jp/',policy=root+'main/site_policy/0000000124.html';
var arts=root+'event/category/3027-2-0-0-0-0-0-0-0-0.html';
var catalogs={noh:arts,story:arts,mask:root+'kurashi/category/3021-2-3-0-0-0-0-0-0-0.html',
 craft:root+'joto/category/3401-1-2-0-0-0-0-0-0-0.html'};
var types={
 craft:{name:'Squeeze Your Creativity! Squishy toy workshop',venue:'Namazue Park, 6-5-30 Imafukunishi, Joto Ward',
  fee:0,capacity:30,minutes:120,
  eligibility:'For junior high school students. The first 30 applicants can take part.',
  description:'Design and make a soft squishy toy at the senior recreation center in Namazue Park.',
  cost:'The workshop is free.'},
 mask:{name:'Animal observation and mask-making workshop',venue:'Tennoji Zoo, 1-108 Chausuyamacho, Tennoji Ward',
  fee:1000,capacity:20,minutes:300,
  eligibility:'For children and students through high school. Primary school children and younger participants need a guardian. There are 20 places.',
  description:'Observe animals in the morning and make a mask at the zoo in the afternoon. Bring lunch or buy it inside the zoo.',
  cost:'The workshop costs JPY 1,000 including materials. Guardians pay no workshop fee. Zoo admission is extra. Adults pay JPY 800. Elementary and junior high students who live in the city can enter the zoo free with original proof of residence.',
  step:'Buy the separate Danboru workshop ticket in advance using Ticket Pia or Confetti on the city page. A theatre ticket alone does not cover it. Meet at the Tenshiba gate at 10 am.'},
 noh:{name:'Noh and Kyogen workshop for young people',venue:'Ohtsuki Noh Theatre, A-7 Uemachi, Chuo Ward',
  fee:500,capacity:448,minutes:120,
  eligibility:'The city welcomes young people and beginners. The youth rate applies through high school. Bring student ID in case it is requested.',
  description:'Learn about Noh chanting and masks, take part in a traditional music workshop and watch Noh and Kyogen performances.',
  cost:'Tickets cost JPY 500 for high school students and younger children or JPY 1,500 at the general rate. Seating is unreserved.',
  step:'Choose the children’s program at 10 am or 2 pm. Both sessions cover the same program. Buy through Ticket Pia at least three days ahead using code 546-583, or use the theatre ticket counter. Same-day sales depend on availability.'},
 story:{name:'Family rakugo storytelling workshop',venue:'Tenma Tenjin Hanjotei, 2-1-34 Tenjinbashi, Kita Ward',
  fee:1000,capacity:216,minutes:90,
  eligibility:'The family program welcomes school students through high school and their parents. Preschool children cannot attend. Bring student ID in case it is requested.',
  description:'Listen to a professional rakugo storyteller, practise the story together and take part in the performance.',
  cost:'Reserved seats cost JPY 1,000 for students through high school and JPY 2,000 at the general rate.',
  step:'Choose the family workshop on Ticket Pia using code 597-700, or buy at the theatre counter. The workshop repeats the following morning with another story. Both start at 10:30 am. Confirm seats before traveling.'}
};
function convert(r,b,p,now){
 if(!r||!p||p.country!=='Japan'||r.country!==p.country||p.city!==r.city||typeof r.city!=='string'||!/^[A-Z][a-z]+$/.test(r.city)||
    !root.includes('.city.'+r.city.toLowerCase()+'.lg.jp/')||typeof r.kind!=='string'||!Object.prototype.hasOwnProperty.call(types,r.kind)||
    r.open!==true||r.inPerson!==true||r.student!==true||r.licensed!==true||r.catalog!==catalogs[r.kind]||
    typeof r.number!=='string'||!/^00\d{8}$/.test(r.number))return null;
 var c=types[r.kind],craft=r.kind==='craft',mask=r.kind==='mask',story=r.kind==='story';
 var url=root+(craft?'joto':'keizaisenryaku')+'/page/'+r.number+'.html';
 if(r.url!==url||r.fee!==c.fee||r.capacity!==c.capacity||r.venue!==c.venue||typeof r.apply!=='string'||
    ![r.start,r.opened,r.end].every(Number.isSafeInteger)||!(r.opened>0&&r.opened<=now&&now<r.start&&r.start-r.opened<180*86400000)||
    r.end-r.start!==c.minutes*60000||r.start%86400000!==(story?90:60)*60000||
    new Date(r.start).getUTCDay()!== (story||craft?6:0))return null;
 var until=Math.min(now+86400000,r.start),step=c.step;
 if(craft){
  if(!/^https:\/\/docs\.google\.com\/forms\/d\/e\/[a-zA-Z0-9_-]{30,100}\/viewform(?:\?usp=send_form)?$/.test(r.apply)||
     !Number.isSafeInteger(r.cutoff)||r.cutoff%86400000!==15*3600000||!(r.cutoff>now&&r.cutoff<r.start))return null;
  var due=new Date(r.cutoff+9*3600000);
  if(due.getUTCMonth()!==0)return null;
  until=Math.min(until,r.cutoff);
  step='Use the application form linked on the ward page by '+due.getUTCDate()+' January '+due.getUTCFullYear()+'. Check-in starts at 9:45 am, local time.';
 }else if(mask?!/^https:\/\/t\.pia\.jp\/pia\/event\/event\.do\?eventCd=\d{7}$/.test(r.apply):r.apply!=='https://t.pia.jp/')return null;
 var series='cityarts-'+r.kind;
 return {source:'majormap-aggregator',status:'published',isDemo:false,sourceId:'cityarts:'+r.kind,
  organizer:craft?'Joto Ward Youth Leaders Council':'City of '+r.city,officialUrl:r.url,
  city:p.city,country:p.country,title:c.name,category:'Workshops',scope:'local',mode:'in-person',
  majors:[],levels:craft?['Grade 9']:['Grade 9','Grade 10','Grade 11','Grade 12'],cost:craft?'free':'paid',
  startsAt:new Date(r.start).toISOString(),endsAt:new Date(r.end).toISOString(),deadline:'',expiresAt:new Date(until).toISOString(),
  description:c.description+' The workshop takes place at '+r.venue+', '+r.city+'.',eligibility:c.eligibility,costDetails:c.cost,
  aggregatorMeta:{catalogProvider:'cityarts',locality:'city',sourceUrl:r.url,seriesId:series,activities:[],reasons:[],
   licenseUrl:'https://creativecommons.org/licenses/by/4.0/',sources:[r.url,r.catalog,policy,'https://creativecommons.org/licenses/by/4.0/'],
   verification:'MajorMap translated and summarized the linked City of '+r.city+' announcement under CC BY 4.0. Confirm availability with the organizer.',
   nextStep:step}};
}
module.exports={root:root,policy:policy,catalogs:catalogs,types:types,convert:convert};
