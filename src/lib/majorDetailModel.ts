import { learningDetails } from '../data/learningDetails';
import { Major } from '../types';
import { Answers, dimensions, profiles, rankMajors } from './matching';
import { verifiedOpportunities } from '../data/verifiedOpportunities';
import { opportunityAvailability } from './opportunities';

export type DetailPreferences = { strengths: string[]; academics: string[]; careers: string[] };
export const emptyDetailPreferences: DetailPreferences = { strengths: [], academics: [], careers: [] };
export function parseDetailPreferences(raw: string | null): DetailPreferences {
  if (!raw) return emptyDetailPreferences;
  const value = JSON.parse(raw);
  if (!value || !['strengths', 'academics', 'careers'].every(key => Array.isArray(value[key]) && value[key].every((x: unknown) => typeof x === 'string'))) throw new Error('Invalid preferences');
  return { strengths: value.strengths, academics: value.academics, careers: value.careers };
}
export const emphasisFor = (major: Major) => (profiles[major.id] ?? '').split(' ').filter(Boolean);
const normalize = (s: string) => s.trim().toLowerCase();
export function detailMatch(major: Major, answers: Answers | undefined, preferences: DetailPreferences, interests: string[] = []) {
  const assessment = answers && Object.keys(answers).length ? rankMajors(answers, [major])[0] : null;
  const overlap = (have: string[], want: string[]) => have.length ? Math.round(100 * have.filter(x => want.map(normalize).includes(normalize(x))).length / have.length) : null;
  const breakdown = [
    { label: 'Interests', weight: .5, score: assessment?.score != null ? Math.round(assessment.score) : null, explanation: assessment?.reasons[0] ?? 'Complete the interest assessment.' },
    { label: 'Strengths', weight: .2, score: overlap(preferences.strengths, major.skills), explanation: 'Share of your selected strengths used in this major.' },
    { label: 'Academic preferences', weight: .15, score: overlap(preferences.academics, emphasisFor(major)), explanation: 'Share of your preferred activities emphasized by this field.' },
    { label: 'Career goals', weight: .15, score: overlap(preferences.careers, major.careers), explanation: 'Share of your selected career goals listed for this major.' },
  ];
  const measured = breakdown.filter(row => row.score != null);
  const score = measured.length ? Math.round(measured.reduce((n, row) => n + row.score! * row.weight, 0) / measured.reduce((n, row) => n + row.weight, 0)) : null;
  return { score, breakdown, complete: measured.length === 4 && (assessment?.confidence ?? 0) >= 30, assessment, profileInterest: interests.some(x => [major.title, major.category].map(normalize).includes(normalize(x))) };
}

