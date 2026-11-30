
import { EMAIL_SENDER, EMAIL_REPLY_TO } from "../utils/emailIdentity.js";
import Booking from "../Models/Booking.js";
import Movies from "../Models/Movies.js";
import QRCode from "qrcode";
import auth from "../Models/users.js";
import Brevo from "@getbrevo/brevo";
import mongoose from "mongoose";

import SnackOrder from "../Models/snackOrderModel.js"
import { resolveUnitPrices, computeTotal } from "../utils/pricing.js";

// Delete booking permanently with snack orders
export const deleteBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    
    // Get user role and info from request body (sent from frontend)
    const { userRole, userId, userName } = req.body || {};
    
    console.log(`🗑️ User attempting to delete: ${userName} (${userRole}) - Booking: ${bookingId}`);
    
    // Check if user is admin
    if (userRole !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Only admin users can delete bookings.",
      });
    }
    
    if (!bookingId) {
      return res.status(400).json({
        success: false,
        message: "Booking ID is required",
      });
    }

    // 1. Find the booking first
    const booking = await Booking.findOne({ bookingId });
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    // Store booking info for logging
    const bookingInfo = {
      id: booking.bookingId,
      name: booking.name,
      email: booking.email,
      amount: booking.totalAmount,
      date: booking.date,
      movie: booking.movieName,
    };

    // 2. Delete associated snack orders
    let snackOrdersDeleted = 0;
    try {
      const snackDeleteResult = await SnackOrder.deleteMany({ bookingId });
      snackOrdersDeleted = snackDeleteResult.deletedCount;
      console.log(`🍿 Deleted ${snackOrdersDeleted} snack orders for booking ${bookingId}`);
    } catch (snackError) {
      console.error("Error deleting snack orders:", snackError);
    }

    // 3. Delete the booking
    const deleteResult = await Booking.deleteOne({ bookingId });

    if (deleteResult.deletedCount === 0) {
      return res.status(500).json({
        success: false,
        message: "Failed to delete booking",
      });
    }

    // 4. Log the deletion
    const deletionLog = {
      bookingId,
      bookingInfo,
      snackOrdersDeleted,
      deletedBy: userId || "admin",
      deletedByName: userName || "Admin",
      deletedByRole: userRole,
      deletedAt: new Date(),
    };

    console.log("✅ Deletion log:", deletionLog);

    // 5. Respond with success
    res.status(200).json({
      success: true,
      message: "Booking and associated data deleted permanently",
      data: {
        bookingDeleted: true,
        snackOrdersDeleted: snackOrdersDeleted,
        bookingInfo: {
          id: bookingInfo.id,
          name: bookingInfo.name,
          amount: bookingInfo.amount,
        },
        deletedBy: userName || "Admin",
        deletedByRole: userRole,
        deletionTime: new Date(),
      },
    });

  } catch (error) {
    console.error("❌ Error deleting booking:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

const brevoClient = new Brevo.TransactionalEmailsApi();
brevoClient.authentications["apiKey"].apiKey = process.env.BREVO_API_KEY;

// 🧩 Helper function
function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// ✅ TOTAL SEATS
export const getTotalSeats = async (req, res) => {
  try {
    const { movieName } = req.query;

    const matchStage = movieName ? { movieName } : {};

    const totalSeats = await Booking.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalSeats: { $sum: "$totalSeatsSelected" },
        },
      },
    ]);

    res.json({
      success: true,
      totalSeats: totalSeats[0]?.totalSeats || 0,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};





export const pendingMoney = async (req, res) => {
  try {
    const { paymentStatus, movieId, movieName } = req.query;

    let filter = {};

    // 🧩 CASE 1: movieId = "current" → get current movies from MovieGroup
    if (movieId === "current") {
      const currentMovieGroup = await mongoose.model("MovieGroup").findOne();
      if (!currentMovieGroup || currentMovieGroup.movies.length === 0) {
        return res.status(404).json({
          success: false,
          message: "No current movies found",
        });
      }

      // Filter bookings for only current movies
      filter.movieId = { $in: currentMovieGroup.movies };
    }

    // 🧩 CASE 2: movieId = specific movie → filter by ID
    else if (movieId && movieId !== "All") {
      filter.movieId = movieId;
    }

    // 🧩 CASE 3: movieName provided → filter by name
    else if (movieName && movieName !== "All") {
      filter.movieName = movieName;
    }

    // 🧩 CASE 4: paymentStatus provided → filter by payment status
    if (paymentStatus) {
      filter.paymentStatus = paymentStatus;
    }

    // 🧩 Fetch bookings
    const bookings = await Booking.find(filter).sort({ createdAt: -1 });

    // 🧩 Calculate total amount (only for those bookings)
    const totalAmount = bookings.reduce(
      (sum, b) => sum + (b.totalAmount || 0),
      0
    );

    // 🧩 Send response
    return res.json({
      success: true,
      message:
        movieId === "current"
          ? "Current movie bookings fetched successfully"
          : "Bookings fetched successfully",
      data: bookings,
      totalAmount,
    });
  } catch (error) {
    console.error("❌ Error fetching pending money:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching bookings",
      error: error.message,
    });
  }
};








