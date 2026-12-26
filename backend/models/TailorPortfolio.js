// models/Tailor.js
const mongoose = require("mongoose");

const PriceTierSchema = new mongoose.Schema(
  {
    days: { type: Number, required: false },
    price: { type: Number, required: false },
  },
  { _id: false }
);

const GenderSpecSchema = new mongoose.Schema(
  {
    active: { type: Boolean, default: false },
    urgent: { type: PriceTierSchema, default: () => ({}) },
    standard: { type: PriceTierSchema, default: () => ({}) },
  },
  { _id: false }
);

const DressSpecSchema = new mongoose.Schema(
  {
    active: { type: Boolean, default: false },
    genders: {
      Men: { type: GenderSpecSchema, default: () => ({}) },
      Women: { type: GenderSpecSchema, default: () => ({}) },
      Children: { type: GenderSpecSchema, default: () => ({}) },
    },
  },
  { _id: false }
);

const TailorPortfolioSchema = new mongoose.Schema({
  userId: String,
  username: String,
  intro: String,
  address: String,
  gender: String,
  experience: Number,
  deliveryDays: Number,
  mobileNumber: String,
  alternativeMobileNumber: String,
  whatsappNumber: String,
  dateOfBirth: String,
  fathersName: String,

  specializations: {
    type: Map,
    of: DressSpecSchema,
  },

  bulkOrder: { type: Boolean, default: false },
  maxDresses: { type: Number, required: false },

  portfolioImage: String,
  portfolioImages: [String],
  cnicImage: String,
  certifications: [String],
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("TailorPortfolio", TailorPortfolioSchema);
