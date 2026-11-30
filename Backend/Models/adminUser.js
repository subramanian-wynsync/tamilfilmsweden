import mongoose from "mongoose";

const adminUserSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    password: {
      type: String,
      required: true,
    },

    permissions: {
      type: [String],
      default: [],
      enum: ["movie", "revenue", "scanner"],
    },

    role: {
      type: String,
      enum: ["admin", "agency", "scanner"],
      default: "agency",
    },

    // ✅ NEW FIELD
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },

    phone: { type: String, default: "0000000000" },
    address: { type: String, default: "N/A" },
    collectorType: { type: String, default: "video speed" },

    access: { type: String, default: "agency" },
     allowedMovie: {
      type: [String],
      default: [],
    },
  },
  
  { timestamps: true }
);

const AdminUser = mongoose.model("AdminUser", adminUserSchema);
export default AdminUser;