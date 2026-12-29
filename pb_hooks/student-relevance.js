// Conservative evidence gate. Search hits alone do not establish student participation.
function audience(content) {
  if(/학생|청소년|대학생|고등학생|중학생|طالب|طلاب|تلاميذ|विद्यार्थी|छात्र/i.test(content))return true;
  return /adolescen|teenager|undergraduate|high schooler|estudiante|preparatoria|universitari[oa]|collégien|student|étudiant|etudiant|lycéen|lyceen|高校生|大学生|学生|schüler|schueler|studierend|estudant|alun[oa]|школьник|студент|оқушы/i.test(content);
}
function classify(title, description) {
  var content = (title + '\n' + description).normalize('NFKC').toLowerCase();
  if (/\b(?:postponed|cancelled|canceled|sold out|at full capacity|registration (?:is )?closed|applications (?:are )?closed|waitlist only)\b/.test(content))return null;
  if (/\b(?:no students|students (?:are )?not (?:eligible|allowed)|professionals only|not open to students)\b/.test(content))return null;
  var studentAudience = audience(content);
  if(!studentAudience&&/\b(?:for|only for|exclusively for)\s+(?:senior |experienced |finance |business |tech )?(?:leaders|executives|professionals|founders|managers|directors)\b/.test(content))return null;
  if(studentAudience&&/신청|참가|모집|접수/.test(content)){
   if(/해커톤/.test(title))return {category:'Hackathons',evidence:'Published student audience and participation instructions.'};
   if(/워크숍|실습|코딩|프로그래밍/.test(title)&&/만들|제작|실습|개발|코딩|프로그래밍/.test(content))return {category:'Workshops',evidence:'Published practical activity and student participation instructions.'};
   if(/공모전|경진대회|경연대회/.test(title))return {category:'Competitions',evidence:'Published student competition participation instructions.'};
  }
  var action = /apply|register|registration|participat|submit|enroll|inscri|candidat|postul|anmeld|bewerb|teilnehm|inscriç|candidatur|応募|申込|参加|регистра|подать|қатыс/.test(content);
  if(/students?[^.!?]{0,100}\b(?:build|use|create|design|develop|compete)\b/i.test(description)) action=true;
  var workshop=/build with|coding club|vibe coding|workshop|atelier|studio hours|ワークショップ|勉強会|oficina|taller|werkstatt/i.test(title);
  if(!/exhibition|exposition|conference|conférence|talk|concert/i.test(title) && /hands.on (?:activity|session)|activité manuelle|atelier pratique/i.test(description))workshop=true;
  var beginner=/all (?:(?:skill|experience) )?levels (?:are )?welcome|beginners? (?:are )?welcome|beginner[- ]friendly|open to beginners|keine programmierkenntnisse|programmierkenntnisse brauchst du nicht|入門者歓迎|初心者歓迎|iniciantes|anfänger|debutant|débutant/i.test(content);
  var practical=/réaliser un objet|fabriquer|programmer|hands.on|build|project|practical|coding|programming|作成|実践|プログラミング|projeto|prático|programmier|prototyp|selbst bauen/i.test(content);
  // Some directories describe participation in a short summary without an
  // imperative "register". Require both an audience and the participant task.
  var studentAccess=/(?:open to|aimed at|designed for|for|join|where)\b[^.!?]{0,85}\b(?:students?|undergraduates?|high schoolers?)\b/.test(content);
  var teamTask=/\b(?:teams?|participants?|students?|builders?)\b[^.!?]{0,95}\b(?:build|develop|pitch|create|prototype|tackle|ship|design|compete|turn [^.!?]{1,40} into)\b/.test(content);
  if(studentAccess&&teamTask&&/\b(?:competition|contest)\b/i.test(title))return {category:'Competitions',evidence:'Student access and a team challenge described by the organizer.'};
  var challenge=/\b(?:hackathon|buildathon|hacks?)\b/i.test(title)||(/hacks?\b/i.test(title)&&/\bhackathon\b/.test(content));
  if(studentAccess&&teamTask&&(challenge||/\b(?:an?|weekend|day|hour)\s+(?:[\w-]+\s+){0,3}hackathon\s+(?:where|for|in which)\b/i.test(description)))return {category:'Hackathons',evidence:'Student access and a practical team challenge.'};
  if(studentAccess&&/\b(?:lab|bootcamp)\b/i.test(title)&&/hands.on (?:lab|bootcamp)/.test(content)&&/\b(?:build|develop|create)\b/.test(content))workshop=true;
  if(studentAudience&&action&&practical&&/\b(?:build day|hack day|hacksprint)\b/i.test(title))return {category:'Hackathons',evidence:'Published student access, practical building and participation instructions.'};
  var learnerActivity=/beginners? (?:learn|build|create)|no (?:coding|programming) experience (?:needed|required)/i.test(content);
  if(/clinic|mentorship|mentoring/i.test(title) && /(?:open to|spaces for|for)\s+[^.!?]{0,60}students/i.test(description) && /advice|feedback|coaching/i.test(description))return {category:'Workshops',evidence:'Published practical mentoring with explicit student access.'};
  if(workshop && practical && (studentAudience || beginner || learnerActivity))return {category:'Workshops',evidence:'Published hands-on activity for students or explicitly welcomed beginners.'};
  if(/hackathon|buildathon|\bhack\b/i.test(title) && practical && (beginner || learnerActivity))return {category:'Hackathons',evidence:'Published practical building challenge explicitly welcoming beginners or all skill levels.'};
  if (!studentAudience || !action) return null;
  var categories = [
    ['Hackathons', /hackathon|ハッカソン|хакатон/],
    ['Scholarships', /scholarship|becas?\b|奖学金|장학금|bourse d['’]étud|stipendium|bolsa de estud|奨学金|стипенди/],
    ['Internships', /internship|prácticas (?:profesionales|universitarias)|pasantía|实习|인턴십|stage étudiant|stage de recherche|praktikum|estágio|インターン|стажиров/],
    ['Volunteering', /volunteer|자원봉사|志愿者|bénévol|ehrenamt|voluntari|ボランティア|волонт/],
    ['Summer programs', /summer (school|program|camp|academy|institute)|escuela de verano|여름학교|夏令营|école d['’]été|sommerschule|curso de verão|サマースクール/],
    ['Competitions', /competition|contest|concurso|竞赛|concours|wettbewerb|competição|コンテスト|олимпиад/],
    ['Research', /research (placement|intern|assistant|fellowship|program|opportunity)|investigación estudiantil|recherche participative|forschungspraktikum|iniciação científica/],
  ];
  // Title must identify the opportunity, not a passing reference in an unrelated event.
  for (var i=0;i<categories.length;i++) if(categories[i][1].test(title.toLowerCase())) return {category:categories[i][0],evidence:'Student audience and participation instructions in the published description.'};
  return null;
}
module.exports = {classify:classify,audience:audience};
