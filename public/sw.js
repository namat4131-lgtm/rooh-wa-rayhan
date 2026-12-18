/**
 * Service Worker: رَوْحٌ وَرَيْحَانٌ (Batch 4A-R4)
 * - عزل ذري للكاش مع التحقق الصارم بـ SHA-256 من سلامة المصحف الشريف وفهرس السور
 * - حماية الكاشات الموجودة مسبقاً واختيار أسماء بديلة (-rN) عند التعارض
 * - سجل التزام مختوم (VERIFIED_CACHE_SEAL) يمنع فقدان الاسم المختار بعد إعادة تشغيل العامل
 * - ذاكرة موثوقة متزامنة (Single-Flight In-Memory Cache) تمنع تكرار فحص SHA-256 وتحمي من التلاعب اللاحق
 */

const SW_VERSION = '14';
const CACHE_PREFIX = 'ruh-wa-rihan-v';
const FIRST_INSTALL_MARKER = '/__sw_meta__/first-install';
const VERIFIED_CACHE_SEAL = '/__sw_meta__/precache-verified';
const ADHAN_AUDIO_CACHE = 'rooh-adhan-audio-v1';
const ADHAN_SCHEDULE_CACHE = 'rooh-adhan-schedule-v1';
const ADHAN_SCHEDULE_KEY = '/__sw_meta__/adhan-schedule.json';
const AZKAR_SCHEDULE_KEY = '/__sw_meta__/azkar-schedule.json';
const ADHAN_FIRED_KEY = '/__sw_meta__/adhan-fired.json';

const LEGACY_OWNED_CACHES = new Set([
  'ruh-wa-rihan-v9-green-frame'
]);

const OWNED_VERSIONED_CACHE_REGEX =
  /^ruh-wa-rihan-v\d+(?:\.\d+)*-[0-9a-f]{8}(?:[0-9a-f]{8})?(?:-r[1-9]\d*)?$/;

function isOwnedByAppServiceWorker(cacheName) {
  if (typeof cacheName !== 'string') return false;
  return (
    LEGACY_OWNED_CACHES.has(cacheName) ||
    OWNED_VERSIONED_CACHE_REGEX.test(cacheName)
  );
}

const STATIC_PRECACHE = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon.svg',
  '/logo.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png',
  '/data/surahs.json',
  '/data/quran.json'
];

const TRUSTED_ASSET_SHA256 = {
  '/data/quran.json': 'd07bf7a96e725781b369693c694d976ea54fcae8bb66f2aacbb0bcb1124c87d4',
  '/data/surahs.json': '96223975e0df61975110d3d7a95eb2b998da332775448e5ffd61be02a10c8ab2'
};

let swIdentityPromise = null;
let activeCommittedCacheName = null;
const trustedAssetPromiseMap = new Map();

