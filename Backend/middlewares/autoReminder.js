import { EMAIL_SENDER, EMAIL_REPLY_TO } from "../utils/emailIdentity.js";
import cron from "node-cron";
import Brevo from "@getbrevo/brevo";
import Booking from "../Models/Booking.js";
import Movie from "../Models/Movies.js";
import MovieGroup from "../Models/currentMovie.js";

// Customers get exactly ONE reminder: the day before the screening.
// (The 2-days-before and same-day "popcorn" emails were removed — they made the
// QR code hard to find. The QR code stays in the original booking confirmation.)

const brevoClient = new Brevo.TransactionalEmailsApi();
brevoClient.authentications["apiKey"].apiKey = process.env.BREVO_API_KEY;

const TIMEZONE = "Europe/Stockholm";
const REMINDER_DAYS_BEFORE = 1;

const escapeHtml = (v = "") =>
  String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Calendar-day difference in Stockholm time
const stockholmDay = (d) => new Date(new Date(d).toLocaleDateString("en-CA", { timeZone: TIMEZONE }));
const daysUntil = (showDate, now = new Date()) =>
  Math.round((stockholmDay(showDate) - stockholmDay(now)) / 86400000);

export const buildReminderEmail = (booking) => {
  const movie = escapeHtml(booking.movieName);
  const date = new Date(booking.date).toLocaleDateString("en-GB", {
    weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: TIMEZONE,
  });
  const seats = booking.seatNumbers?.length
    ? booking.seatNumbers.map((s) => `Row ${s.row}, Seat ${s.seat}`).join(", ")
    : "Not assigned";

  return {
    subject: `Movie ${booking.movieName} Reminder – Get Ready for Your Movie! 🎬`,
    html: `
      <div style="font-family:Arial,sans-serif;background:#f6f9fc;padding:20px;">
        <div style="max-width:620px;margin:0 auto;background:#fff;border-radius:10px;padding:28px;color:#333;line-height:1.6;">
          <p>Dear Customer,</p>
          <p>We look forward to welcoming you to the movie <strong>${movie}</strong>!</p>
          <div style="background:#f8f9fa;padding:14px 18px;border-radius:8px;margin:16px 0;">
            <p style="margin:4px 0;"><strong>Date:</strong> ${date}</p>
            <p style="margin:4px 0;"><strong>Time:</strong> ${escapeHtml(booking.timing)}</p>
            <p style="margin:4px 0;"><strong>Seats:</strong> ${escapeHtml(seats)}</p>
          </div>
          <p>Enjoy a selection of our delicious traditional snacks and drinks, available for purchase at the cinema:</p>
          <p>☕ Masala Tea, 🥟 Mutton Rolls, 🥬 Veg Rolls, 🍘 Vadai, 🍩 Sweet Bonda, 🥤 Soft Drinks</p>
          <p>Experience the taste of our traditional snacks while enjoying your movie!</p>
          <div style="background:#fff4e5;border-left:4px solid #f59e0b;padding:12px 16px;border-radius:6px;margin:18px 0;">
            <p style="margin:0 0 6px;"><strong>Important – QR Code Required for Check-In</strong></p>
            <p style="margin:0;">You must present your QR code when checking in at the cinema. You can find your QR code in the
            original booking confirmation email you received when you booked your tickets. Please have it ready when you
            arrive to ensure a smooth and quick check-in.</p>
          </div>
          <p>We look forward to seeing you!</p>
          <p>Best regards,<br/>Sweden Tamil Film<br/><a href="https://www.tamilfilm.se">www.tamilfilm.se</a></p>
        </div>
      </div>`,
  };
};

async function sendMail(to, { subject, html }) {
  try {
    await brevoClient.sendTransacEmail({
      sender: EMAIL_SENDER,
      replyTo: EMAIL_REPLY_TO,
      to: [{ email: to }],
      subject,
      htmlContent: html,
    });
    console.log(`📩 Reminder email sent → ${to}`);
    return true;
  } catch (err) {
    console.error(`❌ Failed to send to ${to}:`, err.message);
    return false;
  }
}

export async function runReminderJob(now = new Date()) {
  console.log("⏰ Running screening reminder job...");
  const activeGroup = await MovieGroup.findOne();
  const activeMovieIds = activeGroup ? activeGroup.movies.map(String) : [];

  const bookings = await Booking.find({
    isCancelled: { $ne: true },
    paymentStatus: { $ne: "cancelled" },
    movieId: { $in: activeMovieIds },
  });

  const movieCache = new Map();
  let sent = 0;
  for (const booking of bookings) {
    if (daysUntil(booking.date, now) !== REMINDER_DAYS_BEFORE) continue;

    if (!movieCache.has(booking.movieId)) movieCache.set(booking.movieId, await Movie.findById(booking.movieId));
    const movie = movieCache.get(booking.movieId);
    const show = movie?.shows?.find(
      (s) => new Date(s.date).toDateString() === new Date(booking.date).toDateString() && s.time === booking.timing
    );
    if (!show || show.isCancelled) continue;

    if (await sendMail(booking.email, buildReminderEmail(booking))) sent++;
  }
  console.log(`✅ Reminder job finished — ${sent} email(s) sent.`);
  return sent;
}

export function startAutoReminder() {
  // 10:00 Stockholm time, once a day
  cron.schedule("0 10 * * *", () => runReminderJob().catch((e) => console.error("Reminder job failed:", e)), {
    timezone: TIMEZONE,
  });
}

// Kept for manual testing from a script/console only (no public HTTP route).
export const manualTriggerAutoReminder = () => runReminderJob();
