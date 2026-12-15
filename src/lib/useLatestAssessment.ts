import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Answers, MODEL_VERSION, questions, rankMajors, validateAnswers } from './matching';
import { Assessment } from './useMajorMap';

export function completedSnapshot(answers: Answers, owner: string): Assessment {
  validateAnswers(answers);
  if (questions.some(question => !answers[question.id])) throw new Error('Finish the assessment before displaying results.');
  const completedAt = new Date().toISOString();
  return { id: `preview:${completedAt}`, owner, answers: { ...answers }, results: rankMajors(answers), modelVersion: MODEL_VERSION, completedAt } as Assessment;
}

// A completed preview is separate from saved history and remains visible until
// another completed quiz or an explicit saved-assessment selection replaces it.
export function useLatestAssessment(owner?: string) {
  const identity = owner ?? 'guest';
  const key = `majormap.latest-assessment.v1:${identity}`;
  const [snapshot, setSnapshot] = useState<Assessment>();
  const [error, setError] = useState('');
  const revision = useRef(0);
  const previousIdentity = useRef(identity);
  const currentIdentity = useRef(identity); currentIdentity.current = identity;
  const currentSnapshot = useRef(snapshot); currentSnapshot.current = snapshot;
  // Serialize local writes so a slower previous quiz cannot overwrite a newer one.
  const writes = useRef(Promise.resolve());
  const write = useCallback((storageKey: string, value?: Assessment) => {
    const task = writes.current.catch(() => undefined).then(() => value ? AsyncStorage.setItem(storageKey, JSON.stringify(value)) : AsyncStorage.removeItem(storageKey));
    writes.current = task;
    return task;
  }, []);
  useEffect(() => {
    let alive = true;
    const token = ++revision.current;
    const carry = previousIdentity.current === 'guest' && identity !== 'guest' ? currentSnapshot.current : undefined;
    previousIdentity.current = identity;
    setError(''); setSnapshot(carry ? { ...carry, owner: identity } : undefined);
    if (carry) {
      const transferred = { ...carry, owner: identity };
      void write(key, transferred).catch(() => { if (alive) setError('Results are available now, but could not be saved on this device.'); });
    } else {
      void AsyncStorage.getItem(key).then(raw => {
        if (!alive || token !== revision.current || !raw) return;
        const saved = JSON.parse(raw) as Assessment;
        if (saved.owner !== identity || !saved.completedAt) throw new Error('Invalid result owner');
        validateAnswers(saved.answers);
        if (questions.some(question => !saved.answers[question.id])) throw new Error('Incomplete saved quiz');
        // Regenerate only if local data predates the current scoring model.
        const results = saved.modelVersion === MODEL_VERSION && Array.isArray(saved.results) && saved.results.length ? saved.results : rankMajors(saved.answers);
        setSnapshot({ ...saved, results });
      }).catch(() => { if (alive && token === revision.current) setError('Could not restore the latest quiz on this device. Your saved assessments are unchanged.'); });
    }
    return () => { alive = false; };
  }, [identity, key, write]);
  const complete = useCallback((answers: Answers) => {
    const next = completedSnapshot(answers, identity);
    revision.current++; setSnapshot(next); setError('');
    void write(key, next).catch(() => { if (currentIdentity.current === identity) setError('Results are available now, but could not be saved on this device.'); });
  }, [identity, key, write]);
  const clear = useCallback(() => {
    revision.current++; setSnapshot(undefined); setError('');
    void write(key).catch(() => { if (currentIdentity.current === identity) setError('Could not clear the local preview. Please try selecting the saved assessment again.'); });
  }, [identity, key, write]);
  return { snapshot: snapshot?.owner === identity ? snapshot : undefined, complete, clear, error };
}
