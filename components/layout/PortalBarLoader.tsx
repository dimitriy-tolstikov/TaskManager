"use client";

import { useEffect } from "react";

// Портал-бар: канонический скрипт лежит на portal.*. Подключаем его после маунта
// (useEffect), а не тегом в head: статичный скрипт в head до гидратации Next
// вызывает hydration mismatch (#418), и React сносит DOM-узлы бара.
export function PortalBarLoader() {
  useEffect(() => {
    if (window.__portalBarLoaded) return;
    const script = document.createElement("script");
    script.src = "https://portal.tolstik.dev/portal-bar.js?v=2";
    script.defer = true;
    script.setAttribute("data-portal-bar", "true");
    document.head.appendChild(script);
  }, []);
  return null;
}

declare global {
  interface Window {
    __portalBarLoaded?: boolean;
  }
}
