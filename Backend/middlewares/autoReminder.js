// import cron from "node-cron";
// import Brevo from "@getbrevo/brevo";
// import Booking from "../Models/Booking.js"; // adjust path to your booking model

// // 📨 Setup Brevo client
// const brevoClient = new Brevo.TransactionalEmailsApi();
// brevoClient.authentications["apiKey"].apiKey = process.env.BREVO_API_KEY;

// // ✅ Helper: find day difference
// function daysBetween(date1, date2) {
//   const d1 = new Date(date1);
//   const d2 = new Date(date2);
//   d1.setHours(0, 0, 0, 0);
//   d2.setHours(0, 0, 0, 0);
//   return Math.round((d1 - d2) / (1000 * 60 * 60 * 24));
// }

// // ✅ Helper: send email using Brevo
// async function sendMail(to, subject, html) {
//   try {
//     await brevoClient.sendTransacEmail({
//       sender: { name: "Sweden Tamil Movie", email: process.env.BREVO_EMAIL },
//       to: [{ email: to }],
//       subject,
//       htmlContent: html,
//     });
//     console.log(`📩 Reminder email sent → ${to}`);
//   } catch (err) {
//     console.error(`❌ Failed to send to ${to}:`, err.message);
//   }
// }

// // ✅ Main auto reminder job (runs every day 8:31 AM IST)
// export function startAutoReminder() {
//   cron.schedule(
//     "48 12 * * *",
//     async () => {
//       console.log("⏰ Running auto email reminder job...");

//       const today = new Date();
//       const bookings = await Booking.find();

//       for (let booking of bookings) {
//         const movieDate = new Date(booking.date);
//         const diffDays = daysBetween(movieDate, today);

//         const seatList =
//           booking.seatNumbers && booking.seatNumbers.length
//             ? booking.seatNumbers
//                 .map((s) => `Row ${s.row}, Seat ${s.seat}`)
//                 .join(", ")
//             : "Not Assigned";

//         let subject = "";
//         let html = "";

//         if (diffDays === 2) {
//           subject = `🎬 ${booking.movieName} — 2 Days Left!`;
//           html = `
//             <div style="font-family:'Segoe UI',sans-serif;background:#0d1117;color:#fff;padding:25px;border-radius:12px;">
//               <h2 style="color:#4ea1ff;">Hi ${booking.name},</h2>
//               <p>Your movie <strong>${booking.movieName}</strong> is coming up in <b>2 days</b>!</p>
//               <p>📅 <b>Date:</b> ${movieDate.toDateString()}<br>
//                  ⏰ <b>Time:</b> ${booking.timing}<br>
//                  🎟️ <b>Seats:</b> ${seatList}</p>
//               <p>Get ready to enjoy the show 🍿</p>
//             </div>`;
//         } else if (diffDays === 1) {
//           subject = `🎟 ${booking.movieName} — Tomorrow!`;
//           html = `
//             <div style="font-family:'Segoe UI',sans-serif;background:#0d1117;color:#fff;padding:25px;border-radius:12px;">
//               <h2 style="color:#4ea1ff;">Hey ${booking.name},</h2>
//               <p>Your movie <strong>${booking.movieName}</strong> is <b>tomorrow</b>!</p>
//               <p>📅 <b>Date:</b> ${movieDate.toDateString()}<br>
//                  ⏰ <b>Time:</b> ${booking.timing}<br>
//                  🎟️ <b>Seats:</b> ${seatList}</p>
//               <p>Don’t forget your popcorn 🎥</p>
//             </div>`;
//         } else if (diffDays === 0) {
//           subject = `🍿 ${booking.movieName} — Today’s the Day!`;
//           html = `
//             <div style="font-family:'Segoe UI',sans-serif;background:#0d1117;color:#fff;padding:25px;border-radius:12px;">
//               <h2 style="color:#4ea1ff;">Hi ${booking.name},</h2>
//               <p>It’s showtime! Your movie <strong>${booking.movieName}</strong> is <b>today</b>.</p>
//               <p>📅 <b>Date:</b> ${movieDate.toDateString()}<br>
//                  ⏰ <b>Time:</b> ${booking.timing}<br>
//                  🎟️ <b>Seats:</b> ${seatList}</p>
//               <p>Enjoy the show, ${booking.name}! 💙</p>
//             </div>`;
//         }

//         if (subject && html) await sendMail(booking.email, subject, html);
//       }

//       console.log("✅ Auto email reminder finished.");
//     },
//     { timezone: "Asia/Kolkata" }
//   );
// }

// // ✅ Manual trigger (for testing)
// export async function manualTriggerAutoReminder() {
//   console.log("⚙️ Running manual test reminder job...");

//   const today = new Date();
//   const bookings = await Booking.find();

