self.addEventListener('push', (event) => {
  const { title, body, kind } = event.data.json()
  event.waitUntil(self.registration.showNotification(title, { body, icon: '/apple-icon', tag: kind === 'volts' ? 'volts' : 'light', renotify: true }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((open) => (open.length ? open[0].focus() : self.clients.openWindow('/'))),
  )
})