export const updatePaymentStatus = async (req, res) => {
  try {
    const { bookingId } = req.params;

    let {
      paymentStatus,
      collectorType,
      collectorId,
      paymentComment,
        BankDetailSendBy // ✅ NEW COMMENT FIELD
    } = req.body;

    if (!bookingId) {
      return res
        .status(400)
        .json({ success: false, message: "Booking ID is required" });
    }

    let collector = null;
    if (collectorId) {
      collector = await auth.findById(collectorId).select("name email");
    }

    // ✅ ADMIN CASE (force paid + store comment)
    if (collectorType === "Admin") {
      collectorType = "Admin";
      collectorId = "admin";

      const booking = await Booking.findOneAndUpdate(
        { bookingId },
        {
          paymentStatus: "paid",
          collectorType,
          collectorId,
         BankDetailSendBy: BankDetailSendBy,

          // ✅ Save latest comment
          paymentComment: paymentComment || "",
 paidAt: new Date(),
          // ✅ Push comment to history
          $push: {
            paymentCommentHistory: {
              comment: paymentComment || "",
              collectorType,
              collectorId,
              status: "paid",
              time: new Date(),
            },
          },
        },
        { new: true }
      );

      if (!booking) {
        return res
          .status(404)
          .json({ success: false, message: "Booking not found" });
      }

      // ✅ Generate QR
      const qrDataUrl = await QRCode.toDataURL(
        JSON.stringify({
          bookingId,
          movieName: booking.movieName,
          date: booking.date,
          timing: booking.timing,
          seatNumbers: booking.seatNumbers,
        })
      );
      const base64QR = qrDataUrl.split(",")[1];

      // ✅ Send email via Brevo
      try {
        await brevoClient.sendTransacEmail({
          sender: EMAIL_SENDER,
          replyTo: EMAIL_REPLY_TO,
          to: [{ email: booking.email }],
          subject: `✅ Payment Successful - ${booking.movieName}`,
          htmlContent: `
          <div style="font-family: 'Poppins', Arial, sans-serif; background: #f6f9fc; padding: 20px;">
            <div style="max-width: 620px; margin: 0 auto; background: #fff; border-radius: 10px; box-shadow: 0 3px 10px rgba(0,0,0,0.08); overflow: hidden;">
              
              <div style="background: linear-gradient(135deg, #007bff, #00c6ff); padding: 20px; text-align: center;">
                <h2 style="color: #fff; margin: 0;">🎉 Payment Successful</h2>
                <p style="color: #eaf6ff; margin: 5px 0;">Your booking is confirmed!</p>
              </div>

              <div style="padding: 25px;">
                <p style="font-size: 16px; color: #333;">Hi <strong>${booking.name}</strong>,</p>
                <p style="font-size: 16px; color: #333;">Booking ID: <strong>${booking.bookingId}</strong>,</p>

                <p style="color: #555;">We’ve received your payment for <strong>${booking.movieName}</strong>.</p>

                <div style="background-color: #f2f8ff; padding: 15px 20px; border-radius: 8px; margin: 15px 0; color: #333;">
                  <p><strong>🎬 Movie:</strong> ${booking.movieName}</p>
                  <p><strong>📅 Date:</strong> ${formatDate(booking.date)}</p>
                  <p><strong>⏰ Time:</strong> ${booking.timing}</p>
                  <p><strong>💺 Seats:</strong> ${
                    booking.seatNumbers?.length
                      ? booking.seatNumbers
                          .map((s) =>
                            s.row ? s.row + "-" + s.seat : String(s.seat)
                          )
                          .join(", ")
                      : "N/A"
                  }</p>
                  <p><strong>💰 Total:</strong> SEK ${booking.totalAmount}</p>
                  <p><strong>💳 Payment Mode:</strong> ${booking.ticketType}</p>
                  <p><strong>👤 Collected By:</strong> ${collectorType}</p>
                  <p><strong>✅ Status:</strong> Paid</p>
                </div>

                <p style="color: #333;">📱 Show this QR code at the theatre entrance.</p>

                <p style="margin-top: 20px; text-align:center; color:#666;">
                  Thank you for booking with <strong>Sweden Tamil Flim</strong>!<br/>
                  Enjoy your movie 🎥
                </p>
              </div>
            </div>
          </div>
          `,
          attachment: [{ name: "qrcode.png", content: base64QR }],
        });
      } catch (emailError) {
        console.error("Email sending failed:", emailError);
      }

      return res.status(200).json({
        success: true,
        message: "✅ Paid by Admin + comment stored",
        booking,
      });
    }

    // ✅ NORMAL COLLECTORS
    if (
      !paymentStatus ||
      !["pending", "paid", "failed"].includes(paymentStatus.toLowerCase())
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid payment status" });
    }

   const booking = await Booking.findOneAndUpdate(
  { bookingId },
  {
    paymentStatus,
    collectorType,
    collectorId,
    paymentComment: paymentComment || "",
    ...(paymentStatus?.toLowerCase() === "paid" && { paidAt: new Date() }), // ✅ only set when paid
    $push: {
      paymentCommentHistory: {
            comment: paymentComment || "",
            collectorType,
            collectorId,
            status: paymentStatus,
            time: new Date(),
          },
        },
      },
      { new: true }
    );

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    // ✅ optional email send when paid (your existing logic can stay)
    if (paymentStatus.toLowerCase() === "paid") {
      const qrDataUrl = await QRCode.toDataURL(JSON.stringify({ bookingId }));
      const base64QR = qrDataUrl.split(",")[1];

      try {
        await brevoClient.sendTransacEmail({
          sender: EMAIL_SENDER,
          replyTo: EMAIL_REPLY_TO,
          to: [{ email: booking.email }],
          subject: `✅ Payment Successful - ${booking.movieName}`,
          htmlContent: `
          <div style="font-family: 'Poppins', Arial, sans-serif; background: #f6f9fc; padding: 20px;">
            <div style="max-width: 620px; margin: 0 auto; background: #fff; border-radius: 10px; box-shadow: 0 3px 10px rgba(0,0,0,0.08); overflow: hidden;">
              <div style="background: linear-gradient(135deg, #007bff, #00c6ff); padding: 20px; text-align: center;">
                <h2 style="color: #fff; margin: 0;">🎉 Payment Successful</h2>
                <p style="color: #eaf6ff; margin: 5px 0;">Your booking is confirmed!</p>
              </div>

              <div style="padding: 25px;">
                <p style="font-size: 16px; color: #333;">Hi <strong>${booking.name}</strong>,</p>
                <p style="color: #555;">We’ve received your payment for <strong>${booking.movieName}</strong>.</p>

                <div style="background-color: #f2f8ff; padding: 15px 20px; border-radius: 8px; margin: 15px 0; color: #333;">
                  <p><strong>🎬 Movie:</strong> ${booking.movieName}</p>
                  <p><strong>📅 Date:</strong> ${formatDate(booking.date)}</p>
                  <p><strong>⏰ Time:</strong> ${booking.timing}</p>
                  <p><strong>💺 Seats:</strong> ${
                    booking.seatNumbers?.length
                      ? booking.seatNumbers
                          .map((s) =>
                            s.row ? s.row + "-" + s.seat : String(s.seat)
                          )
                          .join(", ")
                      : "N/A"
                  }</p>
                  <p><strong>💰 Total:</strong> SEK ${booking.totalAmount}</p>
                  <p><strong>💳 Payment Mode:</strong> ${booking.ticketType}</p>
                  <p><strong>👤 Collected By:</strong> ${
                    booking.collectorType || "N/A"
                  }</p>
                  <p><strong>✅ Status:</strong> Paid</p>
                </div>

                <p style="margin-top: 20px; text-align:center; color:#666;">
                  Thank you for booking with <strong>Sweden Tamil Flim</strong>!<br/>
                  Enjoy your movie 🎥
                </p>
              </div>
            </div>
          </div>
          `,
          attachment: [{ name: "qrcode.png", content: base64QR }],
        });
      } catch (emailError) {
        console.error("Email sending failed:", emailError);
      }
    }

    return res.status(200).json({
      success: true,
      message: "✅ Payment updated + comment stored",
      booking,
    });
  } catch (error) {
    console.error("❌ Error in updatePaymentStatus:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};




export const getTotalShows = async (req, res) => {
  try {
    const { movieId, filterType , showOnlyAvailable  } = req.query; // Added showOnlyAvailable parameter

    // 🧩 If movieId = "All" → return all movies with shows
    if (movieId === "All") {
      let query = {};
      
      // 🔄 Filter based on filterType AND showOnlyAvailable
      if (filterType === "current" || showOnlyAvailable === "true") {
        // Get current movies from MovieGroup
        const currentMovieGroup = await mongoose.model("MovieGroup").findOne();
        if (!currentMovieGroup || currentMovieGroup.movies.length === 0) {
          return res.status(404).json({
            success: false,
            message: "No current movies found",
          });
        }
        query = { _id: { $in: currentMovieGroup.movies } };
      }
      // For "all" or any other value, fetch all movies

      const movies = await Movies.find(query, { title: 1, shows: 1 });

      if (!movies || movies.length === 0) {
        return res.status(404).json({
          success: false,
          message: filterType === "current" ? "No current movies found" : "No movies found",
        });
      }

      // Filter out cancelled shows
      const moviesWithActiveShows = movies.map(movie => ({
        ...movie.toObject(),
        shows: movie.shows?.filter(show => !show.isCancelled) || []
      }));

      // ✅ Count all active shows across filtered movies
      const totalShows = moviesWithActiveShows.reduce(
        (count, m) => count + (m.shows?.length || 0),
        0
      );

      return res.status(200).json({
        success: true,
        message: `Fetched ${filterType === "current" ? "current" : "all"} movies and their shows successfully`,
        totalMovies: movies.length,
        totalShows,
        filterType: filterType === "current" ? "current" : "all",
        movies: moviesWithActiveShows.map(m => ({
          movieId: m._id,
          movieName: m.title,
          showCount: m.shows?.length || 0,
          shows: m.shows || [],
        })),
      });
    }

    // 🧩 Otherwise, fetch single movie by ID
    if (!movieId) {
      return res.status(400).json({
        success: false,
        message: "movieId is required",
      });
    }

    const movie = await Movies.findById(movieId);
    if (!movie) {
      return res.status(404).json({
        success: false,
        message: "Movie not found",
      });
    }

    // Filter out cancelled shows for single movie
    const activeShows = movie.shows?.filter(show => !show.isCancelled) || [];

    return res.status(200).json({
      success: true,
      movieId: movie._id,
      movieName: movie.title,
      totalShows: activeShows.length,
      shows: activeShows,
    });
  } catch (error) {
    console.error("❌ getTotalShows error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};




export const getBookingById = async (req, res) => {
  try {
    const { bookingId } = req.params;

    if (!bookingId) {
      return res.status(400).json({
        success: false,
        message: "bookingId parameter is required",
      });
    }

    const booking = await Booking.findOne({ bookingId });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    res.json({
      success: true,
      message: "Booking fetched",
      data: booking,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ✅ UPDATE BOOKING STATUS (OTHER FIELDS)
export const updateBookingStatus = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const {
      paymentStatus,
      unPaidByID,
      collectorType,
      unPaidByName,
      paymentComment, // ✅ ADD THIS - it was missing!
      collectorId,    // ✅ ADD THIS - for history tracking
      updates,
    } = req.body;

    if (!bookingId || typeof bookingId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid or missing bookingId in request params.",
      });
    }

    // Find the booking first (for history tracking)
    const existingBooking = await Booking.findOne({ bookingId });
    if (!existingBooking) {
      return res.status(404).json({
        success: false,
        message: `Booking with ID '${bookingId}' not found.`,
      });
    }

    const updateData = {
      ...(updates || {}),
      ...(paymentStatus ? { paymentStatus } : {}),
      ...(collectorType ? { collectorType } : {}),
      ...(collectorId ? { collectorId } : {}),
      ...(unPaidByID ? { unPaidByID } : {}),
      ...(unPaidByName ? { unPaidByName } : {}),
    };

    // ✅ Handle comment update with history
    if (paymentComment !== undefined) {
      // If comment changed, save old comment to history
      if (existingBooking.paymentComment && existingBooking.paymentComment !== paymentComment) {
        if (!existingBooking.paymentCommentHistory) {
          existingBooking.paymentCommentHistory = [];
        }
        
        existingBooking.paymentCommentHistory.push({
          comment: existingBooking.paymentComment,
          collectorType: collectorType || existingBooking.collectorType || "Admin",
          collectorId: collectorId || existingBooking.collectorId || "system",
          status: existingBooking.paymentStatus || "unknown",
          time: new Date(),
        });
        
        await existingBooking.save();
      }
      
      // ✅ Update the comment field
      updateData.paymentComment = paymentComment.trim() || "";
    }

    updateData.updatedAt = new Date();

    const booking = await Booking.findOneAndUpdate(
      { bookingId },
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: `Booking with ID '${bookingId}' not found.`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "✅ Booking updated successfully.",
      data: booking,
    });
  } catch (err) {
    console.error("❌ Booking update error:", err);

    if (err.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Schema validation failed.",
        errors: Object.keys(err.errors).map(
          (field) => `${field}: ${err.errors[field].message}`
        ),
      });
    }

    if (err.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: `Invalid data type for field '${err.path}'.`,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error while updating booking.",
      error: err.message,
    });
  }
};

// ✅ BOOKING STATS API
export const getBookingStats = async (req, res) => {
  try {
    const { movieName } = req.query;

    const filter = movieName ? { movieName } : {};

    const stats = await Booking.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalBookings: { $sum: 1 },
          totalSeats: { $sum: "$totalSeatsSelected" },
          totalAdultTickets: { $sum: "$adult" },
          totalKidsTickets: { $sum: "$kids" },
          totalExtraTickets: { $sum: "$extra" },
          totalAmount: { $sum: "$totalAmount" },
          totalPaidAmount: {
            $sum: {
              $cond: [
                { $eq: ["$paymentStatus", "paid"] },
                "$totalAmount",
                0,
              ],
            },
          },
          totalPendingAmount: {
            $sum: {
              $cond: [
                { $eq: ["$paymentStatus", "pending"] },
                "$totalAmount",
                0,
              ],
            },
          },
        },
      },
    ]);

    const result = stats[0] || {
      totalBookings: 0,
      totalSeats: 0,
      totalAdultTickets: 0,
      totalKidsTickets: 0,
      totalExtraTickets: 0,
      totalAmount: 0,
      totalPaidAmount: 0,
      totalPendingAmount: 0,
    };

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
export const cancelBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { userEmail, userId, userName, userRole } = req.body;

    console.log(`🔍 Cancel request for booking: ${bookingId}`);
    console.log(`👤 User: ${userName} (${userEmail}) - Role: ${userRole}`);

    if (!bookingId) {
      return res.status(400).json({
        success: false,
        message: "Booking ID is required",
      });
    }

    // Find the booking
    const booking = await Booking.findOne({ bookingId });
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    // Check if already cancelled
    if (booking.isCancelled) {
      return res.status(400).json({
        success: false,
        message: "This booking has already been cancelled",
      });
    }

    // Check authorization
    const isAdmin = userRole === "admin";
    const isOwner = booking.email === userEmail;

    if (!isAdmin && !isOwner) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to cancel this booking",
      });
    }

    // Check if booking is paid
    if (booking.paymentStatus === "paid") {
      return res.status(400).json({
        success: false,
        message: "❌ Paid bookings cannot be cancelled online. Please contact support for refund.",
      });
    }

    // ✅ STEP 1: Free up the seats in the movie's seat layout
    try {
      const movie = await Movies.findById(booking.movieId);
      
      if (movie && movie.seats && movie.seats.length > 0) {
        // Mark the cancelled seats as available again
        for (const seat of booking.seatNumbers) {
          // Find the seat in the movie's seat layout
          const seatInMovie = movie.seats.find(
            (s) => s.row === seat.row && s.seatNumber === seat.seat
          );
          
          if (seatInMovie) {
            seatInMovie.isBooked = false;
            seatInMovie.bookedBy = null;
            seatInMovie.bookedAt = null;
          }
        }
        
        // Save the updated movie
        await movie.save();
        console.log(`✅ Freed up ${booking.seatNumbers.length} seats in movie: ${booking.movieName}`);
      }
    } catch (seatError) {
      console.error("Error freeing up seats:", seatError);
      // Continue with cancellation even if seat update fails
    }

    // ✅ STEP 2: Update booking with cancellation info (SOFT DELETE)
    const updatedBooking = await Booking.findOneAndUpdate(
      { bookingId },
      {
        isCancelled: true,
        cancelledAt: new Date(),
        cancelledBy: userName || booking.name,
        paymentStatus: "cancelled",
      },
      { new: true }
    );

    // ✅ STEP 3: Update associated snack orders
    let snackOrdersUpdated = 0;
    try {
      const snackUpdateResult = await SnackOrder.updateMany(
        { bookingId },
        { 
          isCancelled: true,
          cancelledAt: new Date(),
          cancelledBy: userName || booking.name,
        }
      );
      snackOrdersUpdated = snackUpdateResult.modifiedCount;
      console.log(`🍿 Updated ${snackOrdersUpdated} snack order(s) for cancelled booking ${bookingId}`);
    } catch (snackError) {
      console.error("Error updating snack orders:", snackError);
    }

    console.log("✅ Booking cancelled successfully:", {
      bookingId,
      cancelledBy: userName,
      cancelledAt: new Date(),
      seatsFreed: booking.seatNumbers.length,
      snackOrdersUpdated,
    });

    // Send cancellation email
    try {
      await brevoClient.sendTransacEmail({
        sender: EMAIL_SENDER,
        replyTo: EMAIL_REPLY_TO,
        to: [{ email: booking.email }],
        subject: `❌ Booking Cancelled - ${booking.movieName}`,
        htmlContent: `
          <div style="font-family: 'Poppins', Arial, sans-serif; background: #f6f9fc; padding: 20px;">
            <div style="max-width: 620px; margin: 0 auto; background: #fff; border-radius: 10px; box-shadow: 0 3px 10px rgba(0,0,0,0.08); overflow: hidden;">
              <div style="background: linear-gradient(135deg, #dc3545, #ff6b6b); padding: 20px; text-align: center;">
                <h2 style="color: #fff; margin: 0;">❌ Booking Cancelled</h2>
                <p style="color: #ffe6e6; margin: 5px 0;">Your booking has been cancelled</p>
              </div>
              <div style="padding: 25px;">
                <p style="font-size: 16px; color: #333;">Hi <strong>${booking.name}</strong>,</p>
                <p style="color: #555;">Your booking for <strong>${booking.movieName}</strong> has been cancelled as requested.</p>
                <div style="background-color: #f8f9fa; padding: 15px 20px; border-radius: 8px; margin: 15px 0; color: #333;">
                  <p><strong>🎬 Movie:</strong> ${booking.movieName}</p>
                  <p><strong>📅 Date:</strong> ${new Date(booking.date).toLocaleDateString("en-GB")}</p>
                  <p><strong>⏰ Time:</strong> ${booking.timing}</p>
                  <p><strong>💺 Cancelled Seats:</strong> ${
                    booking.seatNumbers?.length
                      ? booking.seatNumbers
                          .map((s) => `R${s.row}-S${s.seat}`)
                          .join(", ")
                      : "N/A"
                  }</p>
                  <p><strong>🍿 Snack Order:</strong> ${snackOrdersUpdated > 0 ? `${snackOrdersUpdated} snack order(s) cancelled` : "No snacks ordered"}</p>
                  <p><strong>💰 Refund Amount:</strong> SEK 0 (No payment was made)</p>
                  <p><strong>👤 Cancelled by:</strong> ${userName || booking.name}</p>
                  <p><strong>📅 Cancelled on:</strong> ${new Date().toLocaleString()}</p>
                </div>
                <p style="margin-top: 20px; text-align:center; color:#666;">
                  The seats are now available for others to book.<br/>
                  Thank you for choosing <strong>Sweden Tamil Flim</strong>!
                </p>
              </div>
            </div>
          </div>
        `,
      });
      console.log("📧 Cancellation email sent successfully");
    } catch (emailError) {
      console.error("Cancellation email failed:", emailError);
    }

    res.status(200).json({
      success: true,
      message: "✅ Booking cancelled successfully! Seats are now available for others.",
      data: {
        bookingId,
        cancelledAt: new Date(),
        cancelledBy: userName,
        seatsFreed: booking.seatNumbers.length,
        snackOrdersUpdated,
      },
    });

  } catch (error) {
    console.error("❌ Error cancelling booking:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

// Get all cancelled bookings (for admin dashboard)
export const getCancelledBookings = async (req, res) => {
  try {
    const { userRole } = req.query;
    
    // Optional: Check if admin
    if (userRole !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }
    
    const cancelledBookings = await Booking.find({ isCancelled: true })
      .sort({ cancelledAt: -1 });
    
    // Also get cancelled snack orders
    const cancelledSnackOrders = await SnackOrder.find({ isCancelled: true })
      .sort({ cancelledAt: -1 });
    
    res.status(200).json({
      success: true,
      data: {
        bookings: cancelledBookings,
        snackOrders: cancelledSnackOrders,
        totalCancelledBookings: cancelledBookings.length,
        totalCancelledSnackOrders: cancelledSnackOrders.length,
      },
    });
  } catch (error) {
    console.error("Error fetching cancelled bookings:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


export const updateAssignTo = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { assignTo } = req.body;

    // Validate bookingId
    if (!bookingId) {
      return res.status(400).json({
        success: false,
        message: "Booking ID is required"
      });
    }

    // Validate assignTo value
    const validAssignees = ["Keerthi", "Rangan", "Peter", "Kathisen", ""];
    if (!validAssignees.includes(assignTo)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignee. Must be one of: Keerthi, Rangan, Peter, Kathisen, or empty"
      });
    }

    // Find and update the booking
    const updatedBooking = await Booking.findOneAndUpdate(
      { bookingId: bookingId },
      { 
        $set: { 
          assignTo: assignTo || "",
          updatedAt: new Date()
        } 
      },
      { 
        new: true, // Return the updated document
        runValidators: true
      }
    );

    if (!updatedBooking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found"
      });
    }

    // Return success response
    return res.status(200).json({
      success: true,
      message: "Assignee updated successfully",
      data: {
        bookingId: updatedBooking.bookingId,
        assignTo: updatedBooking.assignTo,
        updatedAt: updatedBooking.updatedAt
      }
    });

  } catch (error) {
    console.error("❌ Error updating assignee:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update assignee",
      error: error.message
    });
  }
};


