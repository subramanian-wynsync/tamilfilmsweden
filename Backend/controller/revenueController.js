import Booking from "../Models/Booking.js";
import SnackOrder from "../Models/snackOrderModel.js";
import Collector from "../Models/Collector.js";
import mongoose from "mongoose";

// Helper function to check if string is a valid MongoDB ObjectId
const isValidObjectId = (id) => {
  if (!id) return false;
  return mongoose.Types.ObjectId.isValid(id) && new mongoose.Types.ObjectId(id).toString() === id;
};

// 📊 Get Overall Revenue Summary
export const getRevenueSummary = async (req, res) => {
  try {
    // Calculate total booking revenue
    const bookingRevenue = await Booking.aggregate([
      {
        $group: {
          _id: null,
          totalAmount: { $sum: "$totalAmount" },
          totalBookings: { $sum: 1 },
          totalPaid: {
            $sum: {
              $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0]
            }
          },
          totalPending: {
            $sum: {
              $cond: [{ $eq: ["$paymentStatus", "pending"] }, "$totalAmount", 0]
            }
          }
        }
      }
    ]);

    // Calculate total snack revenue
    const snackRevenue = await SnackOrder.aggregate([
      {
        $group: {
          _id: null,
          totalAmount: { $sum: "$totalAmount" },
          totalOrders: { $sum: 1 },
          totalPaid: {
            $sum: {
              $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0]
            }
          },
          totalPending: {
            $sum: {
              $cond: [{ $eq: ["$paymentStatus", "pending"] }, "$totalAmount", 0]
            }
          }
        }
      }
    ]);

    // Get collector-wise revenue
    const collectorRevenue = await getCollectorWiseRevenue();

    res.status(200).json({
      success: true,
      data: {
        bookingRevenue: bookingRevenue[0] || {
          totalAmount: 0,
          totalBookings: 0,
          totalPaid: 0,
          totalPending: 0
        },
        snackRevenue: snackRevenue[0] || {
          totalAmount: 0,
          totalOrders: 0,
          totalPaid: 0,
          totalPending: 0
        },
        collectorRevenue,
        grandTotal: {
          totalAmount: (bookingRevenue[0]?.totalAmount || 0) + (snackRevenue[0]?.totalAmount || 0),
          totalPaid: (bookingRevenue[0]?.totalPaid || 0) + (snackRevenue[0]?.totalPaid || 0),
          totalPending: (bookingRevenue[0]?.totalPending || 0) + (snackRevenue[0]?.totalPending || 0)
        }
      }
    });
  } catch (error) {
    console.error("❌ Error in getRevenueSummary:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch revenue summary",
      error: error.message
    });
  }
};

// 👤 Get Collector-specific Revenue
export const getCollectorRevenue = async (req, res) => {
  try {
    const { collectorId } = req.params;
    const { movieName, startDate, endDate } = req.query;

    // Build query conditions
    const matchConditions = { collectorId };
    
    if (movieName) {
      matchConditions.movieName = movieName;
    }
    
    if (startDate || endDate) {
      matchConditions.createdAt = {};
      if (startDate) matchConditions.createdAt.$gte = new Date(startDate);
      if (endDate) matchConditions.createdAt.$lte = new Date(endDate);
    }

    // Get booking revenue for collector
    const bookingRevenue = await Booking.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: "$movieName",
          totalAmount: { $sum: "$totalAmount" },
          totalSeats: { $sum: "$totalSeatsSelected" },
          totalBookings: { $sum: 1 },
          totalPaid: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] }
          },
          totalPending: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "pending"] }, "$totalAmount", 0] }
          }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);

    // Get snack revenue for collector
    const snackRevenue = await SnackOrder.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: "$movieName",
          totalAmount: { $sum: "$totalAmount" },
          totalOrders: { $sum: 1 },
          totalPaid: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] }
          },
          totalPending: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "pending"] }, "$totalAmount", 0] }
          }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);

    // Get collector details if collectorId is a valid ObjectId
    let collector = null;
    if (isValidObjectId(collectorId)) {
      collector = await Collector.findById(collectorId).select("username phone email collectorType access");
    } else {
      // Handle special collector IDs like "admin"
      collector = {
        _id: collectorId,
        username: collectorId === "admin" ? "Admin User" : collectorId,
        phone: "N/A",
        email: "N/A",
        collectorType: "special",
        access: "allowed"
      };
    }

    res.status(200).json({
      success: true,
      data: {
        collector,
        bookingRevenue,
        snackRevenue,
        summary: {
          totalBookingAmount: bookingRevenue.reduce((sum, item) => sum + item.totalAmount, 0),
          totalSnackAmount: snackRevenue.reduce((sum, item) => sum + item.totalAmount, 0),
          grandTotal: bookingRevenue.reduce((sum, item) => sum + item.totalAmount, 0) + 
                    snackRevenue.reduce((sum, item) => sum + item.totalAmount, 0)
        }
      }
    });
  } catch (error) {
    console.error("❌ Error in getCollectorRevenue:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch collector revenue",
      error: error.message
    });
  }
};

