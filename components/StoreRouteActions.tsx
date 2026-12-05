'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import type { Store } from '@/lib/stores';
import { getDevicePosition, type PickedLocation } from '@/lib/geo';
import { fetchRoadRoute } from '@/lib/routing';
import { FUEL_PRICE_PER_LITER, VEHICLE_SET, haulEstimate } from '@/lib/vehicles';
import type { MapDelivery } from './DeliveryMap';
import styles from './StoreDrawer.module.css';

const LocationPicker = dynamic(() => import('./LocationPicker'), { ssr: false });

export type StoreRoute = MapDelivery & { distanceKm: number };

// A separate modal escapes the animated, scrolling store drawer so the map
// stays within the viewport, including after scrolling down to route actions.
function StartPicker(props: ComponentProps<typeof LocationPicker>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return createPortal(<dialog ref={dialog} className={styles.routePicker} aria-label="Pin the vehicle's starting point"
    onToggle={event => setOpened(event.currentTarget.open)}
    onCancel={event => { event.preventDefault(); props.onCancel(); }}>
    {opened && <LocationPicker {...props} />}
  </dialog>, document.body);
}

export default function StoreRouteActions({ store, onRoute }: { store: Store; onRoute: (route: StoreRoute) => void }) {
  const [manual, setManual] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [start, setStart] = useState<PickedLocation | null>(null);
  const [locating, setLocating] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function locate() {
    const controller = new AbortController();
    request.current?.abort(); request.current = controller;
    setLocating(true); setError(''); setStart(null);
    try {
      const point = await getDevicePosition();
      if (!controller.signal.aborted) setStart({ ...point, label: 'My current location' });
    } catch (err) {
      if (!controller.signal.aborted) setError(`${err instanceof Error ? err.message : 'Could not get your location.'} You can also pin the vehicle start on the map.`);
    } finally { if (!controller.signal.aborted) setLocating(false); }
  }

  async function generate() {
    if (busy || locating || !start) return;
    const controller = new AbortController();
    request.current?.abort(); request.current = controller;
    setBusy(true); setError(''); setManual(false);
    try {
      const origin = start;
      const result = await fetchRoadRoute(origin, store, controller.signal);
      if (controller.signal.aborted) return;
      if (result.source !== 'road') throw new Error('No connected road route was found. Choose another starting point closer to a road.');
      if (!Number.isFinite(result.km) || result.km <= 0 || result.path.length < 2) throw new Error('Choose a starting point away from the destination to generate a route.');
      const estimate = haulEstimate(result.km, VEHICLE_SET[0], FUEL_PRICE_PER_LITER);
      onRoute({ id: `store-route-${store.id}`, dir: 'out', path: result.path, origin, distanceKm: result.km,
        dest: { lat: store.lat, lng: store.lng, label: store.address }, title: store.name, who: store.name,
        when: 'Route preview', cargo: store.crop, eta: `${estimate.etaLabel} (Vehicle estimate)`, distance: `${result.km.toFixed(1)} km`, total: '', status: 'Road route' });
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Unable to generate route. Please try again.');
    } finally { if (!controller.signal.aborted) setBusy(false); }
  }

  return <div className={styles.actions}>
      <span>Where will the vehicle start?</span>
      <button type="button" className={`${styles.action} ${styles.secondary}`} disabled={busy || locating} onClick={() => void locate()}>{locating ? 'Finding your location…' : 'Use my current location'}</button>
      <button type="button" className={`${styles.action} ${styles.secondary}`} disabled={busy} onClick={() => {
        request.current?.abort(); setLocating(false); setError(''); setManual(true);
      }}>Pin vehicle start on map</button>
      {start && <div className={styles.routeStart} role="status"><strong>From: {start.label}</strong><span>{start.lat.toFixed(5)}, {start.lng.toFixed(5)}</span><span>To: {store.name}</span></div>}
      <button type="button" className={styles.action} disabled={!start || busy || locating} onClick={() => void generate()}>{busy ? 'Finding road route…' : 'Generate route'}</button>
    {error && <p className={styles.error} role="alert">{error}</p>}
    {manual && <StartPicker title="Pin the vehicle's starting point" initial={start ?? { lat: store.lat, lng: store.lng }} onCancel={() => setManual(false)} onConfirm={point => { setStart(point); setManual(false); setError(''); }} />}
  </div>;
}
