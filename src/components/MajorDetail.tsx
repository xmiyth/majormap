import { CareerDetailContent } from './CareerDetailContent';
import { BackButton } from './BackButton';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Linking, Modal, ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { MatchRing } from './MatchRing';
import { MotionReveal } from './MotionReveal';
import { MotionPressable } from './MotionPressable';
import { Text, TextInput } from './Typography';
import { majors } from '../data/majors';
import { resolveAPCourses } from '../data/apCourses';
import { Major } from '../types';
import { useTheme } from '../lib/theme';
import { useReducedMotion } from '../lib/useReducedMotion';
import { Answers } from '../lib/matching';
import { challengeForMajor } from '../data/majorChallenges';
import { ChallengeAttempt } from '../lib/useChallengeAttempts';
import { MajorEvidenceSummary } from './MajorEvidenceSummary';
import { APCourseSheet, APCourseSheetHandle } from './APCourseSheet';
import { MajorMatchSection } from './MajorMatchSection';
import { schoolSubjectAction } from '../data/learningDetails';
import { specializationFocus } from '../data/specializationFocus';
import { careerDetail, verifiedCareers } from '../data/careerDetails';
import { activityGuides, dimensionLabel, emphasisFor, guideFor, learningTopics, majorProfile, opportunityTopicFor, relatedDifference, relevantOpportunities } from '../lib/majorDetailModel';
import { Opportunity } from '../lib/opportunities';

type CommunityMember = { name: string; username: string; interests?: string[] };
type Props = { hasAssessment: boolean; reviewed: boolean; error: string; onReviewed: () => Promise<void>; selected: Major | null; setSelected: (major: Major) => void; onClose: () => void; savedIds: string[]; onToggleSave: (major: Major) => void; isSignedIn: boolean; communityMembers: CommunityMember[]; attempts: ChallengeAttempt[]; matchScore?: number | null; onTryMajor: (major: Major) => void; answers?: Answers; profileInterests?: string[]; owner?: string; onAssessment?: () => void; onOpportunities?: (topic: string) => void };
type Detail = { kind: 'career'; title: string } | { kind: 'specialization'; title: string } | { kind: 'opportunity'; item: Opportunity } | { kind: 'challenge' };
const sections = ['Overview', 'Try It', 'AP Courses', 'Careers', 'Your Match', 'Major Profile', 'Right for You', 'Learning', 'Specializations', 'Preparation', 'Opportunities', 'Related'];

