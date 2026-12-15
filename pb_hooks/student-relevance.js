// Conservative evidence gate. Search hits alone do not establish student participation.
function audience(content) {
  return /student|étudiant|etudiant|lycéen|lyceen|高校生|大学生|学生|schüler|schueler|studierend|estudant|alun[oa]|школьник|студент|оқушы/i.test(content);
}
function classify(title, description) {
  var content = (title + '\n' + description).normalize('NFKC').toLowerCase();
  var studentAudience = audience(content);
  var action = /apply|register|registration|participat|submit|enroll|inscri|candidat|postul|anmeld|bewerb|teilnehm|inscriç|candidatur|応募|申込|参加|регистра|подать|қатыс/.test(content);
  var workshop=/workshop|atelier|studio hours|ワークショップ|勉強会|oficina|taller|werkstatt/i.test(title);
  var beginner=/beginners? welcome|open to beginners|入門者歓迎|初心者歓迎|iniciantes|anfänger|debutant|débutant/i.test(content);
  var practical=/hands.on|build|project|practical|coding|programming|作成|実践|プログラミング|projeto|prático|programmier/i.test(content);
  if(workshop && practical && (studentAudience || beginner))return {category:'Workshops',evidence:'Published hands-on activity for students or explicitly welcomed beginners.'};
  if (!studentAudience || !action) return null;
  var categories = [
    ['Hackathons', /hackathon|ハッカソン|хакатон/],
    ['Scholarships', /scholarship|bourse d['’]étud|stipendium|bolsa de estud|奨学金|стипенди/],
    ['Internships', /internship|stage étudiant|stage de recherche|praktikum|estágio|インターン|стажиров/],
    ['Volunteering', /volunteer|bénévol|ehrenamt|voluntari|ボランティア|волонт/],
    ['Summer programs', /summer (school|program|camp)|école d['’]été|sommerschule|curso de verão|サマースクール/],
    ['Competitions', /competition|concours|wettbewerb|competição|コンテスト|олимпиад/],
    ['Research', /research (placement|intern|assistant|fellowship)|recherche participative|forschungspraktikum|iniciação científica/],
  ];
  // Title must identify the opportunity, not a passing reference in an unrelated event.
  for (var i=0;i<categories.length;i++) if(categories[i][1].test(title.toLowerCase())) return {category:categories[i][0],evidence:'Student audience and participation instructions in the published description.'};
  return null;
}
module.exports = {classify:classify,audience:audience};
