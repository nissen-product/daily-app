
const CACHE_NAME = "gyomu-kanri-v3";

const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./manifest.json"
];

/* =========================
   Firebase Cloud Messaging
========================= */

importScripts(
  "https://www.gstatic.com/firebasejs/12.3.0/firebase-app-compat.js"
);

importScripts(
  "https://www.gstatic.com/firebasejs/12.3.0/firebase-messaging-compat.js"
);

firebase.initializeApp({
  apiKey: "AIzaSyA7ihB1-aqHXlZ0Hz8ZNz9OWbilUTAvy7o",
  authDomain: "gyomu-kanri-2acaf.firebaseapp.com",
  projectId: "gyomu-kanri-2acaf",
  storageBucket: "gyomu-kanri-2acaf.firebasestorage.app",
  messagingSenderId: "265801141421",
  appId: "1:265801141421:web:fdd61594aedbdc419c0a24"
});

const messaging = firebase.messaging();

/* バックグラウンド通知 */

messaging.onBackgroundMessage((payload) => {

  console.log(
    "[firebase-messaging-sw.js] Background message:",
    payload
  );

  const notificationTitle =
    payload.notification?.title || "業務管理";

  const notificationOptions = {
    body:
      payload.notification?.body ||
      "新しい通知があります。",
    icon: "./logo.png",
    badge: "./logo.png"
  };

  self.registration.showNotification(
    notificationTitle,
    notificationOptions
  );
});


/* =========================
   キャッシュの初期設定
========================= */

self.addEventListener("install", event => {

  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(FILES_TO_CACHE))
  );

  self.skipWaiting();
});


/* =========================
   古いキャッシュの削除
========================= */

self.addEventListener("activate", event => {

  event.waitUntil(

    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )

  );

  self.clients.claim();
});


/* =========================
   ページの読み込み
   HTMLは最新を優先
========================= */

self.addEventListener("fetch", event => {

  const request = event.request;

  // GET以外は通常通信
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  // 外部サイトやGASはキャッシュ対象外
  if (url.origin !== self.location.origin) {
    return;
  }

  const isPage =
    request.mode === "navigate" ||
    url.pathname.endsWith("/index.html");

  if (isPage) {

    // HTMLはネットから最新を取得
    event.respondWith(

      fetch(request)
        .then(response => {

          if (response.ok) {
            const copy = response.clone();

            caches.open(CACHE_NAME)
              .then(cache => cache.put(request, copy));
          }

          return response;

        })
        .catch(() =>

          caches.match(request).then(cached =>

            cached ||
            caches.match("./index.html") ||
            caches.match("./")

          )

        )

    );

    return;
  }

  // その他のファイルはキャッシュを優先
  event.respondWith(

    caches.match(request)
      .then(response =>

        response || fetch(request)

      )

  );

});