//   for (let booking of bookings) {
//     const movieDate = new Date(booking.date);
//     const diffDays = Math.round(
//       (movieDate.setHours(0, 0, 0, 0) - today.setHours(0, 0, 0, 0)) /
//         (1000 * 60 * 60 * 24)
//     );

//     let subject = "";
//     let html = "";

//     if (diffDays === 2) {
//       subject = `🎬 ${booking.movieName} — 2 Days Left!`;
//       html = `<div style="font-family:'Segoe UI',sans-serif;background:#0d1117;color:#fff;padding:25px;border-radius:12px;">
//                 <h2 style="color:#4ea1ff;">Hey ${booking.name},</h2>
//                 <p>Your movie <strong>${booking.movieName}</strong> is in <b>2 days</b>.</p>
//               </div>`;
//     } else if (diffDays === 1) {
//       subject = `🎟 ${booking.movieName} — Tomorrow!`;
//       html = `<div style="font-family:'Segoe UI',sans-serif;background:#0d1117;color:#fff;padding:25px;border-radius:12px;">
//                 <h2 style="color:#4ea1ff;">Hey ${booking.name},</h2>
//                 <p>Your movie <strong>${booking.movieName}</strong> is <b>tomorrow</b>.</p>
//               </div>`;
//     } else if (diffDays === 0) {
//       subject = `🍿 ${booking.movieName} — Today!`;
//       html = `<div style="font-family:'Segoe UI',sans-serif;background:#0d1117;color:#fff;padding:25px;border-radius:12px;">
//                 <h2 style="color:#4ea1ff;">Hey ${booking.name},</h2>
//                 <p>Your movie <strong>${booking.movieName}</strong> is <b>today</b> 🎥</p>
//               </div>`;
//     }

//     if (subject && html) {
//       await brevoClient.sendTransacEmail({
//         sender: { name: "MovieZone", email: process.env.BREVO_EMAIL },
//         to: [{ email: booking.email }],
//         subject,
//         htmlContent: html,
//       });
//       console.log(`📧 Test email sent → ${booking.email}`);
//     }
//   }

//   console.log("✅ Manual test reminder completed.");
// }

import { EMAIL_SENDER, EMAIL_REPLY_TO } from "../utils/emailIdentity.js";
import cron from "node-cron";
import Brevo from "@getbrevo/brevo";
import Booking from "../Models/Booking.js";
import Movie from "../Models/Movies.js";
import MovieGroup from "../Models/currentMovie.js";

// 📨 Setup Brevo client
const brevoClient = new Brevo.TransactionalEmailsApi();
brevoClient.authentications["apiKey"].apiKey = process.env.BREVO_API_KEY;

// Helper: find day difference
function daysBetween(date1, date2) {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  d1.setHours(0, 0, 0, 0);
  d2.setHours(0, 0, 0, 0);
  return Math.round((d1 - d2) / (1000 * 60 * 60 * 24));
}

// Helper: send email using Brevo
async function sendMail(to, subject, html) {
  try {
    await brevoClient.sendTransacEmail({
      sender: EMAIL_SENDER,
      replyTo: EMAIL_REPLY_TO,
      to: [{ email: to }],
      subject,
      htmlContent: html,
    });
    console.log(`📩 Reminder email sent → ${to}`);
  } catch (err) {
    console.error(`❌ Failed to send to ${to}:`, err.message);
  }
}