// Editorial activity guides. These are illustrative exercises, not university syllabi or measured ratings.
type ActivityGuide = { explanation: string; assignment: string; challenge: string; steps: string[]; check: string; obstacle: string; extracurricular: string };
export const activityGuides: Record<string, ActivityGuide> = {
  code: { explanation: 'Turn a problem into instructions, then test what happens at the edges.', assignment: 'Build a small program, document its inputs, and submit tests for incorrect or missing data.', challenge: 'Design a homework reminder', steps: ['List three tasks with due dates.', 'Write plain-language rules to choose the next task.', 'Test your rules with two tasks due at the same time.'], check: 'A useful rule handles ties and missing dates, not just the easiest example.', obstacle: 'Debugging can mean revisiting the same problem many times.', extracurricular: 'Join a coding club and maintain a small project with a classmate.' },
  quant: { explanation: 'Use mathematical models to describe patterns and test assumptions.', assignment: 'Compare two models using a small dataset, calculate errors, and explain where each fails.', challenge: 'Compare two pricing plans', steps: ['Plan A costs $10 plus $2 per visit; Plan B costs $25 plus $1 per visit.', 'Calculate each price at 5, 15, and 25 visits.', 'Find the break-even point and explain which plan suits a frequent visitor.'], check: 'The plans cost the same at 15 visits; explain why the cheaper option changes.', obstacle: 'Abstract models require careful assumptions and multi-step reasoning.', extracurricular: 'Join a math or data club and explain a public dataset in one chart.' },
  build: { explanation: 'Balance material, cost, safety, and performance through prototypes.', assignment: 'Create two prototypes under the same constraints, measure their performance, and justify a revision.', challenge: 'Build a paper bridge', steps: ['Use one sheet of paper to span two books.', 'Compare a flat sheet with a folded shape using identical small objects as weights.', 'Record which holds more and sketch an improved design.'], check: 'Keep the span and paper amount fixed so the comparison tests shape.', obstacle: 'A design that works on paper may fail when built or tested.', extracurricular: 'Join a robotics or maker club and document a build with measurements.' },
  nature: { explanation: 'Connect observations to the systems that shape living things and the environment.', assignment: 'Keep a field observation log, classify patterns, and explain alternative causes.', challenge: 'Map a small habitat', steps: ['Observe two nearby patches of plants without disturbing them.', 'Record light, moisture, and visible variety.', 'Suggest one explanation for a difference and one way to test it.'], check: 'An observation suggests a hypothesis; it does not prove its cause.', obstacle: 'Natural systems vary, so results may remain uncertain.', extracurricular: 'Help with a local conservation project and maintain a field notebook.' },
  lab: { explanation: 'Separate variables, measure carefully, and decide what evidence supports a claim.', assignment: 'Design a controlled investigation and write a report that includes uncertainty and limitations.', challenge: 'Test a paper helicopter', steps: ['Make two paper helicopters with different wing lengths.', 'Drop each from the same low height three times.', 'Compare flight times and name a source of measurement error.'], check: 'Change only wing length, repeat trials, and do not hide inconsistent results.', obstacle: 'Repeated trials and precise records take patience.', extracurricular: 'Join a supervised science club or science fair team.' },
  care: { explanation: 'Understand individual needs and communicate support responsibly.', assignment: 'Analyze a fictional case, identify missing information, and write a clear support plan.', challenge: 'Make instructions easier to follow', steps: ['Write instructions for a new student finding the school library.', 'Rewrite them for someone unfamiliar with the building.', 'Ask a friend to find one confusing step and revise it.'], check: 'Clear support checks understanding instead of assuming what someone needs.', obstacle: 'Supporting others involves emotional demands and professional boundaries.', extracurricular: 'Volunteer in an age-appropriate supervised community program.' },
  people: { explanation: 'Study behavior using evidence while accounting for context and individual differences.', assignment: 'Critique a study: identify its question, sample, measures, and alternative explanations.', challenge: 'Investigate a study habit', steps: ['Ask whether background music changes concentration.', 'Sketch a fair comparison with and without music.', 'Identify two confounding factors and explain how you would reduce them.'], check: 'Keep task difficulty and time comparable; preference alone is not proof.', obstacle: 'Human behavior rarely has a single simple explanation.', extracurricular: 'Join peer mentoring or a research club and practice ethical observation.' },
  enterprise: { explanation: 'Compare decisions using customer needs, costs, and tradeoffs.', assignment: 'Prepare a business case with a budget, audience, risks, and a way to test demand.', challenge: 'Plan a school pop-up', steps: ['Choose a useful item with a $3 unit cost and a $5 selling price.', 'Calculate how many sales cover a $20 setup cost.', 'Name a way to test demand before buying inventory.'], check: 'Ten sales cover setup costs; unsold stock and your time still matter.', obstacle: 'Good decisions often involve incomplete information and competing priorities.', extracurricular: 'Help manage a student event budget or run a small supervised fundraiser.' },
  society: { explanation: 'Examine institutions and competing perspectives using historical and contemporary evidence.', assignment: 'Compare two policy options and write a brief describing evidence, affected groups, and tradeoffs.', challenge: 'Rethink a school rule', steps: ['Choose a rule about shared spaces.', 'Describe how two different groups experience it.', 'Propose a change and one measure of whether it works.'], check: 'A credible proposal considers who benefits and who bears a cost.', obstacle: 'Sources may conflict and reasonable people may weigh tradeoffs differently.', extracurricular: 'Join debate, student government, or a local civic project.' },
  words: { explanation: 'Build interpretations and arguments through close reading and revision.', assignment: 'Compare two sources and write an argument that addresses a counterexample.', challenge: 'Edit a persuasive paragraph', steps: ['Write 100 words supporting a change to your school.', 'Underline the claim and evidence.', 'Cut 25 words and add the strongest counterargument.'], check: 'The shorter version should preserve evidence and answer the objection.', obstacle: 'Strong writing requires substantial reading, feedback, and revision.', extracurricular: 'Write for a school publication or join debate and revise work after feedback.' },
  visual: { explanation: 'Communicate ideas through form, composition, and iterative design.', assignment: 'Produce three concepts for one brief, test readability, and document your design decisions.', challenge: 'Redesign an event poster', steps: ['Choose an imaginary school event and its time and place.', 'Sketch two layouts using only two colors.', 'Ask someone to find the essential information in five seconds and revise.'], check: 'The strongest design makes the information clear, not just decorative.', obstacle: 'Critiques can be subjective; you need to explain and revise your choices.', extracurricular: 'Build a small portfolio or design materials for a student organization.' },
  perform: { explanation: 'Develop expression, timing, and audience awareness through practice and critique.', assignment: 'Prepare a short performance or presentation, record it, and explain revisions after feedback.', challenge: 'Tell a story in one minute', steps: ['Choose a moment with a beginning, change, and ending.', 'Record a one-minute version.', 'Watch it and revise one pause, gesture, or phrase.'], check: 'A listener should be able to describe what changed and why it mattered.', obstacle: 'Public feedback and repeated rehearsals require persistence.', extracurricular: 'Join a performance group, public-speaking club, or student production.' },
};
export const guideFor = (major: Major) => activityGuides[emphasisFor(major)[0]] ?? activityGuides.words;
export function majorProfile(major: Major) {
  const emphasis = emphasisFor(major);
  const definitions: [string, string[]][] = [['Math intensity', ['quant']], ['Creativity', ['visual', 'perform']], ['Analytical thinking', ['quant', 'code', 'lab']], ['Practical work', ['build', 'care']], ['Research', ['lab', 'nature', 'society']], ['Communication', ['words', 'people', 'perform']]];
  return definitions.map(([label, keys]) => {
    const position = Math.min(...keys.map(key => emphasis.indexOf(key)).filter(i => i >= 0));
    const level = position === 0 ? 3 : position <= 2 ? 2 : position === 3 ? 1 : 0;
    return { label, level, description: ['Supporting', 'Some', 'Strong', 'Core'][level] };
  });
}
const topicRules: [RegExp, string, string][] = [
  [/program|coding|algorithm|data structure/i, 'Write precise instructions and compare approaches for correctness and efficiency.', 'Implement two solutions to one problem and compare their behavior on edge cases.'],
  [/statistic|data|econometric/i, 'Use data to distinguish a pattern from noise and communicate uncertainty.', 'Analyze a small dataset, plot a result, and explain one limitation of your conclusion.'],
  [/research|method|experiment/i, 'Turn an answerable question into a method that can produce useful evidence.', 'Write a study proposal defining variables, comparison groups, and ethical safeguards.'],
  [/design|drawing|animation|art|studio/i, 'Develop ideas through visual studies, prototypes, and critique.', 'Respond to a brief with three concepts and document the revisions that improved the final one.'],
  [/calculus|math|algebra|quant|physics|mechanic/i, 'Model relationships and explain each step of a quantitative argument.', 'Solve a modeling problem, check its units, and test how changing an assumption affects the answer.'],
  [/finance|account|economic|market|business|management/i, 'Explain decisions through incentives, resources, and measurable tradeoffs.', 'Compare two decisions in a case study using a budget or model and defend your recommendation.'],
  [/biolog|cell|genetic|chem|anatom|ecolog/i, 'Connect processes at different scales and interpret experimental evidence.', 'Explain a mechanism with a labeled diagram, then interpret data that could support or challenge it.'],
  [/psych|social|cogniti|development|behavior/i, 'Compare explanations of behavior and how they are tested.', 'Critique a published study, including its sample, evidence, and alternative explanations.'],
  [/history|politic|law|policy|ethic|culture/i, 'Evaluate competing accounts and the consequences of institutional choices.', 'Write a source-based brief contrasting two perspectives and their strongest evidence.'],
  [/writing|liter|communicat|language|journal/i, 'Analyze how language shapes meaning and adapt writing to an audience.', 'Draft a source-based article or essay, then revise it after peer feedback.'],
  [/system|network|security|computer/i, 'Understand interacting components, constraints, and failure modes.', 'Diagram a system and test how it responds when one component fails.'],
];
export function learningTopics(major: Major) {
  return major.courses.map(title => { const rule = topicRules.find(([pattern]) => pattern.test(title)); const guide = guideFor(major); const specific = learningDetails[title.toLowerCase()]; return { title, explanation: specific?.[0] ?? rule?.[1] ?? guide.explanation, assignment: specific?.[1] ?? `For ${title.toLowerCase()}: ${rule?.[2] ?? guide.assignment}` }; });
}
export function relatedDifference(from: Major, to: Major) {
  const distinctive = to.courses.filter(course => !from.courses.includes(course)).slice(0, 2);
  return distinctive.length ? `Focus shifts toward ${distinctive.join(' and ').toLowerCase()}.` : to.subtitle;
}
export const dimensionLabel = (id: string) => dimensions.find(d => d[0] === id)?.[1] ?? id;
export function opportunityTopics(major: Major) {
  const keys = emphasisFor(major);
  const topics = new Set([major.title, ...keys.flatMap(key => ({ code: ['Computer Science'], quant: ['Engineering'], build: ['Engineering'], nature: ['Biology', 'Environmental Science'], lab: ['Biology'], care: ['Medicine'], people: ['Social Sciences'], enterprise: ['Business'], society: ['Social Sciences'], visual: ['Design'], perform: ['Design'], words: ['Social Sciences'] }[key] ?? []))]);
  return [...topics];
}
export function relevantOpportunities(major: Major) {
  const topics = opportunityTopics(major);
  return verifiedOpportunities.filter(item => opportunityAvailability(item) !== 'Closed' && item.majors.some(topic => topics.includes(topic))).slice(0, 3);
}
export function opportunityTopicFor(major: Major, item?: { majors: string[] }) {
  const topics = opportunityTopics(major);
  return topics.find(topic => item ? item.majors.includes(topic) : verifiedOpportunities.some(opportunity => opportunity.majors.includes(topic))) ?? 'All topics';
}
