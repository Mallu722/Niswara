// Firebase Cloud Messaging Service Worker for Niswara (निःस्वर)
// Handles incoming background push notifications on Family & Responder devices

importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyDmdvMF9WhQ38OjsyNPSRJ2bAe8CN3o1rk",
  authDomain: "niswara-29898.firebaseapp.com",
  projectId: "niswara-29898",
  storageBucket: "niswara-29898.firebasestorage.app",
  messagingSenderId: "159587952751",
  appId: "1:159587952751:web:d0299b9b5c22d7751a459a",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Background message received:', payload);

  const notificationTitle = payload.notification?.title || '🚨 NISWARA EMERGENCY ALERT';
  const notificationOptions = {
    body: payload.notification?.body || 'Covert Voice Trigger Detected! Immediate action required.',
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    tag: 'niswara-emergency-alert',
    renotify: true,
    requireInteraction: true,
    vibrate: [500, 200, 500, 200, 500, 200, 500],
    data: payload.data || { url: '/#try-live' },
    actions: [
      { action: 'track_live', title: '📍 Track Live GPS' },
      { action: 'call_112', title: '📞 ERSS-112' },
    ],
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const urlToOpen = (event.notification.data && event.notification.data.url) || '/#try-live';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
