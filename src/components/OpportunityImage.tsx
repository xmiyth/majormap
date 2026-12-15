import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { Opportunity } from '../lib/opportunities';
import { opportunityImages } from '../data/opportunityImages';
import { OpportunityArtwork } from './OpportunityArtwork';

export function OpportunityImage({ item, detail = false }: { item: Opportunity; detail?: boolean }) {
  const [failed, setFailed] = useState(false);
  const image = opportunityImages[item.id];
  if (!image || failed) return <OpportunityArtwork category={item.category} />;
  return <View style={{ width: '100%', aspectRatio: detail ? 1.9 : 2.05, maxHeight: detail ? 360 : 300, backgroundColor: '#EDF1F7', borderRadius: 14, overflow: 'hidden' }}>
    <Image source={image.source} accessibilityLabel={`${item.organizer}: ${item.title}`} resizeMode="cover" onError={() => setFailed(true)} style={{ width: '100%', height: '100%' }} />
  </View>;
}
