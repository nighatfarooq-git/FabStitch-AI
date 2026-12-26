const mongoose = require("mongoose");

const ProductSchema = new mongoose.Schema(
  {
    storeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
      required: true,
    },
    userId: { type: String, required: true },
    description: { type: String, required: true },
    color: { type: String, required: true },
    stitched: {
      type: String,
      enum: ["stitched", "unstitched"],
      required: true,
    },
    stitchedData: {
      sizes: [String],
      quantities: { type: Object },
      price: Number,
    },
    unstitchedData: {
      pricePerMeter: Number,
    },
    images: [{ type: String, required: true }],
    extraInfo: { type: String },
    deliveryTime: { type: Number, min: 3, max: 10, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", ProductSchema);
