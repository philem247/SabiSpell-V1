import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { createPartialResponse } from 'workbox-range-requests';
import { Config } from './config';

// Shell and fonts are precached (all or nothing). Audio lives in its own cache, filled after
// install, so one failed clip never fails the install; it is retried on the next page load.
const AUDIO = 'audio';
const manifest = self.__WB_MANIFEST;
const isAudio = (entry) => entry.url.startsWith('audio/');
// pathname -> cache key; the revision (content hash) in the key refreshes changed clips
// Held Yoruba clips are not downloaded.
const isHeld = (entry) => Config.YORUBA_ON_HOLD && entry.url.startsWith('audio/words/yw_');
const clips = new Map(
  manifest.filter((e) => isAudio(e) && !isHeld(e)).map((e) => [`/${e.url}`, `/${e.url}?v=${e.revision}`]),
);

self.skipWaiting();
clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(manifest.filter((e) => !isAudio(e)));
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')));

async function getClip(path) {
  const key = clips.get(path);
  const cache = await caches.open(AUDIO);
  const hit = await cache.match(key, { ignoreVary: true });
  if (hit) return hit;
  // Always the whole file (no Range header); no-cache so the HTTP cache cannot serve an old clip.
  const response = await fetch(path, { cache: 'no-cache' });
  if (response.status === 200 && response.headers.get('content-type')?.startsWith('audio/')) {
    await cache.put(key, response.clone()).catch(() => {}); // full storage: still play it
  }
  return response;
}

// <audio> sends Range requests and Safari insists on a 206.
registerRoute(
  ({ url }) => url.origin === self.location.origin && clips.has(url.pathname),
  async ({ request, url }) => {
    const response = await getClip(url.pathname);
    return request.headers.has('range') && response.status === 200
      ? createPartialResponse(request, response)
      : response;
  },
);

async function warmAudio() {
  const cache = await caches.open(AUDIO);
  const wanted = new Set(clips.values());
  for (const request of await cache.keys()) {
    const { pathname, search } = new URL(request.url);
    if (!wanted.has(pathname + search)) await cache.delete(request);
  }
  const queue = [...clips.keys()];
  const worker = async () => {
    while (queue.length) await getClip(queue.pop()).catch(() => {});
  };
  await Promise.all(Array.from({ length: 4 }, worker));
}

self.addEventListener('message', (event) => {
  if (event.data === 'warm-audio') event.waitUntil(warmAudio());
});
