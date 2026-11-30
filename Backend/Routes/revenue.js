import express from "express";
import {
  getRevenueSummary,
  getCollectorRevenue,
  getMovieRevenue,
  getRevenueByDateRange,
  getDetailedRevenueReport,
  getSnackRevenueByMovie,
  getBookingRevenueByMovie
} from "../controller/revenueController.js";

const apirouter = express.Router();

// 📊 Overall Revenue Summary
apirouter.get("/summary", getRevenueSummary);

// 👤 Collector-specific Revenue
apirouter.get("/collector/:collectorId", getCollectorRevenue);

// 🎬 Movie-specific Revenue
apirouter.get("/movie/:movieName", getMovieRevenue);

// 📅 Date Range Revenue
apirouter.get("/date-range", getRevenueByDateRange);

// 📋 Detailed Revenue Report
apirouter.get("/detailed-report", getDetailedRevenueReport);

// 🍿 Snack Revenue by Movie
apirouter.get("/snack-revenue/movie", getSnackRevenueByMovie);

// 🎫 Booking Revenue by Movie
apirouter.get("/booking-revenue/movie", getBookingRevenueByMovie);

export default apirouter;