export const updateComment = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { 
      paymentComment, 
      collectorType, 
      collectorId,
      status // optional: to track status when comment was made
    } = req.body;

    if (!bookingId) {
      return res.status(400).json({
        success: false,
        message: "Booking ID is required"
      });
    }

    if (paymentComment === undefined) {
      return res.status(400).json({
        success: false,
        message: "Comment is required"
      });
    }

    // Find the booking
    const booking = await Booking.findOne({ bookingId });
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found"
      });
    }

    // Save old comment to history if it exists and changed
    if (booking.paymentComment && booking.paymentComment !== paymentComment) {
      if (!booking.paymentCommentHistory) {
        booking.paymentCommentHistory = [];
      }
      
      booking.paymentCommentHistory.push({
        comment: booking.paymentComment,
        collectorType: collectorType || booking.collectorType || "Admin",
        collectorId: collectorId || booking.collectorId || "system",
        status: status || booking.paymentStatus || "unknown",
        time: new Date()
      });
      
      await booking.save();
    }

    // Update the comment
    const updatedBooking = await Booking.findOneAndUpdate(
      { bookingId },
      { 
        $set: { 
          paymentComment: paymentComment,
          collectorType: collectorType || booking.collectorType || "Admin",
          collectorId: collectorId || booking.collectorId || "system",
          updatedAt: new Date()
        } 
      },
      { new: true }
    );

    return res.status(200).json({
      success: true,
      message: "Comment updated successfully",
      data: updatedBooking
    });

  } catch (error) {
    console.error("❌ Error updating comment:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update comment",
      error: error.message
    });
  }
};

