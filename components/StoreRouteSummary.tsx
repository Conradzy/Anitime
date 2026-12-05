'use client';

import { useState } from 'react';
import { FUEL_PRICE_PER_LITER, VEHICLE_SET, haulEstimate } from '@/lib/vehicles';
import type { StoreRoute } from './StoreRouteActions';
import { useRouteTravel, type VehiclePosition } from './useRouteTravel';
import styles from './StoreRouteSummary.module.css';

const peso = (value: number) => value.toLocaleString('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 2 });

export default function StoreRouteSummary({ route, onClear, onPosition }: {
  route: StoreRoute; onClear: () => void; onPosition: (point: VehiclePosition | null) => void;
}) {
  const [vehicleKey, setVehicleKey] = useState<string>(VEHICLE_SET[0].key);
  const vehicle = VEHICLE_SET.find(item => item.key === vehicleKey)!;
  const travel = useRouteTravel(route, onPosition);
  const started = travel.status !== 'idle';
  const km = started ? travel.remainingKm : route.distanceKm;
  const estimate = km === null ? null : haulEstimate(km, vehicle, FUEL_PRICE_PER_LITER);
  const arrived = travel.status === 'arrived';

  return <section className={styles.summary} aria-label="Generated route estimates">
    <div className={styles.heading}>
      <div><span className={styles.eyebrow}>Road route · One way</span><h2>{route.title}</h2></div>
      <button type="button" onClick={onClear} aria-label="Clear route">×</button>
    </div>
    <p className={styles.origin} title={route.origin.label}>From: {route.origin.label}</p>
    <div className={styles.tabs} role="group" aria-label="Vehicle type">
      {VEHICLE_SET.map(item => <button key={item.key} type="button" aria-pressed={vehicleKey === item.key}
        onClick={() => setVehicleKey(item.key)}>{item.label}</button>)}
    </div>
    <span className={styles.capacity}>{vehicle.cap}</span>
    <dl className={styles.metrics} aria-live="polite">
      <div><dt>{started ? 'Remaining' : 'Distance'}</dt><dd>{km === null ? '—' : `${km.toFixed(1)} km`}</dd></div>
      <div><dt>Est. travel time</dt><dd>{arrived ? 'Arrived' : estimate?.etaLabel ?? '—'}</dd></div>
      <div><dt>{started ? 'Fuel needed' : 'Fuel use'}</dt><dd>{estimate ? `${estimate.oneWayLiters.toFixed(2)} L` : '—'}</dd></div>
      <div><dt>Est. fuel cost</dt><dd>{estimate ? peso(estimate.oneWayCost) : '—'}</dd></div>
    </dl>
    {started && <p className={styles.status} role="status">{arrived ? 'You have reached your destination.'
      : travel.status === 'paused' ? 'Tracking stopped.' : travel.status === 'locating' ? 'Waiting for your GPS location…' : 'Tracking your device location'}
      {travel.fix && !arrived && ` · Accuracy ±${Math.round(travel.fix.accuracy)} m`}</p>}
    {travel.message && <p className={styles.error} role="alert">{travel.message}</p>}
    <button type="button" className={styles.travel} onClick={travel.active ? travel.stop : travel.start}>
      {travel.active ? 'Stop tracking' : travel.status === 'paused' ? 'Resume travelling' : arrived ? 'Start a new trip' : 'Start travelling'}
    </button>
    <p className={styles.note}>Gasoline / diesel / kerosene: {peso(FUEL_PRICE_PER_LITER)}/L. Estimates vary with traffic and load.{started && ' Fuel estimates cover the remaining trip.'}</p>
    <p className={styles.note}>Keep this page open on the device travelling with the vehicle.</p>
  </section>;
}
