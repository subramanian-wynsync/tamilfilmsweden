import admin from "../firebaseAdmin.js";
import jwt from "jsonwebtoken";
import Account from "../Models/Account.js";
import crypto from "crypto";
import { sendResetEmail } from "../utils/sendEmail.js";
//reset password
import bcrypt from "bcryptjs"; // for hashing passwords
import emailRegistration from "../Models/emailRegistration.js";
// Register or login with email/password (frontend does Firebase Auth)
export const emailLogin = async (req, res) => {
  const { token } = req.body; // frontend sends Firebase ID token
  if (!token) return res.status(400).json({ error: "Token required" });

  try {
    const decoded = await admin.auth().verifyIdToken(token);

    // Check if account exists in MongoDB
    let account = await Account.findOne({ uid: decoded.uid });
    if (!account) {
      account = await Account.create({
        uid: decoded.uid,
        email: decoded.email,
        fullName: decoded.name || "",
        loginMethod: "email",
      });
    }

    // Issue custom JWT for your app
    const appToken = jwt.sign(
      { uid: account.uid, email: account.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ success: true, token: appToken, account });
  } catch (err) {
    console.error(err);
    res.status(401).json({ error: "Invalid Firebase token" });
  }
};

// Google login (same flow, frontend gets Firebase ID token)
export const googleLogin = async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: "Token required" });

  try {
    const decoded = await admin.auth().verifyIdToken(token);

    // Check or create account
    let account = await Account.findOne({ uid: decoded.uid });
    if (!account) {
      account = await Account.create({
        uid: decoded.uid,
        email: decoded.email,
        fullName: decoded.name || "",
        loginMethod: "google",
      });
    }

    const appToken = jwt.sign(
      { uid: account.uid, email: account.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ success: true, token: appToken, account });
  } catch (err) {
    console.error(err);
    res.status(401).json({ error: "Invalid Firebase token" });
  }
};






// -------------------- FORGOT PASSWORD --------------------
export const forgotPassword = async (req, res) => {
  const { email } = req.body;

  try {
    const user = await emailRegistration.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    // Generate a secure random token
    const token = crypto.randomBytes(32).toString("hex");

    // Save token and expiry in DB
    user.resetPasswordToken = token;
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
    await user.save();

   const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;


    // Send email via Brevo
    await sendResetEmail({ to: email, name: user.fullName, resetLink });

    res.json({ success: true, message: "Reset email sent successfully" });
  } catch (err) {
    console.error("Reset password error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// -------------------- RESET PASSWORD --------------------
export const resetPassword = async (req, res) => {
  const { token, newPassword } = req.body;

  try {
    // Find user with valid token
    const user = await emailRegistration.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user)
      return res.status(400).json({ message: "Invalid or expired token" });

    // ✅ Set plain password — pre-save hook will hash automatically
    user.password = newPassword;

    // Remove reset token and expiry
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    res.json({ success: true, message: "Password reset successfully" });
  } catch (err) {
    console.error("Reset password error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