async function computeSha256Hex(input) {
  const bytes =
    typeof input === 'string'
      ? new TextEncoder().encode(input)
      : new Uint8Array(input);
  const hashBuffer = await self.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function safeCachePut(cache, requestKey, response) {
  try {
    await cache.put(requestKey, response);
    return true;
  } catch (err) {
    if (err && (err.name === 'QuotaExceededError' || err.code === 22)) {
      console.warn('[SW] QuotaExceededError while writing to cache:', requestKey);
      return false;
    }
    throw err;
  }
}

async function validateAssetResponse(assetPath, response) {
  if (!response || response.status !== 200) {
    throw new Error(`HTTP status invalid for ${assetPath}: ${response ? response.status : 'null'}`);
  }

  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const isHtmlAsset = assetPath === '/' || assetPath === '/index.html';
  if (!isHtmlAsset && contentType.includes('text/html')) {
    throw new Error(`Rejected HTML fallback response for non-HTML asset: ${assetPath}`);
  }

  const clone = response.clone();
  const buffer = await clone.arrayBuffer();
  if (buffer.byteLength === 0) {
    throw new Error(`Empty response body for ${assetPath}`);
  }

  if (assetPath in TRUSTED_ASSET_SHA256) {
    const actualHash = await computeSha256Hex(buffer);
    const expectedHash = TRUSTED_ASSET_SHA256[assetPath];
    if (actualHash !== expectedHash) {
      throw new Error(`SHA-256 mismatch for ${assetPath}: expected ${expectedHash}, got ${actualHash}`);
    }

    const data = JSON.parse(new TextDecoder('utf-8').decode(buffer));
    if (!Array.isArray(data) || data.length !== 114) {
      throw new Error(`Invalid surah count in ${assetPath}`);
    }
    if (assetPath === '/data/quran.json') {
      const totalAyahs = data.reduce(
        (sum, s) => sum + (Array.isArray(s.ayahs) ? s.ayahs.length : 0),
        0
      );
      if (totalAyahs !== 6236) {
        throw new Error(`Invalid ayah count in quran.json: ${totalAyahs}`);
      }
    }
    if (assetPath === '/data/surahs.json') {
      const totalAyahs = data.reduce(
        (sum, s) => sum + (typeof s.numberOfAyahs === 'number' ? s.numberOfAyahs : 0),
        0
      );
      if (totalAyahs !== 6236) {
        throw new Error(`Invalid numberOfAyahs sum in surahs.json: ${totalAyahs}`);
      }
    }
    return true;
  }

  if (assetPath === '/manifest.webmanifest') {
    const manifest = JSON.parse(new TextDecoder('utf-8').decode(buffer));
    if (!manifest || typeof manifest !== 'object' || !manifest.name) {
      throw new Error('Invalid manifest.webmanifest structure');
    }
    return true;
  }

  if (assetPath === '/icon.svg') {
    const text = new TextDecoder('utf-8').decode(buffer);
    if (!text.includes('<svg')) {
      throw new Error('Invalid SVG content for /icon.svg');
    }
    return true;
  }

  if (assetPath.endsWith('.png')) {
    const bytes = new Uint8Array(buffer);
    if (
      bytes.length < 8 ||
      bytes[0] !== 0x89 ||
      bytes[1] !== 0x50 ||
      bytes[2] !== 0x4e ||
      bytes[3] !== 0x47
    ) {
      throw new Error(`Invalid PNG signature for ${assetPath}`);
    }
    return true;
  }

  if (isHtmlAsset) {
    const text = new TextDecoder('utf-8').decode(buffer);
    if (!text.includes('<div id="root">')) {
      throw new Error(`Invalid HTML shell for ${assetPath}`);
    }
    return true;
  }

  return true;
}

async function verifyPrecacheComplete(cache) {
  for (const asset of STATIC_PRECACHE) {
    const matched = await cache.match(asset);
    if (!matched) return false;
    try {
      await validateAssetResponse(asset, matched);
    } catch {
      return false;
    }
  }
  return true;
}

function parseCandidateRetryIndex(candidateKey, baseCacheName) {
  if (typeof candidateKey !== 'string' || typeof baseCacheName !== 'string') {
    return null;
  }
  if (candidateKey === baseCacheName) {
    return 0;
  }
  const prefix = `${baseCacheName}-r`;
  if (!candidateKey.startsWith(prefix)) {
    return null;
  }
  const suffix = candidateKey.slice(prefix.length);
  if (!/^[1-9]\d*$/.test(suffix)) {
    return null;
  }
  const parsed = Number.parseInt(suffix, 10);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : null;
}

async function verifySealedCacheCandidate(cache, candidateKey, expectedIdentity) {
  const parsedRetryIndex = parseCandidateRetryIndex(
    candidateKey,
    expectedIdentity.baseCacheName
  );
  if (parsedRetryIndex === null) {
    return false;
  }

  const sealRes = await cache.match(VERIFIED_CACHE_SEAL);
  if (!sealRes) {
    return false;
  }

  let seal;
  try {
    seal = await sealRes.json();
  } catch {
    return false;
  }

  if (
    !seal ||
    typeof seal !== 'object' ||
    seal.swVersion !== expectedIdentity.swVersion ||
    seal.codeHash !== expectedIdentity.codeHash ||
    seal.baseCacheName !== expectedIdentity.baseCacheName ||
    seal.installCacheName !== candidateKey ||
    typeof seal.retryIndex !== 'number' ||
    !Number.isInteger(seal.retryIndex) ||
    seal.retryIndex !== parsedRetryIndex
  ) {
    return false;
  }

  return await verifyPrecacheComplete(cache);
}

async function getSwIdentity() {
  if (!swIdentityPromise) {
    swIdentityPromise = (async () => {
      const identitySource = [
        `v=${SW_VERSION}`,
        `prefix=${CACHE_PREFIX}`,
        `assets=${STATIC_PRECACHE.join(',')}`,
        `hashes=${JSON.stringify(TRUSTED_ASSET_SHA256)}`,
        `owned=${isOwnedByAppServiceWorker.toString()}`,
        `retryParser=${parseCandidateRetryIndex.toString()}`,
        `validate=${validateAssetResponse.toString()}`,
        `verify=${verifyPrecacheComplete.toString()}`,
        `seal=${verifySealedCacheCandidate.toString()}`,
        `resolve=${resolveCommittedCacheName.toString()}`,
        `trusted=${serveTrustedDataAsset.toString()}`,
        `install=${handleInstall.toString()}`,
        `activate=${handleActivate.toString()}`,
        `fetch=${handleFetch.toString()}`
      ].join('|');

      const fullHex = await computeSha256Hex(identitySource);
      const codeHash = fullHex.slice(0, 16);
      const baseCacheName = `${CACHE_PREFIX}${SW_VERSION}-${codeHash}`;

      return Object.freeze({
        swVersion: SW_VERSION,
        codeHash,
        baseCacheName
      });
    })();
  }
  return swIdentityPromise;
}

async function resolveCommittedCacheName() {
  const identity = await getSwIdentity();

  if (activeCommittedCacheName) {
    const existingKeys = await caches.keys();
    if (existingKeys.includes(activeCommittedCacheName)) {
      const cache = await caches.open(activeCommittedCacheName);
      if (await verifySealedCacheCandidate(cache, activeCommittedCacheName, identity)) {
        return activeCommittedCacheName;
      }
    }
    activeCommittedCacheName = null;
  }

  const allKeys = await caches.keys();
  const candidates = allKeys.filter(
    (k) => parseCandidateRetryIndex(k, identity.baseCacheName) !== null
  );

  const validCandidates = [];
  for (const candidateKey of candidates) {
    const cache = await caches.open(candidateKey);
    if (await verifySealedCacheCandidate(cache, candidateKey, identity)) {
      validCandidates.push(candidateKey);
    }
  }

  if (validCandidates.length !== 1) {
    return null;
  }

  activeCommittedCacheName = validCandidates[0];
  return activeCommittedCacheName;
}

function buildJsonResponseFromBytes(bytes) {
  return new Response(bytes.slice(0), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-SW-Integrity': 'sha256-verified'
    }
  });
}

