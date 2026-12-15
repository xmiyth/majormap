import { emphasisFor } from '../lib/majorDetailModel';
import { ScreenIntro } from '../components/ScreenIntro';
import { MotionPressable } from '../components/MotionPressable';
import React, { useState } from 'react';
import { MotionReveal } from '../components/MotionReveal';
import { Feather } from '@expo/vector-icons';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text } from '../components/Typography';
import { DailySatCard } from '../components/DailySatCard';
import { Assessment } from '../lib/useMajorMap';
import { Major } from '../types';
import { majors } from '../data/majors';
import { challengeForMajor } from '../data/majorChallenges';
import { InterestTiles } from '../components/InterestTiles';
import { DailySatProgress } from '../lib/dailySat';
import { useTheme } from '../lib/theme';

const majorIcons: Record<string, React.ComponentProps<typeof Feather>['name']> = { code: 'code', quant: 'bar-chart-2', build: 'tool', nature: 'feather', lab: 'filter', care: 'heart', people: 'users', enterprise: 'briefcase', society: 'globe', words: 'book-open', visual: 'pen-tool', perform: 'mic' };

type Props = {
  active?: Assessment;
  recentMajorIds?: string[];
  reviewed:boolean;
  savedCount:number;
  onOpenMajor:(major:Major)=>void;
  onTryMajor:(major:Major)=>void;
  onExplore: () => void;
  onExploreInterest: (category: string) => void;
  onDiscover: () => void;
  isSignedIn: boolean;
  userKey: string;
  dailySatProgress: DailySatProgress;
  onCompleteDailySat: () => Promise<string | null>;
  onSignUp: () => void;
};