// Correct who sent the bank details on a booking (e.g. Keerthi -> Kathisen) without touching payment status.
export const BANK_SENDERS = ["Keerthi", "Rangan", "Peter", "Kathisen", "Scan Chitram", "Bank", "VS"];

export const updateBankSender = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { BankDetailSendBy } = req.body;
    if (!BANK_SENDERS.includes(BankDetailSendBy)) {
      return res.status(400).json({ success: false, message: `Must be one of: ${BANK_SENDERS.join(", ")}` });
    }
    const booking = await Booking.findOneAndUpdate(
      { bookingId },
      {
        $set: { BankDetailSendBy },
        $push: {
          paymentCommentHistory: {
            comment: `Bank sender corrected to ${BankDetailSendBy}`,
            collectorType: "Admin",
            collectorId: "admin",
            status: "bank-sender-updated",
            time: new Date(),
          },
        },
      },
      { new: true }
    );
    if (!booking) return res.status(404).json({ success: false, message: "Booking not found" });
    return res.json({ success: true, data: { bookingId, BankDetailSendBy: booking.BankDetailSendBy } });
  } catch (error) {
    console.error("❌ Error updating bank sender:", error);
    return res.status(500).json({ success: false, message: "Failed to update bank sender" });
  }
};

// ─────────────────────────────────────────────────────────────
// Admin: Cancel Booking (soft cancel — keeps customer data & history)
// Seats become bookable again because seat availability excludes isCancelled bookings.
// ─────────────────────────────────────────────────────────────
export const adminCancelBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const adminName = (req.body?.adminName || "Admin").toString().slice(0, 80);

    const booking = await Booking.findOne({ bookingId });
    if (!booking) return res.status(404).json({ success: false, message: "Booking not found" });
    if (booking.isCancelled) {
      return res.status(400).json({ success: false, message: "This booking is already cancelled" });
    }

    const now = new Date();
    const previousStatus = booking.paymentStatus;
    booking.isCancelled = true;
    booking.cancelledAt = now;
    booking.cancelledBy = adminName;
    booking.statusBeforeCancel = previousStatus;
    booking.paymentStatus = "cancelled";
    booking.paymentCommentHistory.push({
      comment: `Booking cancelled by ${adminName} (was ${previousStatus})`,
      collectorType: "Admin",
      collectorId: "admin",
      status: "cancelled",
      time: now,
    });
    await booking.save();

    let snackOrdersUpdated = 0;
    try {
      const r = await SnackOrder.updateMany(
        { bookingId },
        { isCancelled: true, cancelledAt: now, cancelledBy: adminName }
      );
      snackOrdersUpdated = r.modifiedCount;
    } catch (e) {
      console.error("Error cancelling snack orders:", e);
    }

    return res.json({
      success: true,
      message: "Booking cancelled. Seats are available again.",
      data: {
        bookingId,
        cancelledAt: now,
        cancelledBy: adminName,
        statusBeforeCancel: previousStatus,
        seatsFreed: booking.seatNumbers.length,
        snackOrdersUpdated,
      },
    });
  } catch (error) {
    console.error("❌ Admin cancel failed:", error);
    return res.status(500).json({ success: false, message: "Failed to cancel booking" });
  }
};

