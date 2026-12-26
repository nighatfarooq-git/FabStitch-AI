const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema({
  tailorId: { type: String, required: true },
  customerId: { type: String, required: true },

  customerName: {
    type: String,
    required: true,
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
  },
  review: {
    type: String,
    required: true,
    maxlength: 500,
  },
  images: {
    type: [String],
    default: [],
    validate: {
      validator: function (v) {
        return v.length <= 2;
      },
      message: "Maximum 2 images allowed",
    },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Index for faster queries
reviewSchema.index({ tailorId: 1, createdAt: -1 });

module.exports = mongoose.model("Review", reviewSchema);