export function HomeScreen({ active, recentMajorIds = [], reviewed, savedCount, onOpenMajor, onTryMajor, onExplore, onExploreInterest, onDiscover, isSignedIn, userKey, dailySatProgress, onCompleteDailySat, onSignUp }: Props) {
  const { isDark } = useTheme();
  const [discoveryIndex, setDiscoveryIndex] = useState(0);
  const discoveryIds = ['fashion-design', 'quantitative-finance', 'luxury-management', 'aerospace-engineering', 'psychology'];
  const discovery = majors.find(major => major.id === discoveryIds[discoveryIndex])!;
  const steps = [
    { title: 'Find your matches', done: !!active, action: onDiscover },
    { title: 'Look closer at a major', done: !!reviewed, action: onExplore },
    { title: 'Save a possibility', done: savedCount > 0, action: onExplore },
  ];
  const continueIds = recentMajorIds.length ? recentMajorIds : active?.results?.filter(result => result.score !== null).slice(0, 3).map(result => result.majorId) ?? ['cs', 'biology', 'finance'];
  const continueMajors = [...new Set(continueIds)].map(id => majors.find(major => major.id === id)).filter((major): major is Major => !!major).slice(0, 3);
  const completed = steps.filter(step => step.done).length;
  const featuredMajor = active?.results
    .map(result => majors.find(major => major.id === result.majorId))
    .find(major => major && challengeForMajor(major.id)) ?? majors.find(major => major.id === 'cs')!;
  const featuredChallenge = challengeForMajor(featuredMajor.id)!;
  const isComputerScience = featuredMajor.id === 'cs';
  return <ScrollView style={[styles.container, isDark && dark.container]} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <MotionReveal><View style={styles.editorialHero}><Text style={[styles.editorialEyebrow, isDark && dark.link]}>YOUR NEXT CHAPTER</Text><Text style={[styles.editorialTitle, isDark && dark.text]}>Discover a major{`\n`}that fits you.</Text><Text style={[styles.editorialCopy, isDark && dark.muted]}>Find your fit. Try the work. Plan your next step.</Text><MotionPressable accessibilityRole="button" accessibilityLabel="Explore majors" onPress={onExplore} style={styles.exploreButton}><Text style={styles.exploreText}>Explore Majors</Text><Feather name="arrow-right" size={20} color="#FFFFFF" /></MotionPressable>{active && <MotionPressable accessibilityRole="button" accessibilityLabel="Open your MajorMap in Discover" onPress={onDiscover} style={styles.resultLink}><Text style={[styles.link, isDark && dark.link]}>View your quiz matches</Text></MotionPressable>}</View></MotionReveal>
    <View style={styles.trySection}>
      <Text style={[styles.sectionTitle, isDark && dark.text]}>Try a major</Text>
      <MotionPressable accessibilityRole="button" accessibilityLabel={`Try ${featuredMajor.title}`} onPress={() => onTryMajor(featuredMajor)} style={({ pressed }) => [styles.activity, isDark && dark.activity, pressed && { opacity: .65 }]}>
        <View style={styles.activityTop}>
          <Text style={[styles.activityMeta, isDark && dark.muted]}>{featuredMajor.title}</Text>
          <Text style={[styles.activityMeta, isDark && dark.muted]}>{isComputerScience ? 'Self-paced' : `${featuredChallenge.minutes} min`}</Text>
        </View>
        <View style={styles.activityMain}>
          <View style={styles.activityCopy}>
            <Text style={[styles.activityTitle, isDark && dark.text]}>{isComputerScience ? 'Guide the robot' : featuredChallenge.title}</Text>
            <Text style={[styles.activityBody, isDark && dark.muted]} numberOfLines={3}>{isComputerScience ? 'Move a robot to a star using simple commands. Learn as you go.' : featuredChallenge.scenario}</Text>
          </View>
          <View style={[styles.play, isDark && dark.play]}><Feather name="play" size={20} color={isDark ? '#E1E6FF' : '#4056C6'} /></View>
        </View>
        <Text style={[styles.activityLink, isDark && dark.link]}>{isComputerScience ? 'Start with the robot' : 'Start activity'}</Text>
      </MotionPressable>
    </View>
    <View style={styles.journey}>
      <View style={styles.journeyHeading}><Text style={[styles.journeyTitle, isDark && dark.text]}>Your Progress</Text><Text style={[styles.activityMeta, isDark && dark.muted]}>{completed} / 3</Text></View>
      <View accessibilityRole="progressbar" accessibilityLabel="Exploration progress" accessibilityValue={{ min: 0, max: 3, now: completed }} style={styles.progressTrack}><View style={[styles.progressFill, { width: `${completed / 3 * 100}%` }]} /></View>
      {steps.map(step => <MotionPressable key={step.title} accessibilityRole="button" accessibilityLabel={`${step.title}${step.done ? ', complete' : ''}`} onPress={step.action} style={styles.journeyStep}><View style={[styles.stepIndicator, step.done && styles.stepComplete]}>{step.done && <Feather name="check" size={17} color="#FFFFFF" />}</View><Text style={[styles.stepText, isDark && dark.text]}>{step.title}</Text><Feather name="chevron-right" size={16} color={isDark ? '#A9B2FF' : '#63708A'} /></MotionPressable>)}
      {completed === 3 && <Text style={[styles.activityBody, isDark && dark.muted]}>A great start. Try an activity to see how a field feels.</Text>}
    </View>
    <DailySatCard progress={dailySatProgress} userKey={userKey} isSignedIn={isSignedIn} onComplete={onCompleteDailySat} onSignUp={onSignUp} />
    {!!continueMajors.length && <View style={styles.continueSection}><Text style={[styles.sectionTitle, isDark && dark.text]}>{recentMajorIds.length ? 'Continue Exploring' : active ? 'Your strongest matches' : 'Start exploring'}</Text>{continueMajors.map(major => <MotionPressable key={major.id} accessibilityRole="button" accessibilityLabel={`Continue exploring ${major.title}`} onPress={() => onOpenMajor(major)} style={[styles.continueRow, isDark && { borderColor: '#28344B' }]}><View style={[styles.continueMark, { backgroundColor: isDark ? '#202C48' : '#EFF3FF' }]}><Feather name={majorIcons[emphasisFor(major)[0]] ?? 'compass'} size={24} color={isDark ? '#A9B2FF' : '#4056C6'} /></View><View style={{ flex: 1 }}><Text style={[styles.continueTitle, isDark && dark.text]}>{major.title}</Text><Text style={[styles.activityBody, isDark && dark.muted]} numberOfLines={2}>{major.subtitle}</Text></View><Feather name="chevron-right" size={18} color={isDark ? '#A9B2FF' : '#68758B'} /></MotionPressable>)}</View>}
    <View style={styles.discoverySection}>
      <Text style={[styles.sectionTitle, isDark && dark.text]}>Explore something new</Text>

      <MotionReveal key={discovery.id}><MotionPressable accessibilityRole="button" accessibilityLabel={`Explore featured ${discovery.title}`} onPress={() => onOpenMajor(discovery)} style={[styles.discoveryCard, isDark && dark.card, { borderLeftColor: discovery.color }]}>
        <Text style={[styles.activityMeta, isDark && dark.muted]}>{discovery.category}</Text>
        <Text style={[styles.discoveryTitle, isDark && dark.text]}>{discovery.title}</Text>
        <Text style={[styles.activityBody, isDark && dark.muted]}>{discovery.subtitle}</Text>
        <Text style={[styles.activityLink, isDark && dark.link]}>View major</Text>
      </MotionPressable></MotionReveal>
      <View style={styles.discoveryControls}>
        <MotionPressable accessibilityRole="button" accessibilityLabel="Previous featured major" disabled={discoveryIndex === 0} onPress={() => setDiscoveryIndex(index => Math.max(0, index - 1))} style={[styles.discoveryNav, discoveryIndex === 0 && { opacity: .35 }]}><Feather name="arrow-left" size={20} color={isDark ? '#A9B2FF' : '#4056C6'} /></MotionPressable>
        <Text accessibilityLiveRegion="polite" style={[styles.activityMeta, isDark && dark.muted]}>{discoveryIndex + 1} of {discoveryIds.length}</Text>
        <MotionPressable accessibilityRole="button" accessibilityLabel={discoveryIndex === discoveryIds.length - 1 ? 'Browse all majors' : 'Next featured major'} onPress={() => discoveryIndex === discoveryIds.length - 1 ? onExplore() : setDiscoveryIndex(index => index + 1)} style={styles.discoveryNav}><Text style={[styles.link, isDark && dark.link]}>{discoveryIndex === discoveryIds.length - 1 ? 'Browse all' : 'Next'}</Text><Feather name="arrow-right" size={20} color={isDark ? '#A9B2FF' : '#4056C6'} /></MotionPressable>
      </View>
    </View>
    <View style={styles.interestSection}><Text style={[styles.sectionTitle, isDark && dark.text]}>Explore by interest</Text><InterestTiles onSelect={onExploreInterest} /></View>
  </ScrollView>;
}