function loadAndVerifyTrustedAssetBytes(assetPath, request, targetCacheName) {
  const existingPromise = trustedAssetPromiseMap.get(assetPath);
  if (existingPromise) {
    return existingPromise;
  }

  const verificationPromise = (async () => {
    const cache = await caches.open(targetCacheName);
    const cachedRes = await cache.match(assetPath);

    if (cachedRes) {
      try {
        await validateAssetResponse(assetPath, cachedRes.clone());
        const buf = await cachedRes.arrayBuffer();
        return new Uint8Array(buf);
      } catch (cacheErr) {
        console.warn(`[SW] Corrupted cached copy detected for ${assetPath}, attempting network repair:`, cacheErr);
        await cache.delete(assetPath);
      }
    }

    const netRes = await fetch(request, { cache: 'no-store' });
    await validateAssetResponse(assetPath, netRes.clone());
    await safeCachePut(cache, assetPath, netRes.clone());
    const buf = await netRes.arrayBuffer();
    return new Uint8Array(buf);
  })().catch((err) => {
    trustedAssetPromiseMap.delete(assetPath);
    throw err;
  });

  trustedAssetPromiseMap.set(assetPath, verificationPromise);
  return verificationPromise;
}

async function serveTrustedDataAsset(request, assetPath, targetCacheName) {
  try {
    const verifiedBytes = await loadAndVerifyTrustedAssetBytes(
      assetPath,
      request,
      targetCacheName
    );
    return buildJsonResponseFromBytes(verifiedBytes);
  } catch (err) {
    console.error(`[SW] Failed to serve trusted asset ${assetPath}:`, err);
    return new Response(
      JSON.stringify({ error: 'Trusted data asset unavailable or failed integrity check' }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      }
    );
  }
}

