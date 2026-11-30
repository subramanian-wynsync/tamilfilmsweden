import express from 'express';
import { updateSeats, getBookingForUpdate } from '../controller/bookingController.js';
import { userupdateSeats } from '../controller/bookingController.js';

const bookingrouter = express.Router();

// Update seats
bookingrouter.put('/update-seats/:bookingId', userupdateSeats);

// Get booking for editing
bookingrouter.get('/updatebooking/bookingid/:bookingId', getBookingForUpdate);

export default bookingrouter;