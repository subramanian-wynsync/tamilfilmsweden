import express from "express";
import { sendResetLink, resetPassword } from "../controller/forgotPasswordController.js";

const forgotPasswordRoutes = express.Router();

// Request a reset password link
forgotPasswordRoutes.post("/forgot-password", sendResetLink);

// Reset password with token
forgotPasswordRoutes.post("/reset-password", resetPassword);

export default forgotPasswordRoutes;
