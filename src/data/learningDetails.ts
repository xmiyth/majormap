// Editorial examples of university work, not promises about a particular syllabus.
export const learningDetails: Record<string, [string, string]> = {
  'programming fundamentals': ['Use variables, conditions, and functions to turn an idea into a working program.', 'Build a homework tracker that rejects invalid dates and shows the next task due.'],
  'data structures': ['Choose how information is organized so it can be found and updated efficiently.', 'Implement a library catalog with a list and a search tree; compare lookups as the catalog grows.'],
  algorithms: ['Design step-by-step solutions and reason about their correctness and running time.', 'Compare two route-finding methods on a campus map and explain when each is useful.'],
  'computer systems': ['Follow how instructions, memory, and operating systems cooperate to run software.', 'Trace a program from input to output and investigate why one version uses more memory.'],
  'ai and machine learning': ['Train models on examples and check whether their predictions hold up on unseen data.', 'Train a small classifier, keep a separate test set, and investigate its most common errors.'],
  'developmental psychology': ['Compare how learning, identity, and relationships change across stages of life.', 'Critique a developmental study, separating age effects from differences between generations.'],
  'cognitive science': ['Investigate attention, memory, language, and the processes behind decisions.', 'Design a memory task and explain how you would control distractions and practice effects.'],
  'social psychology': ['Examine how groups, social norms, and situations shape individual behavior.', 'Analyze a conformity study and propose an ethical way to test an alternative explanation.'],
  'research methods': ['Turn a question into a study with interpretable measures and appropriate safeguards.', 'Write a preregistered-style study plan: hypothesis, sample, measures, analysis, and limitations.'],
  'cell biology': ['Connect cell structures with transport, energy use, and communication.', 'Explain how a membrane transport disruption could affect a cell using a labeled pathway diagram.'],
  genetics: ['Use inheritance patterns and molecular evidence to explain variation.', 'Analyze a fictional pedigree, compare possible inheritance models, and state what remains uncertain.'],
  ecology: ['Study how organisms, resources, and environmental conditions interact.', 'Compare two sampling methods for a habitat and explain how each may bias your observations.'],
  'human anatomy': ['Relate the arrangement of body structures to their functions.', 'Build an annotated model of one body system and trace its connections to another.'],
  anatomy: ['Learn how body structures fit together and support function.', 'Label a body-system model and explain its relevance to a fictional patient-care scenario.'],
  pharmacology: ['Study drug actions, interactions, and the principles behind safe professional use.', 'In a supervised classroom simulation, identify information missing from a fictional medication record.'],
  'patient care': ['Practice assessment, communication, and documentation through supervised learning.', 'Use a simulation to document observations and deliver a concise handover to another student.'],
  'public health': ['Investigate population health, prevention, and unequal access to resources.', 'Design a school health-information campaign and define how you would evaluate its reach.'],
  accounting: ['Read how transactions flow through statements and reveal a business\'s position.', 'Prepare statements for a fictional shop and reconcile why cash and reported profit differ.'],
  investments: ['Compare returns, uncertainty, and the role of diversification.', 'Compare two hypothetical portfolios under several scenarios and explain their different exposures.'],
  'corporate finance': ['Evaluate how a company funds projects and uses capital.', 'Model two hypothetical projects, then show how changing costs affects the recommendation.'],
  'financial modeling': ['Translate a business question into a transparent model with testable assumptions.', 'Build a spreadsheet forecast with a base, downside, and upside case; document every assumption.'],
  typography: ['Use letterforms, spacing, and hierarchy to make information readable and expressive.', 'Set the same article in two typographic systems and justify the more readable version.'],
  'visual identity': ['Create a consistent visual language for a brand or organization.', 'Design an identity for a fictional community group and apply it to a poster, website, and sign.'],
  layout: ['Control reading order through alignment, scale, rhythm, and whitespace.', 'Lay out a four-page publication and test whether readers can find three key facts quickly.'],
  'digital design': ['Design screen-based experiences around interaction and visual clarity.', 'Prototype a two-screen booking flow and revise it after watching three people try it.'],
  calculus: ['Use rates of change and accumulation to describe changing quantities.', 'Model how a tank fills over time, calculate a rate, and check whether the result is physically plausible.'],
  physics: ['Explain motion, energy, and interactions using models and measurements.', 'Compare a predicted motion with measured data and quantify the discrepancy.'],
  materials: ['Relate a material\'s structure to strength, durability, and manufacturing constraints.', 'Choose a material for a lightweight component and defend the tradeoff between mass, cost, and performance.'],
  design: ['Translate a need into a prototype that can be tested against explicit criteria.', 'Develop two concepts for an everyday object, test one constraint, and document a revision.'],
  'systems engineering': ['Coordinate requirements and interfaces across interacting parts of a system.', 'Map a campus transport system, identify a bottleneck, and assess the consequences of changing it.'],
  management: ['Coordinate people and decisions around a shared organizational goal.', 'Resolve a fictional team conflict with a work plan, decision rules, and a way to track progress.'],
  marketing: ['Connect an audience\'s needs with positioning, channels, and evidence of demand.', 'Interview potential users of a fictional product and build a campaign brief from the findings.'],
  finance: ['Connect cash flows, time, and uncertainty to organizational decisions.', 'Create a simple cash budget for an event and test what happens if attendance falls.'],
  entrepreneurship: ['Test a business idea before committing substantial resources.', 'Create a low-cost prototype, collect feedback, and decide which assumption to test next.'],
  'business analytics': ['Turn operational data into decisions with measurable outcomes.', 'Analyze a fictional store\'s sales and explain whether a change reflects demand, price, or seasonality.'],
};

export function schoolSubjectAction(subject: string) {
  if (/math|calculus|statistic/i.test(subject)) return 'Practice explaining each step, then check the result with a graph or a second method.';
  if (/computer|program/i.test(subject)) return 'Build a small program and keep a log of the bugs you find and fix.';
  if (/biolog|chem/i.test(subject)) return 'Keep a careful lab notebook that separates observations from explanations.';
  if (/physic/i.test(subject)) return 'Draw a model before calculating, track units, and compare predictions with measurements.';
  if (/art|design/i.test(subject)) return 'Keep sketches and revisions in a portfolio so you can explain how an idea developed.';
  if (/english|liter|language|writing/i.test(subject)) return 'Write a short argument using two sources and revise it after feedback.';
  if (/history|social|government|geograph/i.test(subject)) return 'Compare two accounts of the same event and evaluate the evidence behind each.';
  if (/music|drama|theat/i.test(subject)) return 'Record a short performance and use a specific piece of feedback to improve the next version.';
  if (/business|econom/i.test(subject)) return 'Track the costs and decisions behind a small school event or fictional business.';
  return `Choose a recent ${subject.toLowerCase()} assignment, identify the skill it tests, and ask your teacher for one harder follow-up problem.`;
}