const handleInstall = (event) => {
  const isFirstInstall = !self.registration.active;

  event.waitUntil(
    (async () => {
      const identity = await getSwIdentity();
      const { baseCacheName } = identity;

      const preExistingKeys = await caches.keys();
      const preExistingKeySet = new Set(preExistingKeys);

      let installCacheName = baseCacheName;
      let createdStrictlyByThisAttempt = false;
      let retryIndex = 0;

      if (preExistingKeySet.has(baseCacheName)) {
        const existingBaseCache = await caches.open(baseCacheName);
        const isBaseValidAndSealed = await verifySealedCacheCandidate(
          existingBaseCache,
          baseCacheName,
          identity
        );

        if (!isFirstInstall && isBaseValidAndSealed) {
          installCacheName = baseCacheName;
          createdStrictlyByThisAttempt = false;
          retryIndex = 0;
        } else {
          retryIndex = 1;
          while (preExistingKeySet.has(`${baseCacheName}-r${retryIndex}`)) {
            retryIndex++;
          }
          installCacheName = `${baseCacheName}-r${retryIndex}`;
          createdStrictlyByThisAttempt = true;
        }
      } else {
        installCacheName = baseCacheName;
        createdStrictlyByThisAttempt = true;
        retryIndex = 0;
      }

      const cache = await caches.open(installCacheName);

      try {
        console.log(`[SW v${SW_VERSION}] تثبيت الإصدار في الكاش (${installCacheName})...`);
        for (const asset of STATIC_PRECACHE) {
          if (!createdStrictlyByThisAttempt) {
            const existingMatch = await cache.match(asset);
            if (existingMatch) {
              try {
                await validateAssetResponse(asset, existingMatch);
                continue;
              } catch {
                await cache.delete(asset);
              }
            }
          }

          const response = await fetch(asset, { cache: 'no-store' });
          await validateAssetResponse(asset, response);
          const putOk = await safeCachePut(cache, asset, response.clone());
          if (!putOk) {
            throw new Error(`Quota exceeded while caching mandatory precache asset: ${asset}`);
          }

          const verified = await cache.match(asset);
          await validateAssetResponse(asset, verified);
        }

        const sealPayload = JSON.stringify({
          swVersion: identity.swVersion,
          codeHash: identity.codeHash,
          baseCacheName: identity.baseCacheName,
          installCacheName,
          retryIndex
        });

        const sealOk = await safeCachePut(
          cache,
          VERIFIED_CACHE_SEAL,
          new Response(sealPayload, {
            headers: { 'Content-Type': 'application/json' }
          })
        );
        if (!sealOk) {
          throw new Error('Failed to write VERIFIED_CACHE_SEAL');
        }

        // إبطال أي أختام قديمة في الكاشات الشقيقة لنفس الإصدار لضمان وجود مرشح مختوم وحيد فقط
        const allCurrentKeys = await caches.keys();
        for (const key of allCurrentKeys) {
          if (
            key !== installCacheName &&
            parseCandidateRetryIndex(key, baseCacheName) !== null
          ) {
            const siblingCache = await caches.open(key);
            await siblingCache.delete(VERIFIED_CACHE_SEAL);
            await siblingCache.delete(FIRST_INSTALL_MARKER);
          }
        }

        activeCommittedCacheName = installCacheName;

        if (isFirstInstall) {
          await safeCachePut(
            cache,
            FIRST_INSTALL_MARKER,
            new Response(installCacheName)
          );
          await self.skipWaiting();
        } else {
          await cache.delete(FIRST_INSTALL_MARKER);
        }
      } catch (error) {
        if (
          createdStrictlyByThisAttempt &&
          !preExistingKeySet.has(installCacheName)
        ) {
          await caches.delete(installCacheName);
        }
        throw error;
      }
    })()
  );
};

