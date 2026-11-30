  import express from "express";
  import {
    placeSnackOrder,
    getAllSnackOrders,
    getSnacksByBookingId,
    updateSnackPaymentStatus,
    updateSnacksByBookingId,
    markSnackAsUnpaid
  } from "../controller/snackOrderController.js";

  const orderRouter = express.Router();

  // Create new order
  orderRouter.post("/placeorder", placeSnackOrder);

  // Admin: get all orders
  orderRouter.get("/all", getAllSnackOrders);

  // Get snacks by bookingId
  orderRouter.get("/get/:bookingid", getSnacksByBookingId);

  // Update payment status
  orderRouter.put("/updatepayment/:bookingid", updateSnackPaymentStatus);

  // Update snacks by booking id
  orderRouter.put("/update/:bookingid", updateSnacksByBookingId);
  orderRouter.put("/mark-unpaid/:bookingid", markSnackAsUnpaid);


  export default orderRouter;
