import admin from "../config/firebaseAdminConfig.js";
import jwt from "jsonwebtoken";
import Account from "../Models/Account.js";

// export const verifyFirebaseAndSave = async (token, method) => {
//   const decoded = await admin.auth().verifyIdToken(token);
//   let account = await Account.findOne({ uid: decoded.uid });
//   let isNewUser = false;

//   if (!account) {
//     account = await Account.create({
//       uid: decoded.uid,
//       email: decoded.email,
//       fullName: decoded.name || "",
//       loginMethod: method,
//       isVerified: false, // New user starts as unverified
//     });
//     isNewUser = true;
//   }

//   const appToken = jwt.sign(
//     { uid: account.uid, email: account.email },
//     process.env.JWT_SECRET,
//     { expiresIn: "7d" }
//   );

//   return { account, appToken, isNewUser, isVerified: account.isVerified };
// };

export const verifyFirebaseAndSave = async (token, method) => {
  const decoded = await admin.auth().verifyIdToken(token);

  let account = await Account.findOne({ uid: decoded.uid });
  let isNewUser = false;

  // UID-la account kidaikkala na email-la existing account check pannunga
  if (!account && decoded.email) {
    account = await Account.findOne({ email: decoded.email });
  }

  if (!account) {
    // Completely new user
    account = await Account.create({
      uid: decoded.uid,
      email: decoded.email,
      fullName: decoded.name || "",
      loginMethod: method,
      isVerified: false,
    });

    isNewUser = true;
  } else {
    // Existing user
    if (account.uid !== decoded.uid) {
      account.uid = decoded.uid;
    }

    if (decoded.name && !account.fullName) {
      account.fullName = decoded.name;
    }

    await account.save();
  }

  const appToken = jwt.sign(
    { uid: account.uid, email: account.email },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

  return {
    account,
    appToken,
    isNewUser,
    isVerified: account.isVerified
  };
};

export const accountEmailLogin = async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: "Firebase token required" });

  try {
    const { account, appToken, isNewUser, isVerified } = await verifyFirebaseAndSave(token, "email");
    res.json({ 
      success: true, 
      token: appToken, 
      account: account.toObject(),
      requiresOTP: isNewUser || !isVerified
    });
  } catch (err) {
    console.error("❌ Email login error:", err);
    res.status(401).json({ error: "Invalid Firebase token" });
  }
};

export const accountGoogleLogin = async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: "Firebase token required" });

  try {
    const { account, appToken, isNewUser, isVerified } = await verifyFirebaseAndSave(token, "google");
    res.json({ 
      success: true, 
      token: appToken, 
      account: account.toObject(),
      requiresOTP: isNewUser || !isVerified
    });
  } catch (err) {
    console.error("❌ Google login error:", err);
    res.status(401).json({ error: "Invalid Firebase token" });
  }
};

// ✅ Mark account as verified after successful OTP
export const verifyAccount = async (req, res) => {
  try {
    const { email } = req.body;
    
    const account = await Account.findOneAndUpdate(
      { email: email },
      { 
        isVerified: true,
        lastLogin: new Date()
      },
      { new: true }
    );
    
    if (!account) {
      return res.status(404).json({ error: "Account not found" });
    }
    
    res.json({ 
      success: true, 
      message: "Account verified successfully",
      account: account.toObject()
    });
  } catch (err) {
    console.error("❌ Verification error:", err);
    res.status(500).json({ error: "Server error" });
  }
};