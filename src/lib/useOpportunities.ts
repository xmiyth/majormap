import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { OpportunityState, parseOpportunityState } from './opportunities';

export function useOpportunities(owner: string) {
  const key = `majormap.opportunities.v1:${owner}`;
  const [state, setState] = useState<OpportunityState>({ preferences: null, saved: [] });
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const locked = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    let active = true;
    setReady(false); setError('');
    AsyncStorage.getItem(key).then(raw => { const next = parseOpportunityState(raw); if (active) { setState(next); setReady(true); } })
      .catch(() => { if (active) setError('Could not read your saved preferences. Retry to keep your data safe.'); });
    return () => { active = false; };
  }, [key, revision]);
  async function save(next: OpportunityState) {
    if (!ready || locked.current) return false;
    locked.current = true; setBusy(true); setError('');
    try { await AsyncStorage.setItem(key, JSON.stringify(next)); if (alive.current) setState(next); return true; }
    catch { if (alive.current) setError('Could not save changes on this device. Please try again.'); return false; }
    finally { locked.current = false; if (alive.current) setBusy(false); }
  }
  return { ...state, ready, busy, error, save, retry: () => setRevision(x => x + 1) };
}

