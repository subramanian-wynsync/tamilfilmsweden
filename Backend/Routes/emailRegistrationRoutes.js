import express from "express";
import {
  registerEmailUser,
  loginEmailUser,
  verifyUserEmail, // ✅ ADD THIS IMPORT
} from "../controller/emailRegistrationController.js";

const emailRegistrationRoutes = express.Router();

emailRegistrationRoutes.post("/email-register", registerEmailUser);
emailRegistrationRoutes.post("/email-login", loginEmailUser);
emailRegistrationRoutes.post("/verify", verifyUserEmail); // ✅ ADD THIS ROUTE

export default emailRegistrationRoutes;