export function MajorDetail(props: Props) {
  const { selected, savedIds, setSelected, onClose, isSignedIn, onToggleSave } = props;
  const { isDark } = useTheme();
  const reduced = useReducedMotion();
  const scroll = useRef<ScrollView>(null);
  const offsets = useRef<Record<string, number>>({});
  const nav = useRef<ScrollView>(null);
  const navOffsets = useRef<Record<string, number>>({});
  const [heroVisible, setHeroVisible] = useState(true);
  const [heroMatch, setHeroMatch] = useState<{ id: string; score: number | null; complete: boolean }>({ id: '', score: null, complete: false });
  const updateHeroMatch = useCallback((id: string, score: number | null, complete: boolean) => setHeroMatch(previous => previous.id === id && previous.score === score && previous.complete === complete ? previous : { id, score, complete }), []);
  const [active, setActive] = useState('Overview');
  const [apCourse, setAPCourse] = useState<string | null>(null);
  const apSheet = useRef<APCourseSheetHandle>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [reflection, setReflection] = useState('');
  const [challengeDone, setChallengeDone] = useState(false);
  const [linkError, setLinkError] = useState('');
  const closeAP = useCallback(() => setAPCourse(null), []);
  useEffect(() => { setAPCourse(null); setDetail(null); setActive('Overview'); setHeroVisible(true); setReflection(''); setChallengeDone(false); scroll.current?.scrollTo({ y: 0, animated: false }); }, [selected?.id]);
  useEffect(() => { nav.current?.scrollTo({ x: Math.max(0, (navOffsets.current[active] ?? 0) - 16), animated: !reduced }); }, [active, reduced]);
  const ink = { color: isDark ? '#F2F5FC' : '#24324B' };
  const muted = { color: isDark ? '#A5B1C7' : '#68758B' };
  const accent = { color: isDark ? '#B5BFFF' : '#4056C6' };
  const background = { backgroundColor: isDark ? '#0C1423' : '#FFFFFF' };
  const line = { borderColor: isDark ? '#2B374D' : '#E6EAF1' };
  const jump = (name: string) => { setActive(name); scroll.current?.scrollTo({ y: Math.max(0, (offsets.current[name] ?? 0) - 58), animated: !reduced }); };
  const selectMajor = (major: Major) => { offsets.current = {}; setSelected(major); };
  const toggleSave = () => { if (!selected) return; if (!isSignedIn) { Alert.alert('Sign up required', 'You have to sign up to save majors.'); return; } onToggleSave(selected); };
  const openLink = async (url: string) => { setLinkError(''); try { await Linking.openURL(url); } catch { setLinkError('Could not open this link. Please try again.'); } };
  function action(label: string, onPress: () => void, primary = false) { return <MotionPressable accessibilityRole="button" onPress={onPress} style={[s.action, primary && s.primary]}><Text style={[s.actionText, primary ? { color: '#FFFFFF' } : accent]}>{label}</Text></MotionPressable>; }
  function section(name: string, title: string, children: React.ReactNode) { return <View key={name} onLayout={event => { offsets.current[name] = event.nativeEvent.layout.y; }} style={[s.section, line]}><Text accessibilityRole="header" style={[s.heading, ink]}>{title}</Text>{children}</View>; }
  function body(text: string) { return <Text style={[s.body, muted]}>{text}</Text>; }
  function row(title: string, description: string, onPress: () => void, label = title) { return <MotionPressable key={title} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[s.linkRow, line]}><View style={s.rowCopy}><Text style={[s.rowTitle, ink]}>{title}</Text>{!!description && <Text style={[s.small, muted]}>{description}</Text>}</View><Feather name="chevron-right" size={17} color={isDark ? '#A5B1C7' : '#7D8AA0'} /></MotionPressable>; }
  const guide = selected ? guideFor(selected) : null;
  const featuredCareer = selected?.careers.find(title => verifiedCareers[title]);
  const featuredStats = featuredCareer ? verifiedCareers[featuredCareer] : null;
  const existingChallenge = selected ? challengeForMajor(selected.id) : undefined;
  const hidden = !!apCourse || !!detail;
  const career = selected && detail?.kind === 'career' ? careerDetail(detail.title, selected) : null;
  const specialization = selected && detail?.kind === 'specialization' ? majors.find(m => m.title.toLowerCase() === detail.title.toLowerCase()) : null;
  const availableSections = sections.filter(name => name !== 'Specializations' || !!selected?.specializations?.length).filter(name => name !== 'Related' || !!selected?.related.length);
  return <Modal visible={!!selected} animationType={reduced ? 'none' : 'slide'} onRequestClose={() => apCourse ? apSheet.current?.close() : detail ? setDetail(null) : onClose()}>
    <View style={[s.page, background]}>
      {selected && guide && <View style={[s.toolbar, background, line]} accessibilityElementsHidden={hidden} importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}><BackButton label="All majors" onPress={onClose} /><MotionPressable accessibilityRole="button" accessibilityLabel={`${savedIds.includes(selected.id) ? 'Unsave' : 'Save'} ${selected.title}`} accessibilityState={{ selected: savedIds.includes(selected.id) }} onPress={toggleSave} style={[s.bookmark, line]}><Feather name={savedIds.includes(selected.id) ? 'check' : 'bookmark'} size={16} color={isDark ? '#B5BFFF' : '#4056C6'} /><Text style={[s.actionText, accent]}>{savedIds.includes(selected.id) ? 'Saved' : 'Save'}</Text></MotionPressable></View>}
      {selected && guide && <ScrollView style={{ flex: 1, minHeight: 0 }} ref={scroll} stickyHeaderIndices={[1]} scrollEnabled={!hidden} accessibilityElementsHidden={hidden} importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'} contentContainerStyle={s.content} scrollEventThrottle={80} onScroll={event => { setHeroVisible(event.nativeEvent.contentOffset.y < 520); const y = event.nativeEvent.contentOffset.y + 90; const current = availableSections.filter(name => offsets.current[name] !== undefined && offsets.current[name] <= y).pop(); if (current) setActive(current); }}>
        <View style={s.header}>
          <MotionReveal key={selected.id}><Text style={[s.category, accent]}>{selected.category}</Text>
          <Text accessibilityRole="header" style={[s.title, ink]}>{selected.title}</Text>
          <Text style={[s.subtitle, muted]}>{selected.subtitle}</Text>
          <View style={s.heroSummary}>
            <MotionPressable accessibilityRole="button" accessibilityLabel="View your match breakdown" onPress={() => jump('Your Match')}><MatchRing score={heroMatch.id === selected.id ? heroMatch.score : null} complete={heroMatch.id === selected.id && heroMatch.complete} active={heroVisible && !hidden} /></MotionPressable>
            <View style={[s.heroFacts, line]}>
              {featuredStats && featuredCareer ? <MotionPressable accessibilityRole="button" accessibilityLabel={`View salary for ${featuredCareer}`} onPress={() => { setLinkError(''); setDetail({ kind: 'career', title: featuredCareer }); }} style={{ gap: 4 }}>
                <Text style={[s.small, muted]}>Annual salary / US median</Text>
                <Text style={[s.heroFact, ink]}>{featuredStats.pay}</Text>
                <Text style={[s.small, accent]}>{featuredCareer}</Text>
              </MotionPressable> : <View style={{ gap: 4 }}><Text style={[s.small, muted]}>Annual salary</Text><Text style={[s.heroOutlook, ink]}>Not available</Text></View>}
              <View style={{ marginTop: 10, gap: 4 }}>
                <Text style={[s.small, muted]}>Degree / duration</Text>
                <Text style={[s.heroOutlook, ink]}>{selected.id === 'pre-medicine' ? 'Pre-med track' : ['pharmacy', 'architecture'].includes(selected.id) ? 'Varies by program' : "Bachelor's"}</Text>
                <Text style={[s.small, muted]}>{['pharmacy', 'architecture'].includes(selected.id) ? 'Length varies by program' : 'Typically 3–4 years'}</Text>
              </View>
              <View style={{ marginTop: 10, gap: 4 }}><Text style={[s.small, muted]}>Difficulty</Text><Text style={[s.heroOutlook, ink]}>{selected.difficulty}</Text></View>
            </View>
          </View>
          </MotionReveal>
        </View>
        <View style={[s.sticky, background, line]}><ScrollView ref={nav} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.navContent}>{availableSections.map(name => <MotionPressable key={name} onLayout={event => { navOffsets.current[name] = event.nativeEvent.layout.x; }} accessibilityRole="button" accessibilityLabel={`Jump to ${name}`} accessibilityState={{ selected: active === name }} onPress={() => jump(name)} style={[s.navItem, active === name && s.navActive]}><Text style={[s.navLabel, active === name ? accent : muted]}>{name}</Text></MotionPressable>)}</ScrollView></View>
        {section('Overview', 'Overview', <>{body(selected.description)}{action('Explore pay & outlook by career', () => jump('Careers'))}</>)}
        {section('Try It', 'Try this major', <><Text style={[s.subheading, ink]}>{selected.id === 'cs' ? 'Guide the robot' : existingChallenge?.title ?? guide.challenge}</Text>{body(selected.id === 'cs' ? 'Use direction buttons to guide a robot to a star. Short examples show you how.' : existingChallenge?.scenario ?? guide.steps[0])}<View style={s.spread}><Text style={[s.small, muted]}>{existingChallenge ? `${existingChallenge.minutes} minutes` : 'Self-paced'} / Beginner friendly</Text>{action('Start activity', () => existingChallenge ? props.onTryMajor(selected) : setDetail({ kind: 'challenge' }), true)}</View>{props.attempts.some(a => a.majorId === selected.id) && <MajorEvidenceSummary attempts={props.attempts.filter(a => a.majorId === selected.id)} />}</>)}
        {section('AP Courses', 'AP courses to consider', <><Text style={[s.small, muted]}>Build your foundation.</Text><View style={s.apRecommendations}>{selected.apCourses.map(label => { const courses = resolveAPCourses(label); return <MotionPressable key={label} accessibilityRole="button" accessibilityLabel={`View ${label} details`} onPress={() => setAPCourse(label)} style={[s.apRecommendation, line, { backgroundColor: isDark ? '#15223A' : '#F0F3FF', borderLeftColor: isDark ? '#A9B2FF' : '#4056C6' }]}><View style={s.spread}><Text style={[s.apTitle, ink]}>{label}</Text><Feather name="arrow-up-right" size={17} color={isDark ? '#B5BFFF' : '#4056C6'} /></View><Text style={[s.small, muted]}>{courses[0]?.summary}</Text><Text style={[s.caption, accent]}>{courses.length > 1 ? 'Compare course options' : 'Explore course'}</Text></MotionPressable>; })}</View></>)}
        {section('Careers', 'Career outcomes', <>{selected.careers.map(title => row(title, '', () => { setLinkError(''); setDetail({ kind: 'career', title }); }, `View career: ${title}`))}</>)}
        {section('Your Match', 'Your Match', <MajorMatchSection onMatchChange={updateHeroMatch} key={props.owner ?? 'guest'} major={selected} answers={props.answers} owner={props.owner} interests={props.profileInterests} onAssessment={props.onAssessment} />)}
        {section('Major Profile', 'Major Profile', <><View style={s.profileGrid}>{majorProfile(selected).map(metric => <View key={metric.label} style={s.profileMetric}><View style={s.spread}><Text style={[s.small, ink]}>{metric.label}</Text><Text style={[s.caption, muted]}>{metric.description}</Text></View><View accessibilityLabel={`${metric.label}: ${metric.description}`} style={s.segments}>{[0, 1, 2, 3].map(index => <View key={index} style={[s.segment, { backgroundColor: index <= metric.level ? (isDark ? '#8D9AE4' : '#6A7ED2') : isDark ? '#29354D' : '#E9EDF5' }]} />)}</View></View>)}</View><Text style={[s.caption, muted]}>MajorMap estimates. Programs vary.</Text></>)}
        {section('Right for You', 'Is this major right for you?', <View style={s.columns}><View style={s.column}><Text style={[s.subheading, ink]}>You may enjoy</Text>{emphasisFor(selected).slice(0, 3).map(id => <Text key={id} style={[s.listText, muted]}>{dimensionLabel(id)}</Text>)}<Text style={[s.subheading, ink]}>Useful strengths</Text>{body(selected.skills.join(', '))}</View><View style={s.column}><Text style={[s.subheading, ink]}>Be ready for</Text>{body(guide.obstacle)}{emphasisFor(selected).slice(1, 2).map(id => <Text key={id} style={[s.body, muted]}>{activityGuides[id]?.obstacle}</Text>)}</View></View>)}
        {section('Learning', "What you'll learn", <><Text style={[s.caption, muted]}>Illustrative university work; exact syllabi vary.</Text>{learningTopics(selected).map(topic => <LearningRow key={`${selected.id}:${topic.title}`} title={topic.title} explanation={topic.explanation} assignment={topic.assignment} />)}</>)}
        {!!selected.specializations?.length && section('Specializations', 'Specializations', <>{selected.specializations.map(title => { const linked = majors.find(m => m.title.toLowerCase() === title.toLowerCase()); return row(title, linked ? linked.subtitle : specializationFocus[title] ?? `Explore this focus within ${selected.title}.`, () => setDetail({ kind: 'specialization', title }), `Explore specialization: ${title}`); })}</>)}
        {section('Preparation', 'Your high school action plan', <><View style={s.prepStep}><Text style={[s.prepNumber, accent]}>01</Text><View style={s.rowCopy}><Text style={[s.subheading, ink]}>Strengthen your foundation</Text>{selected.highSchoolSubjects.map(subject => <View key={subject} style={{ marginTop: 10 }}><Text style={[s.rowTitle, ink]}>{subject}</Text>{body(schoolSubjectAction(subject))}</View>)}</View></View><View style={[s.prepStep, line]}><Text style={[s.prepNumber, accent]}>02</Text><View style={s.rowCopy}><Text style={[s.subheading, ink]}>Get experience outside class</Text>{body(guide.extracurricular)}</View></View><View style={[s.prepStep, line]}><Text style={[s.prepNumber, accent]}>03</Text><View style={s.rowCopy}><Text style={[s.subheading, ink]}>{guide.challenge}</Text>{body(guide.steps.join(' '))}<Text style={[s.caption, accent]}>Look for this: {guide.check}</Text>{action('Try the project', () => existingChallenge ? props.onTryMajor(selected) : setDetail({ kind: 'challenge' }))}</View></View></>)}
        {section('Opportunities', 'Relevant opportunities', <><Text style={[s.caption, muted]}>Explore verified sources and check current eligibility.</Text>{relevantOpportunities(selected).map(item => row(item.title, `${item.category} / ${item.scope === 'global' ? 'Global' : item.country}`, () => setDetail({ kind: 'opportunity', item }), `View opportunity: ${item.title}`))}{props.onOpportunities && action('Browse Opportunities', () => props.onOpportunities!(opportunityTopicFor(selected)))}</>)}
        {!!selected.related.length && section('Related', 'Related majors', <>{selected.related.map(id => majors.find(m => m.id === id)).filter((m): m is Major => !!m).map(major => row(major.title, relatedDifference(selected, major), () => selectMajor(major), `Explore ${major.title}`))}</>)}
        {props.isSignedIn && props.hasAssessment && <MotionPressable accessibilityRole="button" disabled={props.reviewed} onPress={() => void props.onReviewed()} style={s.action}><Text style={[s.actionText, accent]}>{props.reviewed ? 'Reviewed' : 'Mark as reviewed'}</Text></MotionPressable>}
        {!!props.error && <Text accessibilityRole="alert" style={s.error}>{props.error}</Text>}
      </ScrollView>}
      {selected && apCourse && <APCourseSheet key={`${selected.id}:${apCourse}`} ref={apSheet} label={apCourse} onClose={closeAP} />}
      {selected && detail && <Modal transparent={detail.kind !== 'career'} animationType={reduced ? 'none' : detail.kind === 'career' ? 'slide' : 'fade'} onRequestClose={() => setDetail(null)}><View style={detail.kind === 'career' ? [s.page, background] : s.scrim}><View accessibilityViewIsModal style={[s.sheet, background, detail.kind === 'career' && s.careerPage]}><View style={[s.sheetToolbar, line]}><BackButton label="Close details" onPress={() => setDetail(null)} /><Text style={[s.category, accent]}>{detail.kind === 'career' ? 'CAREER' : detail.kind === 'specialization' ? 'SPECIALIZATION' : detail.kind === 'challenge' ? 'TRY THIS MAJOR' : 'OPPORTUNITY'}</Text></View><ScrollView contentContainerStyle={s.sheetContent}>
        {career && <CareerDetailContent career={career} onSource={() => void openLink(career.source)} />}
        {detail.kind === 'specialization' && <><Text accessibilityRole="header" style={[s.sheetTitle, ink]}>{detail.title}</Text>{specialization ? <>{body(specialization.description)}<Text style={[s.subheading, ink]}>Focus</Text>{body(relatedDifference(selected, specialization))}<Text style={[s.subheading, ink]}>Study topics</Text>{body(specialization.courses.join(', '))}<Text style={[s.subheading, ink]}>Career directions</Text>{body(specialization.careers.join(', '))}{action(`Open ${specialization.title}`, () => { setDetail(null); selectMajor(specialization); }, true)}</> : <>{body(specializationFocus[detail.title] ?? `${detail.title} is a focus within ${selected.title}.`)}<Text style={[s.subheading, ink]}>Explore this pathway</Text>{body(`Look for ${detail.title.toLowerCase()} electives, a supervised project in this area, and how the program connects it to ${selected.courses.slice(0, 2).join(' and ')}.`)}</>}</>}
        {detail.kind === 'opportunity' && <><Text accessibilityRole="header" style={[s.sheetTitle, ink]}>{detail.item.title}</Text>{body(detail.item.description)}<Text style={[s.subheading, ink]}>Who it is for</Text>{body(detail.item.eligibility)}<Text style={[s.subheading, ink]}>Format</Text>{body(detail.item.mode === 'online' ? 'Online' : `${detail.item.city}, ${detail.item.country}`)}{body(detail.item.costDetails)}{props.onOpportunities && action('Open in Opportunities', () => { const topic = opportunityTopicFor(selected, detail.item); setDetail(null); props.onOpportunities!(topic); }, true)}</>}
        {detail.kind === 'challenge' && guide && <><Text accessibilityRole="header" style={[s.sheetTitle, ink]}>{guide.challenge}</Text>{guide.steps.map((step, index) => <Text key={step} style={[s.body, muted]}>{index + 1}. {step}</Text>)}<Text style={[s.subheading, ink]}>Your response</Text><TextInput accessibilityLabel="Activity response" multiline value={reflection} onChangeText={setReflection} placeholder="Describe what you tried and what you noticed." placeholderTextColor={isDark ? '#A5B1C7' : '#68758B'} style={[s.response, ink, line]} />{action('Check my approach', () => setChallengeDone(true), true)}{challengeDone && <><Text style={[s.subheading, ink]}>Compare your approach</Text>{body(guide.check)}{body('Would you enjoy doing more work like this? This practice response stays in this open page.')}</>}</>}
        {!!linkError && <Text accessibilityRole="alert" style={s.error}>{linkError}</Text>}
      </ScrollView></View></View></Modal>}
    </View>
  </Modal>;
}
function LearningRow({ title, explanation, assignment }: { title: string; explanation: string; assignment: string }) {
  const [open, setOpen] = useState(false); const { isDark } = useTheme();
  return <View style={[s.learningRow, { borderColor: isDark ? '#2B374D' : '#E6EAF1' }]}><MotionPressable accessibilityRole="button" accessibilityLabel={`University assignment: ${title}`} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={s.learningButton}><View style={s.rowCopy}><Text style={[s.rowTitle, { color: isDark ? '#F2F5FC' : '#24324B' }]}>{title}</Text><Text style={[s.small, { color: isDark ? '#A5B1C7' : '#68758B' }]}>{explanation}</Text></View><Text style={{ color: isDark ? '#B5BFFF' : '#4056C6', fontSize: 22 }}>{open ? '-' : '+'}</Text></MotionPressable>{open && <MotionReveal><View style={s.assignment}><Text style={[s.caption, { color: isDark ? '#B5BFFF' : '#4056C6' }]}>EXAMPLE ASSIGNMENT</Text><Text style={[s.body, { color: isDark ? '#A5B1C7' : '#68758B' }]}>{assignment}</Text></View></MotionReveal>}</View>;
}
const s = StyleSheet.create({
  careerPage: { flex: 1, maxWidth: 920, maxHeight: '100%', borderRadius: 0 }, apTitle: { fontSize: 20, lineHeight: 27, fontWeight: '800', flexShrink: 1 },
  workSample: { borderRadius: 12, padding: 16, gap: 8 },
  apRecommendations: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, apRecommendation: { flexGrow: 1, flexBasis: 240, borderLeftWidth: 4, borderLeftColor: '#4056C6', borderWidth: 1, borderRadius: 12, padding: 17, gap: 10 }, prepStep: { flexDirection: 'row', gap: 18, paddingVertical: 14, borderTopWidth: 1, borderTopColor: '#E6EAF1' }, prepNumber: { fontSize: 12, fontWeight: '700', paddingTop: 13 },
  heroSummary: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 20, marginVertical: 20 }, heroFacts: { flexGrow: 1, flexBasis: 130, borderLeftWidth: 1, paddingLeft: 20, gap: 7 }, heroFact: { fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -1 }, heroOutlook: { fontSize: 20, lineHeight: 27, fontWeight: '700' }, heroKeywords: { fontSize: 12, lineHeight: 20, textTransform: 'capitalize', maxWidth: 360 }, nextStep: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 18, padding: 20, borderRadius: 18 }, nextCopy: { flexGrow: 1, flexBasis: 220, gap: 5 }, nextTitle: { fontSize: 21, lineHeight: 28, fontWeight: '600', letterSpacing: -.3 },
  page: { flex: 1 }, content: { width: '100%', maxWidth: 1040, alignSelf: 'center', paddingHorizontal: 22, paddingBottom: 36 }, header: { paddingTop: 18, paddingBottom: 22 }, toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 22, width: '100%', maxWidth: 1040, alignSelf: 'center', borderBottomWidth: StyleSheet.hairlineWidth }, bookmark: { flexDirection: 'row', gap: 8, borderWidth: 1, borderRadius: 22, minHeight: 44, paddingHorizontal: 17, alignItems: 'center' }, category: { fontSize: 11, fontWeight: '700', letterSpacing: 1 }, title: { fontSize: 36, lineHeight: 43, letterSpacing: -.8, fontWeight: '700', marginTop: 8 }, subtitle: { fontSize: 15, lineHeight: 24, marginTop: 8, maxWidth: 760 }, sticky: { borderBottomWidth: 1, zIndex: 5 }, navContent: { gap: 22 }, navItem: { minHeight: 54, justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' }, navActive: { borderBottomColor: '#6175CC' }, navLabel: { fontSize: 13, fontWeight: '600' }, section: { borderBottomWidth: 1, paddingVertical: 25, gap: 13 }, heading: { fontSize: 26, lineHeight: 33, fontWeight: '700', letterSpacing: -.3 }, body: { fontSize: 14, lineHeight: 23 }, small: { fontSize: 12, lineHeight: 19 }, caption: { fontSize: 11, lineHeight: 17 }, stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 20, marginBottom: 3 }, stat: { flex: 1, minWidth: 90 }, statValue: { fontSize: 27, lineHeight: 36, fontWeight: '600', marginTop: 3 }, action: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', paddingVertical: 10 }, actionText: { fontSize: 13, fontWeight: '600' }, primary: { backgroundColor: '#4056C6', paddingHorizontal: 18, borderRadius: 10 }, profileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 }, profileMetric: { flexBasis: '43%', flexGrow: 1, minWidth: 140 }, spread: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }, segments: { flexDirection: 'row', gap: 4, marginTop: 8 }, segment: { flex: 1, height: 6, borderRadius: 3 }, columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 24 }, column: { flexGrow: 1, flexBasis: 260, gap: 6 }, subheading: { fontSize: 20, lineHeight: 27, fontWeight: '800', marginTop: 8 }, listText: { fontSize: 14, lineHeight: 24, textTransform: 'capitalize' }, linkRow: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingVertical: 15, borderTopWidth: 1, minHeight: 52 }, rowCopy: { flex: 1, gap: 4 }, rowTitle: { fontSize: 15, lineHeight: 23, fontWeight: '600' }, learningRow: { borderTopWidth: 1 }, learningButton: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingVertical: 15, minHeight: 52 }, assignment: { borderLeftWidth: 2, borderLeftColor: '#8D9AE4', paddingLeft: 14, paddingBottom: 12, gap: 5 }, error: { color: '#BA425B', fontSize: 13, lineHeight: 20 }, scrim: { flex: 1, backgroundColor: '#070D1B66', justifyContent: 'center', padding: 16 }, sheet: { width: '100%', maxWidth: 700, alignSelf: 'center', maxHeight: '92%', borderRadius: 18, overflow: 'hidden' }, sheetToolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, paddingHorizontal: 20, gap: 8 }, sheetContent: { padding: 22, gap: 12 }, sheetTitle: { fontSize: 32, lineHeight: 39, fontWeight: '800' }, response: { borderWidth: 1, borderRadius: 10, padding: 12, minHeight: 130, textAlignVertical: 'top', fontSize: 14, lineHeight: 22 },
});
