import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { backend_url } from "@/config";
import { getCookieConsent } from "./CookieConsent";

// Sends one anonymous page view per route change — only when the visitor chose "Accept all".
const rid = () =>
  (typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36));

const getId = (storage: Storage, key: string) => {
  try {
    let v = storage.getItem(key);
    if (!v) {
      v = rid();
      storage.setItem(key, v);
    }
    return v;
  } catch {
    return rid();
  }
};

const PageTracker = () => {
  const { pathname } = useLocation();
  const [consent, setConsent] = useState(getCookieConsent());

  useEffect(() => {
    const onChange = (e: Event) => setConsent((e as CustomEvent).detail);
    window.addEventListener("tfs:cookie-consent", onChange);
    return () => window.removeEventListener("tfs:cookie-consent", onChange);
  }, []);

  useEffect(() => {
    if (consent !== "all") return;
    const body = JSON.stringify({
      visitorId: getId(localStorage, "tfs_vid"),
      sessionId: getId(sessionStorage, "tfs_sid"),
      path: pathname,
      title: document.title,
      referrer: document.referrer,
    });
    // Small delay so page title is set by the page component
    const t = setTimeout(() => {
      fetch(`${backend_url}/analytics/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => undefined);
    }, 300);
    return () => clearTimeout(t);
  }, [pathname, consent]);

  return null;
};

export default PageTracker;
