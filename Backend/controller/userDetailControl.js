import { EMAIL_SENDER, EMAIL_REPLY_TO } from "../utils/emailIdentity.js";
import Booking from "../Models/Booking.js";
import Movie from "../Models/Movies.js";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import QRCode from "qrcode";
import { Resend } from "resend";
import { v4 as uuidv4 } from "uuid";
import MovieGroup from "../Models/currentMovie.js";
import Blockedseats from "../Models/blocked.js";
import auth from "../Models/users.js"
import CampaignMail from "../Models/campaignmail.js"
import CampaignStatus from "../Models/CampaignStatus.js"
import Brevo from "@getbrevo/brevo";
import AdminUser from "../Models/adminUser.js";
import SeatLock from "../Models/SeatLock.js";


import { TransactionalEmailsApi, SendSmtpEmail } from "@getbrevo/brevo";



const resend = new Resend(process.env.BREVO_API_KEY);
const brevoClient = new Brevo.TransactionalEmailsApi();
brevoClient.authentications["apiKey"].apiKey = process.env.BREVO_API_KEY;

// ============= Cloudinary Configuration =============
cloudinary.config({
  cloud_name: "dpery9ryf",
  api_key: process.env.api_key,
  api_secret: process.env.api_pass,
});

// ============= Multer Storage Setup (Cloudinary) =============
const storage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    // Posters
    if (file.fieldname === "photos") {
      return {
        folder: "movies/posters",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
      };
    }

    // Cast images: castImages[actor], castImages[actress]...
    const castMatch = file.fieldname.match(/^castImages\[(.+)\]$/);
    if (castMatch) {
      const role = castMatch[1]; // actor / actress / villan / supporting
      return {
        folder: `movies/cast/${role}`,
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
      };
    }

    // Crew images: crewImages[director], crewImages[producer]...
    const crewMatch = file.fieldname.match(/^crewImages\[(.+)\]$/);
    if (crewMatch) {
      const role = crewMatch[1]; // director / producer / musicDirector / cinematographer
      return {
        folder: `movies/crew/${role}`,
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
      };
    }

    // fallback
    return {
      folder: "movies/others",
      allowed_formats: ["jpg", "jpeg", "png", "webp"],
    };
  },
});
export const uploadMovieFiles = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50 MB
}).any();





