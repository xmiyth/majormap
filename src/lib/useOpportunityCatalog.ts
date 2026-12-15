import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { pb } from './pocketbase';
import { verifiedOpportunities } from '../data/verifiedOpportunities';
import { Opportunity } from './opportunities';
import { catalogRecord, mergeCatalog } from './opportunityCatalog';
import { countryForName } from './locations';

export function useOpportunityCatalog(country: string) {
  const [remote, setRemote] = useState<Opportunity[]>([]);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const subscription = AppState?.addEventListener('change', state => { if (state === 'active') setRevision(v => v + 1); });
    return () => subscription?.remove();
  }, []);
  useEffect(() => {
    let active = true;
    setRemote([]);
    async function load() {
      const items: Opportunity[] = [];
      const countryCode = countryForName(country)?.code || '__unknown__';
      const filter = pb.filter('source = "majormap-aggregator" && status = "published" && (scope = "global" || country = {:country} || aggregatorMeta.countryCode = {:countryCode} || aggregatorMeta.eligibleCountries ?= {:country})', {country, countryCode});
      for (let page = 1; page <= 5; page++) {
        const result = await pb.collection('opportunities').getList(page, 100, {filter, sort: '-verifiedAt', requestKey: null});
        if (!active) return;
        result.items.forEach(record => { const item = catalogRecord(record); if (item) items.push(item); });
        if (page >= result.totalPages) break;
      }
      if (active) setRemote(items);
    }
    // Curated listings remain available when the backend has not been deployed or is offline.
    void load().catch(() => {});
    return () => { active = false; };
  }, [country, revision]);
  return useMemo(() => mergeCatalog(verifiedOpportunities, remote), [remote]);
}