const styles = StyleSheet.create({
  editorialHero: { paddingTop: 12, paddingBottom: 30, gap: 14 }, editorialEyebrow: { color: '#4056C6', fontSize: 11, fontWeight: '700', letterSpacing: 1.8 }, editorialTitle: { color: '#14203B', fontSize: 36, lineHeight: 43, fontWeight: '700', letterSpacing: -.8 }, editorialCopy: { color: '#647188', fontSize: 16, lineHeight: 25, maxWidth: 540 }, exploreButton: { backgroundColor: '#4056C6', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18, borderRadius: 13, alignSelf: 'flex-start', paddingHorizontal: 28, minHeight: 54, marginTop: 7 }, exploreText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' }, resultLink: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }, stepIndicator: { width: 25, height: 25, borderRadius: 13, borderWidth: 2, borderColor: '#BFC9DA', alignItems: 'center', justifyContent: 'center' }, stepComplete: { backgroundColor: '#159361', borderColor: '#159361' }, continueSection: { marginBottom: 24 }, continueRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 17, borderBottomWidth: 1, borderColor: '#E6EAF2' }, continueMark: { width: 47, height: 47, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }, continueInitial: { color: '#4056C6', fontSize: 22, fontWeight: '600' }, continueTitle: { color: '#24324B', fontSize: 18, lineHeight: 25, fontWeight: '600', marginBottom: 3 },

  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  journey: { marginBottom: 26 },
  journeyHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  journeyTitle: { fontSize: 22, fontWeight: '700', color: '#182343' },
  progressTrack: { height: 8, backgroundColor: '#DCE2F2', borderRadius: 3, overflow: 'hidden', marginVertical: 15 },
  progressFill: { height: 8, backgroundColor: '#6574D6', borderRadius: 3 },
  journeyStep: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 58, borderBottomWidth: 1, borderBottomColor: '#E6EAF2' },
  stepText: { flex: 1, color: '#354361', fontSize: 14 },
  discoverySection: { marginBottom: 28 },
  discoveryHint: { color: '#63708A', fontSize: 13, lineHeight: 20, marginBottom: 16 },
  discoveryCard: { padding: 20, backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: '#E1E6F0', borderLeftWidth: 4, minHeight: 200 },
  discoveryTitle: { fontSize: 22, lineHeight: 29, fontWeight: '700', color: '#182343', marginVertical: 10 },
  discoveryControls: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  discoveryNav: { minHeight: 44, minWidth: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 8 },
  mapSummary: { backgroundColor: '#263B76', padding: 22, borderRadius: 24, marginBottom: 26 },
  mapTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  mapIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#3C528B', alignItems: 'center', justifyContent: 'center' },
  mapTag: { flex: 1, fontSize: 10, letterSpacing: 1.1, fontWeight: '600', color: '#C9D7FA' },
  mapTitle: { fontSize: 25, lineHeight: 32, fontWeight: '600', color: '#FFFFFF' },
  mapCopy: { fontSize: 14, lineHeight: 22, color: '#D6DFF5', marginTop: 8 },
  mapFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 22, paddingTop: 16, borderTopWidth: 1, borderColor: '#516391' },
  mapAction: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
  mapMeta: { color: '#C9D7FA', fontSize: 12 },
  trySection: { paddingTop: 8, marginBottom: 28 },
  interestSection: { paddingTop: 4 },
  activity: { borderWidth: 1, borderColor: '#E1E6F0', backgroundColor: '#FFFFFF', borderRadius: 22, padding: 20 },
  activityTop: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  activityMeta: { fontSize: 12, lineHeight: 18, color: '#63708A' },
  activityMain: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  activityCopy: { flex: 1 },
  activityTitle: { fontSize: 21, lineHeight: 27, fontWeight: '600', color: '#182343', marginBottom: 7 },
  activityBody: { fontSize: 14, lineHeight: 21, color: '#63708A' },
  play: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#E7EBF9', alignItems: 'center', justifyContent: 'center', paddingLeft: 3 },
  activityLink: { fontSize: 13, fontWeight: '600', color: '#4056C6', marginTop: 16 },
  container: { backgroundColor: '#FFFFFF' }, content: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: 24, paddingBottom: 40 }, topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }, eyebrow: { color: '#63708F', fontSize: 10, fontWeight: '800', letterSpacing: 1.2, marginBottom: 4 }, title: { color: '#182343', fontSize: 28, fontWeight: '800' }, avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#DDE3FF', alignItems: 'center', justifyContent: 'center' }, avatarText: { color: '#4056C6', fontWeight: '800', fontSize: 17 }, hero: { backgroundColor: '#263B76', borderRadius: 28, padding: 26, marginBottom: 24 }, heroLabel: { color: '#DCE2FF', fontSize: 11, fontWeight: '800', letterSpacing: 1 }, heroTitle: { color: '#FFF', fontSize: 25, lineHeight: 31, fontWeight: '800', marginTop: 9 }, heroText: { color: '#E9ECFF', fontSize: 15, lineHeight: 22, marginTop: 10, marginBottom: 20 }, primaryButton: { flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 48, alignSelf: 'flex-start', backgroundColor: '#FFFFFF', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12 }, primaryButtonText: { color: '#3049BB', fontWeight: '800' }, sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }, sectionTitle: { color: '#1B2747', fontSize: 24, fontWeight: '800', marginBottom: 12 }, link: { color: '#4056C6', fontWeight: '800', fontSize: 13 }, majorRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#ECEEF5' }, majorMark: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12 }, majorLetter: { color: '#FFF', fontSize: 18, fontWeight: '800' }, majorInfo: { flex: 1 }, majorTitle: { color: '#263250', fontSize: 16, fontWeight: '800', marginBottom: 3 }, majorSubtitle: { color: '#7A849A', fontSize: 12 }, arrow: { color: '#8C95A8', fontSize: 28 }, chips: { flexDirection: 'row', flexWrap: 'wrap' }, chip: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 99, marginRight: 8, marginBottom: 8, borderWidth: 1.5, shadowOpacity: .16, shadowRadius: 7, shadowOffset: { width: 0, height: 3 }, elevation: 2 }, chipPressed: { opacity: .85, transform: [{ scale: .96 }] }, chipDark: { borderWidth: 1 }, chipText: { fontWeight: '700', fontSize: 13 },
});
const dark = StyleSheet.create({ activity: { borderColor: '#263045', backgroundColor: '#131B2D' }, play: { backgroundColor: '#202B50' }, container: { backgroundColor: '#080D18' }, card: { backgroundColor: '#131B2D', borderColor: '#2A3852' }, text: { color: '#F4F7FC' }, muted: { color: '#A7B2C7' }, link: { color: '#A9B2FF' }, accentSurface: { backgroundColor: '#202B50' } });
