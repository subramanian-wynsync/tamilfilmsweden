import Booking from "../Models/Booking.js";

export const getOverallYearRevenue = async (req, res) => {
  try {
    const { year } = req.query;

    if (!year) {
      return res.status(400).json({
        success: false,
        message: "year is required",
      });
    }

    const startDate = new Date(`${year}-01-01`);
    const endDate = new Date(`${year}-12-31T23:59:59.999`);

    const result = await Booking.aggregate([
      {
        // 🔥 convert string date to real Date
        $addFields: {
          bookingDate: { $toDate: "$date" },
        },
      },
      {
        $match: {
          bookingDate: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: "$paymentStatus",
          totalAmount: { $sum: "$totalAmount" },
          totalBookings: { $sum: 1 },
        },
      },
    ]);

    let response = {
      year,
      totalBookings: 0,
      totalRevenue: 0,
      paidRevenue: 0,
      pendingRevenue: 0,
    };

    result.forEach((r) => {
      response.totalBookings += r.totalBookings;
      response.totalRevenue += r.totalAmount;

      if (r._id === "paid") {
        response.paidRevenue = r.totalAmount;
      }

      if (r._id === "pending") {
        response.pendingRevenue = r.totalAmount;
      }
    });

    res.json({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error("Overall year revenue error:", error);
    res.status(500).json({ success: false });
  }
};

