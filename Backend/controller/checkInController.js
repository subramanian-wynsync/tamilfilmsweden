import Movie from "../Models/Movies.js";
import Booking from "../Models/Booking.js";

// ✅ Check-in a booking
// ✅ Check-in a booking
export const checkInBooking = async (req, res) => {
  try {
    const { bookingId, collectorType, collectorId } = req.body;

    console.log("🔍 Check-in request for:", bookingId);

    if (!bookingId) {
      return res.status(400).json({
        success: false,
        message: "Booking ID is required",
      });
    }

    // Find booking
    const booking = await Booking.findOne({ bookingId });

    if (!booking) {
      console.log("❌ Booking not found:", bookingId);
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    console.log("📋 Booking found:", {
      bookingId: booking.bookingId,
      paymentStatus: booking.paymentStatus,
      checkedIn: booking.checkedIn,
      isCancelled: booking.isCancelled
    });

    // Check if already checked in
    if (booking.checkedIn) {
      console.log("⚠️ Booking already checked in:", bookingId);
      return res.status(400).json({
        success: false,
        message: "Booking already checked in",
        data: {
          checkedIn: true,
          checkInTime: booking.checkInTime,
          checkedInBy: booking.checkedInBy,
        },
      });
    }

    // Check if payment is completed
    if (booking.paymentStatus !== "paid") {
      console.log("❌ Payment not completed:", booking.paymentStatus);
      return res.status(400).json({
        success: false,
        message: "Cannot check in - payment is not completed",
      });
    }

    // Check if booking is cancelled
    if (booking.isCancelled) {
      console.log("❌ Booking is cancelled:", bookingId);
      return res.status(400).json({
        success: false,
        message: "Cannot check in - booking is cancelled",
      });
    }

    // Update booking with check-in info
    booking.checkedIn = true;
    booking.checkInTime = new Date();
    booking.checkedInBy = collectorType === "collector" ? "Collector" : "Admin";
    booking.checkInCollectorType = collectorType || "";
    booking.checkInCollectorId = collectorId || "";

    await booking.save();

    console.log("✅ Check-in successful for:", bookingId);

    res.status(200).json({
      success: true,
      message: "✅ Check-in successful",
      data: {
        bookingId: booking.bookingId,
        checkedIn: true,
        checkInTime: booking.checkInTime,
        checkedInBy: booking.checkedInBy,
        name: booking.name,
        movieName: booking.movieName,
        seatNumbers: booking.seatNumbers,
      },
    });
  } catch (error) {
    console.error("Check-in error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to process check-in",
      error: error.message,
    });
  }
};

// ✅ Get check-in status for a booking
export const getCheckInStatus = async (req, res) => {
  try {
    const { bookingId } = req.params;

    const booking = await Booking.findOne({ bookingId }).select(
      "bookingId checkedIn checkInTime checkedInBy name movieName paymentStatus",
    );

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
        checkedIn: false,
      });
    }

    res.status(200).json({
      success: true,
      checkedIn: booking.checkedIn,
      paymentStatus: booking.paymentStatus,
      data: booking.checkedIn
        ? {
            bookingId: booking.bookingId,
            checkInTime: booking.checkInTime,
            checkedInBy: booking.checkedInBy,
            name: booking.name,
            movieName: booking.movieName,
          }
        : null,
    });
  } catch (error) {
    console.error("Get check-in status error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get check-in status",
      error: error.message,
    });
  }
};

