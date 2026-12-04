import type * as Cesium from 'cesium';
import { version } from 'cesium/package.json';

type CesiumWindow = Window & { Cesium?: typeof Cesium; CESIUM_BASE_URL?: string };
let pending: Promise<typeof Cesium> | null = null;

/** Load the vendor's browser build rather than bundling its module graph. */
export function loadCesium(): Promise<typeof Cesium> {
  if (typeof window === 'undefined') return Promise.reject(new Error('The 3D map requires a browser.'));
  const browser = window as CesiumWindow;
  browser.CESIUM_BASE_URL = '/cesium/';
  if (browser.Cesium?.Viewer) return Promise.resolve(browser.Cesium);
  if (pending) return pending;

  pending = new Promise<typeof Cesium>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `/cesium/Cesium.js?v=${encodeURIComponent(version)}`;
    script.async = true;
    const finish = (error?: Error) => {
      window.clearTimeout(timeout);
      script.onload = null;
      script.onerror = null;
      if (error) {
        script.remove();
        reject(error);
      } else {
        resolve(browser.Cesium!);
      }
    };
    const timeout = window.setTimeout(() => finish(new Error('The 3D engine download timed out. Please retry or use the street map.')), 25000);
    script.onload = () => finish(browser.Cesium?.Viewer ? undefined : new Error('The 3D engine could not start. Please retry or use the street map.'));
    script.onerror = () => finish(new Error('The 3D engine could not be downloaded. Please retry or use the street map.'));
    document.head.appendChild(script);
  }).catch(error => {
    pending = null;
    throw error;
  });
  return pending;
}
