// import mongoose from "mongoose";
// import bcrypt from "bcryptjs";

// const emailRegistrationSchema = new mongoose.Schema(
//   {
//     fullName: { type: String, trim: true },
//     email: { type: String, required: true, unique: true },
//     password: { type: String, required: true },

//     // ✅ ADD PHONE FIELD
//     phone: { 
//       type: String, 
//       required: true, 
//       unique: true, 
//       trim: true 
//     },

//     // ✅ Password reset
//     resetPasswordToken: { type: String },
//     resetPasswordExpires: { type: Date },
//   },
//   { timestamps: true }
// );

// // ✅ Hash password before saving
// emailRegistrationSchema.pre("save", async function (next) {
//   if (!this.isModified("password")) return next();
//   const salt = await bcrypt.genSalt(10);
//   this.password = await bcrypt.hash(this.password, salt);
//   next();
// });

// // ✅ Compare password
// emailRegistrationSchema.methods.matchPassword = async function (enteredPassword) {
//   return await bcrypt.compare(enteredPassword, this.password);
// };

// export default mongoose.model("emailRegistration", emailRegistrationSchema);


import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const emailRegistrationSchema = new mongoose.Schema(
  {
    fullName: { type: String, trim: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },

    // ✅ Make phone optional for existing users
    phone: { 
      type: String, 
      required: false, // Changed from true to false
      unique: false, // Remove unique constraint if it exists
      trim: true,
      default: null // Add default value
    },

    // Add isVerified field
    isVerified: { 
      type: Boolean, 
      default: false 
    },

    // Password reset
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date },
  },
  { timestamps: true }
);

// Hash password before saving
emailRegistrationSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password
emailRegistrationSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model("emailRegistration", emailRegistrationSchema);