// ─────────────────────────────────────────────────────────────
// Admin: Send Payment Reminder (only for pending, non-cancelled bookings)
// ─────────────────────────────────────────────────────────────
const escapeHtml = (v = "") =>
  String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const sendPaymentReminder = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const adminName = (req.body?.adminName || "Admin").toString().slice(0, 80);

    const booking = await Booking.findOne({ bookingId });
    if (!booking) return res.status(404).json({ success: false, message: "Booking not found" });
    if (booking.isCancelled || booking.paymentStatus !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Reminders can only be sent for bookings with Pending Payment status",
      });
    }

    const movie = escapeHtml(booking.movieName);
    const movieUpper = escapeHtml(String(booking.movieName || "").toUpperCase());
    const showDate = new Date(booking.date).toLocaleDateString("en-GB", {
      weekday: "short", day: "numeric", month: "short", year: "numeric",
    });
    const seats = (booking.seatNumbers || []).map((s) => `Row ${s.row}, Seat ${s.seat}`).join(", ");

    await brevoClient.sendTransacEmail({
      sender: EMAIL_SENDER,
      replyTo: EMAIL_REPLY_TO,
      to: [{ email: booking.email, name: booking.name }],
      subject: `Payment Reminder – ${movieUpper} Movie Tickets`,
      htmlContent: `
        <div style="font-family: Arial, sans-serif; background:#f6f9fc; padding:20px;">
          <div style="max-width:620px; margin:0 auto; background:#fff; border-radius:10px; padding:28px; color:#333; line-height:1.6;">
            <p>Dear Customer,</p>
            <p>We have not yet received your payment for your reserved tickets for the movie <strong>${movieUpper}</strong>.</p>
            <div style="background:#f8f9fa; padding:14px 18px; border-radius:8px; margin:16px 0;">
              <p style="margin:4px 0;"><strong>Booking reference:</strong> ${escapeHtml(booking.bookingId)}</p>
              <p style="margin:4px 0;"><strong>Movie:</strong> ${movie}</p>
              <p style="margin:4px 0;"><strong>Date:</strong> ${showDate} &nbsp; <strong>Time:</strong> ${escapeHtml(booking.timing)}</p>
              <p style="margin:4px 0;"><strong>Seats:</strong> ${escapeHtml(seats || "—")}</p>
              <p style="margin:4px 0;"><strong>Amount due:</strong> SEK ${Number(booking.totalAmount || 0).toFixed(2)}</p>
            </div>
            <p>We kindly request you to complete your payment as soon as possible. This will help us organize the screening more efficiently and avoid last-minute delays or issues at the cinema.</p>
            <p>If you no longer wish to attend the screening, please cancel your booking as soon as possible so that we can offer the tickets to other customers who are waiting for available seats.</p>
            <p>We appreciate your understanding and cooperation.</p>
            <p>Thank you in advance! 🙏</p>
            <p>Best regards,<br/>Sweden Tamil Film<br/>
              <a href="https://www.tamilfilm.se">www.tamilfilm.se</a><br/>
              <a href="mailto:tamilfilmsweden@gmail.com">tamilfilmsweden@gmail.com</a></p>
          </div>
        </div>`,
    });

    const now = new Date();
    booking.paymentReminderSentAt = now;
    booking.paymentReminderSentBy = adminName;
    booking.paymentReminderCount = (booking.paymentReminderCount || 0) + 1;
    booking.paymentCommentHistory.push({
      comment: `Payment reminder email sent by ${adminName}`,
      collectorType: "Admin",
      collectorId: "admin",
      status: "payment-reminder",
      time: now,
    });
    await booking.save();

    return res.json({
      success: true,
      message: `Payment reminder sent to ${booking.email}`,
      data: {
        bookingId,
        paymentReminderSentAt: now,
        paymentReminderCount: booking.paymentReminderCount,
      },
    });
  } catch (error) {
    console.error("❌ Payment reminder failed:", error);
    return res.status(500).json({ success: false, message: "Could not send payment reminder" });
  }
};

