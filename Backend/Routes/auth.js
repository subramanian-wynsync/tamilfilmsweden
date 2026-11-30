import express from "express";
import bcrypt from "bcryptjs";
import auth from "../Models/users.js";

import { forgotPassword, resetPassword } from "../controller/authController.js";

const authrouter = express.Router();


authrouter.post("/scanner/register", async (req, res) => {
  try {
    let { username, email, password, phone, address, collectorType } = req.body;

    if (!collectorType)
      return res.status(400).json({ message: "Collector type is required" });

    const type = collectorType.toLowerCase().replace(/\s+/g, "");
    collectorType =
      type === "videospeed" || type === "video"
        ? "videoSpeed"
        : collectorType.trim();

    if (!username || !email || !password || !phone || !address)
      return res.status(400).json({ message: "All fields are required" });

    const existingUser = await auth.findOne({ email });
    if (existingUser)
      return res.status(400).json({ message: "Email already registered" });

    const newUser = new auth({
      username,
      email,
      password, // schema will hash automatically
      phone,
      address,
      collectorType,
      access: "denied",
    });

    await newUser.save();
    res.status(201).json({ message: "User registered successfully" });
  } catch (err) {
    console.error("Registration Error:", err);
    res.status(500).json({ error: err.message });
  }
});





authrouter.post("/scanner/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: "Email and password required" });

    const user = await auth.findOne({ email });
    if (!user)
      return res.status(404).json({ message: "User not found" });

    // ✅ Compare the entered password with hashed password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(401).json({ message: "Invalid password" });

    // ✅ Success
    res.status(200).json({
      message: "Login successful",
      userId: user._id,
      username: user.username,
      email: user.email,
      collectorType: user.collectorType,
      access: user.access,
    });
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ error: err.message });
  }
});





const ADMIN_PASS = process.env.ADMIN_PASSWORD || "admin123";
const SCANNER_PASS = process.env.SCANNER_PASSWORD || "scan123";

authrouter.post("/logins", async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ success: false, message: "Password required" });
    }

    if (password === ADMIN_PASS) {
      return res.status(200).json({
        success: true,
        role: "admin",
        message: "✅ Admin access granted",
      });
    }

    if (password === SCANNER_PASS) {
      return res.status(200).json({
        success: true,
        role: "scanner",
        message: "🔍 Scanner access granted",
      });
    }

    return res.status(401).json({
      success: false,
      message: "❌ Invalid password",
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// routes/authRoutes.js



authrouter.post("/forgot-password", forgotPassword);
authrouter.post("/reset-password", resetPassword);




export default authrouter;
