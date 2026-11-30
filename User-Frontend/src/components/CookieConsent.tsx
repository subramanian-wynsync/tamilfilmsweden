import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

// Stores the visitor's cookie choice. Analytics only runs when consent === "all".
const KEY = "tfs_cookie_consent";
const OPEN_EVENT = "tfs:open-cookie-settings";
export type CookieConsentValue = "all" | "necessary";

export const getCookieConsent = (): CookieConsentValue | null => {
  try {
    const v = localStorage.getItem(KEY);
    return v === "all" || v === "necessary" ? v : null;
  } catch {
    return null;
  }
};

export const openCookieSettings = () => window.dispatchEvent(new Event(OPEN_EVENT));

const CookieConsent = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!getCookieConsent()) setOpen(true);
    const handler = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, handler);
    return () => window.removeEventListener(OPEN_EVENT, handler);
  }, []);

  const choose = (value: CookieConsentValue) => {
    try {
      localStorage.setItem(KEY, value);
    } catch {
      /* storage unavailable — choice applies to this visit only */
    }
    window.dispatchEvent(new CustomEvent("tfs:cookie-consent", { detail: value }));
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[100] p-4">
      <div className="mx-auto max-w-3xl rounded-2xl bg-[#0f1729] p-5 text-white shadow-2xl">
        <p className="font-semibold">Cookie settings</p>
        <p className="mt-1 text-sm text-white/70">
          We use necessary cookies to run bookings and log-in. With your permission we also collect
          anonymous visit statistics to improve the website. Read our{" "}
          <Link to="/privacy-policy" className="underline">Privacy Policy</Link>.
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button
            onClick={() => choose("necessary")}
            className="rounded-full border border-white/30 px-5 py-2 text-sm font-semibold hover:bg-white/10"
          >
            Necessary only
          </button>
          <button
            onClick={() => choose("all")}
            className="rounded-full bg-gradient-to-r from-[#0072ff] to-[#00c6a7] px-5 py-2 text-sm font-semibold"
          >
            Accept all
          </button>
        </div>
      </div>
    </div>
  );
};

export default CookieConsent;
