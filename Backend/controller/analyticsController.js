import PageView from "../Models/PageView.js";
import { clientIp, maskIp, lookupGeo } from "../utils/geo.js";

const BOT_RE = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse/i;
const clean = (v, max = 300) => String(v ?? "").slice(0, max);

// POST /analytics/track  — public, called by the website only after "Accept all" cookies
export const trackPageView = async (req, res) => {
  try {
    const ua = String(req.headers["user-agent"] || "");
    if (BOT_RE.test(ua)) return res.status(204).end();

    const { visitorId, sessionId, path, title, referrer } = req.body || {};
    if (!visitorId || !path || !String(path).startsWith("/")) return res.status(400).json({ success: false });

    const ip = clientIp(req);
    const geo = await lookupGeo(req, ip);
    let ref = clean(referrer, 500);
    try {
      if (ref) ref = new URL(ref).hostname;
    } catch { /* keep raw */ }

    await PageView.create({
      visitorId: clean(visitorId, 64),
      sessionId: clean(sessionId, 64),
      path: clean(path, 300).split("?")[0],
      title: clean(title, 200),
      referrer: ref,
      ...geo,
      ipMasked: maskIp(ip),
      device: /mobile|android|iphone/i.test(ua) ? "mobile" : /ipad|tablet/i.test(ua) ? "tablet" : "desktop",
    });
    return res.status(204).end();
  } catch (e) {
    console.error("analytics track failed:", e.message);
    return res.status(204).end(); // never break the website for analytics
  }
};

// GET /analytics/summary?from=YYYY-MM-DD&to=YYYY-MM-DD&country=&region=&path=
export const getAnalyticsSummary = async (req, res) => {
  try {
    const to = req.query.to ? new Date(`${req.query.to}T23:59:59.999Z`) : new Date();
    const from = req.query.from
      ? new Date(`${req.query.from}T00:00:00.000Z`)
      : new Date(to.getTime() - 29 * 86400000);
    const match = { createdAt: { $gte: from, $lte: to } };
    if (req.query.country) match.country = String(req.query.country);
    if (req.query.region) match.region = String(req.query.region);
    if (req.query.path) match.path = String(req.query.path);

    const tz = "Europe/Stockholm";
    const top = (field, limit = 15, extra = []) => [
      { $group: { _id: field, views: { $sum: 1 }, visitors: { $addToSet: "$visitorId" } } },
      { $project: { _id: 0, key: "$_id", views: 1, visitors: { $size: "$visitors" } } },
      ...extra,
      { $sort: { views: -1 } },
      { $limit: limit },
    ];

    const [agg] = await PageView.aggregate([
      { $match: match },
      {
        $facet: {
          totals: [{ $group: { _id: null, views: { $sum: 1 }, visitors: { $addToSet: "$visitorId" } } },
                   { $project: { _id: 0, views: 1, visitors: { $size: "$visitors" } } }],
          daily: [
            { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: tz } },
                        views: { $sum: 1 }, visitors: { $addToSet: "$visitorId" } } },
            { $project: { _id: 0, date: "$_id", views: 1, visitors: { $size: "$visitors" } } },
            { $sort: { date: 1 } },
          ],
          weekly: [
            { $group: { _id: { $dateToString: { format: "%G-W%V", date: "$createdAt", timezone: tz } },
                        views: { $sum: 1 }, visitors: { $addToSet: "$visitorId" } } },
            { $project: { _id: 0, period: "$_id", views: 1, visitors: { $size: "$visitors" } } },
            { $sort: { period: 1 } },
          ],
          monthly: [
            { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt", timezone: tz } },
                        views: { $sum: 1 }, visitors: { $addToSet: "$visitorId" } } },
            { $project: { _id: 0, period: "$_id", views: 1, visitors: { $size: "$visitors" } } },
            { $sort: { period: 1 } },
          ],
          pages: top("$path", 20),
          countries: top("$country", 20),
          regions: top({ $concat: ["$country", " · ", { $ifNull: ["$region", ""] }, " · ", { $ifNull: ["$city", ""] }] }, 20),
          referrers: top("$referrer", 10),
          devices: top("$device", 5),
          recent: [
            { $sort: { createdAt: -1 } },
            { $limit: 50 },
            { $project: { _id: 0, createdAt: 1, path: 1, country: 1, region: 1, city: 1, ipMasked: 1, device: 1, referrer: 1 } },
          ],
        },
      },
    ]);

    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
    const liveVisitors = (await PageView.distinct("visitorId", { createdAt: { $gte: fiveMinAgo } })).length;
    const filterOptions = {
      countries: (await PageView.distinct("country", { createdAt: { $gte: from, $lte: to } })).sort(),
      paths: (await PageView.distinct("path", { createdAt: { $gte: from, $lte: to } })).sort(),
    };

    return res.json({
      success: true,
      data: {
        range: { from, to },
        totals: agg.totals[0] || { views: 0, visitors: 0 },
        liveVisitors,
        daily: agg.daily,
        weekly: agg.weekly,
        monthly: agg.monthly,
        pages: agg.pages,
        countries: agg.countries,
        regions: agg.regions,
        referrers: agg.referrers.filter((r) => r.key),
        devices: agg.devices,
        recent: agg.recent,
        filterOptions,
      },
    });
  } catch (e) {
    console.error("analytics summary failed:", e);
    return res.status(500).json({ success: false, message: "Could not load analytics" });
  }
};