// ============= ADD BOOKING WITH IDEMPOTENCY & DUPLICATE PREVENTION =============
export const addBooking = async (req, res) => {
  try {
    let {
      name,
      email,
      date,
      timing,
      seatNumbers,
      movieName,
      kids,
      adult,
      totalAmount,
      paymentStatus,
      phone,
      totalSeatsSelected,
      ticketType,
      seatLayoutSets,
      movieId,
      sessionId,
      requestId // ✅ Add requestId for idempotency
    } = req.body;

    console.log("📝 Booking request received:", {
      name,
      email,
      date,
      timing,
      seatCount: seatNumbers?.length,
      movieName,
      sessionId,
      requestId
    });

    // 🛑 IDEMPOTENCY CHECK - Prevent duplicate bookings with same requestId
    if (requestId) {
      const existingRequest = await Booking.findOne({ requestId });
      if (existingRequest) {
        console.log(`🔄 Duplicate request detected: ${requestId}`);
        return res.status(400).json({
          success: false,
          message: "This booking request has already been processed.",
          duplicate: true
        });
      }
    }

    // 🧩 Step 1: Validate required fields
    if (
      !name ||
      !email ||
      !date ||
      !timing ||
      !seatNumbers ||
      !movieName ||
      !phone ||
      !totalAmount ||
      !ticketType ||
      !seatLayoutSets
    ) {
      return res.status(400).json({
        success: false,
        message: "❌ All fields are required. Please fill every detail properly.",
      });
    }

    // 🧩 Step 2: Validate seat layout format
    if (!Array.isArray(seatLayoutSets)) {
      return res.status(400).json({
        success: false,
        message: "❌ Seat layout format invalid.",
      });
    }

    // 🧩 Step 3: Normalize ticketType
    const normalizedType = ticketType.toLowerCase().replace(/\s+/g, "");
    if (normalizedType === "videospeed" || normalizedType === "video") {
      ticketType = "videoSpeed";
    } else {
      ticketType = ticketType.trim();
    }

    // 🧩 Step 4: Normalize selected seats
    const selectedSeatNumbers = seatNumbers.map((s) =>
      typeof s === "object" ? s.seat : s
    );
    console.log(`🎯 Selected seats: ${selectedSeatNumbers.join(', ')}`);

    // 🧩 Step 5: Check for conflicts (EXCLUDING current session)
    // Get existing bookings (exclude cancelled)
    const existingBookings = await Booking.find({ 
      date, 
      timing,
      isCancelled: { $ne: true }
    });
    const bookedSeats = existingBookings.flatMap((b) => b.seatNumbers.map(s => s.seat));
    console.log(`📕 Booked seats: ${bookedSeats.join(', ')}`);

    // Get locks from OTHER sessions only (exclude current session)
    const locks = await SeatLock.find({ 
      date, 
      timing,
      sessionId: { $ne: sessionId } // ✅ Exclude current session
    });
    const lockedSeats = locks.flatMap((lock) => lock.seatNumbers);
    console.log(`🔒 Locked by others: ${lockedSeats.join(', ')}`);

    // Get blocked seats
    const blockedDocs = await Blockedseats.find();
    const blockedSeats = blockedDocs.flatMap((doc) => doc.blockedseats);
    
    const unavailableSeats = [...new Set([...bookedSeats, ...lockedSeats, ...blockedSeats])];
    console.log(`🚫 Unavailable seats: ${unavailableSeats.join(', ')}`);

    // Check for overlap
    const overlap = selectedSeatNumbers.some((seat) =>
      unavailableSeats.includes(seat)
    );

    if (overlap) {
      // Clean up current session's locks
      if (sessionId) {
        await SeatLock.deleteMany({ sessionId });
        console.log(`🧹 Cleared locks for session: ${sessionId}`);
      }
      
      const overlappingSeats = selectedSeatNumbers.filter(seat => 
        unavailableSeats.includes(seat)
      );
      
      return res.status(409).json({
        success: false,
        message: `❌ Seats ${overlappingSeats.join(', ')} were just booked. Please select different seats.`,
        overlappingSeats
      });
    }

    // 🛑 DOUBLE CHECK: Verify seats are still available with database transaction
    console.log("🔐 Starting transaction for booking...");
    const session = await Booking.startSession();
    session.startTransaction();

    try {
      // Re-check with transaction to prevent race conditions
      const freshBookings = await Booking.find({ 
        date, 
        timing,
        isCancelled: { $ne: true }
      }).session(session);
      
      const freshBookedSeats = freshBookings.flatMap((b) => b.seatNumbers.map(s => s.seat));
      
      // Check again
      const freshOverlap = selectedSeatNumbers.some((seat) => 
        freshBookedSeats.includes(seat)
      );

      if (freshOverlap) {
        console.log("❌ Overlap detected during transaction!");
        await session.abortTransaction();
        session.endSession();
        
        if (sessionId) {
          await SeatLock.deleteMany({ sessionId });
        }
        
        return res.status(409).json({
          success: false,
          message: "❌ Seats were just booked. Please select different seats.",
        });
      }

      // ✅ Clear locks before booking
      if (sessionId) {
        await SeatLock.deleteMany({ sessionId });
        console.log(`🧹 Cleared locks before booking for session: ${sessionId}`);
      }

      // 🧩 Step 6: Generate booking ID
      const bookingId = "BKG-" + uuidv4().split("-")[0].toUpperCase();
      console.log(`🎫 Generated booking ID: ${bookingId}`);

      // Helper functions
      function formatDate(date) {
        const d = new Date(date);
        return d.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
      }

      // 🧩 Step 7: Map seat details
      let seatCounter = 1;
      const seatDetails = [];
      seatLayoutSets.forEach((row, rowIndex) => {
        const totalSeatsInRow = row[0];
        for (let i = 0; i < totalSeatsInRow; i++) {
          if (selectedSeatNumbers.includes(seatCounter)) {
            seatDetails.push({ row: rowIndex + 1, seat: seatCounter });
          }
          seatCounter++;
        }
      });

      console.log(`💺 Seat details: ${JSON.stringify(seatDetails)}`);

      // 🧩 Step 8: Format seats for email
      const formattedSeats = seatNumbers
        .map((s) => `R${s.row}-S${s.seat}`)
        .join(", ");

      // 🧩 Step 9: Generate QR Code
      const qrPayload = {
        bookingId,
        name,
        movieName,
        date,
        timing,
        seatDetails,
        totalAmount,
        paymentStatus,
        ticketType,
      };
      const qrDataUrl = await QRCode.toDataURL(JSON.stringify(qrPayload));
      const base64QR = qrDataUrl.split(",")[1];
      const collectorChangedFrom = ticketType;

      // 🧩 Step 10: Save booking with requestId
      const booking = new Booking({
        bookingId,
        name,
        email,
        phone,
        date,
        timing,
        movieName,
        seatNumbers,
        seatDetails,
        kids: kids || 0,
        adult: adult || 0,
        totalAmount,
        totalSeatsSelected: totalSeatsSelected || selectedSeatNumbers.length,
        ticketType,
        paymentStatus: paymentStatus || "pending",
        collectorChangedFrom,
        movieId,
        requestId, // ✅ Store requestId for idempotency
        bookingDate: new Date()
      });

      await booking.save({ session });
      await session.commitTransaction();
      session.endSession();

      console.log(`✅ Booking saved successfully: ${bookingId}`);

      // 🧩 Step 11: Save email to CampaignMail (skip if already exists)
      try {
        await CampaignMail.updateOne(
          { email: email },
          { email: email },
          { upsert: true }
        );
      } catch (err) {
        console.error("❌ Failed to save email in CampaignMail:", err.message);
      }

      // 🧩 Step 12: Send confirmation email
      try {
        const emailData = {
          sender: EMAIL_SENDER,
          replyTo: EMAIL_REPLY_TO,
          to: [{ email }],
          subject: `🎬 Your Sweden Tamil Flim Booking Confirmation — ${bookingId}`,
          htmlContent: `
        <div style="font-family: 'Segoe UI', Roboto, Arial, sans-serif; background-color: #f1f3f6; padding: 30px;">
          <div style="max-width: 640px; margin: auto; background: #ffffff; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); overflow: hidden;">
            <div style="background: linear-gradient(135deg, #007bff, #00c6ff, #00e0a8); padding: 22px 0; text-align: center;">
              <h2 style="color: #ffffff; font-size: 22px; margin: 0;">Booking Confirmation</h2>
            </div>
            <div style="padding: 30px 35px; color: #111; line-height: 1.6;">
              <p>Hello <strong>${name}</strong>,</p>
              <p>Your booking for the movie below has been successfully confirmed.</p>
              <div style="background: #f9fafc; border: 1px solid #e4e6eb; border-radius: 8px; padding: 20px;">
                <p><strong>🎬 Movie Name:</strong> ${movieName}</p>
                <p><strong>📅 Date:</strong> ${formatDate(date)}</p>
                <p><strong>⏰ Time:</strong> ${timing}</p>
                <p><strong>💳 Payment Status:</strong> ${paymentStatus || 'pending'}</p>
                <p><strong>💺 Seat Numbers:</strong> ${formattedSeats}</p>
                <p><strong>👤 Adults:</strong> ${adult || 0}</p>
                <p><strong>🧒 Extras:</strong> ${kids || 0}</p>
                <p><strong>💳 Payment Mode:</strong> ${ticketType}</p>
                <p><strong>💰 Total Amount:</strong> SEK ${totalAmount}</p>
                <p><strong>📱 Phone:</strong> ${phone}</p>
                <p><strong>🎫 Booking ID:</strong> ${bookingId}</p>
              </div>
              <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
              <p style="text-align: center; font-size: 12px; color: #666;">
                Please present this email or the QR code at the cinema entrance.
              </p>
            </div>
            <div style="background: #0a1f44; text-align: center; padding: 15px 0;">
              <p style="color: #ffffff; font-size: 12px; margin: 0;">
                © ${new Date().getFullYear()} Sweden Tamil Flim — All Rights Reserved
              </p>
            </div>
          </div>
        </div>
      `,
          attachment: [
            {
              name: "qrcode.png",
              content: base64QR,
            },
          ],
        };

        await brevoClient.sendTransacEmail(emailData);
        console.log(`✅ Booking confirmation email sent to: ${email}`);
      } catch (emailError) {
        console.error("❌ Email sending failed:", emailError.message);
        // Don't fail the booking if email fails
      }

      // 🧩 Step 13: Final response
      return res.status(201).json({
        success: true,
        message: "✅ Booking successful!",
        data: booking,
        bookingId,
        qrCode: qrDataUrl,
      });

    } catch (transactionError) {
      // Rollback transaction on error
      console.error("❌ Transaction error:", transactionError);
      await session.abortTransaction();
      session.endSession();
      
      // Clean up locks
      if (sessionId) {
        await SeatLock.deleteMany({ sessionId }).catch(console.error);
      }
      
      throw transactionError;
    }

  } catch (error) {
    console.error("❌ Booking error:", error);
    
    // Clean up locks on error
    if (req.body.sessionId) {
      await SeatLock.deleteMany({ sessionId: req.body.sessionId }).catch(console.error);
    }
    
    // Check if it's a duplicate key error
    if (error.code === 11000 && error.keyPattern?.requestId) {
      return res.status(400).json({
        success: false,
        message: "This booking has already been processed.",
        duplicate: true
      });
    }
    
    return res.status(500).json({
      success: false,
      message: "❌ Booking failed — " + error.message,
    });
  }
};