// ✅ Main auto reminder job
export function startAutoReminder() {
  cron.schedule(
    "10 9 * * *", // runs daily 12:48 PM IST
    async () => {
      console.log("⏰ Running auto email reminder job...");

      const today = new Date();

      // 1️⃣ Get all active movie IDs from MovieGroup
      const activeGroup = await MovieGroup.findOne();
      const activeMovieIds = activeGroup ? activeGroup.movies.map(String) : [];

      // 2️⃣ Fetch all bookings
      const bookings = await Booking.find();

      for (let booking of bookings) {
        // ✅ Skip if no movieId stored
        if (!booking.movieId) continue;

        // 3️⃣ Check if movie still active
        if (!activeMovieIds.includes(String(booking.movieId))) {
          console.log(`🚫 Skipping ${booking.movieName} — not in current movies`);
          continue;
        }

        // 4️⃣ Check if that specific show is cancelled
        const movie = await Movie.findById(booking.movieId);
        if (!movie) continue;

        const matchedShow = movie.shows.find(
          (s) =>
            new Date(s.date).toDateString() ===
              new Date(booking.date).toDateString() &&
            s.time === booking.timing
        );

        if (!matchedShow || matchedShow.isCancelled) {
          console.log(`🚫 Skipping ${booking.movieName} — show cancelled`);
          continue;
        }

        // ✅ All checks passed → send reminder
        const movieDate = new Date(booking.date);
        const diffDays = daysBetween(movieDate, today);

        const seatList =
          booking.seatNumbers?.length
            ? booking.seatNumbers.map((s) => `Row ${s.row}, Seat ${s.seat}`).join(", ")
            : "Not Assigned";

        let subject = "";
        let html = "";

        if (diffDays === 2) {
          subject = `🎬 ${booking.movieName} — 2 Days Left!`;
          html = `
            <div style="font-family:'Segoe UI',sans-serif;background:#0d1117;color:#fff;padding:25px;border-radius:12px;">
              <h2 style="color:#4ea1ff;">Hi ${booking.name},</h2>
              <p>Your movie <strong>${booking.movieName}</strong> is coming up in <b>2 days</b>!</p>
              <p>📅 <b>Date:</b> ${movieDate.toDateString()}<br>
                 ⏰ <b>Time:</b> ${booking.timing}<br>
                 🎟️ <b>Seats:</b> ${seatList}</p>
              <p>Get ready to enjoy the show 🍿</p>
            </div>`;
        } else if (diffDays === 1) {
          subject = `🎟 ${booking.movieName} — Tomorrow!`;
          html = `
            <div style="font-family:'Segoe UI',sans-serif;background:#0d1117;color:#fff;padding:25px;border-radius:12px;">
              <h2 style="color:#4ea1ff;">Hey ${booking.name},</h2>
              <p>Your movie <strong>${booking.movieName}</strong> is <b>tomorrow</b>!</p>
              <p>📅 <b>Date:</b> ${movieDate.toDateString()}<br>
                 ⏰ <b>Time:</b> ${booking.timing}<br>
                 🎟️ <b>Seats:</b> ${seatList}</p>
              <p>There will be rolls, Vadi, Bonda, soft drinks, and masala tea 🍿</p>
              <p>You need to arrive in time—30 minutes before the movie starts 🎬</p>
            </div>`;
        } else if (diffDays === 0) {
          subject = `🍿 ${booking.movieName} — Today’s the Day!`;
          html = `
            <div style="font-family:'Segoe UI',sans-serif;background:#0d1117;color:#fff;padding:25px;border-radius:12px;">
              <h2 style="color:#4ea1ff;">Hi ${booking.name},</h2>
              <p>It’s showtime! Your movie <strong>${booking.movieName}</strong> is <b>today</b>.</p>
              <p>📅 <b>Date:</b> ${movieDate.toDateString()}<br>
                 ⏰ <b>Time:</b> ${booking.timing}<br>
                 🎟️ <b>Seats:</b> ${seatList}</p>
              <p>Enjoy the show, ${booking.name}! 💙</p>
            </div>`;
        }

        if (subject && html) await sendMail(booking.email, subject, html);
      }

      console.log("✅ Auto email reminder finished.");
    },
    { timezone: "Asia/Kolkata" }
  );
}


// ✅ Manual trigger (for testing)
export async function manualTriggerAutoReminder() {
  console.log("⚙️ Running manual test reminder job...");

  const today = new Date();
  const bookings = await Booking.find();

  for (let booking of bookings) {
    const movieDate = new Date(booking.date);
    const diffDays = Math.round(
      (movieDate.setHours(0, 0, 0, 0) - today.setHours(0, 0, 0, 0)) /
        (1000 * 60 * 60 * 24)
    );

    let subject = "";
    let html = "";

    if (diffDays === 2) {
      subject = `🎬 ${booking.movieName} — 2 Days Left!`;
      html = `<div style="font-family:'Segoe UI',sans-serif;background:#0d1117;color:#fff;padding:25px;border-radius:12px;">
                <h2 style="color:#4ea1ff;">Hey ${booking.name},</h2>
                <p>Your movie <strong>${booking.movieName}</strong> is in <b>2 days</b>.</p>
              </div>`;
    } else if (diffDays === 1) {
      subject = `🎟 ${booking.movieName} — Tomorrow!`;
      html = `<div style="font-family:'Segoe UI',sans-serif;background:#0d1117;color:#fff;padding:25px;border-radius:12px;">
                <h2 style="color:#4ea1ff;">Hey ${booking.name},</h2>
                <p>Your movie <strong>${booking.movieName}</strong> is <b>tomorrow</b>.</p>
              </div>`;
    } else if (diffDays === 0) {
      subject = `🍿 ${booking.movieName} — Today!`;
      html = `<div style="font-family:'Segoe UI',sans-serif;background:#0d1117;color:#fff;padding:25px;border-radius:12px;">
                <h2 style="color:#4ea1ff;">Hey ${booking.name},</h2>
                <p>Your movie <strong>${booking.movieName}</strong> is <b>today</b> 🎥</p>
              </div>`;
    }

    if (subject && html) {
      await brevoClient.sendTransacEmail({
        sender: EMAIL_SENDER,
        replyTo: EMAIL_REPLY_TO,
        to: [{ email: booking.email }],
        subject,
        htmlContent: html,
      });
      console.log(`📧 Test email sent → ${booking.email}`);
    }
  }

  console.log("✅ Manual test reminder completed.");
}
