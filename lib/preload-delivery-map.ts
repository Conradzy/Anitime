// Starts downloading the 3D map's code (the component and CesiumJS, the big
// part) so that opening the Deliveries page is quick. It deliberately does NOT
// create the map or request any Google tiles — that only happens on the page.
import { loadCesium } from './load-cesium';
let started = false;

export function preloadDeliveryMap() {
  if (started || !process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) return;
  started = true;
  void Promise.all([import('@/components/DeliveryMap3D'), loadCesium()]).catch(() => {
    started = false; // A failed preload must not prevent a later retry.
  });
}
