const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema({
  name: String,
  company: String,
  images: [String], // URLs
});

const designerPortfolioSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    username: String,

    mobileNumber: String,
    dateOfBirth: String,
    fathersName: String,
    address: String,
    gender: String,

    portfolioImage: String,
    cnicImage: String,

    previousWorkImages: [String],
    projects: [projectSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("DesignerPortfolio", designerPortfolioSchema);
