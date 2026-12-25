self.addEventListener("push", function (event) {
  const data = event.data ? event.data.json() : {};

  const title = data.title || "LEGIT HUB";

  const options = {
    body: data.message || "You have a new update!",
    icon: "/apple-touch-icon.jpg",
    badge: "/apple-touch-icon.jpg",
    data: {
      url: "/"
    }
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();

  event.waitUntil(
    clients.openWindow("/")
  );
});
