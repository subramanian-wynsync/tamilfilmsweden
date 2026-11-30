import Movies from "../Models/Movies.js";

// Map any stored payment-method spelling to the key used in show.prices
// ("online" | "videoSpeed") or return the collector name unchanged.
export const normalizeMethod = (value = "") => {
  const v = String(value).trim();
  const lower = v.toLowerCase().replace(/\s+/g, "");
  if (!v) return "";
  if (lower === "online" || lower === "admin") return "online";
  if (lower === "videospeed" || lower === "video") return "videoSpeed";
  return v;
};

export const findShowForBooking = async (booking) => {
  if (!booking?.movieId) return null;
  const movie = await Movies.findById(booking.movieId);
  return (
    movie?.shows?.find(
      (s) =>
        new Date(s.date).toDateString() === new Date(booking.date).toDateString() &&
        s.time === booking.timing
    ) || null
  );
};

// Returns { adultPrice, kidsPrice, method } for the booking's current (or overridden) method.
export const resolveUnitPrices = async (booking, methodOverride) => {
  const show = await findShowForBooking(booking);
  if (!show) throw Object.assign(new Error("Show not found for this booking"), { status: 404 });

  const candidates = [methodOverride, booking.collectorChangedFrom, booking.ticketType]
    .map(normalizeMethod)
    .filter(Boolean);

  for (const method of candidates) {
    if (method === "online" || method === "videoSpeed") {
      const p = show.prices?.[method];
      if (p) return { adultPrice: Number(p.adult) || 0, kidsPrice: Number(p.kids) || 0, method };
    } else {
      const c = show.collectors?.find((x) => x.collectorName?.toLowerCase() === method.toLowerCase());
      if (c) return { adultPrice: Number(c.adult) || 0, kidsPrice: Number(c.kids) || 0, method: c.collectorName };
    }
  }
  throw Object.assign(
    new Error(`Price info not found for "${candidates[0] || "unknown"}" on this show`),
    { status: 400 }
  );
};

// Make adult + kids always equal the number of seats (extra seats are counted as adults).
export const reconcileCounts = (seatCount, adult, kids) => {
  let k = Math.max(0, Math.min(Number(kids) || 0, seatCount));
  let a = Math.max(0, Number(adult) || 0);
  if (a + k !== seatCount) a = seatCount - k;
  return { adult: a, kids: k };
};

export const computeTotal = (adult, kids, { adultPrice, kidsPrice }) =>
  (Number(adult) || 0) * adultPrice + (Number(kids) || 0) * kidsPrice;
