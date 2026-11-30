import express from "express";
import {
  checkInBooking,
  getCheckInStatus,
  getShowAttendance,
  getTodayShows,
  getCheckedInBookings
} from "../controller/checkInController.js";

const checkInRouter = express.Router();

// Check-in routes
checkInRouter.post("/checkin", checkInBooking);
checkInRouter.get("/checkin/:bookingId", getCheckInStatus);
checkInRouter.get("/shows/attendance", getShowAttendance);
checkInRouter.get("/shows/date/:date", getTodayShows);
checkInRouter.get("/shows/checked-in", getCheckedInBookings);

export default checkInRouter;