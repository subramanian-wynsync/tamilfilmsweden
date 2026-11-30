// routes/dashboardRouter.js
import express from 'express';
import Booking from '../Models/Booking.js';
import { 
  getTotalSeats, 
  updatePaymentStatus, 
  pendingMoney, 
  getTotalShows, 
  getBookingById, 
  updateBookingStatus,
  getBookingStats, // NEW: Import the new function
  deleteBooking,
  updateAssignTo,
  updateComment,
  updateBankSender,
  adminCancelBooking,
  sendPaymentReminder,
  updateTicketTypes,
  getBookingUnitPrices
} from '../controller/dashBoardController.js';
import { getOverallYearRevenue } from '../controller/overallYearRevenue.controller.js';


const dashboardRouter = express.Router();

// Dashboard statistics routes
dashboardRouter.get('/seats', getTotalSeats);
dashboardRouter.get('/stats', getBookingStats); // NEW: Added stats endpoint
dashboardRouter.get('/pending', pendingMoney);
dashboardRouter.get('/totalshow', getTotalShows);

// Booking management routes
dashboardRouter.get('/booking/:bookingId', getBookingById);
dashboardRouter.put('/booking/:bookingId/payment-status', updatePaymentStatus);
dashboardRouter.put('/booking/:bookingId/status', updatePaymentStatus);
dashboardRouter.put('/booking/:bookingId/update', updateBookingStatus);
dashboardRouter.get("/overall-year-revenue", getOverallYearRevenue);
dashboardRouter.delete("/booking/:bookingId/delete", deleteBooking);
dashboardRouter.put('/booking/:bookingId/assign', updateAssignTo);
dashboardRouter.put('/booking/:bookingId/comment', updateComment);
dashboardRouter.put('/booking/:bookingId/bank-sender', updateBankSender);
dashboardRouter.put('/booking/:bookingId/cancel', adminCancelBooking);
dashboardRouter.post('/booking/:bookingId/payment-reminder', sendPaymentReminder);
dashboardRouter.put('/booking/:bookingId/ticket-types', updateTicketTypes);
dashboardRouter.get('/booking/:bookingId/unit-prices', getBookingUnitPrices);

// Year revenue endpoint
dashboardRouter.get("/yearrevenue", async (req, res) => {
  try {
    const year = parseInt(req.query.year);

    if (isNaN(year)) {
      return res.status(400).json({ message: "Invalid year parameter" });
    }

    const bookings = await Booking.find({});

    const filteredBookings = bookings.filter(
      (b) => new Date(b.date).getFullYear() === year
    );

    const totalRevenue = filteredBookings.reduce(
      (sum, b) => sum + b.totalAmount,
      0
    );

    res.json({
      year,
      totalRevenue,
      bookings: filteredBookings,
    });
  } catch (error) {
    console.error("Error fetching year revenue:", error);
    res.status(500).json({ message: "Server error" });
  }
});

export default dashboardRouter;