// 🎬 Get Movie-specific Revenue
export const getMovieRevenue = async (req, res) => {
  try {
    const { movieName } = req.params;
    const { startDate, endDate, collectorId } = req.query;

    // Build query conditions
    const matchConditions = { movieName };
    
    if (collectorId) {
      matchConditions.collectorId = collectorId;
    }
    
    if (startDate || endDate) {
      matchConditions.createdAt = {};
      if (startDate) matchConditions.createdAt.$gte = new Date(startDate);
      if (endDate) matchConditions.createdAt.$lte = new Date(endDate);
    }

    // Get booking revenue for movie
    const bookingRevenue = await Booking.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: {
            collectorId: "$collectorId",
            collectorType: "$collectorType"
          },
          totalAmount: { $sum: "$totalAmount" },
          totalSeats: { $sum: "$totalSeatsSelected" },
          totalBookings: { $sum: 1 },
          totalPaid: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] }
          },
          totalPending: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "pending"] }, "$totalAmount", 0] }
          }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);

    // Get snack revenue for movie
    const snackRevenue = await SnackOrder.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: {
            collectorId: "$collectorId",
            collectorType: "$collectorType"
          },
          totalAmount: { $sum: "$totalAmount" },
          totalOrders: { $sum: 1 },
          totalPaid: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] }
          },
          totalPending: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "pending"] }, "$totalAmount", 0] }
          }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);

    // Get collector details for each revenue entry
    const collectorIds = [
      ...new Set([
        ...bookingRevenue.map(item => item._id.collectorId),
        ...snackRevenue.map(item => item._id.collectorId)
      ])
    ].filter(id => id);

    // Separate valid ObjectIds and special IDs
    const validObjectIds = collectorIds.filter(id => isValidObjectId(id));
    const specialIds = collectorIds.filter(id => !isValidObjectId(id));

    const collectors = await Collector.find({ _id: { $in: validObjectIds } })
      .select("_id username phone email collectorType access");

    const collectorMap = collectors.reduce((map, collector) => {
      map[collector._id.toString()] = collector;
      return map;
    }, {});

    // Add special collector entries
    specialIds.forEach(id => {
      collectorMap[id] = {
        _id: id,
        username: id === "admin" ? "Admin User" : id === "" ? "Unassigned" : id,
        phone: "N/A",
        email: "N/A",
        collectorType: "special",
        access: "allowed"
      };
    });

    // Merge collector info into revenue data
    const bookingWithCollector = bookingRevenue.map(item => ({
      ...item,
      collector: collectorMap[item._id.collectorId] || {
        _id: item._id.collectorId,
        username: "Unknown",
        collectorType: "unknown",
        access: "unknown"
      }
    }));

    const snackWithCollector = snackRevenue.map(item => ({
      ...item,
      collector: collectorMap[item._id.collectorId] || {
        _id: item._id.collectorId,
        username: "Unknown",
        collectorType: "unknown",
        access: "unknown"
      }
    }));

    res.status(200).json({
      success: true,
      data: {
        movieName,
        bookingRevenue: bookingWithCollector,
        snackRevenue: snackWithCollector,
        summary: {
          totalBookingAmount: bookingRevenue.reduce((sum, item) => sum + item.totalAmount, 0),
          totalSnackAmount: snackRevenue.reduce((sum, item) => sum + item.totalAmount, 0),
          grandTotal: bookingRevenue.reduce((sum, item) => sum + item.totalAmount, 0) + 
                    snackRevenue.reduce((sum, item) => sum + item.totalAmount, 0)
        }
      }
    });
  } catch (error) {
    console.error("❌ Error in getMovieRevenue:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch movie revenue",
      error: error.message
    });
  }
};

