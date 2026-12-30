// CLDR language selection and language vocabulary, never city-specific listings or URLs.
const vocabulary={
 cs:['univerzita','hackathon','soutěž','stipendium','stáž','dobrovolnictví','výzkum'],
 da:['universitet','hackathon','konkurrence','legat','praktik','frivilligt arbejde','forskning'],
 bn:['বিশ্ববিদ্যালয়','হ্যাকাথন','প্রতিযোগিতা','বৃত্তি','ইন্টার্নশিপ','স্বেচ্ছাসেবা','গবেষণা'],
 ur:['یونیورسٹی','ہیکاتھون','مقابلہ','وظیفہ','انٹرن شپ','رضاکارانہ خدمات','تحقیق'],
 ne:['विश्वविद्यालय','ह्याकाथन','प्रतियोगिता','छात्रवृत्ति','इन्टर्नशिप','स्वयंसेवा','अनुसन्धान'],
 ka:['უნივერსიტეტი','ჰაკათონი','კონკურსი','სტიპენდია','სტაჟირება','მოხალისეობა','კვლევა'],
 uz:['universitet','xakaton','tanlov','stipendiya','amaliyot','ko‘ngillilik','tadqiqot'],
 ky:['университет','хакатон','сынак','стипендия','тажрыйба','ыктыярчылык','изилдөө'],
 fil:['unibersidad','hackathon','paligsahan','iskolarship','internship','pagboboluntaryo','pananaliksik'],
 am:['ዩኒቨርሲቲ','ሃካቶን','ውድድር','ስኮላርሺፕ','ኢንተርንሺፕ','በጎ ፈቃድ','ምርምር'],
 kk:['университет','хакатон','байқау','шәкіртақы','тағылымдама','еріктілік','зерттеу'],
 sw:['chuo kikuu','hackathon','mashindano','ufadhili wa masomo','mafunzo kwa vitendo','kujitolea','utafiti'],
 nl:['universiteit','hackathon','wedstrijd','studiebeurs','stage','vrijwilligerswerk','onderzoek'],
 it:['università','hackathon','concorso','borsa di studio','tirocinio','volontariato','ricerca'],
 tr:['üniversite','hackathon','yarışma','burs','staj','gönüllülük','araştırma'],
 pl:['uniwersytet','hackathon','konkurs','stypendium','staż','wolontariat','badania'],
 id:['universitas','hackathon','kompetisi','beasiswa','magang','relawan','penelitian'],
 hi:['विश्वविद्यालय','हैकाथॉन','प्रतियोगिता','छात्रवृत्ति','इंटर्नशिप','स्वयंसेवा','अनुसंधान'],
 en:['university','hackathon','competition','scholarship','internship','volunteering','research'],
 ko:['대학교','해커톤','공모전','장학금','인턴십','봉사활동','연구'],
 ja:['大学','ハッカソン','コンテスト','奨学金','インターンシップ','ボランティア','研究'],
 de:['Universität','Hackathon','Wettbewerb','Stipendium','Praktikum','Freiwilligenarbeit','Forschung'],
 fr:['université','hackathon','concours','bourse','stage','bénévolat','recherche'],
 es:['universidad','hackathon','concurso','beca','prácticas','voluntariado','investigación'],
 pt:['universidade','hackathon','concurso','bolsa de estudos','estágio','voluntariado','pesquisa'],
 ru:['университет','хакатон','конкурс','стипендия','стажировка','волонтерство','исследование'],
 zh:['大学','黑客松','竞赛','奖学金','实习','志愿活动','研究'],
 ar:['جامعة','هاكاثون','مسابقة','منحة دراسية','تدريب','تطوع','بحث'],
};
export function locationPlan(place,code){
 if(!/^[A-Z]{2}$/.test(code))return null;
 let language='en';try{language=new Intl.Locale('und-'+code).maximize().language;}catch{}
 const native=!!vocabulary[language];if(!native)language='en';
 const words=vocabulary[language];let country=place.country;
 try{country=new Intl.DisplayNames([language],{type:'region'}).of(code)||country;}catch{}
 return {language,countryCode:code,countryCodeVerified:true,country,city:place.city||'',cityEnglish:place.city||'',university:words[0],terms:words.slice(1),method:native?'cldr-vocabulary':'english-vocabulary'};
}
