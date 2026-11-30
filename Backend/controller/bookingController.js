import Booking from "../Models/Booking.js";
import { resolveUnitPrices, reconcileCounts, computeTotal } from "../utils/pricing.js";

// GET BOOKING BY EMAIL
export const getBookingsByEmail = async (req, res) => {
  try {
    const { email } = req.params;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const bookings = await Booking.find({ email }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });

  } catch (error) {
    console.error("Error fetching bookings:", error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};


export const updateSeats = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { updatedSeats } = req.body;

    if (!updatedSeats || !Array.isArray(updatedSeats)) {
      return res.status(400).json({ success: false, message: "Invalid seat data" });
    }

    const booking = await Booking.findOneAndUpdate(
      { bookingId },
      { $set: { seatNumbers: updatedSeats } },
      { new: true }
    );

    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    res.status(200).json({
      success: true,
      message: "Seats updated successfully!",
      data: booking,
    });
  } catch (err) {
    console.error("Seat update error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to update seats",
    });
  }
};


export const getBookingById = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const booking = await Booking.findOne({ bookingId });

    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    res.status(200).json({ success: true, data: booking });
  } catch (err) {
    console.error("Fetch booking error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch booking" });
  }
};


export const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find().sort({ createdAt: -1 }); // latest first

    if (!bookings || bookings.length === 0) {
      return res.status(404).json({ success: false, message: "No bookings found" });
    }

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings,
    });
  } catch (err) {
    console.error("Fetch all bookings error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch bookings",
      error: err.message,
    });
  }
};




// export const userupdateSeats = async (req, res) => {
//   try {
//     const { bookingId } = req.params;
//     const { updatedSeats, adult, kids, totalSeatsSelected, ticketType } = req.body;

//     if (!updatedSeats || !Array.isArray(updatedSeats)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Updated seats are required'
//       });
//     }

//     // Find booking using Booking model
//     const booking = await Booking.findOne({ 
//       bookingId: bookingId 
//     });

//     if (!booking) {
//       return res.status(404).json({
//         success: false,
//         message: 'Booking not found'
//       });
//     }

//     // Check if payment is pending
//     if (booking.paymentStatus !== 'pending') {
//       return res.status(400).json({
//         success: false,
//         message: 'Cannot update seats after payment'
//       });
//     }

//     // Validate seat count matches ticket count
//     if (updatedSeats.length !== totalSeatsSelected) {
//       return res.status(400).json({
//         success: false,
//         message: `Number of seats selected (${updatedSeats.length}) does not match total seats (${totalSeatsSelected})`
//       });
//     }

//     // Check for duplicate seats in the update
//     const seatMap = new Map();
//     for (const seat of updatedSeats) {
//       const key = `${seat.row}-${seat.seat}`;
//       if (seatMap.has(key)) {
//         return res.status(400).json({
//           success: false,
//           message: `Duplicate seat detected: Row ${seat.row}, Seat ${seat.seat}`
//         });
//       }
//       seatMap.set(key, true);
//     }

//     // Check if any of the new seats are already booked by others
//     const bookedSeats = await Booking.find({
//       date: booking.date,
//       timing: booking.timing,
//       theaterId: booking.theaterId,
//       paymentStatus: { $in: ['pending', 'completed', 'paid'] },
//       _id: { $ne: booking._id }
//     }).select('seatNumbers');

//     // Flatten all booked seats
//     const allBookedSeats = [];
//     bookedSeats.forEach(b => {
//       if (b.seatNumbers && Array.isArray(b.seatNumbers)) {
//         b.seatNumbers.forEach(s => {
//           allBookedSeats.push(`${s.row}-${s.seat}`);
//         });
//       }
//     });

//     // Check if any new seats are already booked
//     for (const seat of updatedSeats) {
//       const seatKey = `${seat.row}-${seat.seat}`;
//       if (allBookedSeats.includes(seatKey)) {
//         return res.status(400).json({
//           success: false,
//           message: `Seat Row ${seat.row}, Seat ${seat.seat} is already booked`
//         });
//       }
//     }

//     // Update booking
//     booking.seatNumbers = updatedSeats;
//     booking.adult = adult !== undefined ? adult : booking.adult;
//     booking.kids = kids !== undefined ? kids : booking.kids;
//     booking.totalSeatsSelected = totalSeatsSelected || updatedSeats.length;

//     if (ticketType && ticketType !== booking.ticketType) {
//       booking.ticketType = ticketType;
//       booking.collectorChangedFrom = booking.ticketType;
//     }

//     booking.updatedAt = new Date();

//     await booking.save();

