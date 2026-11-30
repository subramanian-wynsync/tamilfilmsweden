import emailRegistration from "../Models/emailRegistration.js";
import jwt from "jsonwebtoken";

const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

export const registerEmailUser = async (req, res) => {
  try {
    const fullName = req.body.fullName?.trim();
    const email = req.body.email?.trim();
    const password = req.body.password?.trim();
    const phone = req.body.phone?.trim();

    if (!phone) {
      return res.status(400).json({ error: "Phone number is required" });
    }

    const existingUser = await emailRegistration.findOne({ email });
    if (existingUser)
      return res.status(400).json({ error: "Email already exists" });

    const user = await emailRegistration.create({
      fullName,
      email,
      password,
      phone,
      isVerified: false // New user starts as unverified
    });

    const token = generateToken(user);
    res.status(201).json({ 
      success: true, 
      user: user.toObject(), 
      token,
      requiresOTP: true // New user needs OTP
    });
  } catch (err) {
    console.error("❌ Register error:", err);
    res.status(500).json({ error: "Server error" });
  }
};

export const loginEmailUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await emailRegistration.findOne({ email });
    if (!user) return res.status(404).json({ error: "User not found" });

    const isMatch = await user.matchPassword(password);
    if (!isMatch) return res.status(401).json({ error: "Invalid password" });

    const token = generateToken(user);
    
    // ✅ Check if user is verified (existing users will have isVerified = true from migration)
    const requiresOTP = !user.isVerified;
    
    res.json({ 
      success: true, 
      user: user.toObject(), 
      token,
      requiresOTP
    });
  } catch (err) {
    console.error("❌ Login error:", err);
    res.status(500).json({ error: "Server error" });
  }
};

// ✅ Mark user as verified after successful OTP
export const verifyUserEmail = async (req, res) => {
  try {
    const { email } = req.body;
    
    const user = await emailRegistration.findOneAndUpdate(
      { email: email },
      { 
        isVerified: true,
        lastLogin: new Date()
      },
      { new: true }
    );
    
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    
    res.json({ 
      success: true, 
      message: "User verified successfully",
      user: user.toObject()
    });
  } catch (err) {
    console.error("❌ Verification error:", err);
    res.status(500).json({ error: "Server error" });
  }
};