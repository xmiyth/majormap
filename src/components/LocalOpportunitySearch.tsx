import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, View } from 'react-native';
import { Text } from './Typography';
import { MotionPressable } from './MotionPressable';
import { pb } from '../lib/pocketbase';

type Result = { title: string; description: string; url: string; scope: string };
type Response = { status: string; items: Result[] };
export function LocalOpportunitySearch({ owner, country, city, colors, query = '' }: { owner: string; country: string; city: string; colors: { text: string; muted: string; accent: string; line: string }; query?: string }) {
  const identity = JSON.stringify([owner, country, city]);
  const [state, setState] = useState<{ identity: string; response: Response } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [linkError, setLinkError] = useState(false);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setState(null);
    setLinkError(false);
    pb.send<Response>('/api/majormap/local-opportunities', { method: 'GET', signal: controller.signal, requestKey: null })
      .then(response => { if (active) setState({ identity, response: { status: response.status, items: Array.isArray(response.items) ? response.items.filter(item => typeof item.title === 'string' && typeof item.description === 'string' && /^https:\/\/[a-z0-9.-]+(?:\/|$)/i.test(item.url)) : [] } }); })
      .catch(() => { if (active) setState({ identity, response: { status: 'error', items: [] } }); });
    return () => { active = false; controller.abort(); };
  }, [identity, attempt]);
  const response = state?.identity === identity ? state.response : null;
  const items = response?.items.filter(item => `${item.title} ${item.description}`.toLowerCase().includes(query.toLowerCase())) ?? [];
  return <View style={{ gap: 12, marginTop: 16 }}>
    <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 24, fontWeight: '800' }}>Discover near you</Text>
    <Text style={{ color: colors.muted, fontSize: 14 }}>Web results for {[city === 'Country-wide' ? '' : city, country].filter(Boolean).join(', ')}. Check location, dates and eligibility on the source.</Text>
    {!response ? <View style={{ flexDirection: 'row', gap: 10 }}><ActivityIndicator color={colors.accent} /><Text style={{ color: colors.muted }}>Searching local opportunities...</Text></View> : <>
      {items.map(item => <MotionPressable key={item.url} accessibilityRole="link" accessibilityLabel={`Open ${item.title}`} onPress={() => { setLinkError(false); void Linking.openURL(item.url).catch(() => setLinkError(true)); }} style={{ paddingVertical: 16, borderBottomWidth: 1, borderColor: colors.line, gap: 8 }}>
        <Text style={{ color: colors.accent, fontSize: 12, fontWeight: '700' }}>{item.scope === 'city' ? 'CITY SEARCH' : 'COUNTRY SEARCH'}</Text>
        <Text style={{ color: colors.text, fontSize: 22, lineHeight: 28, fontWeight: '800' }}>{item.title}</Text>
        <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 22 }}>{item.description}</Text>
        <Text style={{ color: colors.accent, fontSize: 14, fontWeight: '600' }}>{new URL(item.url).hostname} ↗</Text>
      </MotionPressable>)}
      {!items.length && <Text style={{ color: colors.muted }}>{response.status === 'ok' ? 'No web results match your search.' : response.status === 'empty' ? 'No suitable web results found today. Explore Global for online options.' : 'Live local search is currently unavailable. You can still browse the listings below or explore Global.'}</Text>}
      {['error', 'empty', 'unavailable'].includes(response.status) && <MotionPressable accessibilityRole="button" onPress={() => setAttempt(value => value + 1)} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: colors.accent, fontWeight: '700' }}>Retry local search</Text></MotionPressable>}
    </>}
    {linkError && <Text accessibilityRole="alert" style={{ color: colors.muted }}>Could not open this source. Please try again.</Text>}
  </View>;
}
