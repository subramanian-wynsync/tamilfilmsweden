import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import AdminUser from "../Models/adminUser.js"; // adjust the path

// ✅ Create default admin if not exists
async function createDefaultAdmin() {
  try {
    const existingAdmin = await AdminUser.findOne({ email: "admin@tfs.com" });

    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash("tamilfilm", 10); // default password

      const admin = new AdminUser({
        username: "admin",
        email: "tamilfilmsweden@gmail.com",
        password: hashedPassword,
        permissions: ["movie", "revenue", "scanner"],
        role: "admin",
        phone: "0000000000",
        address: "N/A",
        collectorType: "video speed",
        access: "admin",
        status: "active",
      });

      await admin.save();
      console.log("✅ Default admin account created:", admin.email);
    } else {
      console.log("ℹ️ Default admin already exists:", existingAdmin.email);
    }
  } catch (error) {
    console.error("❌ Error creating default admin:", error.message);
  }
}

export default createDefaultAdmin;
