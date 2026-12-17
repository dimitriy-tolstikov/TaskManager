self.addEventListener("push", (event) => {
  const fallback = { title: "Task Manager", body: "" };
  const data = event.data ? event.data.json() : fallback;
  const options = {
    body: data.body ?? "",
    icon: "/file.svg",
    data: { url: data.url ?? "/" },
  };
  event.waitUntil(self.registration.showNotification(data.title ?? fallback.title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? "/";
  event.waitUntil(self.clients.openWindow(url));
});