// ✅ Get show attendance with seat map - COMPLETELY FIXED VERSION
export const getShowAttendance = async (req, res) => {
  try {
    const { date, timing, movieId } = req.query;

    if (!date || !timing || !movieId) {
      return res.status(400).json({
        success: false,
        message: "Date, timing, and movieId are required"
      });
    }

    console.log("Fetching attendance for:", { date, timing, movieId });

    // Define the actual theater layout (same as frontend)
    const seatLayoutSets = [19, 19, 21, 21, 21, 21, 21, 21, 19, 19, 19, 19, 19, 19, 19, 19, 19, 7];
    
    // Build a mapping of (row, seat) -> continuous seat number
    // This matches how seats are numbered in the booking system
    let seatCounter = 1;
    const seatMapping = new Map(); // key: "row-seat" -> continuous number
    const reverseMapping = new Map(); // key: continuous number -> {row, seat}
    
    seatLayoutSets.forEach((seatsInRow, rowIndex) => {
      const rowNumber = rowIndex + 1;
      for (let seatCol = 1; seatCol <= seatsInRow; seatCol++) {
        const key = `${rowNumber}-${seatCol}`;
        seatMapping.set(key, seatCounter);
        reverseMapping.set(seatCounter, { row: rowNumber, seat: seatCol });
        seatCounter++;
      }
    });
    
    const totalSeats = seatCounter - 1;
    console.log(`Total seats in theater: ${totalSeats}`);
    
    // Get movie details
    const movie = await Movie.findById(movieId);
    const movieName = movie ? movie.title : "Unknown Movie";
    
    // Get all bookings for this movie and timing
    const allBookings = await Booking.find({
      movieId: movieId,
      timing: timing,
      isCancelled: { $ne: true }
    });
    
    // Filter by date manually since date is stored as Date object
    const bookings = allBookings.filter(booking => {
      const bookingDate = new Date(booking.date);
      const bookingDateStr = bookingDate.toISOString().split('T')[0];
      return bookingDateStr === date;
    });
    
    console.log(`Found ${bookings.length} bookings for ${date} ${timing}`);
    
    // Create a map of seat statuses using the actual seat numbers from bookings
    const seatStatusMap = new Map(); // seat number -> status info
    const notCheckedInBookingsMap = new Map();
    
    bookings.forEach(booking => {
      const isPaid = booking.paymentStatus === "paid";
      
      booking.seatNumbers?.forEach(seat => {
        // Get the seat number from the booking
        const seatNumber = seat.seat; // This is the continuous seat number (like 302)
        
        console.log(`Processing seat ${seatNumber} for booking ${booking.bookingId}, paid: ${isPaid}, checkedIn: ${booking.checkedIn}`);
        
        let status = 'available';
        if (!isPaid) {
          status = 'payment-pending';
        } else if (booking.checkedIn) {
          status = 'checked-in';
        } else {
          status = 'booked-not-checked-in';
        }
        
        seatStatusMap.set(seatNumber, {
          status: status,
          bookingId: booking.bookingId,
          name: booking.name,
          checkedIn: booking.checkedIn || false,
          checkInTime: booking.checkInTime || null,
          paymentStatus: booking.paymentStatus
        });
        
        // Track not checked-in bookings
        if (status === 'booked-not-checked-in' && !notCheckedInBookingsMap.has(booking.bookingId)) {
          notCheckedInBookingsMap.set(booking.bookingId, {
            bookingId: booking.bookingId,
            name: booking.name,
            email: booking.email,
            phone: booking.phone,
            seats: [],
            totalAmount: booking.totalAmount,
            ticketType: booking.ticketType,
            checkInTime: booking.checkInTime || null
          });
        }
        
        // Add seat to booking's seats array for not checked-in
        if (status === 'booked-not-checked-in') {
          const bookingEntry = notCheckedInBookingsMap.get(booking.bookingId);
          if (bookingEntry) {
            const seatInfo = reverseMapping.get(seatNumber);
            if (seatInfo && !bookingEntry.seats.some(s => s.row === seatInfo.row && s.seat === seatNumber)) {
              bookingEntry.seats.push({ row: seatInfo.row, seat: seatNumber, number: seatNumber });
            }
          }
        }
      });
    });
    
    // Build complete seat map for ALL seats in the theater
    const seats = [];
    let checkedInSeats = 0;
    let notCheckedInSeats = 0;
    let pendingSeats = 0;
    
    for (let seatNum = 1; seatNum <= totalSeats; seatNum++) {
      const seatInfo = reverseMapping.get(seatNum);
      if (!seatInfo) continue;
      
      const bookingInfo = seatStatusMap.get(seatNum);
      let status = 'available';
      let bookedBy = null;
      let bookingId = null;
      let checkInTime = null;
      
      if (bookingInfo) {
        status = bookingInfo.status;
        bookedBy = bookingInfo.name;
        bookingId = bookingInfo.bookingId;
        checkInTime = bookingInfo.checkInTime || null;
        
        if (status === 'checked-in') {
          checkedInSeats++;
        } else if (status === 'booked-not-checked-in') {
          notCheckedInSeats++;
        } else if (status === 'payment-pending') {
          pendingSeats++;
        }
      }
      
      seats.push({
        row: seatInfo.row,
        number: seatNum,
        status,
        bookedBy,
        bookingId,
        checkInTime
      });
    }
    
    const bookedSeatsCount = checkedInSeats + notCheckedInSeats + pendingSeats;
    const availableSeats = totalSeats - bookedSeatsCount;
    
    console.log(`Final Stats - Total: ${totalSeats}, CheckedIn: ${checkedInSeats}, NotCheckedIn: ${notCheckedInSeats}, Pending: ${pendingSeats}, Available: ${availableSeats}`);
    
    res.status(200).json({
      success: true,
      data: {
        movieName: movieName,
        date: date,
        timing: timing,
        totalBookings: bookings.length,
        paidBookings: bookings.filter(b => b.paymentStatus === "paid").length,
        pendingBookings: bookings.filter(b => b.paymentStatus === "pending").length,
        checkedInSeats: checkedInSeats,
        notCheckedInSeats: notCheckedInSeats,
        pendingSeats: pendingSeats,
        totalSeats: totalSeats,
        bookedSeats: bookedSeatsCount,
        availableSeats: availableSeats,
        seats: seats,
        notCheckedInBookings: Array.from(notCheckedInBookingsMap.values()),
        allBookings: bookings.map(b => ({
          bookingId: b.bookingId,
          name: b.name,
          email: b.email,
          seatNumbers: b.seatNumbers,
          paymentStatus: b.paymentStatus,
          checkedIn: b.checkedIn,
          checkInTime: b.checkInTime,
          totalAmount: b.totalAmount
        }))
      }
    });

  } catch (error) {
    console.error("Get show attendance error:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to get show attendance",
      error: error.message 
    });
  }
};