// 📅 Get Revenue by Date Range
export const getRevenueByDateRange = async (req, res) => {
  try {
    const { startDate, endDate, movieName, collectorId } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "startDate and endDate are required"
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    // Build query conditions
    const matchConditions = {
      createdAt: { $gte: start, $lte: end }
    };

    if (movieName) {
      matchConditions.movieName = movieName;
    }

    if (collectorId) {
      matchConditions.collectorId = collectorId;
    }

    // Get daily revenue breakdown
    const dailyBookingRevenue = await Booking.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            movieName: "$movieName"
          },
          totalAmount: { $sum: "$totalAmount" },
          totalSeats: { $sum: "$totalSeatsSelected" },
          totalBookings: { $sum: 1 },
          totalPaid: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] }
          }
        }
      },
      { $sort: { "_id.date": 1 } }
    ]);

    const dailySnackRevenue = await SnackOrder.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            movieName: "$movieName"
          },
          totalAmount: { $sum: "$totalAmount" },
          totalOrders: { $sum: 1 },
          totalPaid: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] }
          }
        }
      },
      { $sort: { "_id.date": 1 } }
    ]);

    // Get summary
    const bookingSummary = await Booking.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: "$totalAmount" },
          totalBookings: { $sum: 1 },
          totalPaid: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] }
          }
        }
      }
    ]);

    const snackSummary = await SnackOrder.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: "$totalAmount" },
          totalOrders: { $sum: 1 },
          totalPaid: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] }
          }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        dateRange: { startDate, endDate },
        dailyBookingRevenue,
        dailySnackRevenue,
        summary: {
          booking: bookingSummary[0] || { totalAmount: 0, totalBookings: 0, totalPaid: 0 },
          snack: snackSummary[0] || { totalAmount: 0, totalOrders: 0, totalPaid: 0 },
          grandTotal: {
            totalAmount: (bookingSummary[0]?.totalAmount || 0) + (snackSummary[0]?.totalAmount || 0),
            totalPaid: (bookingSummary[0]?.totalPaid || 0) + (snackSummary[0]?.totalPaid || 0)
          }
        }
      }
    });
  } catch (error) {
    console.error("❌ Error in getRevenueByDateRange:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch revenue by date range",
      error: error.message
    });
  }
};

// 📋 Get Detailed Revenue Report
export const getDetailedRevenueReport = async (req, res) => {
  try {
    const { movieName, collectorId, startDate, endDate, paymentStatus } = req.query;

    // Build query conditions
    const matchConditions = {};
    
    if (movieName) {
      matchConditions.movieName = movieName;
    }
    
    if (collectorId) {
      matchConditions.collectorId = collectorId;
    }
    
    if (paymentStatus) {
      matchConditions.paymentStatus = paymentStatus;
    }
    
    if (startDate || endDate) {
      matchConditions.createdAt = {};
      if (startDate) matchConditions.createdAt.$gte = new Date(startDate);
      if (endDate) matchConditions.createdAt.$lte = new Date(endDate);
    }

    // Get detailed bookings
    const bookings = await Booking.find(matchConditions)
      .sort({ createdAt: -1 })
      .select("bookingId name phone email movieName date timing totalAmount totalSeatsSelected paymentStatus collectorType collectorId createdAt");

    // Get detailed snack orders
    const snackOrders = await SnackOrder.find(matchConditions)
      .sort({ createdAt: -1 })
      .select("bookingId userName userEmail userPhone movieName showdate showTime totalAmount paymentStatus collectorType collectorId createdAt");

    res.status(200).json({
      success: true,
      data: {
        bookings,
        snackOrders,
        summary: {
          totalBookings: bookings.length,
          totalSnackOrders: snackOrders.length,
          totalBookingAmount: bookings.reduce((sum, b) => sum + b.totalAmount, 0),
          totalSnackAmount: snackOrders.reduce((sum, s) => sum + s.totalAmount, 0),
          grandTotal: bookings.reduce((sum, b) => sum + b.totalAmount, 0) + 
                    snackOrders.reduce((sum, s) => sum + s.totalAmount, 0)
        }
      }
    });
  } catch (error) {
    console.error("❌ Error in getDetailedRevenueReport:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch detailed revenue report",
      error: error.message
    });
  }
};