//     res.status(200).json({
//       success: true,
//       message: 'Seats updated successfully',
//       data: {
//         bookingId: booking.bookingId,
//         seatNumbers: booking.seatNumbers,
//         adult: booking.adult,
//         kids: booking.kids,
//         totalSeatsSelected: booking.totalSeatsSelected,
//         ticketType: booking.ticketType,
//         paymentStatus: booking.paymentStatus
//       }
//     });

//   } catch (error) {
//     console.error('Seat update error:', error);
//     res.status(500).json({
//       success: false,
//       message: error.message || 'Server error while updating seats'
//     });
//   }
// };

export const userupdateSeats = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { updatedSeats, adult, kids, totalSeatsSelected, ticketType } = req.body;

    // ✅ Validate seat input
    if (!updatedSeats || !Array.isArray(updatedSeats)) {
      return res.status(400).json({
        success: false,
        message: 'Updated seats are required and must be an array'
      });
    }

    // ✅ New validation: no empty seat array allowed
    if (updatedSeats.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'You must select at least one seat'
      });
    }

    // Find booking
    const booking = await Booking.findOne({ bookingId });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Prevent changes after payment
    if (booking.paymentStatus !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Cannot update seats after payment'
      });
    }

    // Validate seat count
    if (updatedSeats.length !== totalSeatsSelected) {
      return res.status(400).json({
        success: false,
        message: `Number of seats selected (${updatedSeats.length}) does not match total seats (${totalSeatsSelected})`
      });
    }

    // Check for duplicate seats
    const seatMap = new Map();
    for (const seat of updatedSeats) {
      const key = `${seat.row}-${seat.seat}`;
      if (seatMap.has(key)) {
        return res.status(400).json({
          success: false,
          message: `Duplicate seat detected: Row ${seat.row}, Seat ${seat.seat}`
        });
      }
      seatMap.set(key, true);
    }

    // Check if any of the new seats are already booked
    const bookedSeats = await Booking.find({
      date: booking.date,
      timing: booking.timing,
      theaterId: booking.theaterId,
      paymentStatus: { $in: ['pending', 'completed', 'paid'] },
      _id: { $ne: booking._id }
    }).select('seatNumbers');

    const allBookedSeats = [];
    bookedSeats.forEach(b => {
      if (b.seatNumbers && Array.isArray(b.seatNumbers)) {
        b.seatNumbers.forEach(s => {
          allBookedSeats.push(`${s.row}-${s.seat}`);
        });
      }
    });

    for (const seat of updatedSeats) {
      const seatKey = `${seat.row}-${seat.seat}`;
      if (allBookedSeats.includes(seatKey)) {
        return res.status(400).json({
          success: false,
          message: `Seat Row ${seat.row}, Seat ${seat.seat} is already booked`
        });
      }
    }

    // Update booking — counts always match seats, total always recalculated from show prices
    const previousTotal = booking.totalAmount;
    const counts = reconcileCounts(updatedSeats.length, adult ?? booking.adult, kids ?? booking.kids);
    let prices;
    try {
      prices = await resolveUnitPrices(booking, ticketType);
    } catch (e) {
      return res.status(e.status || 400).json({ success: false, message: e.message });
    }

    booking.seatNumbers = updatedSeats;
    booking.adult = counts.adult;
    booking.kids = counts.kids;
    booking.totalSeatsSelected = updatedSeats.length;
    booking.totalAmount = computeTotal(counts.adult, counts.kids, prices);

    if (ticketType && ticketType !== booking.ticketType) {
      booking.ticketType = ticketType;
      booking.collectorChangedFrom = ticketType;
    }

    if (booking.totalAmount !== previousTotal) {
      booking.paymentCommentHistory.push({
        comment: `Seats modified: ${updatedSeats.length} seat(s), total SEK ${previousTotal} → SEK ${booking.totalAmount}`,
        collectorType: "customer",
        collectorId: booking.email,
        status: "seats-modified",
        time: new Date(),
      });
    }

    booking.updatedAt = new Date();
    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Seats updated successfully',
      data: {
        bookingId: booking.bookingId,
        seatNumbers: booking.seatNumbers,
        adult: booking.adult,
        kids: booking.kids,
        totalSeatsSelected: booking.totalSeatsSelected,
        ticketType: booking.ticketType,
        totalAmount: booking.totalAmount,
        previousTotal,
        paymentStatus: booking.paymentStatus
      }
    });

  } catch (error) {
    console.error('Seat update error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error while updating seats'
    });
  }
};

export const getBookingForUpdate = async (req, res) => {
  try {
    const { bookingId } = req.params;

    const booking = await Booking.findOne({ 
      bookingId: bookingId 
    }).select('-qrCode -__v');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if payment is already completed
    if (booking.paymentStatus !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit booking after payment is completed'
      });
    }

    res.status(200).json({
      success: true,
      data: booking
    });

  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error'
    });
  }
};