// ✅ Get today's shows from Movie schema (includes shows with no bookings)
export const getTodayShows = async (req, res) => {
  try {
    const { date } = req.params;
    
    console.log("Fetching shows for date:", date);
    
    // Get all movies
    const movies = await Movie.find({});
    
    console.log("Total movies found:", movies.length);
    
    const allShows = [];
    
    // Use for...of loop instead of forEach for async/await
    for (const movie of movies) {
      for (const show of movie.shows) {
        // Convert show date to string for comparison - FIXED
        let showDateStr;
        if (show.date instanceof Date) {
          showDateStr = show.date.toISOString().split('T')[0];
        } else if (typeof show.date === 'string') {
          showDateStr = show.date.split('T')[0];
        } else {
          showDateStr = new Date(show.date).toISOString().split('T')[0];
        }
        
        console.log(`Comparing show date: ${showDateStr} with requested date: ${date}`);
        
        if (showDateStr === date && !show.isCancelled) {
          console.log(`Found matching show: ${movie.title} at ${show.time}`);
          
          // Get booking counts for this show - FIXED date comparison
          const bookings = await Booking.find({
            movieId: movie._id.toString(),
            timing: show.time,
            isCancelled: { $ne: true }
          }).then(bookings => {
            // Filter by date manually since date is stored as Date object
            return bookings.filter(booking => {
              const bookingDate = new Date(booking.date);
              const bookingDateStr = bookingDate.toISOString().split('T')[0];
              return bookingDateStr === date;
            });
          });
          
          const paidBookings = bookings.filter(b => b.paymentStatus === "paid");
          const checkedInCount = paidBookings.filter(b => b.checkedIn).length;
          
          allShows.push({
            id: `${movie._id}-${date}-${show.time}`,
            movieId: movie._id.toString(),
            movieName: movie.title,
            date: date,
            timing: show.time,
            totalBookings: bookings.length,
            paidBookings: paidBookings.length,
            checkedInCount: checkedInCount,
            notCheckedInCount: paidBookings.length - checkedInCount,
            theater: "1",
            showDetails: show
          });
        }
      }
    }
    
    console.log(`Total shows found for ${date}:`, allShows.length);
    
    res.status(200).json({
      success: true,
      shows: allShows,
      totalShows: allShows.length
    });
    
  } catch (error) {
    console.error("Get today's shows error:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to get today's shows",
      error: error.message 
    });
  }
};

// ✅ Get checked-in bookings for a show
export const getCheckedInBookings = async (req, res) => {
  try {
    const { date, timing, movieId } = req.query;

    const query = {
      isCancelled: false,
      checkedIn: true,
    };

    if (date) query.date = date;
    if (timing) query.timing = timing;
    if (movieId) query.movieId = movieId;

    const bookings = await Booking.find(query).select(
      "bookingId name email phone seatNumbers checkInTime checkedInBy",
    );

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings,
    });
  } catch (error) {
    console.error("Get checked-in bookings error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get checked-in bookings",
      error: error.message,
    });
  }
};


export const getBookedSeats = async (req, res) => {
  const { date, timing } = req.query;
  try {
    // Get all bookings for this timing
    const allBookings = await Booking.find({ 
      timing: timing,
      isCancelled: { $ne: true }
    });
    
    // Filter by date manually since date is stored as Date object
    const bookings = allBookings.filter(booking => {
      const bookingDate = new Date(booking.date);
      const bookingDateStr = bookingDate.toISOString().split('T')[0];
      return bookingDateStr === date;
    });

    // Extract only seat numbers
    const bookedSeats = bookings.flatMap((b) =>
      b.seatNumbers.map((s) => s.seat)
    );

    // Include blocked seats
    const blockedDocs = await Blockedseats.find();
    const blockedSeats = blockedDocs.flatMap((doc) => doc.blockedseats);

    // Merge both
    const unavailableSeats = [...bookedSeats, ...blockedSeats];

    res.json({
      success: true,
      message: "Fetched unavailable seats successfully",
      data: unavailableSeats,
      debug: {
        totalBookings: bookings.length,
        cancelledExcluded: bookings.filter(b => b.isCancelled).length
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};