// 🍿 Get Snack Revenue by Movie (SPECIFICALLY FOR YOUR DASHBOARD) - FIXED VERSION
export const getSnackRevenueByMovie = async (req, res) => {
  try {
    const { movieName } = req.query;

    const matchConditions = {};
    if (movieName) {
      matchConditions.movieName = movieName;
    }

    // Group snack revenue by collector
    const snackRevenue = await SnackOrder.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: "$collectorId",
          collectorRevenue: { $sum: "$totalAmount" },
          totalOrders: { $sum: 1 },
          paidAmount: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] }
          },
          pendingAmount: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "pending"] }, "$totalAmount", 0] }
          }
        }
      },
      { $sort: { collectorRevenue: -1 } }
    ]);

    // Get collector details for valid ObjectIds only
    const validCollectorIds = snackRevenue
      .map(item => item._id)
      .filter(id => isValidObjectId(id));

    let collectors = [];
    if (validCollectorIds.length > 0) {
      collectors = await Collector.find({ _id: { $in: validCollectorIds } })
        .select("_id username phone email collectorType access");
    }

    const collectorMap = collectors.reduce((map, collector) => {
      map[collector._id.toString()] = collector;
      return map;
    }, {});

    // Create response data with collector info
    const snackRevenueWithCollector = snackRevenue.map(item => {
      let collector = null;
      
      if (isValidObjectId(item._id)) {
        // Valid MongoDB ObjectId
        collector = collectorMap[item._id] || null;
      } else {
        // Special IDs like "admin", "Admin", or empty string
        collector = {
          _id: item._id,
          username: item._id === "admin" ? "Admin User" : 
                   item._id === "Admin" ? "Online Admin" :
                   item._id === "" ? "Unassigned" : item._id,
          phone: "N/A",
          email: "N/A",
          collectorType: "special",
          access: "allowed"
        };
      }

      return {
        ...item,
        collector
      };
    });

    res.status(200).json({
      success: true,
      data: snackRevenueWithCollector,
      summary: {
        totalRevenue: snackRevenue.reduce((sum, item) => sum + item.collectorRevenue, 0),
        totalOrders: snackRevenue.reduce((sum, item) => sum + item.totalOrders, 0),
        totalPaid: snackRevenue.reduce((sum, item) => sum + item.paidAmount, 0),
        totalPending: snackRevenue.reduce((sum, item) => sum + item.pendingAmount, 0)
      }
    });
  } catch (error) {
    console.error("❌ Error in getSnackRevenueByMovie:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch snack revenue by movie",
      error: error.message
    });
  }
};

