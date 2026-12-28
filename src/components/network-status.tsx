"use client";

import { useEffect, useState } from "react";

export function NetworkStatus() {
  const [offline, setOffline] = useState(false);
  const [reconnected, setReconnected] = useState(false);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();

    const onOffline = () => {
      setReconnected(false);
      setOffline(true);
    };
    const onOnline = () => {
      setOffline(false);
      setReconnected(true);
    };

    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  useEffect(() => {
    if (!reconnected) {
      return;
    }
    const timer = window.setTimeout(() => setReconnected(false), 4000);
    return () => window.clearTimeout(timer);
  }, [reconnected]);

  if (!offline && !reconnected) {
    return null;
  }

  return (
    <p className="network-status" role="status" aria-live="polite">
      {offline
        ? "You are offline. Your details stay on this page."
        : "You are back online."}
    </p>
  );
}
