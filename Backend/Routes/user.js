import express from "express";
import {
  addBooking,
  getBookedSeats,
  addMovie,
  uploadMovieFiles,
  addShow,
  updatemovie,
  deleteCollector,
  updateCollectorAccess,
  updateSeatsBeforePayment,
  resendLastMovieCampaign,
  lockSeats, 
  unlockSeats,
  renewLock, // ✅ Imported correctly
} from "../controller/userDetailControl.js";
import { cancelBooking, getBookingById, getCancelledBookings } from "../controller/dashBoardController.js";
import { getCollectors, getCollectorSummary } from "./auther.js";

const userRouter = express.Router();

// ✅ Test route
userRouter.get("/test", (req, res) => {
  res.json({ message: "Test route working!" });
});

// ✅ Debug route - shows all registered routes
userRouter.get("/debug-routes", (req, res) => {
  const routes = userRouter.stack
    .filter(r => r.route)
    .map(r => ({
      path: r.route.path,
      methods: Object.keys(r.route.methods)
    }));
  res.json({ 
    routes: routes,
    total: routes.length 
  });
});

// ✅ Seat locking routes
userRouter.post("/lockSeats", lockSeats);
userRouter.post("/unlockSeats", unlockSeats);
// userRouter.post("/renewLock", renewLock); // ✅ Only once

// ✅ Booking routes
userRouter.post("/addBooking", addBooking);
userRouter.get("/bookedSeats", getBookedSeats);
userRouter.get("/bookingid/:bookingId", getBookingById);
userRouter.post("/cancel-booking/:bookingId", cancelBooking);
userRouter.get("/cancelled-bookings", getCancelledBookings);

// ✅ Movie routes
userRouter.post("/addDetails", uploadMovieFiles, addMovie);
userRouter.put("/update/:id", uploadMovieFiles, updatemovie);
userRouter.put("/addShow", addShow);

// ✅ Collector routes
userRouter.get("/collector/:collectorId", getCollectorSummary);
userRouter.get("/allcollector", getCollectors);
userRouter.put("/collector/access/:id", updateCollectorAccess);
userRouter.delete("/collector/access/:id", deleteCollector);

// ✅ Other routes
userRouter.put("/update-seats/:bookingId", updateSeatsBeforePayment);
userRouter.post("/resend-last-campaign", resendLastMovieCampaign);

export default userRouter;