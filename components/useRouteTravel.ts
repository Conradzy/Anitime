'use client';

import { useEffect, useState } from 'react';
import { straightLineKm } from '@/lib/routing';
import { routeProgress } from '@/lib/route-progress';
import type { StoreRoute } from './StoreRouteActions';

export type VehiclePosition = { lat: number; lng: number; accuracy: number; following: boolean };
type Fix = Omit<VehiclePosition, 'following'> & { timestamp: number };
type TravelStatus = 'idle' | 'locating' | 'travelling' | 'paused' | 'arrived';

export function useRouteTravel(route: StoreRoute, onPosition: (point: VehiclePosition | null) => void) {
  const [status, setStatus] = useState<TravelStatus>('idle');
  const [fix, setFix] = useState<Fix | null>(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(0);
  const active = status === 'locating' || status === 'travelling';

  useEffect(() => {
    if (!active) return;
    let disposed = false;
    const watch = navigator.geolocation.watchPosition(position => {
      if (disposed) return;
      const point = { lat: position.coords.latitude, lng: position.coords.longitude, accuracy: position.coords.accuracy, timestamp: position.timestamp };
      if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng) || !Number.isFinite(point.accuracy)) return;
      setFix(point); setNow(Date.now()); setError('');
      const arrived = Date.now() - point.timestamp < 30000 && point.accuracy <= 50 && straightLineKm(point, route.dest) <= 0.05;
      setStatus(arrived ? 'arrived' : 'travelling');
    }, issue => {
      if (disposed) return;
      setError(issue.code === 1 ? 'Location access was denied. Allow location for this site to start tracking.' : 'GPS signal is unavailable. Waiting for a new location…');
      if (issue.code === 1) setStatus('paused');
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
    const timer = window.setInterval(() => setNow(Date.now()), 5000);
    return () => { disposed = true; navigator.geolocation.clearWatch(watch); window.clearInterval(timer); };
  }, [active, route.dest.lat, route.dest.lng, route.dest]);

  const stale = Boolean(fix && now - fix.timestamp > 30000);
  useEffect(() => {
    onPosition(fix ? { lat: fix.lat, lng: fix.lng, accuracy: fix.accuracy, following: active && !stale && fix.accuracy <= 100 } : null);
  }, [fix, active, stale, onPosition]);
  useEffect(() => () => onPosition(null), [onPosition]);

  const progress = fix ? routeProgress(fix, route.path, route.distanceKm) : null;
  const offRoute = Boolean(progress && progress.offRouteKm > Math.max(0.15, (fix?.accuracy ?? 0) / 1000));
  const uncertain = stale || Boolean(fix && fix.accuracy > 100) || offRoute;
  const remainingKm = status === 'arrived' ? 0 : progress && !uncertain ? progress.remainingKm : null;

  function start() {
    if (!navigator.geolocation || !window.isSecureContext) { setError('Live tracking requires location support on HTTPS or localhost.'); return; }
    setFix(null); setError(''); setStatus('locating');
  }
  function stop() { setStatus('paused'); setError(''); }

  return { status, active, fix, remainingKm, start, stop, message: error || (stale ? 'GPS signal is stale. Waiting for a fresh location…'
    : fix && fix.accuracy > 100 ? 'GPS accuracy is low. Waiting for a more precise location…'
    : offRoute ? 'You are away from the planned road route. Return to it or generate a new route from your current location.' : '') };
}
