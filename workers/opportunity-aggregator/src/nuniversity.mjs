import {robotsAllowed} from './policy.mjs';
import nu from '../../../pb_hooks/nuniversity.js';

const months='January February March April May June July August September October November December'.split(' ');
function date(year,month,day){
 const t=Date.UTC(Number(year),months.indexOf(month),Number(day));
 return months.includes(month)&&new Date(t).getUTCDate()===Number(day)?t:0;
}
function text(html){
 return html.replace(/<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ')
  .replace(/&nbsp;|\u00a0/g,' ').replace(/&#8217;|&rsquo;|’/g,"'").replace(/&ndash;|–/g,'-')
  .replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
}
function schedule({html,page},now){
 const years=page.match(/Important dates for those who are applying for the (\d{4})-(\d{4}) academic year/);
 if(!years||Number(years[1])+1!==Number(years[2]))return;
 const year=Number(years[1]),dates=page.slice(years.index);
 const applies=dates.match(/Online application deadlines for Master's programs: for all types of grants: ([A-Za-z]+) (\d{1,2}), (\d{4}) \(2 PM ([A-Za-z -]+) time\)/);
 const results=dates.match(/Deadlines for submission of IELTS\/TOEFL, GRE\/GMAT certificates for Master's programs: for all types of grants: ([A-Za-z]+) (\d{1,2}), (\d{4});/);
 if(!applies||!results||applies[3]!==years[1]||results[3]!==years[1])return;
 // Kazakhstan uses UTC+05. Keep the separate certificate date date-only.
 const deadline=date(year,applies[1],applies[2])+9*3600000,tests=date(year,results[1],results[2]);
 if(!(deadline>now&&tests>deadline)||!html.includes('href="'+nu.announcement(year)+'"')||
    !page.includes('Republic of Kazakhstan, '+applies[4]+' city,')||
    !html.split('href="'+nu.portal+'"').slice(1).some(link=>text(link.split('</a>')[0]).endsWith('Apply now'))||
    !page.includes('PAY AND SUBMIT APPLICATION')||!page.includes("Applicants can apply for no more than two master's / PhD programs at NU. In case of admission to both programs, the applicant must choose only one.")||
    !page.includes('automatic email notification will be sent to your referees')||!page.includes('Interviews are conducted in English')||
    !page.includes('The application fee is 15 000 tenge. The application fee is increased 3 times when paid within the last two weeks before the first approved deadline and during the extension period')||
    !page.includes('The application fee is non-refundable')||!page.includes('IELTS Online, TOEFL iBT Home Edition and TOEFL PDT results are not considered')||
    !page.includes('directly to NU via the test administrator')||!page.includes('Upload a scanned copy of the IELTS/TOEFL certificate'))return;
 const school=html.match(/<details class="faq-item seds">([\s\S]*?)<\/details>/)?.[1]||'';
 const criteria=text(school);
 if(!school.includes('href="'+nu.school+'masters"')||!criteria.includes('School of Computing and Artificial Intelligence - NU SCAI')||
    !criteria.includes("undergraduate degree (Bachelor's degree or equivalent)")||!criteria.includes('minimum CGPA of 2.5 out of 4.00')||
    !criteria.includes('final year students may submit the official transcript')||
    !criteria.includes('Academic IELTS - overall 6.0 (writing 6.0, reading 5.5, listening 5.5, speaking 5.5) or the equivalent TOEFL score')||
    !criteria.includes('may be exempted')||!criteria.includes('Strong reading, analytical, and mathematical skills')||
    !criteria.includes('official GRE/GMAT score is not an essential requirement'))return;
 return {year,deadline,tests,clock:applies[4],url:nu.funding,application:nu.portal,announcement:nu.announcement(year),
  gpa:2.5,ielts:6,fee:15000,multiplier:3};
}
function domestic({page:rules},{page:international}){
 return rules.includes('state educational grant is awarded to individuals who have not previously obtained a degree of the appropriate level')&&
  rules.includes('cannot receive the same degree under the state scholarship again')&&rules.includes('Bolashak')&&
  rules.includes('citizens of Kazakhstan who have received education at the expense of a state grant are required to work for at least three years')&&
  rules.includes('mandatory refundable guarantee fee in the amount of 100 000')&&
  international.includes('Deadlines for international candidates may differ from deadlines for candidates from Kazakhstan');
}
// The university's central aid page has multiple levels, deadlines and school
// policies. Only the computing school's full-time master's track is verified.
export async function graduateGrants(places,read,now){
 const groups=places.map(()=>({records:[],matched:0,reviewed:0,scanned:1,complete:false}));
 if(!places.some(p=>p.country==='Kazakhstan'))return groups;
 const rules=await read(nu.root+'robots.txt',65536,'robots');
 async function page(url,policy=rules,max=655360){
  if(!robotsAllowed(policy,url))throw Error('unavailable');
  const html=await read(url,max,'organizer');
  if(!html.includes('rel="canonical" href="'+url+'"')||/<meta\b[^>]*(?:noindex|nosnippet|none["'])/i.test(html))throw Error('unavailable');
  const page=text(html);
  if(url!==nu.faq&&/\b(?:applications?|competition|admissions?|registration) (?:are |is |have |has )?(?:now |been )?(?:closed|suspended|cancelled|canceled|postponed)\b|\bno longer accepting applications\b/i.test(page))throw Error('invalid-catalog');
  return {html,page};
 }
 const funding=await page(nu.funding,rules,1572864),row=schedule(funding,now);
 if(!row)return groups;
 const locationRules=await read(nu.school+'robots.txt',65536,'robots');
 const masters=await page(nu.school+'masters',locationRules);
 if(!masters.html.includes('href="/msc-cs"')||!masters.page.includes('Master of Science in Computer Science'))return groups;
 const campus=nu.school+'msc-cs',{page:course}=await page(campus,locationRules);
 const site=course.match(/Campus\s*:\s*([A-Za-z -]+), (Kazakhstan) Language\s*:\s*English Delivery mode\s*:\s*Full-time, on-campus Duration\s*:\s*2 years/);
 if(!site||site[1]!==row.clock||!course.includes('Master of Science in Computer Science')||
    !course.includes('School of Computing and Artificial Intelligence'))return groups;
 const local=places.map(p=>p.city===site[1]&&p.country===site[2]);
 if(!local.some(Boolean))return groups;
 const {page:notice}=await page(row.announcement);
 const posted=notice.match(/academic year is open! (\d{4}), ([A-Za-z]+) (\d{1,2}) We are excited to announce the opening of online applications for the (\d{4})-(\d{4}) academic year to Nazarbayev University Master's programs/);
 if(!posted||Number(posted[4])!==row.year||Number(posted[5])!==row.year+1||!notice.includes('Register on admissions.nu.edu.kz'))return groups;
 const opened=date(posted[1],posted[2],posted[3]);
 if(!opened||opened>now||!domestic(await page(nu.faq),await page(nu.international)))return groups;
 const record={...row,opened,campus,city:site[1],country:site[2],mode:'full-time on-campus',audience:'domestic masters',
  open:true,priorFundingExcluded:true,workYears:3,guarantee:100000};
 for(const [i,p] of places.entries()){
  if(!local[i])continue;
  const b=groups[i];b.matched=1;b.reviewed=1;
  if(nu.convert(record,b,p,now))b.records.push(record);
 }
 return groups;
}
