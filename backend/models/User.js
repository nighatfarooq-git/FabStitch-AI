const mongoose = require("mongoose");

require("dotenv").config();
const API_URL = process.env.API_URL;
const MeasurementSchema = new mongoose.Schema(
  {
    measurements: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      default: "",
    },
  },
  { _id: true }
);

const UserSchema = new mongoose.Schema({
  userId: {
    type: String,
    unique: true,
    default: () => crypto.randomBytes(8).toString("hex"),
  },
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    required: true,
    enum: ["tailor", "customer", "textile_designer", "fabric_vendor"],
  },
  username: {
    type: String,
    unique: true,
    required: true,
  },
  measurements: [MeasurementSchema],
  isVerified: { type: Boolean, default: false },
  verificationToken: { type: String },
  resetToken: String,
  resetTokenExpiry: Date,
  profileImage: {
    type: String,
    default: "default-profile.png",
  },
  bio: { type: String, default: "" },
});

module.exports = mongoose.model("User", UserSchema);
