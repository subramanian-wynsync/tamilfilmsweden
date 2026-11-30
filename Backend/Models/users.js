
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const authSchema = new mongoose.Schema({
  username: { type: String, required: true }, // ✅ allow duplicates now
  email: { type: String, required: true, unique: true }, // email must stay unique
  password: { type: String, required: true },
  phone: { type: String, required: true },
  address: { type: String, required: true },
  collectorType: { type: String, required: true },
  access: { type: String, default: "denied" },
});

// Automatically hash password before saving
authSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
authSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model("auth", authSchema);
