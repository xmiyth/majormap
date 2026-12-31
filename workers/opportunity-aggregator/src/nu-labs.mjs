import {robotsAllowed} from './policy.mjs';
import labs from '../../../pb_hooks/nu-labs.js';

const feed='https://ssh.nu.edu.kz/sitemap-feed-290420327881.xml';
const stopped=/\b(?:closed|sold out|full capacity|waitlist|cancelled|canceled|postponed|deadline|online only|virtual only|no longer|registration ends|by invitation)\b/i;
const plain=html=>html.replace(/<[^>]*>/g,' ').replace(/&nbsp;|\u00a0/g,' ').replace(/\s+/g,' ').trim();
function period(y,a,b){
 const start=Date.UTC(+y,0,+a),end=Date.UTC(+y,0,+b);
 if(a>=1&&b<=31)return {start,end,onsite:true,open:true,minGrade:9};
}
function chemistry(url,html){
 const s=plain(html),m=s.match(/NU Winter Chemistry School (20\d\d): Applications Open for Grades 9–11 The Department of Chemistry at Nazarbayev University invites high-school students in grades 9–11 to the Winter Chemistry School, held on January (\d{1,2})–(\d{1,2}), \1\./);
 if(!m||stopped.test(s)||!s.includes('20 selected students will carry out experiments in a university laboratory')||
    !s.includes('Who can apply: students in grades 9–11 Places: 20 Time: experiments start at 10 am and last 1 to 3 hours')||
    !/Location: Nazarbayev University, Room 7\.307 First day: meet at 10 am at the entrance of Block 7 How to apply: send your CV to [a-z.]+@nu\.edu\.kz\b/i.test(s))return;
 return {...period(...m.slice(1)),kind:'chemistry',url,application:'cv',maxGrade:11,places:20};
}
function academy(html,city){
 const text=plain(html),d=text.match(/Dates: (\d{1,2})–(\d{1,2}) January (20\d\d)/);
 const fees=text.match(/Fee ([\d,]+) ₸ standard ([\d,]+) ₸ for applications of 5 or more ([\d,]+) ₸ for children of employees of NU and its subsidiaries/);
 const form=html.match(/<form\b[^>]*method='POST'[^>]*>([\s\S]*?)<\/form>/i)?.[1];
 if(!d||!fees||!form||stopped.test(text)||!text.startsWith('NU Winter Camp '+d[3]+' ')||
    !text.includes('NU campus 53 Kabanbay Batyr Ave, '+city+' Fee')||!text.includes('campus in '+city+' every day')||
    !text.includes('School students aged 14–18 in grades 9–12.')||!text.includes('Lectures and practice are in English. Recommended level: B1')||
    !text.includes('Six days of classes and hands-on work in NU laboratories')||!text.includes('Meals are included, accommodation is not.')||
    !text.includes('Accommodation and travel to campus are not included.')||!text.includes('Kaspi or Halyk Bank')||
    !text.includes('NU Winter Camp '+d[3]+' —')||!text.includes('program manager will message you on WhatsApp after you apply')||
    !text.includes('Nazarbayev University Research Administration')||!html.includes('data-nwc-go="apply">Apply</a>')||
    !/<button\b[^>]*type="submit"[^>]*>[\s\S]*?Apply\s*<\/span>/i.test(form)||/<(?:button|input|select|option)\b[^>]*\bdisabled\b/i.test(form)||
    !plain(form).includes("Participant's age: 14 15 16 17 18")||
    (form.match(/<input type="radio" name="[^"]+Select a programme" value="(?!Group application")[A-Za-z ]+"/g)||[]).length!==5||
    !form.includes('Group application"'))return;
 const [price,group,employee]=fees.slice(1).map(x=>Number(x.replaceAll(',','')));
 return {...period(d[3],d[1],d[2]),kind:'camp',url:labs.camp,application:'form',maxGrade:12,minAge:14,maxAge:18,price,group,employee};
}
export async function schoolLabs(places,read,now){
 const rules=new Map();
 async function page(url,xml=false){
  const root=new URL(url).origin;
  if(!rules.has(root))rules.set(root,await read(root+'/robots.txt',65536,'robots'));
  if(!robotsAllowed(rules.get(root),url))throw Error('unavailable');
  const html=await read(url,393216,xml?'rss':'organizer');
  if(/<meta\b[^>]*(?:noindex|nosnippet|none["'])/i.test(html))throw Error('unavailable');
  return html.replace(/<!--noindex-->[\s\S]*?<!--\/noindex-->|<!--[\s\S]*?-->|<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/\s+/g,' ');
 }
 const department=plain(await page(labs.department));
 const address=department.match(/Department of Chemistry, Nazarbayev University 53 Kabanbai batyr ave\. ([A-Za-z -]+), Kazakhstan \d{6}/);
 if(!address)throw Error('invalid-catalog');
 const groups=places.map(()=>({city:address[1],country:'Kazakhstan',checked:now,matched:0,reviewed:0,scanned:0,records:[],complete:true}));
 const i=places.findIndex(p=>p.country==='Kazakhstan'&&p.city.toLowerCase()===address[1].toLowerCase());
 if(i<0)return groups;
 const b=groups[i],index=await page(feed,true);
 if(!index.includes('<urlset'))throw Error('invalid-catalog');
 const articles=[...index.matchAll(/<loc>https?:\/\/ssh\.nu\.edu\.kz(\/tpost\/[a-z0-9-]+)<\/loc>/g)]
  .map(m=>'https://ssh.nu.edu.kz'+m[1]).filter(url=>labs.notice.test(url));
 if(articles.length>4)throw Error('invalid-catalog');
 for(const url of [...new Set([...articles,labs.camp])]){
  const html=await page(url);
  b.matched++;b.reviewed++;
  const r=url===labs.camp?academy(html,b.city):chemistry(url,html);
  if(labs.convert(r,b,places[i],now))b.records.push(r);
 }
 for(const g of groups)g.scanned=b.reviewed;
 return groups;
}
