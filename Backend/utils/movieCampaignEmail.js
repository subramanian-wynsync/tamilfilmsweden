// Promotional email sent to subscribers when a new movie is added (and on "resend last campaign").
const TZ = "Europe/Stockholm";
const CINEMA = { name: "ThumbaScreen", address: "Utbildningsvägen 2A, 147 40 Tumba" };
const UNSUBSCRIBE_BASE = process.env.CAMPAIGN_UNSUBSCRIBE_URL || "https://sweden-main-now.onrender.com/campaignmail/unsubscribe";

const esc = (v = "") =>
  String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const upcomingShows = (shows = []) =>
  shows
    .filter((s) => !s.isCancelled && s.date && s.time)
    .map((s) => ({ date: new Date(s.date), time: s.time }))
    .sort((a, b) => a.date - b.date || a.time.localeCompare(b.time));

export const buildMovieCampaignEmail = (movie, recipientEmail) => {
  const title = esc(movie.title);
  const shows = upcomingShows(movie.shows);
  const fmt = (d) => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: TZ });

  const showRows = shows.length
    ? shows.map((s) => `<li style="margin:4px 0;">📅 ${fmt(s.date)} &nbsp; ⏰ ${esc(s.time)}</li>`).join("")
    : "";

  const bookingLine =
    movie.status === "Coming Soon"
      ? `Ticket booking opens soon${movie.releaseDate ? ` — release ${fmt(new Date(movie.releaseDate))}` : ""}. Follow www.tamilfilm.se for the booking date.`
      : shows.length
        ? "Ticket booking is open now!"
        : "Ticket booking opens as soon as screenings are announced on www.tamilfilm.se.";

  const poster = movie.posters?.[0]
    ? `<img src="${esc(movie.posters[0])}" alt="${title}" style="width:100%;display:block" />`
    : "";

  return {
    subject: `🎬 New Movie – ${movie.title} – Book Your Tickets Now!`,
    html: `
    <div style="font-family:Arial,sans-serif;padding:20px;background:#f4f4f4">
      <div style="max-width:600px;margin:auto;background:#fff;border-radius:10px;overflow:hidden;color:#333;line-height:1.55">
        ${poster}
        <div style="padding:22px">
          <h2 style="margin:0 0 6px">🎬 New Movie – Book Your Tickets Now!</h2>
          <h3 style="margin:0 0 12px;color:#0072ff">${title}</h3>
          <p style="font-weight:bold;color:#047857">${esc(bookingLine)}</p>
          ${showRows ? `<p style="margin:12px 0 4px"><strong>Screenings</strong></p><ul style="padding-left:18px;margin:0">${showRows}</ul>` : ""}
          <p style="margin:12px 0">📍 <strong>Cinema:</strong> ${CINEMA.name}, ${CINEMA.address}</p>

          <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;padding:14px 16px;margin:16px 0">
            <p style="margin:0 0 6px"><strong>Enjoy 20 SEK OFF per ticket</strong> when you book and collect your tickets directly from the Video Speed store!</p>
            <p style="margin:0">📍 Video Speed Store, Vårby allé 14, 143 40 Vårby gård, Stockholm<br/>
            🚇 Metro: Red Line – Vårby gård station</p>
          </div>

          <p>🌐 Movie information &amp; online booking: <a href="https://www.tamilfilm.se">www.tamilfilm.se</a></p>
          <p style="text-align:center;margin:20px 0">
            <a href="https://www.tamilfilm.se" target="_blank"
               style="padding:12px 26px;background:#e50914;color:#fff;border-radius:6px;text-decoration:none;font-weight:bold">Book Tickets</a>
          </p>
          ${movie.trailer ? `<p style="text-align:center"><a href="${esc(movie.trailer)}" target="_blank" style="color:#e50914;font-weight:bold">▶ Watch Trailer</a></p>` : ""}
          <p style="font-weight:bold">Don't miss out! Book your tickets today!</p>
          <p>Presented by Sweden Tamil Film</p>
          <hr/>
          <p style="font-size:12px;text-align:center">
            Don't want these emails?
            <a href="${UNSUBSCRIBE_BASE}?email=${encodeURIComponent(recipientEmail)}">Unsubscribe</a>
          </p>
        </div>
      </div>
    </div>`,
  };
};