export const getBookedSeats = async (req, res) => {
  const { date, timing, theaterId = 1, sessionId } = req.query;
  try {
    // Get booked seats (exclude cancelled)
    const bookings = await Booking.find({ 
      date, 
      timing,
      isCancelled: { $ne: true }
    });
    const bookedSeats = bookings.flatMap((b) =>
      b.seatNumbers.map((s) => s.seat)
    );

    // Get locked seats
    const locks = await SeatLock.find({ date, timing, theaterId });
    
    // Separate locks by session
    const myLocks = locks.filter(lock => lock.sessionId === sessionId);
    const otherLocks = locks.filter(lock => lock.sessionId !== sessionId);
    
    const myLockedSeats = myLocks.flatMap((lock) => lock.seatNumbers);
    const otherLockedSeats = otherLocks.flatMap((lock) => lock.seatNumbers);

    // Get blocked seats
    const blockedDocs = await Blockedseats.find();
    const blockedSeats = blockedDocs.flatMap((doc) => doc.blockedseats);

    // For the frontend: show other people's locks as unavailable
    const unavailableSeats = [...bookedSeats, ...otherLockedSeats, ...blockedSeats];

    res.json({
      success: true,
      message: "Fetched unavailable seats successfully",
      data: [...new Set(unavailableSeats)],
      myLockedSeats: [...new Set(myLockedSeats)],
      lockedByOthers: [...new Set(otherLockedSeats)], // ✅ Send this
      debug: {
        totalBookings: bookings.length,
        totalLocks: locks.length,
        myLocks: myLockedSeats,
        otherLocks: otherLockedSeats,
        cancelledExcluded: bookings.filter(b => b.isCancelled).length
      }
    });
  } catch (err) {
    console.error("❌ Get booked seats error:", err);
    res.status(500).json({ error: err.message });
  }
};












// export const updatemovie = async (req, res) => {
//   try {
//     const { id } = req.params;

//     const {
//       hero,
//       heroine,
//       villain,
//       supportArtists,
//       director,
//       producer,
//       musicDirector,
//       cinematographer,
//       trailer,
//       showTimings,
//       movieType,
//       storyline,
//       premiumDate,
//       status,
//       releaseDate,
//       existingCastImages,
//       existingCrewImages,
//        userId, 
//     } = req.body;

//     const movie = await Movie.findById(id);
//     if (!movie) return res.status(404).json({ message: "Movie not found" });

//     movie.cast = {
//       actor: hero || "",
//       actress: heroine || "",
//       villan: villain || "",
//       supporting: supportArtists || "",
//     };

//     movie.crew = {
//       director: director || "",
//       producer: producer || "",
//       musicDirector: musicDirector || "",
//       cinematographer: cinematographer || "",
//     };

