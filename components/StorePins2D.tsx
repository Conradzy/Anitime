'use client';

import { useMemo } from 'react';
import { Marker, Popup, Tooltip } from 'react-leaflet';
import L from 'leaflet';
import type { Store } from '@/lib/stores';
import { storePinImage } from '@/lib/store-pin';
import StoreCard from './StoreCard';

export default function StorePins2D({ stores, onView }: { stores: Store[]; onView?: (store: Store) => void }) {
  const icons = useMemo(() => new Map([...new Set(stores.map(store => store.crop))].map(crop => [crop,
    L.icon({ iconUrl: storePinImage(crop), iconSize: [44, 44], iconAnchor: [22, 44], popupAnchor: [0, -44] }),
  ])), [stores]);

  return <>{stores.map(store => <Marker key={store.id} position={[store.lat, store.lng]} icon={icons.get(store.crop)} title={store.name} alt={store.name}>
    <Tooltip direction="top" offset={[0, -44]}>{store.name}</Tooltip>
    <Popup maxWidth={280} minWidth={240}>
      <StoreCard store={store} onView={onView} />
    </Popup>
  </Marker>)}</>;
}
