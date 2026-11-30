import express from "express";
import { getAllBookings, getBookingsByEmail } from "../controller/bookingController.js";

const router = express.Router();

// GET ALL BOOKINGS FOR ONE USER
router.get("/by-email/:email", getBookingsByEmail);
router.get("/", getAllBookings);

export default router;