//     if (trailer) movie.trailer = trailer.trim();
//     if (storyline !== undefined) movie.storyline = storyline;
//     if (premiumDate) movie.premiumDate = new Date(premiumDate);
//     if (status) movie.status = status;
//     if (releaseDate) movie.releaseDate = new Date(releaseDate);
//     if (movieType !== undefined) movie.movieType = movieType;
//     // ✅ keep old cast/crew images when editing
//     if (existingCastImages) movie.castImages = JSON.parse(existingCastImages);
//     if (existingCrewImages) movie.crewImages = JSON.parse(existingCrewImages);

//     const files = req.files || [];

//     // ✅ posters only if new uploaded
//     const posterFiles = files.filter(f => f.fieldname === "photos");
//     if (posterFiles.length > 0) {
//       movie.posters = posterFiles.map(f => f.path);
//     }

//     // ✅ add new cast/crew images to existing
//     files.forEach(f => {
//       const castMatch = f.fieldname.match(/castImages\[(.*)\]/);
//       const crewMatch = f.fieldname.match(/crewImages\[(.*)\]/);

//       if (castMatch) {
//         const role = castMatch[1];
//         if (!movie.castImages[role]) movie.castImages[role] = [];
//         movie.castImages[role].push(f.path);
//       }

//       if (crewMatch) {
//         const role = crewMatch[1];
//         if (!movie.crewImages[role]) movie.crewImages[role] = [];
//         movie.crewImages[role].push(f.path);
//       }
//     });

//     // ✅ add only new shows (Now Showing only)
//     if (status === "Now Showing" && showTimings) {
//       const newShows = JSON.parse(showTimings || "[]");
//       newShows.forEach((show) => {
//         if (show.isNew) movie.shows.push(show);
//       });
//     }

//       // ✅ Track who edited this movie
//     if (userId) movie.editedBy = userId;
//     await movie.save();

//     return res.json({
//       success: true,
//       message: "Movie updated successfully",
//       movie,
//     });
//   } catch (error) {
//     console.error("Update error:", error);
//     return res.status(500).json({ success: false, message: error.message });
//   }
// };

export const updatemovie = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      hero,
      title,
      heroine,
      villain,
      supportArtists,
      director,
      producer,
      musicDirector,
      cinematographer,
      trailer,
      showTimings,
      movieType,
      storyline,
      premiumDate,
      status,
      releaseDate,
      existingCastImages,
      existingCrewImages,
      userId,
    } = req.body;

    const movie = await Movie.findById(id);
    if (!movie) return res.status(404).json({ message: "Movie not found" });
