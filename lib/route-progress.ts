import { straightLineKm, type LatLng } from './routing';

/** Project the GPS fix onto the road polyline, then measure the road still ahead. */
export function routeProgress(point: LatLng, path: [number, number][], distanceKm: number) {
  let closest = Infinity;
  let travelled = 0;
  let total = 0;
  let along = 0;
  const lngScale = Math.cos(point.lat * Math.PI / 180);
  for (let i = 1; i < path.length; i++) {
    const a = { lat: path[i - 1][0], lng: path[i - 1][1] };
    const b = { lat: path[i][0], lng: path[i][1] };
    const dx = (b.lng - a.lng) * lngScale;
    const dy = b.lat - a.lat;
    const lengthSquared = dx * dx + dy * dy;
    const fraction = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1,
      (((point.lng - a.lng) * lngScale * dx) + (point.lat - a.lat) * dy) / lengthSquared));
    const projected = { lat: a.lat + (b.lat - a.lat) * fraction, lng: a.lng + (b.lng - a.lng) * fraction };
    const gap = straightLineKm(point, projected);
    const segment = straightLineKm(a, b);
    if (gap < closest) { closest = gap; travelled = along + segment * fraction; }
    along += segment;
    total += segment;
  }
  return { remainingKm: total ? Math.max(0, distanceKm * (1 - travelled / total)) : distanceKm, offRouteKm: closest };
}