// 🎫 Get Booking Revenue by Movie (SPECIFICALLY FOR YOUR DASHBOARD) - FIXED VERSION
export const getBookingRevenueByMovie = async (req, res) => {
  try {
    const { movieName } = req.query;

    const matchConditions = {};
    if (movieName) {
      matchConditions.movieName = movieName;
    }

    // Group booking revenue by collector
    const bookingRevenue = await Booking.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: "$collectorId",
          collectorRevenue: { $sum: "$totalAmount" },
          totalBookings: { $sum: 1 },
          totalSeats: { $sum: "$totalSeatsSelected" },
          paidAmount: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] }
          },
          pendingAmount: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "pending"] }, "$totalAmount", 0] }
          }
        }
      },
      { $sort: { collectorRevenue: -1 } }
    ]);

    // Get collector details for valid ObjectIds only
    const validCollectorIds = bookingRevenue
      .map(item => item._id)
      .filter(id => isValidObjectId(id));

    let collectors = [];
    if (validCollectorIds.length > 0) {
      collectors = await Collector.find({ _id: { $in: validCollectorIds } })
        .select("_id username phone email collectorType access");
    }

    const collectorMap = collectors.reduce((map, collector) => {
      map[collector._id.toString()] = collector;
      return map;
    }, {});

    // Create response data with collector info
    const bookingRevenueWithCollector = bookingRevenue.map(item => {
      let collector = null;
      
      if (isValidObjectId(item._id)) {
        // Valid MongoDB ObjectId
        collector = collectorMap[item._id] || null;
      } else {
        // Special IDs like "admin", "Admin", or empty string
        collector = {
          _id: item._id,
          username: item._id === "admin" ? "Admin User" : 
                   item._id === "Admin" ? "Online Admin" :
                   item._id === "" ? "Unassigned" : item._id,
          phone: "N/A",
          email: "N/A",
          collectorType: "special",
          access: "allowed"
        };
      }

      return {
        ...item,
        collector
      };
    });

    res.status(200).json({
      success: true,
      data: bookingRevenueWithCollector,
      summary: {
        totalRevenue: bookingRevenue.reduce((sum, item) => sum + item.collectorRevenue, 0),
        totalBookings: bookingRevenue.reduce((sum, item) => sum + item.totalBookings, 0),
        totalSeats: bookingRevenue.reduce((sum, item) => sum + item.totalSeats, 0),
        totalPaid: bookingRevenue.reduce((sum, item) => sum + item.paidAmount, 0),
        totalPending: bookingRevenue.reduce((sum, item) => sum + item.pendingAmount, 0)
      }
    });
  } catch (error) {
    console.error("❌ Error in getBookingRevenueByMovie:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch booking revenue by movie",
      error: error.message
    });
  }
};

// Helper function to get collector-wise revenue
const getCollectorWiseRevenue = async () => {
  try {
    // Get all collectors
    const collectors = await Collector.find().select("_id username collectorType access");

    // Get booking revenue per collector
    const bookingRevenue = await Booking.aggregate([
      {
        $group: {
          _id: "$collectorId",
          totalAmount: { $sum: "$totalAmount" },
          totalBookings: { $sum: 1 },
          totalPaid: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] }
          }
        }
      }
    ]);

    // Get snack revenue per collector
    const snackRevenue = await SnackOrder.aggregate([
      {
        $group: {
          _id: "$collectorId",
          totalAmount: { $sum: "$totalAmount" },
          totalOrders: { $sum: 1 },
          totalPaid: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] }
          }
        }
      }
    ]);

    // Create maps for quick lookup
    const bookingMap = bookingRevenue.reduce((map, item) => {
      map[item._id] = item;
      return map;
    }, {});

    const snackMap = snackRevenue.reduce((map, item) => {
      map[item._id] = item;
      return map;
    }, {});

    // Combine data
    const collectorWiseRevenue = collectors.map(collector => {
      const bookingData = bookingMap[collector._id.toString()] || {
        totalAmount: 0,
        totalBookings: 0,
        totalPaid: 0
      };
      
      const snackData = snackMap[collector._id.toString()] || {
        totalAmount: 0,
        totalOrders: 0,
        totalPaid: 0
      };

      return {
        collector: {
          _id: collector._id,
          username: collector.username,
          collectorType: collector.collectorType,
          access: collector.access
        },
        bookingRevenue: bookingData,
        snackRevenue: snackData,
        totalRevenue: bookingData.totalAmount + snackData.totalAmount
      };
    });

    return collectorWiseRevenue.sort((a, b) => b.totalRevenue - a.totalRevenue);
  } catch (error) {
    console.error("❌ Error in getCollectorWiseRevenue:", error);
    return [];
  }
};