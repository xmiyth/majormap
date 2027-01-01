// An incomplete catalog record is not sufficient. Only named, reviewed
// organizer pages can establish a missing venue or student invitation.
var license='https://creativecommons.org/licenses/by/4.0/',hour=3600000;
var surf='https://surf.pharmacy.uic.edu/';
var types={fellowship:'Research',justice:'Summer programs',workshop:'Workshops'};
function route(url){
 if(url===surf)return 'fellowship';
 if(/^https:\/\/crimealliance\.org\/events\/[1-9]\d{0,6}$/.test(url))return 'justice';
 if(/^https:\/\/meetings\.embo\.org\/event\/\d\d-[a-z0-9-]{2,75}$/.test(url))return 'workshop';
}
function matches(city,country,place){
 if(!place||!place.city||typeof city!=='string'||typeof country!=='string'||typeof place.country!=='string')return false;
 return city.toLowerCase()===place.city.toLowerCase()&&country.replace(/^The /,'')===place.country.replace(/^The /,'');
}
function convert(r,b,p,now){
 if(!p||!b||!r||!p.city||!r.city||!r.country||typeof r.url!=='string'||!route(r.url)||r.kind!==route(r.url)||
  !matches(r.city,r.country,p)||r.inPerson!==true||r.open!==true||
  r.students!==true||r.venueCity!==r.city||b.license!==license||!(b.generated<=now&&b.generated>now-48*hour)||
  !/^https:\/\/summamap\.com\/en\/opportunities\/[a-z0-9-]+\.html$/.test(r.edition)||
  !/^[a-z0-9:-]{1,120}$/i.test(r.id)||![r.deadline,r.start,r.end].every(function(d){return Number.isSafeInteger(d)&&d%(24*hour)===0;})||
  !(now<r.deadline-14*hour&&r.deadline<r.start&&r.start<=r.end&&r.end-r.start<100*24*hour))return null;
 var year=new Date(r.start).getUTCFullYear(),id=r.id+'|'+r.start;
 var m={catalogProvider:'academiccalls',seriesId:r.id,sourceUrl:r.url,licenseUrl:license,
  sources:[r.url,r.edition,license],sourceUpdatedAt:new Date(b.generated).toISOString(),locality:'city',datePrecision:'date',
  activities:[],reasons:[],verification:'Summa (CC BY 4.0), summarized by MajorMap and checked against the organizer. Applications are subject to selection. Confirm the local cutoff and available places.'};
 var data={source:'majormap-aggregator',sourceId:'academiccalls:'+id,status:'published',isDemo:false,
  category:types[r.kind],mode:'in-person',country:p.country,city:p.city,scope:'local',officialUrl:r.url,
  levels:['University'],majors:[],startsAt:new Date(r.start).toISOString(),endsAt:new Date(r.end).toISOString(),
  deadline:new Date(r.deadline).toISOString(),expiresAt:new Date(Math.min(now+24*hour,r.deadline-14*hour)).toISOString(),
  aggregatorMeta:m};
 if(r.kind==='fellowship'){
  if(r.country!=='United States'||r.apply!==surf+'apply/'||r.minGpa!==3.2||r.stipend!==7000||r.duration!==10||
     r.end-r.start!==66*24*hour||r.domestic!==true)return null;
  data.title='Summer Undergraduate Research Fellowship in Pharmacy '+year;
  data.organizer='University of Illinois '+r.city+' College of Pharmacy';
  data.description='A ten-week mentored research fellowship on the university’s West Campus, with a final presentation.';
  data.eligibility='US citizens or permanent residents who are undergraduate sophomores or juniors in biology, chemistry, biochemistry or a related field. Applicants must not graduate before the fellowship and need a GPA of at least 3.2 out of 4.0.';
  data.cost='unknown';data.costDetails='The fellowship pays USD 7,000 and covers travel to and from the university at the start and end. Confirm housing and any other costs.';
  m.sources.push(r.apply);
  m.requirements='Commit to all ten weeks and have a strong interest in pursuing an advanced degree. Prepare a one-page statement, transcripts from all colleges attended and two signed recommendations on official letterhead.';
  m.nextStep='Open Apply, choose three preferred mentors and submit the form and documents. Ask referees to email their letters directly to the program by the same deadline.';
 }else if(r.kind==='justice'){
  if(r.ageMin!==18||r.waivers!==2||r.charges!=='TBC'||r.end-r.start!==11*24*hour)return null;
  data.title='International Summer School on Transnational Crime and Justice '+year;
  data.organizer='Alliance of NGOs on Crime Prevention and Criminal Justice';
  data.description='Attend a two-week academic program in '+p.city+' with lectures, case studies and a guided visit to the international centre.';
  data.cost='paid';data.costDetails='The fee is still to be confirmed. Travel and accommodation are extra. Two full tuition waivers are offered. Registration requires acceptance and payment unless covered by a waiver.';
  data.eligibility='Applicants must be at least 18 and have strong written and spoken English. Relevant master’s and doctoral students and early-career professionals may apply. Exceptional undergraduates may be considered.';
  m.ageMin=18;m.requirements='Prepare an English CV and a 250-word statement in PDF format. For a tuition waiver, add a 180-word statement about your motivation and financial need.';
  m.nextStep='Follow Apply Now on the organizer’s page. Submit all documents together and check the fee and cancellation terms before committing.';
 }else{
  if(!r.name||r.name.length>120||!/^[A-Za-z][A-Za-z0-9,: -]+$/.test(r.name)||!/^https:\/\/coms\.app\/pc\d\d-\d{1,4}\/welcome\.html$/.test(r.apply)||
     r.apply.slice(19,21)!==String(year).slice(-2)||!Number.isInteger(r.fee)||r.fee<=0||r.fee>5000||r.support!==true||
     !['phd','junior'].includes(r.audience))return null;
  data.title='EMBO Practical Course – '+r.name;data.organizer='EMBO';
  data.description='In-person practical course in '+p.city+' with instruction, shared learning activities and accommodation. Places are limited.';
  data.eligibility=r.audience==='phd'?'Intended for PhD students, early-career postdocs, facility staff and scientists with a relevant research project.':'Students and other early-career applicants receive priority. Selection considers research interests and the proposed project.';
  data.cost='paid';data.costDetails='Student and postdoc registration costs EUR '+r.fee+'. Travel grants and fee waivers are available subject to selection. Confirm funding and lodging details before paying.';
  m.requirements=r.audience==='phd'?'Prepare a motivation letter explaining your research interests and need for the course. Review the application and payment conditions.':
   'Prepare a one-page motivation letter, a CV, a publication record, an open-access summary and an English abstract of up to 250 words. Selected participants must bring a poster.';
  m.nextStep='Open Apply now on the course page to start the application or sign in. Confirm the application documents and separate payment deadline with the organizer.';
  m.sources.push(r.apply);
 }
 return data;
}
module.exports={convert:convert,route:route,license:license,matches:matches};
