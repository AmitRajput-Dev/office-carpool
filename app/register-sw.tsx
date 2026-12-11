"use client";

import { useEffect } from "react";

export function RegisterServiceWorker(): null {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch((err: unknown) => {
      console.error("Service worker registration failed", err);
    });
  }, []);
  return null;
}
