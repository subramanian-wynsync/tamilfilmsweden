// Resolve visitor location. Order: CDN headers (Cloudflare / Vercel / Netlify) → optional geoip-lite.
// geoip-lite is only used when ANALYTICS_GEOIP=on and the package is installed (it uses ~100 MB RAM).
let geoip = null;
let geoipTried = false;

const loadGeoip = async () => {
  if (geoipTried) return geoip;
  geoipTried = true;
  if (process.env.ANALYTICS_GEOIP !== "on") return null;
  try {
    geoip = (await import("geoip-lite")).default;
  } catch {
    console.warn("ANALYTICS_GEOIP=on but geoip-lite is not installed (npm i geoip-lite)");
  }
  return geoip;
};

export const clientIp = (req) => {
  const fwd = (req.headers["x-forwarded-for"] || "").toString().split(",")[0].trim();
  return (req.headers["cf-connecting-ip"] || fwd || req.socket?.remoteAddress || "").toString().replace(/^::ffff:/, "");
};

export const maskIp = (ip = "") => {
  if (!ip) return "";
  if (ip.includes(".")) return ip.split(".").slice(0, 3).concat("0").join(".");
  return ip.split(":").slice(0, 3).join(":") + "::";
};

const decode = (v) => {
  if (!v) return "";
  try { return decodeURIComponent(String(v)); } catch { return String(v); }
};

let regionNames = null;
const countryName = (code) => {
  if (!code || code === "XX" || code === "T1") return "Unknown";
  try {
    regionNames ||= new Intl.DisplayNames(["en"], { type: "region" });
    return regionNames.of(code.toUpperCase()) || code;
  } catch {
    return code;
  }
};

export const lookupGeo = async (req, ip) => {
  const h = req.headers;
  const code = h["cf-ipcountry"] || h["x-vercel-ip-country"] || h["x-country"] || "";
  if (code) {
    return {
      country: countryName(String(code)),
      region: decode(h["cf-region"] || h["x-vercel-ip-country-region"] || ""),
      city: decode(h["cf-ipcity"] || h["x-vercel-ip-city"] || ""),
    };
  }
  const g = await loadGeoip();
  const hit = g?.lookup(ip);
  if (hit) return { country: countryName(hit.country), region: hit.region || "", city: hit.city || "" };
  return { country: "Unknown", region: "", city: "" };
};