if (title) movie.title = title.trim();

    movie.cast = {
      actor: hero || "",
      actress: heroine || "",
      villan: villain || "",
      supporting: supportArtists || "",
    };

    movie.crew = {
      director: director || "",
      producer: producer || "",
      musicDirector: musicDirector || "",
      cinematographer: cinematographer || "",
    };

    if (trailer) movie.trailer = trailer.trim();
    if (storyline !== undefined) movie.storyline = storyline;
    if (premiumDate) movie.premiumDate = new Date(premiumDate);
    if (status) movie.status = status;
    if (releaseDate) movie.releaseDate = new Date(releaseDate);
    if (movieType !== undefined) movie.movieType = movieType;
    // ✅ keep old cast/crew images when editing
    if (existingCastImages) movie.castImages = JSON.parse(existingCastImages);
    if (existingCrewImages) movie.crewImages = JSON.parse(existingCrewImages);

    const files = req.files || [];

    // ✅ posters only if new uploaded
    const posterFiles = files.filter(f => f.fieldname === "photos");
    if (posterFiles.length > 0) {
      movie.posters = posterFiles.map(f => f.path);
    }

    // ✅ add new cast/crew images to existing
    files.forEach(f => {
      const castMatch = f.fieldname.match(/castImages\[(.*)\]/);
      const crewMatch = f.fieldname.match(/crewImages\[(.*)\]/);

      if (castMatch) {
        const role = castMatch[1];
        if (!movie.castImages[role]) movie.castImages[role] = [];
        movie.castImages[role].push(f.path);
      }

      if (crewMatch) {
        const role = crewMatch[1];
        if (!movie.crewImages[role]) movie.crewImages[role] = [];
        movie.crewImages[role].push(f.path);
      }
    });

    // ✅ FIXED: Update ALL shows, not just new ones
    if (status === "Now Showing" && showTimings) {
      try {
        const showsData = JSON.parse(showTimings || "[]");
        
        // Remove the isNew property before saving
        const showsToSave = showsData.map(show => {
          // Create a clean object without isNew property
          const { isNew, ...cleanShow } = show;
          return cleanShow;
        });
        
        // Replace all shows with the updated ones
        movie.shows = showsToSave;
      } catch (parseError) {
        console.error("Error parsing showTimings:", parseError);
      }
    } else if (status === "Coming Soon") {
      // Clear shows for Coming Soon movies
      movie.shows = [];
    }

    // ✅ Track who edited this movie
    if (userId) movie.editedBy = userId;
    await movie.save();

    return res.json({
      success: true,
      message: "Movie updated successfully",
      movie,
    });
  } catch (error) {
    console.error("Update error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const addMovie = async (req, res) => {
  try {
    const {
      title,
      hero,
      heroine,
      villain,
      supportArtists,
      director,
      producer,
      musicDirector,
      cinematographer,
      showTimings,
      trailer,
      movieType,
      storyline,
      premiumDate,
      status,
      releaseDate,
      userId
    } = req.body;

    if (!title || !trailer) {
      return res.status(400).json({
        success: false,
        message: "❌ Title and trailer are required.",
      });
    }

    // ✅ split uploaded files by fieldname
    const files = req.files || [];

    const posterFiles = files.filter(f => f.fieldname === "photos");
    if (posterFiles.length === 0) {
      return res.status(400).json({
        success: false,
        message: "❌ Movie posters are required.",
      });
    }

    const uploadedPosters = posterFiles.map(f => f.path);

    // ✅ collect cast/crew images from multer fieldnames
    const castImages = { actor: [], actress: [], villan: [], supporting: [] };
    const crewImages = { director: [], producer: [], musicDirector: [], cinematographer: [] };

    files.forEach(f => {
      const castMatch = f.fieldname.match(/castImages\[(.*)\]/);
      const crewMatch = f.fieldname.match(/crewImages\[(.*)\]/);

      if (castMatch) {
        const role = castMatch[1];
        if (castImages[role]) castImages[role].push(f.path);
      }
      if (crewMatch) {
        const role = crewMatch[1];
        if (crewImages[role]) crewImages[role].push(f.path);
      }
    });

    // ✅ shows only if Now Showing
    const shows =
      status === "Now Showing" && showTimings
        ? JSON.parse(showTimings)
        : [];

    const newMovie = new Movie({
      title: title.trim(),
       movieType: movieType || "",
      storyline: storyline || "",
      premiumDate: premiumDate ? new Date(premiumDate) : null,
      status: status || "Now Showing",
      releaseDate: releaseDate ? new Date(releaseDate) : null,

      cast: {
        actor: hero || "",
        actress: heroine || "",
        villan: villain || "",
        supporting: supportArtists || "",
      },

      crew: {
        director: director || "",
        producer: producer || "",
        musicDirector: musicDirector || "",
        cinematographer: cinematographer || "",
      },

      castImages,
      crewImages,

      posters: uploadedPosters,
      trailer: trailer.trim(),
      shows,
      addedBy: userId || null,
    });

    const savedMovie = await newMovie.save();

    // ✅ Check who is adding (role)

    // ✅ Handle agency allowedMovie logic
    if (userId) {
      const user = await AdminUser.findById(userId);
      if (user && user.role === "agency") {
        if (!user.allowedMovie.includes(String(savedMovie._id))) {
          user.allowedMovie.push(String(savedMovie._id));
          await user.save();
          console.log(`✅ Movie added to agency's allowed list: ${user.username}`);
        }
      }
    }


    // ✅ MovieGroup
    let movieGroup = await MovieGroup.findOne();
    if (!movieGroup) movieGroup = new MovieGroup({ movies: [] });

    movieGroup.movies.push(savedMovie._id);
    const savedGroup = await movieGroup.save();

    // ✅ Campaign
    const campaignStatus = await CampaignStatus.findOne();
    if (campaignStatus?.notifyLeads) {
      const subscribedUsers = await CampaignMail.find({ subcribe: true }).select("email -_id");
      for (const user of subscribedUsers) {
        try {
          await brevoClient.sendTransacEmail({
            sender: EMAIL_SENDER,
            replyTo: EMAIL_REPLY_TO,
            to: [{ email: user.email }],
            subject: `🎬 New Movie Released: ${title}`,
            htmlContent: `
              <div style="font-family: Arial; padding:20px; background:#f4f4f4">
                <div style="max-width:600px; margin:auto; background:#fff; border-radius:10px; overflow:hidden">
                  <img src="${uploadedPosters[0]}" style="width:100%" />
                  <div style="padding:20px">
                    <h2>Movie: ${title}</h2>
                    <p>Enjoy the show on <b> Tamil Film Sweden</b></p>

                    <p style="text-align:center">
                      <a href="https://tamilfilm.se/" target="_blank"
                         style="padding:12px 24px; background:#e50914; color:#fff; border-radius:6px; text-decoration:none">
                        Check the Movie
                      </a>
                    </p>

                    ${trailer
                ? `<p style="text-align:center">
                             <a href="${trailer}" target="_blank"
                                style="padding:12px 24px; color:#e50914; font-weight:bold">
                                Watch Trailer
                             </a>
                           </p>`
                : ""
              }

                    <hr/>
                    <p style="font-size:12px; text-align:center">
                      Unsubscribe:
                      <a href="https://sweden-main-now.onrender.com/campaignmail/unsubscribe?email=${user.email}">
                        Click here
                      </a>
                    </p>
                  </div>
                </div>
              </div>
            `,
          });
        } catch (mailErr) {
          console.error(`❌ Mail failed to ${user.email}:`, mailErr.message);
        }
      }
    }

    return res.status(201).json({
      success: true,
      message: `✅ Movie added successfully${campaignStatus?.notifyLeads ? " — campaign sent to subscribers!" : "."
        }`,
      data: { movie: savedMovie, group: savedGroup },
    });
  } catch (error) {
    console.error("❌ Error in addMovie:", error);
    return res.status(500).json({
      success: false,
      message: "❌ Failed to add movie — " + error.message,
    });
  }
};



export const addShow = async (req, res) => {
  try {
    const { title, showTimings ,userId} = req.body;

    if (!title)
      return res.status(400).json({ success: false, message: "Movie ID is required" });

    const shows = typeof showTimings === "string" ? JSON.parse(showTimings) : showTimings;

    const movie = await Movie.findById(title);
    if (!movie)
      return res.status(404).json({ success: false, message: "Movie not found" });

    movie.shows = [...movie.shows, ...shows];
     if (userId) movie.editedBy = userId;
    const updatedMovie = await movie.save();
    res.status(200).json({
      success: true,
      message: "Show timings added successfully",
      data: updatedMovie,
    });
  } catch (error) {
    console.error("Error in addShow:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};








// ✅ Update collector access (allow or deny)
export const updateCollectorAccess = async (req, res) => {
  try {
    const { id } = req.params;
    const { access } = req.body;

    if (!["allowed", "denied"].includes(access)) {
      return res.status(400).json({ success: false, message: "Invalid access type" });
    }

    const collector = await auth.findByIdAndUpdate(id, { access }, { new: true });
    if (!collector)
      return res.status(404).json({ success: false, message: "Collector not found" });

    res.status(200).json({ success: true, message: `Collector access set to ${access}`, collector });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ✅ Delete collector
export const deleteCollector = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await auth.findByIdAndDelete(id);

    if (!deleted)
      return res.status(404).json({ success: false, message: "Collector not found" });

    res.status(200).json({ success: true, message: "Collector deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// export const updateSeatsBeforePayment = async (req, res) => {
//   try {
//     const { bookingId } = req.params;
//     const { updatedSeats } = req.body;

//     // 🔍 Validate input
//     if (!bookingId)
//       return res.status(400).json({ success: false, message: "Booking ID is required" });
//     if (!updatedSeats || !Array.isArray(updatedSeats) || updatedSeats.length === 0)
//       return res.status(400).json({ success: false, message: "Updated seats cannot be empty" });

//     // 🧾 Find booking
//     const booking = await Booking.findOne({ bookingId });
//     if (!booking)
//       return res.status(404).json({ success: false, message: "Booking not found" });

//     // ❌ Block update if already paid
//     if (booking.paymentStatus !== "pending") {
//       return res.status(403).json({
//         success: false,
//         message: "Seats cannot be updated after payment",
//       });
//     }

//     // 🧮 Old values
//     let { adult = 0, kids = 0, totalSeatsSelected = 0 } = booking;
//     const oldSeatsCount = totalSeatsSelected || (adult + kids);
//     const newSeatsCount = updatedSeats.length;
//     const seatsRemoved = oldSeatsCount - newSeatsCount;

//     // 🧾 Get prices
//     const show = await Movie.findById(booking.movieId).then(movie =>
//       movie?.shows?.find(
//         s =>
//           new Date(s.date).toDateString() === new Date(booking.date).toDateString() &&
//           s.time === booking.timing
//       )
//     );

//     if (!show) {
//       return res.status(404).json({ success: false, message: "Show not found for this booking" });
//     }

//     const priceSet =
//       show.prices?.[booking.ticketType?.toLowerCase()] ||
//       show.collectors?.find(c => c.collectorName === booking.ticketType);

//     if (!priceSet) {
//       return res.status(400).json({ success: false, message: "Price info not found for this ticket type" });
//     }

//     const { adult: adultPrice = 0, kids: kidsPrice = 0 } = priceSet;

//     // 🧩 Adjust counts
//     let newAdults = adult;
//     let newKids = kids;

//     if (seatsRemoved > 0) {
//       let remainingToRemove = seatsRemoved;

//       // remove from kids first
//       const kidsRemoved = Math.min(newKids, remainingToRemove);
//       newKids -= kidsRemoved;
//       remainingToRemove -= kidsRemoved;

//       // then remove from adults
//       const adultsRemoved = Math.min(newAdults, remainingToRemove);
//       newAdults -= adultsRemoved;
//     }

//     const newTotal = newAdults * adultPrice + newKids * kidsPrice;

//     // 🧾 Update booking document
//     booking.seatNumbers = updatedSeats;
//     booking.totalSeatsSelected = newSeatsCount;
//     booking.adult = newAdults;
//     booking.kids = newKids;
//     booking.totalAmount = newTotal;

//     await booking.save();

//     res.status(200).json({
//       success: true,
//       message: "✅ Seats and total amount updated successfully",
//       data: {
//         bookingId,
//         totalSeatsSelected: newSeatsCount,
//         adult: newAdults,
//         kids: newKids,
//         adultPrice,
//         kidsPrice,
//         totalAmount: newTotal,
//       },
//     });
//   } catch (error) {
//     console.error("Seat update error:", error);
//     res.status(500).json({
//       success: false,
//       message: "Server error while updating seats",
//       error: error.message,
//     });
//   }
// };

export const updateSeatsBeforePayment = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { updatedSeats, adult, kids, totalSeatsSelected, ticketType } = req.body;

    // 🔍 Validate input
    if (!bookingId)
      return res.status(400).json({ success: false, message: "Booking ID is required" });
    if (!updatedSeats || !Array.isArray(updatedSeats) || updatedSeats.length === 0)
      return res.status(400).json({ success: false, message: "Updated seats cannot be empty" });

    // 🧾 Find booking
    const booking = await Booking.findOne({ bookingId });
    if (!booking)
      return res.status(404).json({ success: false, message: "Booking not found" });

    // ❌ Block update if already paid
    if (booking.paymentStatus !== "pending") {
      return res.status(403).json({
        success: false,
        message: "Seats cannot be updated after payment",
      });
    }

    // Use provided adult/kids counts or calculate from booking
    const newAdults = adult !== undefined ? adult : booking.adult;
    const newKids = kids !== undefined ? kids : booking.kids;
    const newSeatsCount = totalSeatsSelected !== undefined ? totalSeatsSelected : updatedSeats.length;

    // 🧾 Get prices - FIXED: Use the ticket type from request or booking
    const ticketTypeToUse = ticketType || booking.ticketType;
    
    const show = await Movie.findById(booking.movieId).then(movie =>
      movie?.shows?.find(
        s =>  
          new Date(s.date).toDateString() === new Date(booking.date).toDateString() &&
          s.time === booking.timing
      )
    );

    if (!show) {
      return res.status(404).json({ success: false, message: "Show not found for this booking" });
    }

    // Try multiple ways to find price information
    let priceSet = null;
    
    // Method 1: Check prices object with exact match
    if (show.prices && show.prices[ticketTypeToUse]) {
      priceSet = show.prices[ticketTypeToUse];
    }
    // Method 2: Check prices with lowercase match
    else if (show.prices && show.prices[ticketTypeToUse?.toLowerCase()]) {
      priceSet = show.prices[ticketTypeToUse.toLowerCase()];
    }
    // Method 3: Check collectors array
    else if (show.collectors && Array.isArray(show.collectors)) {
      priceSet = show.collectors.find(c => 
        c.collectorName === ticketTypeToUse || 
        c.collectorName?.toLowerCase() === ticketTypeToUse?.toLowerCase()
      );
    }
    // Method 4: Use default price structure if available
    else if (show.prices && show.prices.default) {
      priceSet = show.prices.default;
    }
    // Method 5: Use first available price set
    else if (show.prices && Object.keys(show.prices).length > 0) {
      const firstKey = Object.keys(show.prices)[0];
      priceSet = show.prices[firstKey];
    }

    if (!priceSet) {
      // Log available price options for debugging
      console.error('Available price options:', {
        prices: show.prices,
        collectors: show.collectors,
        requestedTicketType: ticketTypeToUse,
        bookingTicketType: booking.ticketType
      });
      
      return res.status(400).json({ 
        success: false, 
        message: `Price info not found for ticket type: "${ticketTypeToUse}". Available options: ${Object.keys(show.prices || {}).join(', ')} or collectors: ${show.collectors?.map(c => c.collectorName).join(', ')}` 
      });
    }

    const { adult: adultPrice = 0, kids: kidsPrice = 0 } = priceSet;

    // Calculate new total
    const newTotal = (newAdults * adultPrice) + (newKids * kidsPrice);

    // 🧾 Update booking document
    booking.seatNumbers = updatedSeats;
    booking.totalSeatsSelected = newSeatsCount;
    booking.adult = newAdults;
    booking.kids = newKids;
    booking.totalAmount = newTotal;
    
    // Update ticket type if provided
    if (ticketType && ticketType !== booking.ticketType) {
      booking.ticketType = ticketType;
    }

    await booking.save();

    res.status(200).json({
      success: true,
      message: "✅ Seats and total amount updated successfully",
      data: {
        bookingId,
        totalSeatsSelected: newSeatsCount,
        adult: newAdults,
        kids: newKids,
        adultPrice,
        kidsPrice,
        totalAmount: newTotal,
      },
    });
  } catch (error) {
    console.error("Seat update error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while updating seats",
      error: error.message,
    });
  }
};

export const resendLastMovieCampaign = async (req, res) => {
  try {
    console.log("\n🎬 Resending last movie campaign...\n");

    // ✅ Check Brevo config
    if (!process.env.BREVO_API_KEY || !process.env.BREVO_EMAIL) {
      return res.status(400).json({
        success: false,
        message: "❌ Brevo credentials missing in .env file",
      });
    }

    // ✅ Fetch the latest movie
    const lastMovie = await Movie.findOne().sort({ createdAt: -1 });
    if (!lastMovie) {
      return res.status(404).json({
        success: false,
        message: "❌ No movies found in the database.",
      });
    }

    // ✅ Get all subscribed users
    const subscribedUsers = await CampaignMail.find({ subcribe: true }).select("email -_id");
    if (subscribedUsers.length === 0) {
      return res.status(404).json({
        success: false,
        message: "❌ No subscribed users found.",
      });
    }

    let sentCount = 0;
    let failedEmails = [];

    console.log(`📩 Sending campaign for: ${lastMovie.title}`);
    console.log(`🎥 Poster: ${lastMovie.posters[0]}`);
    console.log(`▶️ Trailer: ${lastMovie.trailer || "None"}\n`);

    for (const user of subscribedUsers) {
      try {
        await brevoClient.sendTransacEmail({
          sender: EMAIL_SENDER,
          replyTo: EMAIL_REPLY_TO,
          to: [{ email: user.email }],
          subject: `🎬 New Movie Released: ${lastMovie.title}`,
          htmlContent: `
            <div style="font-family: Arial; padding:20px; background:#f4f4f4">
              <div style="max-width:600px; margin:auto; background:#fff; border-radius:10px; overflow:hidden">
                <img src="${lastMovie.posters[0]}" style="width:100%" />
                <div style="padding:20px">
                  <h2>Movie: ${lastMovie.title}</h2>
                  <p>Enjoy the show on <b>TAMIL MOVIE SWEDEN</b></p>

                  <p style="text-align:center">
                    <a href="https://tamilfilm.se/" target="_blank"
                       style="padding:12px 24px; background:#e50914; color:#fff; border-radius:6px; text-decoration:none">
                      Check the Movie
                    </a>
                  </p>

                  ${
                    lastMovie.trailer
                      ? `<p style="text-align:center">
                           <a href="${lastMovie.trailer}" target="_blank"
                              style="padding:12px 24px; color:#e50914; font-weight:bold">
                              Watch Trailer
                           </a>
                         </p>`
                      : ""
                  }

                  <hr/>
                  <p style="font-size:12px; text-align:center">
                    Unsubscribe:
                    <a href="https://sweden-main-now.onrender.com/campaignmail/unsubscribe?email=${user.email}">
                      Click here
                    </a>
                  </p>
                </div>
              </div>
            </div>
          `,
        });

        sentCount++;
        console.log(`✅ Sent to: ${user.email}`);
      } catch (err) {
        failedEmails.push(user.email);
        console.error(`❌ Failed to send to ${user.email}:`, err.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: `✅ Campaign sent for "${lastMovie.title}"`,
      data: {
        movie: lastMovie,
        totalSubscribers: subscribedUsers.length,
        sent: sentCount,
        failed: failedEmails.length,
        failedEmails,
      },
    });
  } catch (error) {
    console.error("❌ Error in resendLastMovieCampaign:", error);
    return res.status(500).json({
      success: false,
      message: "❌ Failed to resend campaign — " + error.message,
    });
  }
};



// ============= LOCK SEATS (5 MINUTES FIXED) =============
// ============= LOCK SEATS (FIXED - 5 MINUTES) =============
export const lockSeats = async (req, res) => {
  console.log("🔒 lockSeats called!");
  console.log("📝 Request body:", req.body);
  
  try {
    const { date, timing, seatNumbers, sessionId, theaterId = 1 } = req.body;

    if (!date || !timing || !seatNumbers || !sessionId) {
      console.log("❌ Missing fields:", { date, timing, seatNumbers, sessionId });
      return res.status(400).json({
        success: false,
        message: "Missing required fields: date, timing, seatNumbers, sessionId"
      });
    }

    console.log(`🔍 Checking locks for session: ${sessionId}`);
    
    // Check if this session already has a lock
    const existingSessionLock = await SeatLock.findOne({ sessionId });
    
    // Check if any of these seats are already locked by OTHER sessions or booked
    const existingLocks = await SeatLock.find({ 
      date, 
      timing, 
      theaterId,
      sessionId: { $ne: sessionId } // Exclude current session
    });
    const lockedSeats = existingLocks.flatMap(lock => lock.seatNumbers);
    console.log(`🔒 Other locked seats:`, lockedSeats);
    
    const existingBookings = await Booking.find({ 
      date, 
      timing, 
      isCancelled: { $ne: true } 
    });
    const bookedSeats = existingBookings.flatMap(b => 
      b.seatNumbers.map(s => s.seat)
    );
    console.log(`📕 Booked seats:`, bookedSeats);
    
    const allUnavailable = [...lockedSeats, ...bookedSeats];
    const overlap = seatNumbers.some(seat => allUnavailable.includes(seat));
    
    if (overlap) {
      console.log("❌ Overlap detected! Seats already taken.");
      return res.status(409).json({
        success: false,
        message: "Some seats are already taken or being selected by another user"
      });
    }
    
    // If session already has a lock, update it (keep original createdAt)
    if (existingSessionLock) {
      console.log("🔄 Updating existing lock for session");
      
      // Keep original createdAt to maintain 5-minute limit
      const originalCreatedAt = existingSessionLock.createdAt;
      
      await SeatLock.updateOne(
        { sessionId },
        { 
          seatNumbers,
          date,
          timing,
          theaterId,
          expiresAt: existingSessionLock.expiresAt // Keep original expiry
        }
      );
      
      console.log(`✅ Lock updated for session: ${sessionId}`);
      console.log(`⏰ Original expiry: ${existingSessionLock.expiresAt}`);
      
      return res.json({ 
        success: true, 
        message: "Seats lock updated successfully",
        expiresAt: existingSessionLock.expiresAt
      });
    }
    
    // Create new lock with FIXED 5 minute expiration
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000); // Exactly 5 minutes
    
    const newLock = await SeatLock.create({
      date,
      timing,
      seatNumbers,
      sessionId,
      theaterId,
      createdAt: now,
      expiresAt: expiresAt
    });
    
    console.log(`✅ Lock created for session: ${sessionId}`);
    console.log(`⏰ Will expire at: ${expiresAt} (5 minutes)`);
    
    res.json({ 
      success: true, 
      message: "Seats locked successfully for 5 minutes",
      expiresAt: expiresAt
    });
  } catch (error) {
    console.error("❌ Lock seats error:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

// ============= RENEW LOCK (NO EXTENSION) =============
export const renewLock = async (req, res) => {
  console.log("🔔 renewLock called!");
  
  try {
    const { sessionId } = req.body;
    
    if (!sessionId) {
      return res.status(400).json({ 
        success: false, 
        message: "sessionId required" 
      });
    }

    const lock = await SeatLock.findOne({ sessionId });
    
    if (!lock) {
      return res.status(404).json({
        success: false,
        message: "No active lock found. Please select seats again.",
        expired: true
      });
    }

    const now = new Date();

    // Check if lock has expired
    if (lock.expiresAt && now > lock.expiresAt) {
      await SeatLock.deleteOne({ sessionId });
      return res.status(404).json({
        success: false,
        message: "Lock has expired. Please select seats again.",
        expired: true
      });
    }

    // Return remaining time WITHOUT extending
    const remainingMs = lock.expiresAt.getTime() - now.getTime();
    const remainingSeconds = Math.max(0, Math.floor(remainingMs / 1000));
    
    res.json({ 
      success: true, 
      message: "Lock is still active",
      expiresAt: lock.expiresAt,
      remainingTime: remainingSeconds
    });
  } catch (error) {
    console.error("❌ Renew lock error:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

// ============= UNLOCK SEATS =============
export const unlockSeats = async (req, res) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId) {
      return res.status(400).json({ success: false, message: "sessionId required" });
    }
    await SeatLock.deleteMany({ sessionId });
    res.json({ success: true, message: "Seats unlocked" });
  } catch (error) {
    console.error("❌ Unlock seats error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};