// ─────────────────────────────────────────────────────────────
// Admin: change ticket types (Adult ↔ Extra Seat) and recalculate price
// ─────────────────────────────────────────────────────────────
export const updateTicketTypes = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const adult = Number(req.body?.adult);
    const kids = Number(req.body?.kids);
    const adminName = (req.body?.adminName || "Admin").toString().slice(0, 80);

    const booking = await Booking.findOne({ bookingId });
    if (!booking) return res.status(404).json({ success: false, message: "Booking not found" });
    if (booking.isCancelled) return res.status(400).json({ success: false, message: "Booking is cancelled" });

    const seatCount = booking.seatNumbers?.length || booking.totalSeatsSelected || 0;
    if (!Number.isInteger(adult) || !Number.isInteger(kids) || adult < 0 || kids < 0 || adult + kids !== seatCount) {
      return res.status(400).json({
        success: false,
        message: `Adult + Extra must equal the ${seatCount} booked seat(s)`,
      });
    }

    let prices;
    try {
      prices = await resolveUnitPrices(booking);
    } catch (e) {
      return res.status(e.status || 400).json({ success: false, message: e.message });
    }

    const previousTotal = Number(booking.totalAmount) || 0;
    const newTotal = computeTotal(adult, kids, prices);
    const difference = newTotal - previousTotal;
    const isPaid = booking.paymentStatus === "paid";

    booking.adult = adult;
    booking.kids = kids;
    booking.totalAmount = newTotal;
    if (isPaid) booking.balanceDue = (Number(booking.balanceDue) || 0) + difference;
    booking.paymentCommentHistory.push({
      comment:
        `Ticket types changed by ${adminName}: ${adult} Adult / ${kids} Extra, ` +
        `total SEK ${previousTotal} → SEK ${newTotal}` +
        (isPaid && difference !== 0
          ? difference > 0 ? ` (customer owes SEK ${difference})` : ` (refund SEK ${-difference})`
          : ""),
      collectorType: "Admin",
      collectorId: "admin",
      status: booking.paymentStatus,
      time: new Date(),
    });
    await booking.save();

    return res.json({
      success: true,
      message: "Ticket types updated",
      data: {
        bookingId,
        adult,
        kids,
        adultPrice: prices.adultPrice,
        kidsPrice: prices.kidsPrice,
        previousTotal,
        totalAmount: newTotal,
        difference,
        balanceDue: booking.balanceDue,
        paymentStatus: booking.paymentStatus,
      },
    });
  } catch (error) {
    console.error("❌ Ticket type update failed:", error);
    return res.status(500).json({ success: false, message: "Failed to update ticket types" });
  }
};

// Prices for a booking's show, so the admin UI can preview a ticket-type change.
export const getBookingUnitPrices = async (req, res) => {
  try {
    const booking = await Booking.findOne({ bookingId: req.params.bookingId });
    if (!booking) return res.status(404).json({ success: false, message: "Booking not found" });
    const prices = await resolveUnitPrices(booking);
    return res.json({ success: true, data: prices });
  } catch (e) {
    return res.status(e.status || 500).json({ success: false, message: e.message });
  }
};
