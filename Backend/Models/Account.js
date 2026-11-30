
// import mongoose from "mongoose";

// const accountSchema = new mongoose.Schema(
//   {
//     uid: { type: String, required: true, unique: true },
//     email: { type: String, required: true },
//     fullName: { type: String },
//     password: { type: String }, // make sure password is stored (hash recommended)
//     loginMethod: { type: String, enum: ["email", "google"], default: "email" },

//     // 🔹 Password reset fields
//     resetPasswordToken: { type: String },
//     resetPasswordExpires: { type: Date },
//   },
//   { timestamps: true }
// );

// export default mongoose.model("Account", accountSchema);


import mongoose from "mongoose";

const accountSchema = new mongoose.Schema(
  {
    uid: { type: String, required: true, unique: true },
    email: { type: String, required: true },
    fullName: { type: String },
    password: { type: String },
    loginMethod: { type: String, enum: ["email", "google"], default: "email" },

    // ✅ ADD isVerified field
    isVerified: { 
      type: Boolean, 
      default: false 
    },

    // Password reset fields
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model("Account", accountSchema);