"use client";

import { useEffect } from "react";

// Портал-бар: канонический скрипт лежит на portal.*. Подключаем его после маунта
// (useEffect), а не тегом в head: статичный скрипт в head до гидратации Next
// вызывает hydration mismatch (#418), и React сносит DOM-узлы бара.
export function PortalBarLoader() {
  useEffect(() => {
    if (window.__portalBarLoaded) return;
    // On localhost / IP-literal hosts the portal bar is meaningless: it derives
    // module subdomains from the hostname ("127.0.0.1" -> base "0.0.1"), so its
    // links are broken there. Skipping it also avoids the 44px layout shift
    // when the bar inserts itself at the top of <body> after first paint
    // (breaks e2e layout-stability assertions on 127.0.0.1).
    const { hostname } = window.location;
    if (
      hostname === "localhost" ||
      !hostname.includes(".") ||
      /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)
    ) {
      return;
    }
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