const handleActivate = (event) => {
  event.waitUntil(
    (async () => {
      const committedCacheName = await resolveCommittedCacheName();
      if (!committedCacheName) {
        console.warn(
          `[SW v${SW_VERSION}] لم يتم العثور على كاش مختوم ومكتمل؛ تم إلغاء حذف الكاشات القديمة حفاظاً على الأمان.`
        );
        return;
      }

      const currentCache = await caches.open(committedCacheName);
      const isCurrentReady = await verifyPrecacheComplete(currentCache);
      if (!isCurrentReady) {
        return;
      }

      const keys = await caches.keys();
      await Promise.all(
        keys.map((key) => {
          if (isOwnedByAppServiceWorker(key) && key !== committedCacheName) {
            console.log(`[SW v${SW_VERSION}] حذف كاش قديم تابع للتطبيق:`, key);
            return caches.delete(key);
          }
          return Promise.resolve(false);
        })
      );

      const marker = await currentCache.match(FIRST_INSTALL_MARKER);
      if (marker) {
        const markerValue = (await marker.text()).trim();
        await currentCache.delete(FIRST_INSTALL_MARKER);
        if (markerValue === committedCacheName) {
          await self.clients.claim();
        }
      }
    })()
  );
};

const handleFetch = (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Never intercept non-GET, non-HTTP(S), or Vite dev/source module requests
  if (
    req.method !== 'GET' ||
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.startsWith('/@') ||
    /\.(?:tsx?|jsx)$/.test(url.pathname)
  ) {
    return;
  }

  // ملفات الأذان الرسمية من مستودع التطبيق: تُخزّن محلياً لتعمل فوراً حتى في وضع السكون
  const isAdhanAudioRequest =
    url.pathname.endsWith('.mp3') &&
    (url.pathname.includes('/public/audio/adhan/') || url.pathname.startsWith('/audio/adhan/'));

  if (isAdhanAudioRequest) {
    event.respondWith(
      (async () => {
        const audioCache = await caches.open(ADHAN_AUDIO_CACHE);
        const cached = await audioCache.match(req.url);
        if (cached) return cached;
        try {
          const netRes = await fetch(req);
          if (netRes && netRes.status === 200) {
            await safeCachePut(audioCache, req.url, netRes.clone());
          }
          return netRes;
        } catch {
          return new Response(JSON.stringify({ error: 'Adhan audio unavailable offline' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      })()
    );
    return;
  }

  if (
    url.pathname.endsWith('.mp3') ||
    url.hostname.includes('everyayah.com') ||
    url.hostname.includes('mp3quran.net') ||
    url.hostname.includes('cdn.mp3quran.net')
  ) {
    event.respondWith(
      fetch(req).catch(() => {
        return new Response(JSON.stringify({ error: 'Audio requires internet' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' }
        });
      })
    );
    return;
  }

  if (
    req.method === 'GET' &&
    url.origin === self.location.origin &&
    url.pathname in TRUSTED_ASSET_SHA256
  ) {
    event.respondWith(
      (async () => {
        const identity = await getSwIdentity();
        const targetCacheName =
          (await resolveCommittedCacheName()) || identity.baseCacheName;
        return await serveTrustedDataAsset(req, url.pathname, targetCacheName);
      })()
    );
    return;
  }

  if (url.hostname.includes('quran.app') || url.hostname.includes('quran.com')) {
    event.respondWith(
      (async () => {
        const identity = await getSwIdentity();
        const targetCacheName =
          (await resolveCommittedCacheName()) || identity.baseCacheName;
        const cache = await caches.open(targetCacheName);
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (res && res.status === 200) {
            const ct = (res.headers.get('content-type') || '').toLowerCase();
            if (!ct.includes('text/html')) {
              await safeCachePut(cache, req, res.clone());
            }
          }
          return res;
        } catch {
          return cached || new Response('Offline', { status: 503 });
        }
      })()
    );
    return;
  }

  event.respondWith(
    (async () => {
      const identity = await getSwIdentity();
      const targetCacheName =
        (await resolveCommittedCacheName()) || identity.baseCacheName;
      const cache = await caches.open(targetCacheName);

      try {
        const networkRes = await fetch(req);
        if (networkRes && networkRes.status === 200 && req.method === 'GET') {
          let canCache = true;
          if (
            url.origin === self.location.origin &&
            STATIC_PRECACHE.includes(url.pathname)
          ) {
            try {
              await validateAssetResponse(url.pathname, networkRes.clone());
            } catch {
              canCache = false;
            }
          }
          if (canCache) {
            await safeCachePut(cache, req, networkRes.clone());
          }
        }
        return networkRes;
      } catch {
        const cached = await cache.match(req);
        if (cached) return cached;
        if (req.mode === 'navigate') {
          return (await cache.match('/index.html')) || (await cache.match('/'));
        }
        return new Response('Offline', { status: 503 });
      }
    })()
  );
};

self.addEventListener('install', handleInstall);
self.addEventListener('activate', handleActivate);
self.addEventListener('fetch', handleFetch);

// ─── جدولة تنبيه الأذان في الخلفية وإشعار شاشة القفل ─────────────────────────
let scheduledAdhanTimer = null;
let cachedAdhanSchedule = null;

async function readSavedAdhanSchedule() {
  if (cachedAdhanSchedule) return cachedAdhanSchedule;
  try {
    const cache = await caches.open(ADHAN_SCHEDULE_CACHE);
    const res = await cache.match(ADHAN_SCHEDULE_KEY);
    if (!res) return null;
    cachedAdhanSchedule = await res.json();
    return cachedAdhanSchedule;
  } catch {
    return null;
  }
}

async function saveAdhanSchedule(payload) {
  cachedAdhanSchedule = payload;
  try {
    const cache = await caches.open(ADHAN_SCHEDULE_CACHE);
    await safeCachePut(
      cache,
      ADHAN_SCHEDULE_KEY,
      new Response(JSON.stringify(payload), {
        headers: { 'Content-Type': 'application/json' }
      })
    );
  } catch {
    // ignore storage errors
  }
}

async function hasPrayerAlreadyFired(fireId) {
  try {
    const cache = await caches.open(ADHAN_SCHEDULE_CACHE);
    const res = await cache.match(ADHAN_FIRED_KEY);
    if (!res) return false;
    const list = await res.json();
    return Array.isArray(list) && list.includes(fireId);
  } catch {
    return false;
  }
}

async function markPrayerFired(fireId) {
  try {
    const cache = await caches.open(ADHAN_SCHEDULE_CACHE);
    const res = await cache.match(ADHAN_FIRED_KEY);
    let list = [];
    if (res) {
      const parsed = await res.json();
      if (Array.isArray(parsed)) list = parsed;
    }
    if (!list.includes(fireId)) {
      list.push(fireId);
      if (list.length > 30) list = list.slice(-30);
      await safeCachePut(
        cache,
        ADHAN_FIRED_KEY,
        new Response(JSON.stringify(list), {
          headers: { 'Content-Type': 'application/json' }
        })
      );
    }
  } catch {
    // ignore
  }
}

async function showAdhanLockScreenNotification(prayer, cityName) {
  const fireId = `${prayer.key}_${prayer.timestamp}`;
  if (await hasPrayerAlreadyFired(fireId)) return;
  await markPrayerFired(fireId);

  const query = `?adhan_prayer=${encodeURIComponent(prayer.key)}&adhan_time=${encodeURIComponent(prayer.time12Ar || '')}`;

  const options = {
    body: `وقت الصلاة: ${prayer.time12Ar || ''} · ${cityName || ''}${prayer.voiceName ? ` — ${prayer.voiceName}` : ''}`,
    icon: '/logo.png',
    badge: '/logo.png',
    dir: 'rtl',
    lang: 'ar',
    tag: `rooh-adhan-${prayer.key}`,
    renotify: true,
    requireInteraction: true,
    silent: false,
    vibrate: [400, 200, 400, 200, 400],
    actions: [
      { action: 'stop-adhan', title: 'إيقاف الأذان' },
      { action: 'open-adhan', title: 'فتح شاشة الأذان' }
    ],
    data: {
      url: `/${query}`,
      prayerKey: prayer.key,
      prayerName: prayer.nameAr,
      time12Ar: prayer.time12Ar || ''
    }
  };

  await self.registration.showNotification(`حان الآن موعد أذان ${prayer.nameAr}`, options);

  // إشعار أي نافذة مفتوحة أو في الخلفية لفتح شاشة الأذان الكاملة وتشغيل الصوت فوراً
  try {
    const windowClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windowClients) {
      client.postMessage({
        type: 'ADHAN_TIME_ENTERED',
        prayerKey: prayer.key,
        prayerName: prayer.nameAr,
        time12Ar: prayer.time12Ar || ''
      });
    }
  } catch {
    // ignore client messaging errors
  }
}

async function evaluateAndScheduleNextAdhan(schedule) {
  if (scheduledAdhanTimer) {
    clearTimeout(scheduledAdhanTimer);
    scheduledAdhanTimer = null;
  }

  if (!schedule || !schedule.masterEnabled || !Array.isArray(schedule.prayers)) {
    return;
  }

  const now = Date.now();
  const enabledPrayers = schedule.prayers
    .filter((p) => p && p.enabled && typeof p.timestamp === 'number')
    .sort((a, b) => a.timestamp - b.timestamp);

  // إذا دخل وقت صلاة خلال آخر 90 ثانية ولم يُطلق تنبيهها بعد، أطلقه فوراً
  for (const prayer of enabledPrayers) {
    const diff = now - prayer.timestamp;
    if (diff >= 0 && diff <= 90 * 1000) {
      await showAdhanLockScreenNotification(prayer, schedule.cityName);
    }
  }

  // جدولة أقرب صلاة قادمة خلال الـ 24 ساعة المقبلة
  const nextPrayer = enabledPrayers.find((p) => p.timestamp > now);
  if (!nextPrayer) return;

  const delayMs = nextPrayer.timestamp - now;
  // تجنب تخطي الحد الأقصى الآمن لـ setTimeout
  const safeDelay = Math.min(delayMs, 6 * 60 * 60 * 1000);
  scheduledAdhanTimer = setTimeout(() => {
    void (async () => {
      const latest = await readSavedAdhanSchedule();
      await evaluateAndScheduleNextAdhan(latest);
    })();
  }, safeDelay + 250);
}

// ─── جدولة تنبيهات الأذكار اليومية (الصباح، المساء، النوم) بشعار التطبيق ────
let scheduledAzkarTimer = null;
let cachedAzkarSchedule = null;

async function readSavedAzkarSchedule() {
  if (cachedAzkarSchedule) return cachedAzkarSchedule;
  try {
    const cache = await caches.open(ADHAN_SCHEDULE_CACHE);
    const res = await cache.match(AZKAR_SCHEDULE_KEY);
    if (!res) return null;
    cachedAzkarSchedule = await res.json();
    return cachedAzkarSchedule;
  } catch {
    return null;
  }
}

async function saveAzkarSchedule(payload) {
  cachedAzkarSchedule = payload;
  try {
    const cache = await caches.open(ADHAN_SCHEDULE_CACHE);
    await safeCachePut(
      cache,
      AZKAR_SCHEDULE_KEY,
      new Response(JSON.stringify(payload), {
        headers: { 'Content-Type': 'application/json' }
      })
    );
  } catch {
    // ignore storage errors
  }
}

async function showAzkarReminderNotification(reminder) {
  const fireId = `azkar_${reminder.key}_${reminder.timestamp}`;
  if (await hasPrayerAlreadyFired(fireId)) return;
  await markPrayerFired(fireId);

  const options = {
    body: reminder.body || 'حان موعد الأذكار المباركة في تطبيق روح وريحان',
    icon: '/logo.png',
    badge: '/logo.png',
    dir: 'rtl',
    lang: 'ar',
    tag: `rooh-azkar-${reminder.key}`,
    renotify: true,
    requireInteraction: false,
    vibrate: [250, 120, 250],
    data: {
      url: reminder.url || `/?open_azkar=${reminder.key}`,
      openAzkar: reminder.key
    }
  };

  await self.registration.showNotification(reminder.title || 'روح وريحان', options);
}

async function evaluateAndScheduleNextAzkar(schedule) {
  if (scheduledAzkarTimer) {
    clearTimeout(scheduledAzkarTimer);
    scheduledAzkarTimer = null;
  }

  if (!schedule || !Array.isArray(schedule.reminders)) {
    return;
  }

  const now = Date.now();
  const enabledReminders = schedule.reminders
    .filter((r) => r && r.enabled && typeof r.timestamp === 'number')
    .sort((a, b) => a.timestamp - b.timestamp);

  // إطلاق أي تذكير دخل موعده خلال آخر دقيقتين ولم يُطلق بعد
  for (const reminder of enabledReminders) {
    const diff = now - reminder.timestamp;
    if (diff >= 0 && diff <= 120 * 1000) {
      await showAzkarReminderNotification(reminder);
    }
  }

  const nextReminder = enabledReminders.find((r) => r.timestamp > now);
  if (!nextReminder) return;

  const safeDelay = Math.min(nextReminder.timestamp - now, 6 * 60 * 60 * 1000);
  scheduledAzkarTimer = setTimeout(() => {
    void (async () => {
      const latest = await readSavedAzkarSchedule();
      await evaluateAndScheduleNextAzkar(latest);
    })();
  }, safeDelay + 250);
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'SCHEDULE_ADHAN' && data.payload) {
    event.waitUntil(
      (async () => {
        await saveAdhanSchedule(data.payload);
        await evaluateAndScheduleNextAdhan(data.payload);
      })()
    );
  } else if (data.type === 'SCHEDULE_AZKAR_REMINDERS' && data.payload) {
    event.waitUntil(
      (async () => {
        await saveAzkarSchedule(data.payload);
        await evaluateAndScheduleNextAzkar(data.payload);
      })()
    );
  } else if (data.type === 'CLEAR_ADHAN_NOTIFICATIONS') {
    event.waitUntil(
      self.registration.getNotifications().then((notifications) => {
        for (const n of notifications) {
          if (n.tag && n.tag.startsWith('rooh-adhan-')) {
            n.close();
          }
        }
      })
    );
  }
});

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'rooh-adhan-check') {
    event.waitUntil(
      (async () => {
        const [adhanSchedule, azkarSchedule] = await Promise.all([
          readSavedAdhanSchedule(),
          readSavedAzkarSchedule()
        ]);
        await evaluateAndScheduleNextAdhan(adhanSchedule);
        await evaluateAndScheduleNextAzkar(azkarSchedule);
      })()
    );
  }
});

self.addEventListener('push', (event) => {
  let data = {
    title: 'روح وريحان: تذكير الأذكار',
    body: 'حان الآن موعد الأذكار المباركة',
    url: '/'
  };

  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: '/logo.png',
    badge: '/logo.png',
    dir: 'rtl',
    lang: 'ar',
    tag: 'azkar-push-notification',
    vibrate: [200, 100, 200, 100, 200],
    data: { url: data.url || '/' }
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener('notificationclick', (event) => {
  const action = event.action;
  const notifData = event.notification.data || {};
  event.notification.close();

  if (action === 'stop-adhan') {
    event.waitUntil(
      clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
        for (const client of windowClients) {
          client.postMessage({ type: 'STOP_ADHAN' });
        }
      })
    );
    return;
  }

  const targetUrl = notifData.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          if (notifData.prayerKey) {
            client.postMessage({
              type: 'OPEN_ADHAN_SCREEN',
              prayerKey: notifData.prayerKey,
              prayerName: notifData.prayerName,
              time12Ar: notifData.time12Ar || ''
            });
          } else if (notifData.openAzkar) {
            client.postMessage({
              type: 'OPEN_AZKAR_CATEGORY',
              category: notifData.openAzkar
            });
          }
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
