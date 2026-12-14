// Cache the published application bundle separately from user and report data.
(function () {
    'use strict';

    const base = new URL('./', location.href);
    const runtime = new URL('platform-runtime.js', base);
    const cacheName = 'chengtong-platform-runtime-v1:' + base.pathname;
    const mirrorPath = /^\/gh\/limenglifei\/chengtong-ai-investment-risk-prototype@[0-9a-f]{40}\/chengtong\/platform-runtime\.js$/;

    function eligible(version, sri) {
        const local = base.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname);
        return (base.protocol === 'https:' || local) && window.isSecureContext &&
            !!window.caches && !!window.crypto?.subtle &&
            /^[0-9a-f]{16}$/.test(version) && /^sha384-[A-Za-z0-9+/]{64}$/.test(sri);
    }

    function keyFor(version, sri) {
        const key = new URL(runtime);
        key.searchParams.set('v', version);
        key.searchParams.set('integrity', sri);
        return key.href;
    }

    function allowedSource(url, version) {
        if (url.username || url.password || url.hash) return false;
        if (url.origin === base.origin && url.pathname === runtime.pathname) {
            return url.search === '?v=' + version;
        }
        return ['https://cdn.jsdelivr.net', 'https://gcore.jsdelivr.net'].includes(url.origin) &&
            mirrorPath.test(url.pathname) && !url.search;
    }

    async function verifiedBytes(response, sri) {
        if (!response || response.status !== 200) return null;
        const bytes = await response.arrayBuffer();
        const digest = new Uint8Array(await crypto.subtle.digest('SHA-384', bytes));
        return 'sha384-' + btoa(String.fromCharCode(...digest)) === sri ? bytes : null;
    }

    async function restore(version, sri) {
        try {
            if (window.__ctPlatformReady) return true;
            if (window.__ctPlatformMounted || !eligible(version, sri)) return false;
            const cache = await caches.open(cacheName);
            const key = keyFor(version, sri);
            const stored = await cache.match(key);
            if (!stored) return false;
            const bytes = await verifiedBytes(stored, sri);
            if (!bytes) {
                await cache.delete(key);
                return false;
            }
            // Other tabs or the parallel network loaders may have won during the digest.
            if (!window.__ctPlatformMounted && !window.__ctPlatformReady) {
                const script = document.createElement('script');
                // A native inline classic script preserves the document base for relative imports.
                script.textContent = new TextDecoder('utf-8', {fatal: true}).decode(bytes);
                document.head.appendChild(script);
                script.remove();
            }
            return !!window.__ctPlatformReady;
        } catch {
            return false;
        }
    }

    async function remember(version, sri, successfulURL) {
        try {
            if (!window.__ctPlatformReady || !eligible(version, sri)) return;
            const url = new URL(successfulURL, base);
            if (!allowedSource(url, version)) return;
            const cache = await caches.open(cacheName);
            const key = keyFor(version, sri);
            if (await verifiedBytes(await cache.match(key), sri)) return;

            const response = await fetch(url.href, {
                credentials: 'omit', mode: 'cors', redirect: 'error', referrerPolicy: 'no-referrer',
                cache: 'force-cache', integrity: sri
            });
            const bytes = await verifiedBytes(response, sri);
            if (!bytes) return;
            await cache.put(key, new Response(bytes, {headers: {'Content-Type': 'application/javascript; charset=utf-8'}}));

            // Keep the current and previous versions available for overlapping deployments.
            const keys = await cache.keys();
            const previous = keys.filter(request => request.url !== key);
            await Promise.all(previous.slice(0, -1).map(request => cache.delete(request)));
        } catch {
            // CacheStorage and quota restrictions leave the normal network loader in charge.
        }
    }

    window.ctRuntimeCache = Object.freeze({restore, remember});
}());

