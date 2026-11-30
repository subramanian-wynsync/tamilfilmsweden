import { EMAIL_SENDER, EMAIL_REPLY_TO } from "../utils/emailIdentity.js";
import auth from "../Models/users.js"; // your user model
import jwt from "jsonwebtoken";
import Brevo from "@getbrevo/brevo";

// Initialize Brevo client
const brevoClient = new Brevo.TransactionalEmailsApi();
brevoClient.authentications["apiKey"].apiKey = process.env.BREVO_API_KEY;

// ✅ Send reset password email
export const sendResetLink = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    const user = await auth.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    // Generate a JWT token valid for 1 hour
    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET || "secret123",
      { expiresIn: "1h" }
    );

    const resetLink = `${process.env.SCANNERFRONTEND_URL}/reset-password/${token}`;

    const emailData = {
      sender: EMAIL_SENDER,
      replyTo: EMAIL_REPLY_TO,
      to: [{ email: email, name: user.username }],
      subject: "Password Reset Request",
      htmlContent: `
        <h2>Password Reset Request</h2>
        <p>Hi ${user.username},</p>
        <p>Click <a href="${resetLink}" target="_blank">here</a> to reset your password.</p>
        <p>Link expires in 1 hour.</p>
      `,
    };

    await brevoClient.sendTransacEmail(emailData);

    res.status(200).json({ message: "Reset password link sent to your email" });
  } catch (error) {
    console.error("Forgot Password Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ Reset password using token
export const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword)
      return res.status(400).json({ message: "Token and new password required" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret123");
    const user = await auth.findById(decoded.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Automatically hashes password thanks to pre-save hook
    user.password = newPassword;
    await user.save();

    res.status(200).json({ message: "Password reset successful" });
  } catch (error) {
    console.error("Reset Password Error:", error);
    res.status(500).json({ message: "Invalid or expired token" });
  }
};
